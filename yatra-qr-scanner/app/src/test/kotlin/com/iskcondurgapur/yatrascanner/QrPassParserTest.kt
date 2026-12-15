package com.iskcondurgapur.yatrascanner

import com.iskcondurgapur.yatrascanner.data.QrPassParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class QrPassParserTest {
    @Test
    fun parsesYatraPassPayloadAccurately() {
        val sample = """
            ISKCON DURGAPUR YATRA PASS
            Pass: #REG-1050
            Name: Aparna Ghosh
            Tour: SOUTH INDIA TOUR
            Phone: 9475169573
            Leader: Jiten Kumar Ghosh
            Emerg: 9475169573
            Status: PAID
        """.trimIndent()

        val parsed = QrPassParser.parse(sample, 1700000000000L)
        assertTrue(parsed.isYatraPass)
        assertEquals("REG-1050", parsed.passNumber)
        assertEquals("Aparna Ghosh", parsed.fullName)
        assertEquals("SOUTH INDIA TOUR", parsed.tourName)
        assertEquals("9475169573", parsed.phone)
        assertEquals("9475169573", parsed.emergencyPhone)
        assertEquals("Jiten Kumar Ghosh", parsed.leaderName)
        assertEquals("PAID", parsed.status)
    }

    @Test
    fun handlesGenericQrCodeGracefully() {
        val parsed = QrPassParser.parse("https://tour-2-0.vercel.app", 1700000000000L)
        assertFalse(parsed.isYatraPass)
        assertEquals("Scanned QR Code", parsed.fullName)
        assertEquals("https://tour-2-0.vercel.app", parsed.rawText)
    }
}
