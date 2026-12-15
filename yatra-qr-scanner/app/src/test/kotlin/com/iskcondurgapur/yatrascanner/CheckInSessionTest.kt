package com.iskcondurgapur.yatrascanner

import com.iskcondurgapur.yatrascanner.data.CheckInRecord
import com.iskcondurgapur.yatrascanner.data.CheckInSession
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CheckInSessionTest {
    @Test
    fun checkInSessionsCoverBreakfastLunchDinnerClass() {
        val labels = CheckInSession.entries.map { it.label }
        assertEquals(listOf("Breakfast", "Lunch", "Dinner", "Class"), labels)
    }

    @Test
    fun checkInSessionFromNameDefaultsSafely() {
        assertEquals(CheckInSession.BREAKFAST, CheckInSession.fromName("breakfast"))
        assertEquals(CheckInSession.DINNER, CheckInSession.fromName("DINNER"))
        assertEquals(CheckInSession.CLASS, CheckInSession.fromName("class"))
        assertEquals(CheckInSession.LUNCH, CheckInSession.fromName("unknown"))
    }
}
