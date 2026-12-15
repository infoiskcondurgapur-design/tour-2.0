package com.iskcondurgapur.yatrascanner.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val OrangeWhiteColorScheme = lightColorScheme(
    primary = OrangePrimary,
    onPrimary = WhitePure,
    primaryContainer = OrangeContainer,
    onPrimaryContainer = OrangeDeep,
    secondary = OrangeBright,
    onSecondary = WhitePure,
    secondaryContainer = OrangeSoft,
    onSecondaryContainer = SlateInk,
    tertiary = OrangeDeep,
    onTertiary = WhitePure,
    background = WhitePure,
    onBackground = SlateInk,
    surface = WhitePure,
    onSurface = SlateInk,
    surfaceVariant = OrangeSoft,
    onSurfaceVariant = SlateMuted,
    outline = SlateLightBorder
)

@Composable
fun YatraQRScannerTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = OrangeWhiteColorScheme,
        typography = Typography,
        content = content
    )
}
