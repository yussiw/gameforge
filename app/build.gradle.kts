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
        versionCode = 1
        versionName = "0.1"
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
