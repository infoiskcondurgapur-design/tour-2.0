package com.iskcondurgapur.yatrascanner.data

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
    val rawText: String,
    val scannedAtMillis: Long = System.currentTimeMillis()
)

object QrPassParser {
    fun parse(rawText: String, scannedAtMillis: Long = System.currentTimeMillis()): YatraPassData {
        val trimmed = rawText.trim()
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
}
