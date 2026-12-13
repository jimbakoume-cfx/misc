package com.cofilo.kiosk

/**
 * An .apkm file (APKMirror) is a zip that holds an app cut in pieces: `base.apk`, plus "config" pieces for one
 * processor type, one screen density or one language each (`split_config.arm64_v8a.apk`, `split_config.xxhdpi.apk`,
 * `split_config.fr.apk`), and sometimes feature modules with their own config pieces
 * (`split_maps.apk`, `split_maps.config.arm64_v8a.apk`). A phone must be given the base, every module, and for
 * each of them the processor and density pieces that fit it; installing pieces for another processor fails.
 *
 * Plain Kotlin on purpose (no Android classes), so the choice can be tested off the phone.
 */
object Splits {
    private val ABIS = setOf("arm64_v8a", "armeabi_v7a", "armeabi", "x86", "x86_64", "mips", "mips64", "riscv64")
    private val DENSITIES = linkedMapOf("ldpi" to 120, "mdpi" to 160, "tvdpi" to 213, "hdpi" to 240, "xhdpi" to 320, "xxhdpi" to 480, "xxxhdpi" to 640)

    class NoFit(message: String) : IllegalStateException(message)

    /** What a config piece is for: its module ("" = the base) and its qualifier (arm64_v8a, xxhdpi, fr, ...). */
    private fun config(name: String): Pair<String, String>? {
        val n = name.substringAfterLast('/').removeSuffix(".apk").removeSuffix(".APK")
        val i = n.lastIndexOf("config.")
        if (i < 0) return null
        val module = n.substring(0, i).trimEnd('.', '_').removePrefix("split").trimStart('_', '.')
        return module to n.substring(i + "config.".length)
    }

    /**
     * The pieces to install, out of the `.apk` entries of the bundle.
     * [abis] is the phone's list, best first, as Android gives it ("arm64-v8a", "armeabi-v7a", ...).
     */
    fun pick(names: List<String>, abis: List<String>, densityDpi: Int): List<String> {
        val apks = names.filter { it.endsWith(".apk", ignoreCase = true) }
        if (apks.none { config(it) == null }) throw NoFit("no base app in the bundle")
        val wanted = abis.map { it.replace('-', '_') }
        val out = ArrayList<String>()
        out += apks.filter { config(it) == null } // the base and every feature module
        val byModule = apks.mapNotNull { n -> config(n)?.let { Triple(n, it.first, it.second) } }.groupBy { it.second }
        for ((_, pieces) in byModule) {
            // processor: the best one the phone supports among those offered
            val abiPieces = pieces.filter { it.third in ABIS }
            if (abiPieces.isNotEmpty()) {
                val best = wanted.firstOrNull { w -> abiPieces.any { it.third == w } }
                    ?: throw NoFit("the bundle has no files for this phone's processor (${abis.firstOrNull() ?: "?"}); it offers ${abiPieces.map { it.third }.distinct().joinToString(", ")}")
                out += abiPieces.filter { it.third == best }.map { it.first }
            }
            // screen density: the smallest one that is at least the phone's, else the largest offered
            val dpiPieces = pieces.filter { it.third in DENSITIES }
            if (dpiPieces.isNotEmpty()) {
                val offered = dpiPieces.map { it.third }.distinct().sortedBy { DENSITIES.getValue(it) }
                val best = offered.firstOrNull { DENSITIES.getValue(it) >= densityDpi } ?: offered.last()
                out += dpiPieces.filter { it.third == best }.map { it.first }
            }
            // languages and anything else: small, and harmless to have
            out += pieces.filter { it.third !in ABIS && it.third !in DENSITIES }.map { it.first }
        }
        return out.distinct()
    }
}
