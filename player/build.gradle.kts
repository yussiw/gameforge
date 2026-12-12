plugins { id("com.android.application") }
android {
    namespace = "com.catscript.player"
    compileSdk = 34
    defaultConfig { applicationId = "com.catscript.placeholder"; minSdk = 24; targetSdk = 34; versionCode = 1; versionName = "__VERSION__" }
    buildTypes { getByName("debug") { isDebuggable = false } }
}
