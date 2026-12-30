package com.iskcondurgapur.yatrascanner.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class RegisteredPass(
    val id: String,
    val registrationNumber: String,
    val fullName: String,
    val tourName: String,
    val phoneNumber: String,
    val leaderName: String = "",
    val seatNumber: String = "",
    val vehicleName: String = "",
    val status: String = "unpaid",
    val agreedFee: Double = 0.0,
    val paidAmount: Double = 0.0,
    val dueAmount: Double = 0.0,
    val gender: String = "",
    val seatType: String = "",
    val roomNumber: String = "",
    val photoUrl: String = "",
    val aadhaarUrl: String = ""
)

data class TourInfo(
    val id: String,
    val name: String,
    val code: String,
    val defaultFee: Double,
    val status: String
)

data class NewRegistrationInput(
    val fullName: String,
    val phoneNumber: String,
    val whatsappNumber: String,
    val gender: String,
    val age: Int?,
    val address: String,
    val tourId: String,
    val tourName: String,
    val leaderName: String,
    val agreedFee: Double,
    val paidAmount: Double,
    val paymentMethod: String,
    val vehicleName: String,
    val seatNumber: String,
    val roomNumber: String = "",
    val notes: String,
    val photoBase64: String = "",
    val aadhaarBase64: String = ""
)

data class SyncResult(
    val registrations: List<RegisteredPass>,
    val tours: List<TourInfo>,
    val fromNetwork: Boolean,
    val errorMessage: String? = null
)

sealed interface CreateRegistrationResult {
    data class Success(val pass: RegisteredPass) : CreateRegistrationResult
    data class Error(val message: String) : CreateRegistrationResult
}

class SupabaseRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadCachedRegistrations(): List<RegisteredPass> {
        val raw = prefs.getString(KEY_REGISTRATIONS, null) ?: return emptyList()
        return parseRegistrationsJson(raw)
    }

    fun loadCachedTours(): List<TourInfo> {
        val raw = prefs.getString(KEY_TOURS, null) ?: return emptyList()
        return parseToursJson(raw)
    }

    fun lastSyncMillis(): Long = prefs.getLong(KEY_LAST_SYNC, 0L)

    suspend fun syncFromDatabase(): SyncResult = withContext(Dispatchers.IO) {
        try {
            val regJson = httpGet(
                "$SUPABASE_URL/rest/v1/tour_registrations?select=*&order=created_at.desc"
            )
            val tourJson = httpGet(
                "$SUPABASE_URL/rest/v1/tour_tours?select=*&order=created_at.desc"
            )

            val registrations = parseRegistrationsJson(regJson)
            val tours = parseToursJson(tourJson)

            prefs.edit()
                .putString(KEY_REGISTRATIONS, regJson)
                .putString(KEY_TOURS, tourJson)
                .putLong(KEY_LAST_SYNC, System.currentTimeMillis())
                .apply()

            SyncResult(
                registrations = registrations,
                tours = tours,
                fromNetwork = true
            )
        } catch (e: Exception) {
            SyncResult(
                registrations = loadCachedRegistrations(),
                tours = loadCachedTours(),
                fromNetwork = false,
                errorMessage = e.localizedMessage ?: "Network error"
            )
        }
    }

    /**
     * Verifies if a scanned passNumber exists in the database.
     * Fetches the latest record from Supabase when online so Room/Seat/Payment updates
     * appear immediately; falls back to local synced cache if offline.
     */
    suspend fun verifyPassInDatabase(passNumber: String): RegisteredPass? = withContext(Dispatchers.IO) {
        val normalized = normalizePassNumber(passNumber)
        if (normalized.isEmpty()) return@withContext null

        val liveMatch = try {
            val encoded = URLEncoder.encode(normalized, "UTF-8")
            val json = httpGet(
                "$SUPABASE_URL/rest/v1/tour_registrations?select=*&registration_number=ilike.$encoded&limit=1"
            )
            val found = parseRegistrationsJson(json).firstOrNull()
            if (found != null) {
                val updated = listOf(found) + loadCachedRegistrations().filterNot {
                    normalizePassNumber(it.registrationNumber) == normalized
                }
                saveRegistrationsToCache(updated)
            }
            found
        } catch (_: Exception) {
            null
        }
        if (liveMatch != null) return@withContext liveMatch

        return@withContext loadCachedRegistrations().firstOrNull {
            normalizePassNumber(it.registrationNumber) == normalized
        }
    }

    suspend fun createRegistration(input: NewRegistrationInput): CreateRegistrationResult =
        withContext(Dispatchers.IO) {
            try {
                // Fetch latest registration_numbers to avoid duplicate REG-xxxx
                val existingNumbers = try {
                    val raw = httpGet("$SUPABASE_URL/rest/v1/tour_registrations?select=registration_number")
                    val arr = JSONArray(raw)
                    (0 until arr.length()).mapNotNull { i ->
                        arr.optJSONObject(i)?.optString("registration_number")
                    }
                } catch (_: Exception) {
                    loadCachedRegistrations().map { it.registrationNumber }
                }

                val maxNum = existingNumbers.mapNotNull { regNum ->
                    regNum.removePrefix("REG-").removePrefix("#").toIntOrNull()
                }.maxOrNull() ?: (1000 + existingNumbers.size)

                val nextNumber = maxOf(maxNum + 1, 1000 + existingNumbers.size + 1)
                val regNumber = "REG-$nextNumber"
                val nowMillis = System.currentTimeMillis()
                val regId = "reg-$nowMillis"
                val todayIso = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(nowMillis))
                val updatedAtIso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
                    timeZone = java.util.TimeZone.getTimeZone("UTC")
                }.format(Date(nowMillis))

                val agreed = input.agreedFee.coerceAtLeast(0.0)
                val paid = input.paidAmount.coerceAtLeast(0.0)
                val due = (agreed - paid).coerceAtLeast(0.0)
                val status = when {
                    agreed > 0 && paid >= agreed -> "paid"
                    paid > 0 -> "partial"
                    else -> "unpaid"
                }

                val noteParts = mutableListOf<String>()
                if (input.notes.trim().isNotEmpty()) {
                    noteParts.add(input.notes.trim())
                }
                if (input.leaderName.trim().isNotEmpty()) {
                    noteParts.add("[Leader: ${input.leaderName.trim()}]")
                }
                if (input.photoBase64.isNotEmpty()) {
                    noteParts.add("[Photo: ${input.photoBase64}]")
                }
                if (input.aadhaarBase64.isNotEmpty()) {
                    noteParts.add("[Aadhaar: ${input.aadhaarBase64}]")
                }
                if (input.roomNumber.trim().isNotEmpty()) {
                    noteParts.add("[Room: ${input.roomNumber.trim().uppercase()}]")
                }
                val combinedNotes = noteParts.joinToString(" | ")

                val payload = JSONObject().apply {
                    put("id", regId)
                    put("registration_number", regNumber)
                    put("full_name", input.fullName.trim())
                    put("gender", input.gender.ifEmpty { JSONObject.NULL })
                    put("age", input.age ?: JSONObject.NULL)
                    put("phone_number", input.phoneNumber.trim())
                    put("whatsapp_number", input.whatsappNumber.trim().ifEmpty { JSONObject.NULL })
                    put("address", input.address.trim().ifEmpty { JSONObject.NULL })
                    put("tour_name", input.tourName.trim())
                    put("registration_date", todayIso)
                    put("agreed_fee", agreed)
                    put("paid_amount", paid)
                    put("due_amount", due)
                    put("refund_amount", 0)
                    put("refund_status", "not_refunded")
                    put("payment_method", input.paymentMethod.ifEmpty { "Cash" })
                    put("seat_number", input.seatNumber.trim().ifEmpty { JSONObject.NULL })
                    put("vehicle_name", input.vehicleName.trim().ifEmpty { JSONObject.NULL })
                    put("notes", combinedNotes.ifEmpty { JSONObject.NULL })
                    put("status", status)
                    put("updated_at", updatedAtIso)
                }

                val responseBody = httpPost(
                    "$SUPABASE_URL/rest/v1/tour_registrations",
                    payload.toString()
                )

                // Record initial payment transaction if paid > 0
                if (paid > 0) {
                    val txPayload = JSONObject().apply {
                        put("id", "tx-${nowMillis + 1}")
                        put("type", "income")
                        put("tour_id", input.tourId.ifEmpty { "unknown" })
                        put("tour_name", input.tourName.trim())
                        put("party_name", input.fullName.trim())
                        put("category", "Tour Registration")
                        put("amount", paid)
                        put("date", todayIso)
                        put("payment_method", input.paymentMethod.ifEmpty { "Cash" })
                        put("notes", "Registration #$regNumber initial installment (Mobile App)")
                        put("status", "completed")
                        put("updated_at", updatedAtIso)
                    }
                    try {
                        httpPost("$SUPABASE_URL/rest/v1/tour_transactions", txPayload.toString())
                    } catch (_: Exception) {
                        // Registration already succeeded; don't fail overall UX if transaction log fails
                    }
                }

                val created = parseRegistrationsJson(responseBody).firstOrNull() ?: RegisteredPass(
                    id = regId,
                    registrationNumber = regNumber,
                    fullName = input.fullName.trim(),
                    tourName = input.tourName.trim(),
                    phoneNumber = input.phoneNumber.trim(),
                    leaderName = input.leaderName.trim(),
                    seatNumber = input.seatNumber.trim(),
                    vehicleName = input.vehicleName.trim(),
                    status = status,
                    agreedFee = agreed,
                    paidAmount = paid,
                    dueAmount = due,
                    gender = input.gender,
                    roomNumber = input.roomNumber.trim().uppercase(),
                    photoUrl = input.photoBase64,
                    aadhaarUrl = input.aadhaarBase64
                )

                val updatedCache = listOf(created) + loadCachedRegistrations().filterNot { it.id == created.id }
                saveRegistrationsToCache(updatedCache)

                CreateRegistrationResult.Success(created)
            } catch (e: Exception) {
                CreateRegistrationResult.Error(e.localizedMessage ?: "Failed to save registration")
            }
        }

    private fun saveRegistrationsToCache(list: List<RegisteredPass>) {
        val arr = JSONArray()
        for (item in list) {
            arr.put(JSONObject().apply {
                put("id", item.id)
                put("registration_number", item.registrationNumber)
                put("full_name", item.fullName)
                put("tour_name", item.tourName)
                put("phone_number", item.phoneNumber)
                put("leader_name", item.leaderName)
                put("seat_number", item.seatNumber)
                put("vehicle_name", item.vehicleName)
                put("status", item.status)
                put("agreed_fee", item.agreedFee)
                put("paid_amount", item.paidAmount)
                put("due_amount", item.dueAmount)
                put("gender", item.gender)
                put("seat_type", item.seatType)
                put("room_number", item.roomNumber)
                put("photo_url", item.photoUrl)
                put("aadhaar_url", item.aadhaarUrl)
            })
        }
        prefs.edit().putString(KEY_REGISTRATIONS, arr.toString()).apply()
    }

    private fun parseRegistrationsJson(raw: String): List<RegisteredPass> {
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<RegisteredPass>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val notesStr = obj.optString("notes").takeUnless { it == "null" } ?: ""
                val directLeader = obj.optString("leader_name").takeUnless { it == "null" } ?: ""
                val extractedLeader = if (directLeader.isNotEmpty()) {
                    directLeader
                } else {
                    Regex("\\[Leader:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val directPhoto = obj.optString("photo_url").takeUnless { it == "null" } ?: ""
                val extractedPhoto = if (directPhoto.isNotEmpty()) {
                    directPhoto
                } else {
                    Regex("\\[Photo:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val directAadhaar = obj.optString("aadhaar_url").takeUnless { it == "null" } ?: ""
                val extractedAadhaar = if (directAadhaar.isNotEmpty()) {
                    directAadhaar
                } else {
                    Regex("\\[Aadhaar:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val directRoom = obj.optString("room_number").takeUnless { it == "null" } ?: ""
                val extractedRoom = if (directRoom.isNotEmpty()) {
                    directRoom
                } else {
                    Regex("\\[Room:\\s*([^\\]]+)\\]", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                val directSeatType = obj.optString("seat_type").takeUnless { it == "null" } ?: ""
                val extractedSeatType = if (directSeatType.isNotEmpty() && directSeatType != "None") {
                    directSeatType
                } else {
                    Regex("(?:Seat Type:|\\[SeatType:)\\s*([^|,\\n\\]]+)", RegexOption.IGNORE_CASE)
                        .find(notesStr)?.groupValues?.getOrNull(1)?.trim() ?: ""
                }
                list.add(
                    RegisteredPass(
                        id = obj.optString("id"),
                        registrationNumber = obj.optString("registration_number"),
                        fullName = obj.optString("full_name"),
                        tourName = obj.optString("tour_name"),
                        phoneNumber = obj.optString("phone_number"),
                        leaderName = extractedLeader,
                        seatNumber = obj.optString("seat_number").takeUnless { it == "null" } ?: "",
                        vehicleName = obj.optString("vehicle_name").takeUnless { it == "null" } ?: "",
                        status = obj.optString("status", "unpaid"),
                        agreedFee = obj.optDouble("agreed_fee", 0.0),
                        paidAmount = obj.optDouble("paid_amount", 0.0),
                        dueAmount = obj.optDouble("due_amount", 0.0),
                        gender = obj.optString("gender").takeUnless { it == "null" } ?: "",
                        seatType = extractedSeatType,
                        roomNumber = extractedRoom,
                        photoUrl = extractedPhoto,
                        aadhaarUrl = extractedAadhaar
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun parseToursJson(raw: String): List<TourInfo> {
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<TourInfo>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                list.add(
                    TourInfo(
                        id = obj.optString("id"),
                        name = obj.optString("name"),
                        code = obj.optString("code"),
                        defaultFee = obj.optDouble("default_fee", 0.0),
                        status = obj.optString("status", "planning")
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
            if (code !in 200..299) {
                throw IllegalStateException("HTTP $code: $body")
            }
            body
        } finally {
            conn.disconnect()
        }
    }

    suspend fun updatePilgrimDetails(
        passId: String,
        registrationNumber: String,
        fullName: String,
        phoneNumber: String,
        gender: String,
        seatNumber: String,
        roomNumber: String,
        agreedFee: Double,
        paidAmount: Double
    ): Result<RegisteredPass> = withContext(Dispatchers.IO) {
        try {
            val cleanName = fullName.trim()
            if (cleanName.isEmpty()) {
                return@withContext Result.failure(IllegalStateException("Name cannot be empty."))
            }
            val cleanPhone = phoneNumber.trim()
            if (cleanPhone.isEmpty()) {
                return@withContext Result.failure(IllegalStateException("Contact No cannot be empty."))
            }
            val cleanSeat = seatNumber.trim().uppercase(Locale.US)
            val cleanRoom = roomNumber.trim().uppercase(Locale.US)
            val cleanAgreed = agreedFee.coerceAtLeast(0.0)
            val cleanPaid = paidAmount.coerceAtLeast(0.0)
            val cleanDue = (cleanAgreed - cleanPaid).coerceAtLeast(0.0)
            val cleanStatus = when {
                cleanAgreed > 0 && cleanPaid >= cleanAgreed -> "paid"
                cleanPaid > 0 -> "partial"
                else -> "unpaid"
            }

            val nowMillis = System.currentTimeMillis()
            val updatedAtIso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
                timeZone = java.util.TimeZone.getTimeZone("UTC")
            }.format(Date(nowMillis))

            val filterQuery = if (passId.isNotBlank()) {
                "id=eq.${java.net.URLEncoder.encode(passId, "UTF-8")}"
            } else {
                "registration_number=eq.${java.net.URLEncoder.encode(registrationNumber.trim(), "UTF-8")}"
            }

            // Read existing notes so we preserve Photo, Aadhaar, Leader, etc. while updating [Room: ...]
            val existingRaw = httpGet("$SUPABASE_URL/rest/v1/tour_registrations?$filterQuery&select=id,notes")
            val existingArr = JSONArray(existingRaw)
            val existingObj = existingArr.optJSONObject(0)
                ?: return@withContext Result.failure(IllegalStateException("Pilgrim record not found in database."))
            val resolvedId = existingObj.optString("id", passId)
            val existingNotes = existingObj.optString("notes").takeUnless { it == "null" } ?: ""

            val strippedNotes = existingNotes
                .replace(Regex("(?:^|\\s*\\|\\s*)\\[Room:\\s*[^\\]]+\\]", RegexOption.IGNORE_CASE), "")
                .replace(Regex("^\\s*\\|\\s*|\\s*\\|\\s*$"), "")
                .trim()

            val updatedNotes = buildList {
                if (strippedNotes.isNotEmpty()) add(strippedNotes)
                if (cleanRoom.isNotEmpty()) add("[Room: $cleanRoom]")
            }.joinToString(" | ")

            val patchPayload = JSONObject().apply {
                put("full_name", cleanName)
                put("phone_number", cleanPhone)
                put("gender", gender.trim().ifEmpty { JSONObject.NULL })
                put("agreed_fee", cleanAgreed)
                put("paid_amount", cleanPaid)
                put("due_amount", cleanDue)
                put("status", cleanStatus)
                put("seat_number", cleanSeat.ifEmpty { JSONObject.NULL })
                put("notes", updatedNotes.ifEmpty { JSONObject.NULL })
                put("updated_at", updatedAtIso)
            }

            val patchFilter = "id=eq.${java.net.URLEncoder.encode(resolvedId, "UTF-8")}"
            val responseBody = httpPatch(
                "$SUPABASE_URL/rest/v1/tour_registrations?$patchFilter",
                patchPayload.toString()
            )
            val updated = parseRegistrationsJson(responseBody).firstOrNull()
                ?: return@withContext Result.failure(IllegalStateException("Empty response from database."))

            // Update local cache
            val cached = loadCachedRegistrations().toMutableList()
            val idx = cached.indexOfFirst {
                it.id == updated.id ||
                    normalizePassNumber(it.registrationNumber) == normalizePassNumber(updated.registrationNumber)
            }
            if (idx >= 0) {
                cached[idx] = updated
                saveRegistrationsToCache(cached)
            }

            Result.success(updated)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun httpPost(urlStr: String, jsonBody: String): String =
        executeJsonWrite("POST", urlStr, jsonBody)

    private fun httpPatch(urlStr: String, jsonBody: String): String =
        executeJsonWrite("PATCH", urlStr, jsonBody)

    private fun executeJsonWrite(method: String, urlStr: String, jsonBody: String): String {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            doOutput = true
            connectTimeout = 12000
            readTimeout = 12000
            setRequestProperty("apikey", SUPABASE_ANON_KEY)
            setRequestProperty("Authorization", "Bearer $SUPABASE_ANON_KEY")
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Prefer", "return=representation")
        }
        return try {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                writer.write(jsonBody)
                writer.flush()
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = BufferedReader(InputStreamReader(stream)).use { it.readText() }
            if (code !in 200..299) {
                throw IllegalStateException("HTTP $code: $body")
            }
            body
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        private const val SUPABASE_URL = "https://mjwmheedvdabxhsihixc.supabase.co"
        private const val SUPABASE_ANON_KEY =
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qd21oZWVkdmRhYnhoc2loaXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzNDUxNjEsImV4cCI6MjEwODkyMTE2MX0.BbCnFJy2aIVOFo9i7Yb_KW8_9H4OY5BJgq8KZ4qaeRg"

        private const val PREFS_NAME = "yatra_supabase_cache"
        private const val KEY_REGISTRATIONS = "cached_registrations"
        private const val KEY_TOURS = "cached_tours"
        private const val KEY_LAST_SYNC = "last_sync_millis"

        fun normalizePassNumber(raw: String): String {
            return raw.trim().removePrefix("#").uppercase(Locale.US)
        }
    }
}
