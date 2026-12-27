package com.iskcondurgapur.yatrascanner.data

import android.util.Base64
import org.json.JSONObject
import java.security.MessageDigest

data class YatraPassData(
    val id: String,
    val isYatraPass: Boolean,
    val passNumber: String,
    val fullName: String,
    val tourName: String,
    val phone: String,
    val emergencyPhone: String,
    val leaderName: String,
    val seatInfo: String,
    val travelClass: String,
    val trainInfo: String,
    val pnr: String,
    val boardingStation: String,
    val bloodGroup: String,
    val status: String,
    val gender: String = "",
    val roomNumber: String = "",
    val agreedFee: Double = 0.0,
    val paidAmount: Double = 0.0,
    val dueAmount: Double = 0.0,
    val photoUrl: String = "",
    val aadhaarUrl: String = "",
    val rawText: String,
    val scannedAtMillis: Long = System.currentTimeMillis()
)

object QrPassParser {
    private const val QR_SECRET = "ISKCON-DGP-YATRA-2026-PASS-KEY"
    private const val QR_PREFIX = "IDY1."

    fun parse(rawText: String, scannedAtMillis: Long = System.currentTimeMillis()): YatraPassData {
        val trimmed = rawText.trim()

        if (trimmed.startsWith(QR_PREFIX)) {
            val decrypted = decryptIdy1Payload(trimmed)
            if (decrypted != null) {
                return parseDecryptedJson(decrypted, trimmed, scannedAtMillis)
            }
            // Tampered or invalid IDY1 token -> mark invalid
            return YatraPassData(
                id = "${scannedAtMillis}_invalid",
                isYatraPass = false,
                passNumber = "",
                fullName = "Invalid QR Code",
                tourName = "",
                phone = "",
                emergencyPhone = "",
                leaderName = "",
                seatInfo = "",
                travelClass = "",
                trainInfo = "",
                pnr = "",
                boardingStation = "",
                bloodGroup = "",
                status = "",
                rawText = trimmed,
                scannedAtMillis = scannedAtMillis
            )
        }

        // Legacy plain-text format support (still verified against Supabase DB)
        val lines = trimmed.lines().map { it.trim() }.filter { it.isNotEmpty() }
        val isYatraPass = lines.firstOrNull()?.contains("YATRA PASS", ignoreCase = true) == true ||
            (trimmed.contains("Pass:", ignoreCase = true) && trimmed.contains("Name:", ignoreCase = true))

        val fields = mutableMapOf<String, String>()
        for (line in lines) {
            val idx = line.indexOf(':')
            if (idx > 0) {
                val key = line.substring(0, idx).trim().lowercase()
                val value = line.substring(idx + 1).trim()
                if (value.isNotEmpty()) {
                    fields[key] = value
                }
            }
        }

        val passNumber = (fields["pass"] ?: "").removePrefix("#").trim()
        val fullName = fields["name"] ?: if (isYatraPass) "Unknown Devotee" else "Scanned QR Code"
        val tourName = fields["tour"] ?: ""
        val phone = fields["phone"] ?: ""
        val emergencyPhone = fields["emerg"] ?: fields["emergency"] ?: phone
        val leaderName = fields["leader"] ?: ""
        val seatInfo = fields["seat"] ?: ""
        val travelClass = fields["class"] ?: ""
        val trainInfo = fields["train"] ?: ""
        val pnr = fields["pnr"] ?: ""
        val boardingStation = fields["boarding"] ?: ""
        val bloodGroup = fields["blood"] ?: ""
        val status = fields["status"] ?: ""

        return YatraPassData(
            id = "${scannedAtMillis}_${passNumber.ifEmpty { trimmed.hashCode().toString() }}",
            isYatraPass = isYatraPass,
            passNumber = passNumber,
            fullName = fullName,
            tourName = tourName,
            phone = phone,
            emergencyPhone = emergencyPhone,
            leaderName = leaderName,
            seatInfo = seatInfo,
            travelClass = travelClass,
            trainInfo = trainInfo,
            pnr = pnr,
            boardingStation = boardingStation,
            bloodGroup = bloodGroup,
            status = status,
            rawText = trimmed,
            scannedAtMillis = scannedAtMillis
        )
    }

    private fun parseDecryptedJson(
        jsonStr: String,
        rawText: String,
        scannedAtMillis: Long
    ): YatraPassData {
        return try {
            val obj = JSONObject(jsonStr)
            val passNumber = obj.optString("p").removePrefix("#").trim()
            val fullName = obj.optString("n").ifEmpty { "Unknown Devotee" }
            val tourName = obj.optString("t")
            val phone = obj.optString("ph")
            val emergencyPhone = obj.optString("em").ifEmpty { phone }
            val leaderName = obj.optString("l")
            val seatInfo = obj.optString("s")
            val travelClass = obj.optString("c")
            val trainInfo = obj.optString("tr")
            val pnr = obj.optString("pnr")
            val boardingStation = obj.optString("b")
            val bloodGroup = obj.optString("bg")
            val status = obj.optString("st")

            YatraPassData(
                id = "${scannedAtMillis}_${passNumber.ifEmpty { rawText.hashCode().toString() }}",
                isYatraPass = passNumber.isNotEmpty(),
                passNumber = passNumber,
                fullName = fullName,
                tourName = tourName,
                phone = phone,
                emergencyPhone = emergencyPhone,
                leaderName = leaderName,
                seatInfo = seatInfo,
                travelClass = travelClass,
                trainInfo = trainInfo,
                pnr = pnr,
                boardingStation = boardingStation,
                bloodGroup = bloodGroup,
                status = status,
                rawText = rawText,
                scannedAtMillis = scannedAtMillis
            )
        } catch (_: Exception) {
            YatraPassData(
                id = "${scannedAtMillis}_invalid",
                isYatraPass = false,
                passNumber = "",
                fullName = "Invalid QR Code",
                tourName = "",
                phone = "",
                emergencyPhone = "",
                leaderName = "",
                seatInfo = "",
                travelClass = "",
                trainInfo = "",
                pnr = "",
                boardingStation = "",
                bloodGroup = "",
                status = "",
                rawText = rawText,
                scannedAtMillis = scannedAtMillis
            )
        }
    }

    private fun decryptIdy1Payload(token: String): String? {
        return try {
            val b64 = token.removePrefix(QR_PREFIX)
            val combined = Base64.decode(b64, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
            if (combined.size < 9) return null

            val nonce = combined.copyOfRange(0, 4)
            val cipher = combined.copyOfRange(4, combined.size - 4)
            val tag = combined.copyOfRange(combined.size - 4, combined.size)

            val nonceHex = nonce.joinToString("") { "%02x".format(it) }
            val cipherHex = cipher.joinToString("") { "%02x".format(it) }
            val expectedTag = sha256("$QR_SECRET:$nonceHex:TAG:$cipherHex").copyOfRange(0, 4)
            if (!tag.contentEquals(expectedTag)) return null

            val plain = ByteArray(cipher.size)
            var offset = 0
            while (offset < cipher.size) {
                val blockIdx = offset / 32
                val keystream = sha256("$QR_SECRET:$nonceHex:$blockIdx")
                val len = minOf(32, cipher.size - offset)
                for (i in 0 until len) {
                    plain[offset + i] = (cipher[offset + i].toInt() xor keystream[i].toInt()).toByte()
                }
                offset += 32
            }
            String(plain, Charsets.UTF_8)
        } catch (_: Exception) {
            null
        }
    }

    private fun sha256(text: String): ByteArray {
        return MessageDigest.getInstance("SHA-256").digest(text.toByteArray(Charsets.UTF_8))
    }
}
