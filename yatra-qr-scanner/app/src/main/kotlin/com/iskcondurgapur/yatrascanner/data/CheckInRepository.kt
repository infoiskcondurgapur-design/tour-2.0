package com.iskcondurgapur.yatrascanner.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class CheckInSession(val label: String, val actionTitle: String) {
    CHECK_IN("Check-In", "Yatra / Gate Check-In"),
    CHECK_OUT("Check-Out", "Yatra / Gate Check-Out"),
    BREAKFAST("Breakfast", "Breakfast Prasadam"),
    LUNCH("Lunch", "Lunch Prasadam"),
    DINNER("Dinner", "Dinner Prasadam"),
    CLASS("Class", "Class Attendance");

    companion object {
        fun fromName(name: String): CheckInSession {
            return entries.firstOrNull { it.name.equals(name, ignoreCase = true) } ?: CHECK_IN
        }
    }
}

data class CheckInRecord(
    val id: String,
    val dateKey: String,
    val session: CheckInSession,
    val passKey: String,
    val passNumber: String,
    val fullName: String,
    val tourName: String,
    val leaderName: String,
    val emergencyPhone: String,
    val phone: String,
    val rawText: String,
    val timestampMillis: Long
)

data class ScanCheckInOutcome(
    val record: CheckInRecord,
    val passData: YatraPassData,
    val alreadyTaken: Boolean,
    val previousTimeMillis: Long?,
    val todayStatuses: Map<CheckInSession, Long?>,
    val isPendingPreview: Boolean = false
)

class CheckInRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun todayDateKey(): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    }

    fun loadAllRecords(): List<CheckInRecord> {
        val raw = prefs.getString(KEY_CHECKINS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<CheckInRecord>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                list.add(
                    CheckInRecord(
                        id = obj.optString("id"),
                        dateKey = obj.optString("dateKey"),
                        session = CheckInSession.fromName(obj.optString("session")),
                        passKey = obj.optString("passKey"),
                        passNumber = obj.optString("passNumber"),
                        fullName = obj.optString("fullName"),
                        tourName = obj.optString("tourName"),
                        leaderName = obj.optString("leaderName"),
                        emergencyPhone = obj.optString("emergencyPhone"),
                        phone = obj.optString("phone"),
                        rawText = obj.optString("rawText"),
                        timestampMillis = obj.optLong("timestampMillis", 0L)
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun processScan(
        passData: YatraPassData,
        session: CheckInSession,
        dateKey: String = todayDateKey()
    ): ScanCheckInOutcome {
        val all = loadAllRecords().toMutableList()
        val passKey = buildPassKey(passData)

        val existing = all.firstOrNull {
            it.dateKey == dateKey && it.session == session && it.passKey == passKey
        }

        val finalRecord: CheckInRecord
        val alreadyTaken: Boolean
        val previousTimeMillis: Long?

        if (existing != null) {
            finalRecord = existing
            alreadyTaken = true
            previousTimeMillis = existing.timestampMillis
        } else {
            val now = passData.scannedAtMillis
            finalRecord = CheckInRecord(
                id = "${dateKey}_${session.name}_${passKey}_$now",
                dateKey = dateKey,
                session = session,
                passKey = passKey,
                passNumber = passData.passNumber,
                fullName = passData.fullName,
                tourName = passData.tourName,
                leaderName = passData.leaderName,
                emergencyPhone = passData.emergencyPhone,
                phone = passData.phone,
                rawText = passData.rawText,
                timestampMillis = now
            )
            all.add(0, finalRecord)
            val trimmed = if (all.size > MAX_RECORDS) all.subList(0, MAX_RECORDS) else all
            persist(trimmed)
            alreadyTaken = false
            previousTimeMillis = null
        }

        val todayStatuses = getTodayStatusesForPass(all, passKey, dateKey)
        return ScanCheckInOutcome(
            record = finalRecord,
            passData = passData,
            alreadyTaken = alreadyTaken,
            previousTimeMillis = previousTimeMillis,
            todayStatuses = todayStatuses
        )
    }

    fun undoRecord(recordId: String): List<CheckInRecord> {
        val remaining = loadAllRecords().filterNot { it.id == recordId }
        persist(remaining)
        return remaining
    }

    fun getTodayStatusesForPass(
        records: List<CheckInRecord>,
        passKey: String,
        dateKey: String = todayDateKey()
    ): Map<CheckInSession, Long?> {
        val map = mutableMapOf<CheckInSession, Long?>()
        for (s in CheckInSession.entries) {
            map[s] = records.firstOrNull {
                it.dateKey == dateKey && it.session == s && it.passKey == passKey
            }?.timestampMillis
        }
        return map
    }

    fun clearAll(): List<CheckInRecord> {
        prefs.edit().remove(KEY_CHECKINS).apply()
        return emptyList()
    }

    fun buildPassKey(passData: YatraPassData): String {
        return if (passData.passNumber.isNotBlank()) {
            "PASS_${passData.passNumber.trim().uppercase()}"
        } else {
            "RAW_${passData.rawText.hashCode()}"
        }
    }

    private fun persist(items: List<CheckInRecord>) {
        val arr = JSONArray()
        for (item in items) {
            val obj = JSONObject().apply {
                put("id", item.id)
                put("dateKey", item.dateKey)
                put("session", item.session.name)
                put("passKey", item.passKey)
                put("passNumber", item.passNumber)
                put("fullName", item.fullName)
                put("tourName", item.tourName)
                put("leaderName", item.leaderName)
                put("emergencyPhone", item.emergencyPhone)
                put("phone", item.phone)
                put("rawText", item.rawText)
                put("timestampMillis", item.timestampMillis)
            }
            arr.put(obj)
        }
        prefs.edit().putString(KEY_CHECKINS, arr.toString()).apply()
    }

    companion object {
        private const val PREFS_NAME = "yatra_qr_checkins_prefs"
        private const val KEY_CHECKINS = "checkins_v1"
        private const val MAX_RECORDS = 2000
    }
}
