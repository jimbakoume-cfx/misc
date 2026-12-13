package com.cofilo.kiosk

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class SplitsTest {
    private val a17 = listOf("arm64-v8a", "armeabi-v7a", "armeabi") // Galaxy A17
    private val bundle = listOf(
        "base.apk", "info.json", "icon.png",
        "split_config.arm64_v8a.apk", "split_config.armeabi_v7a.apk", "split_config.x86.apk", "split_config.x86_64.apk",
        "split_config.mdpi.apk", "split_config.hdpi.apk", "split_config.xhdpi.apk", "split_config.xxhdpi.apk", "split_config.xxxhdpi.apk",
        "split_config.en.apk", "split_config.fr.apk",
    )

    @Test fun picksTheBaseOneProcessorOneDensityAndEveryLanguage() {
        assertEquals(
            setOf("base.apk", "split_config.arm64_v8a.apk", "split_config.xxhdpi.apk", "split_config.en.apk", "split_config.fr.apk"),
            Splits.pick(bundle, a17, 450).toSet(), // 450 dpi: the next density up is xxhdpi (480)
        )
    }

    @Test fun fallsBackToTheSecondProcessorTypeThePhoneSupports() {
        val only32 = bundle.filter { "arm64" !in it }
        assert("split_config.armeabi_v7a.apk" in Splits.pick(only32, a17, 320))
        assert(Splits.pick(only32, a17, 320).none { "x86" in it })
    }

    @Test fun refusesABundleMadeForAnotherProcessor() {
        val x86only = listOf("base.apk", "split_config.x86.apk", "split_config.x86_64.apk")
        val e = assertThrows(Splits.NoFit::class.java) { Splits.pick(x86only, a17, 320) }
        assert("processor" in e.message!!)
    }

    @Test fun densityUsesTheLargestOfferedWhenThePhoneIsDenser() {
        val low = listOf("base.apk", "split_config.mdpi.apk", "split_config.hdpi.apk")
        assert("split_config.hdpi.apk" in Splits.pick(low, a17, 480))
        assert("split_config.mdpi.apk" !in Splits.pick(low, a17, 480))
    }

    @Test fun featureModulesComeWithTheirOwnMatchingPieces() {
        val withModule = bundle + listOf("split_maps.apk", "split_maps.config.arm64_v8a.apk", "split_maps.config.x86.apk", "split_maps.config.xxhdpi.apk", "split_maps.config.mdpi.apk")
        val got = Splits.pick(withModule, a17, 480).toSet()
        assert(got.containsAll(listOf("split_maps.apk", "split_maps.config.arm64_v8a.apk", "split_maps.config.xxhdpi.apk")))
        assert("split_maps.config.x86.apk" !in got && "split_maps.config.mdpi.apk" !in got)
    }

    @Test fun aBundleWithoutSplitsOrWithoutABaseIsHandled() {
        assertEquals(listOf("base.apk"), Splits.pick(listOf("base.apk", "info.json"), a17, 480))
        assertThrows(Splits.NoFit::class.java) { Splits.pick(listOf("split_config.arm64_v8a.apk", "info.json"), a17, 480) }
    }
}
