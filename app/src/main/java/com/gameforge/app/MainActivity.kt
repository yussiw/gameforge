package com.gameforge.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import android.widget.Toast

class MainActivity : Activity() {
    private var pick: ValueCallback<Array<Uri>>? = null
    private var pending: ByteArray? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.settings.domStorageEnabled = true
        // Necessário para confirm/alert e para escolher o ícone
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                pick?.onReceiveValue(null)
                pick = cb
                startActivityForResult(p.createIntent(), 1)
                return true
            }
        }
        web.addJavascriptInterface(object {
            @JavascriptInterface
            fun build(platform: String, json: String, html: String, icon: String, ks: String, pass: String) {
                Thread {
                    try {
                        val cfg = org.json.JSONObject(json)
                        val apk = platform == "android"
                        pending = if (apk) Builder.apk(this@MainActivity, cfg, html, Base64.decode(icon, Base64.DEFAULT),
                                if (ks.isEmpty()) null else Base64.decode(ks, Base64.DEFAULT), pass)
                            else Builder.exe(this@MainActivity, cfg, html)
                        val file = cfg.getString("name").replace(Regex("[\\\\/:*?\"<>|]"), "_") + if (apk) ".apk" else ".exe"
                        runOnUiThread {
                            startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT)
                                .addCategory(Intent.CATEGORY_OPENABLE)
                                .setType(if (apk) "application/vnd.android.package-archive" else "application/octet-stream")
                                .putExtra(Intent.EXTRA_TITLE, file), 2)
                        }
                    } catch (e: Exception) {
                        runOnUiThread { Toast.makeText(this@MainActivity, "Erro ao compilar: $e", Toast.LENGTH_LONG).show() }
                    }
                }.start()
            }
        }, "Android")
        setContentView(web)
        web.loadUrl("file:///android_asset/index.html")
    }

    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        if (request == 1) {
            pick?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data))
            pick = null
        } else if (request == 2 && result == RESULT_OK) {
            val uri = data?.data ?: return
            contentResolver.openOutputStream(uri)?.use { it.write(pending ?: return) }
            Toast.makeText(this, "Arquivo salvo", Toast.LENGTH_SHORT).show()
        }
    }
}
