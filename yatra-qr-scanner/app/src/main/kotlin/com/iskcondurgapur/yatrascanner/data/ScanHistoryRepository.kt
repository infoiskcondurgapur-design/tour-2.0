package com.iskcondurgapur.yatrascanner.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class ScanHistoryRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadHistory(): List<YatraPassData> {
        val raw = prefs.getString(KEY_HISTORY, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = ArrayList<YatraPassData>(arr.length())
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                list.add(
                    YatraPassData(
                        id = obj.optString("id"),
                        isYatraPass = obj.optBoolean("isYatraPass", false),
                        passNumber = obj.optString("passNumber"),
                        fullName = obj.optString("fullName"),
                        tourName = obj.optString("tourName"),
                        phone = obj.optString("phone"),
                        emergencyPhone = obj.optString("emergencyPhone"),
                        leaderName = obj.optString("leaderName"),
                        seatInfo = obj.optString("seatInfo"),
                        travelClass = obj.optString("travelClass"),
                        trainInfo = obj.optString("trainInfo"),
                        pnr = obj.optString("pnr"),
                        boardingStation = obj.optString("boardingStation"),
                        bloodGroup = obj.optString("bloodGroup"),
                        status = obj.optString("status"),
                        rawText = obj.optString("rawText"),
                        scannedAtMillis = obj.optLong("scannedAtMillis", 0L)
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveScan(item: YatraPassData): List<YatraPassData> {
        val current = loadHistory().toMutableList()
        current.add(0, item)
        val trimmed = if (current.size > MAX_ITEMS) current.subList(0, MAX_ITEMS) else current
        persist(trimmed)
        return trimmed
    }

    fun clearHistory(): List<YatraPassData> {
        prefs.edit().remove(KEY_HISTORY).apply()
        return emptyList()
    }

    private fun persist(items: List<YatraPassData>) {
        val arr = JSONArray()
        for (item in items) {
            val obj = JSONObject().apply {
                put("id", item.id)
                put("isYatraPass", item.isYatraPass)
                put("passNumber", item.passNumber)
                put("fullName", item.fullName)
                put("tourName", item.tourName)
                put("phone", item.phone)
                put("emergencyPhone", item.emergencyPhone)
                put("leaderName", item.leaderName)
                put("seatInfo", item.seatInfo)
                put("travelClass", item.travelClass)
                put("trainInfo", item.trainInfo)
                put("pnr", item.pnr)
                put("boardingStation", item.boardingStation)
                put("bloodGroup", item.bloodGroup)
                put("status", item.status)
                put("rawText", item.rawText)
                put("scannedAtMillis", item.scannedAtMillis)
            }
            arr.put(obj)
        }
        prefs.edit().putString(KEY_HISTORY, arr.toString()).apply()
    }

    companion object {
        private const val PREFS_NAME = "yatra_qr_scanner_prefs"
        private const val KEY_HISTORY = "scan_history_v1"
        private const val MAX_ITEMS = 500
    }
}
