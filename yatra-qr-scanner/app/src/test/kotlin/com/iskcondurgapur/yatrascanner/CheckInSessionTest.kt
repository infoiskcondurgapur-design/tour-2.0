package com.iskcondurgapur.yatrascanner

import com.iskcondurgapur.yatrascanner.data.CheckInSession
import org.junit.Assert.assertEquals
import org.junit.Test

class CheckInSessionTest {
    @Test
    fun checkInSessionsCoverCheckInOutBreakfastLunchDinnerClass() {
        val labels = CheckInSession.entries.map { it.label }
        assertEquals(
            listOf("Check-In", "Check-Out", "Breakfast", "Lunch", "Dinner", "Class"),
            labels
        )
    }

    @Test
    fun checkInSessionFromNameDefaultsSafely() {
        assertEquals(CheckInSession.CHECK_IN, CheckInSession.fromName("check_in"))
        assertEquals(CheckInSession.CHECK_OUT, CheckInSession.fromName("CHECK_OUT"))
        assertEquals(CheckInSession.BREAKFAST, CheckInSession.fromName("breakfast"))
        assertEquals(CheckInSession.DINNER, CheckInSession.fromName("DINNER"))
        assertEquals(CheckInSession.CLASS, CheckInSession.fromName("class"))
        assertEquals(CheckInSession.CHECK_IN, CheckInSession.fromName("unknown"))
    }
}
