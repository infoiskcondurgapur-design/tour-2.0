package com.iskcondurgapur.yatrascanner.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL

object ImageUtils {
    fun encodeBitmapToDataUri(bitmap: Bitmap, maxDim: Int = 220, quality: Int = 70): String {
        val ratio = minOf(maxDim.toFloat() / bitmap.width, maxDim.toFloat() / bitmap.height, 1f)
        val w = (bitmap.width * ratio).toInt().coerceAtLeast(1)
        val h = (bitmap.height * ratio).toInt().coerceAtLeast(1)
        val scaled = if (w != bitmap.width || h != bitmap.height) {
            Bitmap.createScaledBitmap(bitmap, w, h, true)
        } else {
            bitmap
        }
        val out = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
        val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        return "data:image/jpeg;base64,$b64"
    }

    fun uriToDataUri(context: Context, uri: Uri, maxDim: Int = 220, quality: Int = 70): String? {
        return try {
            context.contentResolver.openInputStream(uri)?.use { stream ->
                val bmp = BitmapFactory.decodeStream(stream) ?: return null
                encodeBitmapToDataUri(bmp, maxDim = maxDim, quality = quality)
            }
        } catch (_: Exception) {
            null
        }
    }

    suspend fun loadBitmapFromPhotoUrl(photoUrl: String): Bitmap? = withContext(Dispatchers.IO) {
        val trimmed = photoUrl.trim()
        if (trimmed.isEmpty()) return@withContext null

        return@withContext try {
            if (trimmed.startsWith("data:image", ignoreCase = true)) {
                val commaIdx = trimmed.indexOf(',')
                if (commaIdx <= 0) return@withContext null
                val b64 = trimmed.substring(commaIdx + 1)
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            } else if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                val conn = (URL(trimmed).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 7000
                    readTimeout = 7000
                }
                try {
                    if (conn.responseCode in 200..299) {
                        conn.inputStream.use { BitmapFactory.decodeStream(it) }
                    } else null
                } finally {
                    conn.disconnect()
                }
            } else {
                val bytes = Base64.decode(trimmed, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            }
        } catch (_: Exception) {
            null
        }
    }
}
