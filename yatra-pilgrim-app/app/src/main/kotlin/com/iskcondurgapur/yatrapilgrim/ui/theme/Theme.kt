package com.iskcondurgapur.yatrapilgrim.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val OrangePrimary = Color(0xFFF97316)
val OrangeDeep = Color(0xFFC2410C)
val OrangeSoft = Color(0xFFFFF7ED)
val OrangeContainer = Color(0xFFFFEDD5)
val OrangeBorder = Color(0xFFFDBA74)

val EmeraldVerified = Color(0xFF059669)
val EmeraldSoft = Color(0xFFECFDF5)

val RoseEmergency = Color(0xFFBE123C)
val RoseSoft = Color(0xFFFFF1F2)

val SlateInk = Color(0xFF0F172A)
val SlateMuted = Color(0xFF64748B)
val SlateLightBorder = Color(0xFFE2E8F0)
val WhitePure = Color(0xFFFFFFFF)

private val LightColors = lightColorScheme(
    primary = OrangePrimary,
    onPrimary = WhitePure,
    primaryContainer = OrangeContainer,
    onPrimaryContainer = OrangeDeep,
    background = WhitePure,
    surface = WhitePure,
    onBackground = SlateInk,
    onSurface = SlateInk
)

@Composable
fun BhaktiYatraTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColors,
        content = content
    )
}
