package com.iskcondurgapur.yatrapilgrim.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.util.Base64
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest

data class PilgrimPass(
    val id: String,
    val registrationNumber: String,
    val fullName: String,
    val tourName: String,
    val phoneNumber: String,
    val whatsappNumber: String,
    val gender: String,
    val age: Int?,
    val dateOfBirth: String,
    val leaderName: String,
    val vehicleName: String,
    val seatNumber: String,
    val seatType: String,
    val pnrNumber: String,
    val boardingStation: String,
    val roomNumber: String,
    val agreedFee: Double,
    val paidAmount: Double,
    val dueAmount: Double,
    val status: String,
    val photoUrl: String,
    val notes: String
)

data class TourDetails(
    val id: String,
    val name: String,
    val destination: String,
    val startDate: String,
    val endDate: String,
    val trainNumber: String,
    val trainName: String,
    val boardingStation: String,
    val notes: String
)

sealed interface PilgrimLookupResult {
    data class Success(val passes: List<PilgrimPass>, val tours: List<TourDetails>, val fromCache: Boolean = false) : PilgrimLookupResult
    data class NotFound(val message: String) : PilgrimLookupResult
    data class Error(val message: String) : PilgrimLookupResult
}

class PilgrimRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getSavedMobile(): String? = prefs.getString(KEY_MOBILE, null)

    fun getSavedBirthYear(): String? = prefs.getString(KEY_BIRTH_YEAR, null)

    fun loadCachedPasses(): List<PilgrimPass> {
        val raw = prefs.getString(KEY_CACHED_PASSES, null) ?: return emptyList()
        return parsePassesJson(raw)
    }

    fun loadCachedTours(): List<TourDetails> {
        val raw = prefs.getString(KEY_CACHED_TOURS, null) ?: return emptyList()
        return parseToursJson(raw)
    }

    fun logout() {
        prefs.edit().clear().apply()
    }

    suspend fun lookupByMobileAndBirthYear(
        mobileInput: String,
        birthYearInput: String
    ): PilgrimLookupResult = withContext(Dispatchers.IO) {
        val digits = mobileInput.filter { it.isDigit() }
        if (digits.length < 10) {
            return@withContext PilgrimLookupResult.Error("দয়া করে সঠিক ১০ সংখ্যার মোবাইল নম্বর দিন।")
        }
        val yearDigits = birthYearInput.filter { it.isDigit() }
        val birthYear = yearDigits.toIntOrNull()
        if (yearDigits.length != 4 || birthYear == null || birthYear < 1900 || birthYear > 2026) {
            return@withContext PilgrimLookupResult.Error("দয়া করে ৪ সংখ্যার সঠিক জন্ম সাল দিন (যেমন: 1985)।")
        }
        val last10 = digits.takeLast(10)

        return@withContext try {
            val encoded = URLEncoder.encode("*$last10*", "UTF-8")
            val regJson = httpGet(
                "$SUPABASE_URL/rest/v1/tour_registrations?select=*&or=(phone_number.ilike.$encoded,whatsapp_number.ilike.$encoded)&order=created_at.desc"
            )
            val mobileMatches = parsePassesJson(regJson).filter { pass ->
                val pDigits = pass.phoneNumber.filter { it.isDigit() }.takeLast(10)
                val wDigits = pass.whatsappNumber.filter { it.isDigit() }.takeLast(10)
                pDigits == last10 || wDigits == last10
            }

            if (mobileMatches.isEmpty()) {
                return@withContext PilgrimLookupResult.NotFound(
                    "এই মোবাইল নম্বরে ($last10) কোনো রেজিস্ট্রেশন পাওয়া যায়নি।"
                )
            }

            val passes = mobileMatches.filter { matchesBirthYear(it, birthYear) }
            if (passes.isEmpty()) {
                return@withContext PilgrimLookupResult.NotFound(
                    "মোবাইল নম্বর বা জন্ম সাল ($birthYear) সঠিক নয়। দয়া করে আবার চেষ্টা করুন।"
                )
            }

            val tourJson = httpGet("$SUPABASE_URL/rest/v1/tour_tours?select=*&order=created_at.desc")
            val tours = parseToursJson(tourJson)

            prefs.edit()
                .putString(KEY_MOBILE, last10)
                .putString(KEY_BIRTH_YEAR, yearDigits)
                .putString(KEY_CACHED_PASSES, regJson)
                .putString(KEY_CACHED_TOURS, tourJson)
                .apply()

            PilgrimLookupResult.Success(passes = passes, tours = tours, fromCache = false)
        } catch (e: Exception) {
            val cached = loadCachedPasses().filter { matchesBirthYear(it, birthYear) }
            if (cached.isNotEmpty() && getSavedMobile() == last10 && getSavedBirthYear() == yearDigits) {
                PilgrimLookupResult.Success(passes = cached, tours = loadCachedTours(), fromCache = true)
            } else {
                PilgrimLookupResult.Error(e.localizedMessage ?: "ইন্টারনেট সংযোগ পরীক্ষা করুন।")
            }
        }
    }

    private fun matchesBirthYear(pass: PilgrimPass, inputYear: Int): Boolean {
        val dobYearMatch = Regex("(19|20)\\d{2}").find(pass.dateOfBirth)?.value?.toIntOrNull()
        if (dobYearMatch != null) {
            return dobYearMatch == inputYear
        }
        val age = pass.age
        if (age != null && age in 0..125) {
            val currentYear = java.util.Calendar.getInstance().get(java.util.Calendar.YEAR)
            val approxYear = currentYear - age
            return kotlin.math.abs(approxYear - inputYear) <= 1
        }
        return false
    }

    private fun parsePassesJson(raw: String): List<PilgrimPass> {
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<PilgrimPass>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val notesStr = obj.optString("notes").takeUnless { it == "null" } ?: ""
                val extractTag = { tag: String ->
                    Regex("\\[$tag:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val cleanNotes = notesStr
                    .replace(Regex("\\[[^\\]]+:\\s*[^\\]]+\\]"), "")
                    .replace(Regex("Seat Type:\\s*[^|,\\n\\]]+", RegexOption.IGNORE_CASE), "")
                    .replace(Regex("Leader(?:'s)?(?:\\s*Name)?:\\s*[^|,\\n\\]]+", RegexOption.IGNORE_CASE), "")
                    .replace(Regex("^[\\s|]+|[\\s|]+$"), "")
                    .trim()

                val leader = obj.optString("leader_name").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("Leader") }
                    .ifEmpty {
                        Regex("Leader(?:'s)?(?:\\s*Name)?:\\s*([^|,\\n\\]]+)", RegexOption.IGNORE_CASE)
                            .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                    }
                val seatType = obj.optString("seat_type").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("SeatType") }
                val pnr = obj.optString("pnr_number").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("PNR") }
                val boarding = obj.optString("boarding_station").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("Station") }
                val room = obj.optString("room_number").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("Room") }
                val photo = obj.optString("photo_url").takeUnless { it == "null" }.orEmpty()
                    .ifEmpty { extractTag("Photo") }

                list.add(
                    PilgrimPass(
                        id = obj.optString("id"),
                        registrationNumber = obj.optString("registration_number"),
                        fullName = obj.optString("full_name"),
                        tourName = obj.optString("tour_name"),
                        phoneNumber = obj.optString("phone_number"),
                        whatsappNumber = obj.optString("whatsapp_number").takeUnless { it == "null" } ?: "",
                        gender = obj.optString("gender").takeUnless { it == "null" } ?: "",
                        age = if (obj.isNull("age")) null else obj.optInt("age"),
                        dateOfBirth = obj.optString("date_of_birth").takeUnless { it == "null" } ?: "",
                        leaderName = leader,
                        vehicleName = obj.optString("vehicle_name").takeUnless { it == "null" } ?: "",
                        seatNumber = obj.optString("seat_number").takeUnless { it == "null" } ?: "",
                        seatType = seatType,
                        pnrNumber = pnr,
                        boardingStation = boarding,
                        roomNumber = room,
                        agreedFee = obj.optDouble("agreed_fee", 0.0),
                        paidAmount = obj.optDouble("paid_amount", 0.0),
                        dueAmount = obj.optDouble("due_amount", 0.0),
                        status = obj.optString("status", "unpaid"),
                        photoUrl = photo,
                        notes = cleanNotes
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun parseToursJson(raw: String): List<TourDetails> {
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<TourDetails>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val notesStr = obj.optString("notes").takeUnless { it == "null" } ?: ""
                val extractTag = { tag: String ->
                    Regex("\\[$tag:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val cleanNotes = notesStr.replace(Regex("\\[[^\\]]+:\\s*[^\\]]+\\]"), "").trim()
                list.add(
                    TourDetails(
                        id = obj.optString("id"),
                        name = obj.optString("name"),
                        destination = obj.optString("destination").takeUnless { it == "null" } ?: "",
                        startDate = obj.optString("start_date").takeUnless { it == "null" } ?: "",
                        endDate = obj.optString("end_date").takeUnless { it == "null" } ?: "",
                        trainNumber = extractTag("TrainNo"),
                        trainName = extractTag("TrainName"),
                        boardingStation = extractTag("Boarding"),
                        notes = cleanNotes
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun httpGet(urlStr: String): String {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 10000
            readTimeout = 10000
            setRequestProperty("apikey", SUPABASE_ANON_KEY)
            setRequestProperty("Authorization", "Bearer $SUPABASE_ANON_KEY")
            setRequestProperty("Accept", "application/json")
        }
        return try {
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = BufferedReader(InputStreamReader(stream)).use { it.readText() }
            if (code !in 200..299) throw IllegalStateException("HTTP $code")
            body
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        private const val SUPABASE_URL = "https://mjwmheedvdabxhsihixc.supabase.co"
        private const val SUPABASE_ANON_KEY =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qd21oZWVkdmRhYnhoc2loaXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzNDUxNjEsImV4cCI6MjEwODkyMTE2MX0.BbCnFJy2aIVOFo9i7Yb_KW8_9H4OY5BJgq8KZ4qaeRg"

        private const val PREFS_NAME = "pilgrim_user_prefs"
        private const val KEY_MOBILE = "saved_mobile"
        private const val KEY_BIRTH_YEAR = "saved_birth_year"
        private const val KEY_CACHED_PASSES = "cached_passes"
        private const val KEY_CACHED_TOURS = "cached_tours"

        val HELPLINE_NUMBERS = listOf(
            "Yatra Helpline 1" to "+919563786224",
            "Yatra Helpline 2" to "+919434551909"
        )

        fun decodePhotoBitmap(photoUrl: String): Bitmap? {
            val trimmed = photoUrl.trim()
            if (trimmed.isEmpty()) return null
            return try {
                val b64 = if (trimmed.contains(",")) trimmed.substringAfter(",") else trimmed
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            } catch (_: Exception) {
                null
            }
        }

        fun buildEncryptedQrPayload(pass: PilgrimPass, tour: TourDetails?): String {
            val compact = JSONObject().apply {
                put("p", pass.registrationNumber)
                put("n", pass.fullName)
                put("t", pass.tourName)
                put("ph", pass.phoneNumber)
                put("em", "+919563786224 / +919434551909")
                put("st", pass.status.ifBlank { "unpaid" }.uppercase())
                if (pass.vehicleName.isNotBlank() || pass.seatNumber.isNotBlank()) {
                    val coach = pass.vehicleName.ifBlank { "Unassigned" }
                    put("s", if (pass.seatNumber.isNotBlank()) "$coach - ${pass.seatNumber}" else coach)
                }
                if (pass.seatType.isNotBlank() && pass.seatType != "None") put("c", pass.seatType)
                if (tour != null && (tour.trainNumber.isNotBlank() || tour.trainName.isNotBlank())) {
                    put("tr", listOf(tour.trainNumber, tour.trainName).filter { it.isNotBlank() }.joinToString(" "))
                }
                if (pass.pnrNumber.isNotBlank()) put("pnr", pass.pnrNumber)
                if (pass.boardingStation.isNotBlank()) put("b", pass.boardingStation)
                if (pass.leaderName.isNotBlank()) put("l", pass.leaderName)
            }
            val plainBytes = compact.toString().toByteArray(Charsets.UTF_8)
            val md = MessageDigest.getInstance("SHA-256")
            val nonce = md.digest("${pass.id}:${pass.registrationNumber}".toByteArray(Charsets.UTF_8)).copyOfRange(0, 4)
            val nonceHex = nonce.joinToString("") { "%02x".format(it) }
            val secret = "ISKCON-DGP-YATRA-2026-PASS-KEY"

            val cipher = ByteArray(plainBytes.size)
            var offset = 0
            while (offset < plainBytes.size) {
                val blockIdx = offset / 32
                val keystream = md.digest("$secret:$nonceHex:$blockIdx".toByteArray(Charsets.UTF_8))
                val len = minOf(32, plainBytes.size - offset)
                for (i in 0 until len) {
                    cipher[offset + i] = (plainBytes[offset + i].toInt() xor keystream[i].toInt()).toByte()
                }
                offset += 32
            }
            val cipherHex = cipher.joinToString("") { "%02x".format(it) }
            val tag = md.digest("$secret:$nonceHex:TAG:$cipherHex".toByteArray(Charsets.UTF_8)).copyOfRange(0, 4)
            val combined = ByteArray(4 + cipher.size + 4)
            System.arraycopy(nonce, 0, combined, 0, 4)
            System.arraycopy(cipher, 0, combined, 4, cipher.size)
            System.arraycopy(tag, 0, combined, 4 + cipher.size, 4)
            val b64 = Base64.encodeToString(combined, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
            return "IDY1.$b64"
        }

        fun generateQrBitmap(pass: PilgrimPass, tour: TourDetails?, sizePx: Int = 512): Bitmap? {
            return try {
                val payload = buildEncryptedQrPayload(pass, tour)
                val hints = mapOf(EncodeHintType.MARGIN to 1)
                val matrix = QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, sizePx, sizePx, hints)
                val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.RGB_565)
                for (x in 0 until sizePx) {
                    for (y in 0 until sizePx) {
                        bmp.setPixel(x, y, if (matrix[x, y]) Color.parseColor("#0F172A") else Color.WHITE)
                    }
                }
                bmp
            } catch (_: Exception) {
                null
            }
        }
    }
}
