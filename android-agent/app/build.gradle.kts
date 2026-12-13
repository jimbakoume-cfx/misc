import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.cofilo.kiosk"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.cofilo.kiosk"
        minSdk = 26
        targetSdk = 34
        versionCode = 33
        versionName = "1.4.20"
        // Servers the USB setup may point a phone at (comma-separated hosts; empty = any https host).
        buildConfigField("String", "ALLOWED_SERVER_HOSTS", "\"qzkoowbcngcdnhqystwz.supabase.co,confiance-kiosk.pages.dev,jimbakoume-cfx.github.io\"")
    }

    buildFeatures { buildConfig = true }

    signingConfigs {
        create("release") {
            if (keystoreProps.isNotEmpty()) {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keystoreProps.isNotEmpty()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // WebSocket client for the instant "wake up" channel (Supabase Realtime).
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    testImplementation("junit:junit:4.13.2")
}
