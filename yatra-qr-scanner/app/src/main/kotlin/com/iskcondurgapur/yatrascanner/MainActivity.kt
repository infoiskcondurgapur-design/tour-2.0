package com.iskcondurgapur.yatrascanner

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.iskcondurgapur.yatrascanner.ui.main.ScannerAppScreen
import com.iskcondurgapur.yatrascanner.ui.theme.WhitePure
import com.iskcondurgapur.yatrascanner.ui.theme.YatraQRScannerTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.parseColor("#EA580C")),
            navigationBarStyle = SystemBarStyle.light(Color.WHITE, Color.WHITE)
        )

        setContent {
            YatraQRScannerTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = WhitePure
                ) {
                    ScannerAppScreen()
                }
            }
        }
    }
}
