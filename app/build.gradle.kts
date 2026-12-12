plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.gameforge.app"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.gameforge.app"
        minSdk = 24
        targetSdk = 34
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1"
    }
    signingConfigs.getByName("debug") {
        System.getenv("KEYSTORE_PASS")?.let {
            storeFile = file("release.p12"); storeType = "pkcs12"
            storePassword = it; keyAlias = "gameforge"; keyPassword = it
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies { implementation("com.android.tools.build:apksig:8.5.2") }
val copyPlayer = tasks.register<Copy>("copyPlayer") {
    dependsOn(":player:assembleDebug")
    from(project(":player").layout.buildDirectory.file("outputs/apk/debug/player-debug.apk"))
    into(layout.buildDirectory.dir("gen/player"))
    rename { "player.apk" }
}
android.sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("gen/player"))
tasks.named("preBuild") { dependsOn(copyPlayer) }
