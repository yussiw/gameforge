package com.gameforge.app

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import com.android.apksig.ApkSigner
import org.json.JSONObject
import java.io.*
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.*
import java.security.cert.X509Certificate
import java.util.zip.*

object Builder {
    fun exe(ctx: Context, cfg: JSONObject, html: String): ByteArray =
        ctx.assets.open("player.exe").readBytes() + "\n__CATSCRIPT__\n$cfg\n$html".toByteArray()

    fun apk(ctx: Context, cfg: JSONObject, html: String, icon: ByteArray, ks: ByteArray?, pass: String): ByteArray {
        val raw = File(ctx.cacheDir, "raw.apk")
        val signed = File(ctx.cacheDir, "game.apk")
        var count = 0L
        val counter = object : FilterOutputStream(raw.outputStream().buffered()) {
            override fun write(b: Int) { out.write(b); count++ }
            override fun write(b: ByteArray, off: Int, len: Int) { out.write(b, off, len); count += len }
        }
        ZipOutputStream(counter).use { zip ->
            ZipInputStream(ctx.assets.open("player.apk")).use { src ->
                while (true) {
                    val name = (src.nextEntry ?: break).name
                    if (name.startsWith("META-INF/") || name.startsWith("assets/")) continue
                    var data = src.readBytes()
                    if (name == "AndroidManifest.xml") data = manifest(data, cfg)
                    if (name.endsWith("/icon.png")) data = icon
                    put(zip, name, data, count)
                }
            }
            put(zip, "assets/index.html", html.toByteArray(), count)
            put(zip, "assets/orientation", cfg.getString("orientation").toByteArray(), count)
        }
        sign(raw, signed, ks, pass)
        return signed.readBytes()
    }

    private fun put(zip: ZipOutputStream, name: String, data: ByteArray, offset: Long) {
        val e = ZipEntry(name)
        if (name == "resources.arsc") {
            // Android 11+ exige sem compressão e alinhado em 4 bytes
            e.method = ZipEntry.STORED
            e.size = data.size.toLong()
            e.crc = CRC32().apply { update(data) }.value
            var pad = ((4 - (offset + 30 + name.length) % 4) % 4).toInt()
            if (pad > 0) {
                pad += 4
                e.extra = ByteBuffer.allocate(pad).order(ByteOrder.LITTLE_ENDIAN).putShort(0xD935.toShort()).putShort((pad - 4).toShort()).array()
            }
        }
        zip.putNextEntry(e)
        zip.write(data)
        zip.closeEntry()
    }

    // Edita o AndroidManifest binário: nome, pacote e versão
    private fun manifest(src: ByteArray, cfg: JSONObject): ByteArray {
        val b = ByteBuffer.wrap(src).order(ByteOrder.LITTLE_ENDIAN)
        val pool = 8
        val size = b.getInt(pool + 4)
        val count = b.getInt(pool + 8)
        val utf8 = b.getInt(pool + 16) and 0x100 != 0
        val start = pool + b.getInt(pool + 20)
        val map = mapOf("__LABEL__" to cfg.getString("name"), "__VERSION__" to cfg.getString("version"),
            "com.catscript.placeholder" to cfg.getString("pkg"))
        val strings = (0 until count).map { i ->
            var p = start + b.getInt(pool + 28 + i * 4)
            val s = if (utf8) {
                p += if (src[p] < 0) 2 else 1
                var n = src[p++].toInt() and 255
                if (n > 127) n = ((n and 127) shl 8) or (src[p++].toInt() and 255)
                String(src, p, n, Charsets.UTF_8)
            } else String(src, p + 2, b.getShort(p).toInt() * 2, Charsets.UTF_16LE)
            map[s] ?: s
        }
        val body = ByteArrayOutputStream()
        val offsets = strings.map { s ->
            val at = body.size()
            body.write(byteArrayOf(s.length.toByte(), (s.length shr 8).toByte()))
            body.write(s.toByteArray(Charsets.UTF_16LE))
            body.write(byteArrayOf(0, 0))
            at
        }
        while (body.size() % 4 != 0) body.write(0)
        val newSize = 28 + count * 4 + body.size()
        val rest = src.copyOfRange(pool + size, src.size)
        val r = ByteBuffer.allocate(8 + newSize + rest.size).order(ByteOrder.LITTLE_ENDIAN)
        r.putInt(b.getInt(0)).putInt(r.capacity())
        r.putInt(b.getInt(pool)).putInt(newSize).putInt(count).putInt(0).putInt(0).putInt(28 + count * 4).putInt(0)
        offsets.forEach { r.putInt(it) }
        r.put(body.toByteArray()).put(rest)

        val v = cfg.getString("version").split(".").map { it.toIntOrNull() ?: 0 }
        val code = maxOf(1, v[0] * 10000 + v.getOrElse(1) { 0 } * 100 + v.getOrElse(2) { 0 })
        var p = 8 + newSize
        var ids = 0
        var idCount = 0
        while (p < r.capacity()) {
            val type = r.getShort(p).toInt()
            val len = r.getInt(p + 4)
            if (type == 0x180) { ids = p + 8; idCount = (len - 8) / 4 }
            if (type == 0x102) {
                var a = p + 16 + r.getShort(p + 24)
                repeat(r.getShort(p + 28).toInt()) {
                    val n = r.getInt(a + 4)
                    if (n < idCount && r.getInt(ids + n * 4) == 0x0101021b) r.putInt(a + 16, code)
                    a += 20
                }
            }
            p += len
        }
        return r.array()
    }

    private fun sign(input: File, output: File, ks: ByteArray?, pass: String) {
        if (ks != null) {
            val own = KeyStore.getInstance("PKCS12").apply { load(ks.inputStream(), pass.toCharArray()) }
            val alias = own.aliases().toList().first { own.isKeyEntry(it) }
            apkSign(input, output, own.getKey(alias, pass.toCharArray()) as PrivateKey, own.getCertificate(alias) as X509Certificate)
            return
        }
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        if (!store.containsAlias("games")) {
            val gen = KeyPairGenerator.getInstance("RSA", "AndroidKeyStore")
            gen.initialize(KeyGenParameterSpec.Builder("games", KeyProperties.PURPOSE_SIGN)
                .setKeySize(2048)
                .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA512)
                .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1).build())
            gen.generateKeyPair()
        }
        apkSign(input, output, store.getKey("games", null) as PrivateKey, store.getCertificate("games") as X509Certificate)
    }

    private fun apkSign(input: File, output: File, key: PrivateKey, cert: X509Certificate) {
        val signer = ApkSigner.SignerConfig.Builder("game", key, listOf(cert)).build()
        ApkSigner.Builder(listOf(signer)).setInputApk(input).setOutputApk(output)
            .setMinSdkVersion(24).setV1SigningEnabled(false).build().sign()
    }
}
