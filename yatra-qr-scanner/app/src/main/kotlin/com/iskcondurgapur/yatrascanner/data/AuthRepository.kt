package com.iskcondurgapur.yatrascanner.data

import android.content.Context

enum class UserRole(val label: String) {
    ADMIN("Admin"),
    VOLUNTEER("Volunteer")
}

data class AuthUser(
    val userId: String,
    val role: UserRole,
    val displayName: String
)

class AuthRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private data class CredentialEntry(
        val userId: String,
        val password: String,
        val role: UserRole,
        val displayName: String
    )

    private val accounts = listOf(
        CredentialEntry(
            userId = "maji.abhijit.maji@gmail.com",
            password = "abh!jit02",
            role = UserRole.ADMIN,
            displayName = "Admin (Abhijit)"
        ),
        CredentialEntry(
            userId = "volenteer@01",
            password = "voLenteer@001",
            role = UserRole.VOLUNTEER,
            displayName = "Volunteer 01"
        ),
        CredentialEntry(
            userId = "volenteer@02",
            password = "voLenteer@01",
            role = UserRole.VOLUNTEER,
            displayName = "Volunteer 02"
        )
    )

    fun getLoggedInUser(): AuthUser? {
        val savedId = prefs.getString(KEY_USER_ID, null) ?: return null
        val match = accounts.firstOrNull { it.userId.equals(savedId, ignoreCase = true) } ?: return null
        return AuthUser(
            userId = match.userId,
            role = match.role,
            displayName = match.displayName
        )
    }

    fun login(userIdInput: String, passwordInput: String): AuthUser? {
        val cleanId = userIdInput.trim()
        val match = accounts.firstOrNull {
            it.userId.equals(cleanId, ignoreCase = true) && it.password == passwordInput
        } ?: return null

        prefs.edit().putString(KEY_USER_ID, match.userId).apply()
        return AuthUser(
            userId = match.userId,
            role = match.role,
            displayName = match.displayName
        )
    }

    fun logout() {
        prefs.edit().remove(KEY_USER_ID).apply()
    }

    companion object {
        private const val PREFS_NAME = "yatra_auth_prefs"
        private const val KEY_USER_ID = "logged_in_user_id"
    }
}
