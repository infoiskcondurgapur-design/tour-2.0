package com.iskcondurgapur.yatrascanner.ui.main

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.widget.Toast
import android.media.AudioManager
import android.media.ToneGenerator
import android.net.Uri
import android.speech.tts.TextToSpeech
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import android.graphics.Bitmap
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Login
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.AirlineSeatReclineNormal
import androidx.compose.material.icons.rounded.Bed
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.Chat
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material.icons.rounded.DeleteSweep
import androidx.compose.material.icons.rounded.DinnerDining
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.FlashlightOff
import androidx.compose.material.icons.rounded.FlashlightOn
import androidx.compose.material.icons.rounded.FreeBreakfast
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.HourglassEmpty
import androidx.compose.material.icons.rounded.LunchDining
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Phone
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.Train
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.iskcondurgapur.yatrascanner.data.AuthRepository
import com.iskcondurgapur.yatrascanner.data.CheckInRecord
import com.iskcondurgapur.yatrascanner.data.CheckInRepository
import com.iskcondurgapur.yatrascanner.data.CheckInSession
import com.iskcondurgapur.yatrascanner.data.ImageUtils
import com.iskcondurgapur.yatrascanner.data.QrPassParser
import com.iskcondurgapur.yatrascanner.data.RegisteredPass
import com.iskcondurgapur.yatrascanner.data.ScanCheckInOutcome
import com.iskcondurgapur.yatrascanner.data.SupabaseRepository
import com.iskcondurgapur.yatrascanner.data.TourInfo
import com.iskcondurgapur.yatrascanner.data.UserRole
import com.iskcondurgapur.yatrascanner.data.YatraPassData
import com.iskcondurgapur.yatrascanner.ui.auth.LoginScreen
import com.iskcondurgapur.yatrascanner.ui.registration.RegistrationScreen
import com.iskcondurgapur.yatrascanner.ui.scanner.QrCameraPreview
import kotlinx.coroutines.launch
import com.iskcondurgapur.yatrascanner.ui.theme.EmeraldSoft
import com.iskcondurgapur.yatrascanner.ui.theme.EmeraldVerified
import com.iskcondurgapur.yatrascanner.ui.theme.OrangeBorder
import com.iskcondurgapur.yatrascanner.ui.theme.OrangeContainer
import com.iskcondurgapur.yatrascanner.ui.theme.OrangeDeep
import com.iskcondurgapur.yatrascanner.ui.theme.OrangePrimary
import com.iskcondurgapur.yatrascanner.ui.theme.OrangeSoft
import com.iskcondurgapur.yatrascanner.ui.theme.RoseEmergency
import com.iskcondurgapur.yatrascanner.ui.theme.RoseSoft
import com.iskcondurgapur.yatrascanner.ui.theme.SlateInk
import com.iskcondurgapur.yatrascanner.ui.theme.SlateLightBorder
import com.iskcondurgapur.yatrascanner.ui.theme.SlateMuted
import com.iskcondurgapur.yatrascanner.ui.theme.WhitePure
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ScannerAppScreen() {
    val context = LocalContext.current
    var ttsReady by remember { mutableStateOf(false) }
    val tts = remember(context) {
        var engine: TextToSpeech? = null
        engine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                engine?.language = Locale.US
                ttsReady = true
            }
        }
        engine
    }
    DisposableEffect(tts) {
        onDispose {
            tts.stop()
            tts.shutdown()
        }
    }
    val scope = rememberCoroutineScope()
    val authRepo = remember { AuthRepository(context) }
    val checkInRepo = remember { CheckInRepository(context) }
    val supabaseRepo = remember { SupabaseRepository(context) }

    var currentUser by remember { mutableStateOf(authRepo.getLoggedInUser()) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var activeSession by remember { mutableStateOf(CheckInSession.CHECK_IN) }
    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }
    var torchEnabled by remember { mutableStateOf(false) }
    var scanOutcome by remember { mutableStateOf<ScanCheckInOutcome?>(null) }
    var rejectedQrMessage by remember { mutableStateOf<String?>(null) }
    var isVerifyingQr by remember { mutableStateOf(false) }
    var records by remember { mutableStateOf(checkInRepo.loadAllRecords()) }
    var historySessionFilter by remember { mutableStateOf<CheckInSession?>(null) }
    var searchQuery by remember { mutableStateOf("") }

    var registeredPasses by remember { mutableStateOf(supabaseRepo.loadCachedRegistrations()) }
    var tours by remember { mutableStateOf(supabaseRepo.loadCachedTours()) }
    var isSyncing by remember { mutableStateOf(false) }

    val syncDatabase: () -> Unit = {
        if (!isSyncing) {
            isSyncing = true
            scope.launch {
                val res = supabaseRepo.syncFromDatabase()
                registeredPasses = res.registrations
                tours = res.tours
                isSyncing = false
            }
        }
    }

    val todayKey = remember { checkInRepo.todayDateKey() }
    val todayRecords = remember(records, todayKey) {
        records.filter { it.dateKey == todayKey }
    }

    var editingPass by remember { mutableStateOf<RegisteredPass?>(null) }
    var editNameInput by remember { mutableStateOf("") }
    var editPhoneInput by remember { mutableStateOf("") }
    var editGenderInput by remember { mutableStateOf("Male") }
    var editSeatInput by remember { mutableStateOf("") }
    var editRoomInput by remember { mutableStateOf("") }
    var editAgreedFeeInput by remember { mutableStateOf("") }
    var editPaidInput by remember { mutableStateOf("") }
    var editPasscodeInput by remember { mutableStateOf("") }
    var isSavingSeatRoom by remember { mutableStateOf(false) }
    var editSeatRoomError by remember { mutableStateOf<String?>(null) }

    val openSeatRoomEditor: (RegisteredPass) -> Unit = { pass ->
        editingPass = pass
        editNameInput = pass.fullName
        editPhoneInput = pass.phoneNumber
        editGenderInput = pass.gender.ifBlank { "Male" }
        editSeatInput = pass.seatNumber
        editRoomInput = pass.roomNumber
        editAgreedFeeInput = if (pass.agreedFee > 0) pass.agreedFee.toInt().toString() else "0"
        editPaidInput = if (pass.paidAmount > 0) pass.paidAmount.toInt().toString() else "0"
        editPasscodeInput = ""
        editSeatRoomError = null
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
    }

    LaunchedEffect(currentUser) {
        if (currentUser != null) {
            syncDatabase()
        }
    }

    var isScanningActive by remember { mutableStateOf(false) }

    if (currentUser == null) {
        LoginScreen(
            onLogin = { id, pass ->
                val user = authRepo.login(id, pass)
                    if (user != null) {
                        currentUser = user
                        selectedTab = 0
                        isScanningActive = false
                        true
                    } else {
                    false
                }
            }
        )
        return
    }

    val activeUser = currentUser!!
    val isAdmin = activeUser.role == UserRole.ADMIN

    val dialPhone: (String) -> Unit = { phone ->
        val clean = phone.filter { it.isDigit() || it == '+' }
        if (clean.isNotEmpty()) {
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clean"))
            context.startActivity(intent)
        }
    }

    val handleQrDetected: (String) -> Unit = { raw ->
        if (scanOutcome == null && rejectedQrMessage == null && !isVerifyingQr) {
            val parsed = QrPassParser.parse(raw)
            if (!parsed.isYatraPass || parsed.passNumber.isBlank()) {
                rejectedQrMessage = "এই QR কোডটি বৈধ Yatra Pass নয়। শুধুমাত্র ডেটাবেসে থাকা যাত্রা পাসের QR কোডই স্ক্যান করা যাবে।"
                triggerFeedback(context, isDuplicate = true, tts = if (ttsReady) tts else null)
            } else {
                isVerifyingQr = true
                scope.launch {
                    val dbMatch = supabaseRepo.verifyPassInDatabase(parsed.passNumber)
                    isVerifyingQr = false
                    if (dbMatch == null) {
                        rejectedQrMessage = "Pass #${parsed.passNumber} ডেটাবেসে পাওয়া যায়নি! শুধুমাত্র রেজিস্টার্ড যাত্রা পাসই স্ক্যান করা যাবে।"
                        triggerFeedback(context, isDuplicate = true, tts = if (ttsReady) tts else null)
                    } else {
                        val seatMerged = listOf(dbMatch.vehicleName, dbMatch.seatNumber)
                            .filter { it.isNotBlank() }
                            .joinToString(" - ")
                            .ifEmpty { parsed.seatInfo }
                        val verifiedParsed = parsed.copy(
                            passNumber = dbMatch.registrationNumber,
                            fullName = dbMatch.fullName.ifBlank { parsed.fullName },
                            tourName = dbMatch.tourName.ifBlank { parsed.tourName },
                            phone = dbMatch.phoneNumber.ifBlank { parsed.phone },
                            leaderName = dbMatch.leaderName.ifBlank { parsed.leaderName },
                            seatInfo = seatMerged,
                            travelClass = dbMatch.seatType.ifBlank { parsed.travelClass },
                            status = dbMatch.status.uppercase(),
                            gender = dbMatch.gender,
                            roomNumber = dbMatch.roomNumber,
                            agreedFee = dbMatch.agreedFee,
                            paidAmount = dbMatch.paidAmount,
                            dueAmount = dbMatch.dueAmount,
                            photoUrl = dbMatch.photoUrl,
                            aadhaarUrl = dbMatch.aadhaarUrl
                        )
                        val outcome = checkInRepo.processScan(verifiedParsed, activeSession, todayKey)
                        records = checkInRepo.loadAllRecords()
                        scanOutcome = outcome
                        triggerFeedback(context, isDuplicate = outcome.alreadyTaken, tts = if (ttsReady) tts else null)
                    }
                }
            }
        }
    }

    Scaffold(
        containerColor = WhitePure,
        topBar = {
            CenterAlignedTopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = OrangePrimary,
                    titleContentColor = WhitePure
                ),
                title = {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "BhaktiYatra",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp
                        )
                        Text(
                            text = "${activeUser.displayName} • DB: ${registeredPasses.size} Passes • Today: ${todayRecords.size}",
                            fontSize = 11.sp,
                            color = WhitePure.copy(alpha = 0.92f),
                            fontWeight = FontWeight.Medium
                        )
                    }
                },
                actions = {
                    IconButton(onClick = syncDatabase, enabled = !isSyncing) {
                        if (isSyncing) {
                            CircularProgressIndicator(
                                color = WhitePure,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(18.dp)
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Rounded.Sync,
                                contentDescription = "Sync Database",
                                tint = WhitePure
                            )
                        }
                    }
                    if (selectedTab == 0 && hasCameraPermission && scanOutcome == null && rejectedQrMessage == null) {
                        IconButton(onClick = { torchEnabled = !torchEnabled }) {
                            Icon(
                                imageVector = if (torchEnabled) Icons.Rounded.FlashlightOn else Icons.Rounded.FlashlightOff,
                                contentDescription = "Toggle Flashlight",
                                tint = WhitePure
                            )
                        }
                    }
                    IconButton(onClick = {
                        authRepo.logout()
                        currentUser = null
                        scanOutcome = null
                        rejectedQrMessage = null
                        torchEnabled = false
                    }) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.Logout,
                            contentDescription = "Logout",
                            tint = WhitePure
                        )
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(
                containerColor = WhitePure,
                tonalElevation = 0.dp
            ) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Rounded.QrCodeScanner, contentDescription = "Scan QR") },
                    label = { Text("Scan QR", fontWeight = FontWeight.Bold) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = OrangePrimary,
                        selectedTextColor = OrangePrimary,
                        indicatorColor = OrangeContainer,
                        unselectedIconColor = SlateMuted,
                        unselectedTextColor = SlateMuted
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Rounded.History, contentDescription = "Records") },
                    label = { Text("Records (${todayRecords.size})", fontWeight = FontWeight.Bold, maxLines = 1) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = OrangePrimary,
                        selectedTextColor = OrangePrimary,
                        indicatorColor = OrangeContainer,
                        unselectedIconColor = SlateMuted,
                        unselectedTextColor = SlateMuted
                    )
                )
                val pendingCheckInCount = remember(registeredPasses, todayRecords, activeSession) {
                    val scannedKeys = todayRecords
                        .filter { it.session == activeSession }
                        .map { SupabaseRepository.normalizePassNumber(it.passNumber) }
                        .toSet()
                    registeredPasses.count {
                        SupabaseRepository.normalizePassNumber(it.registrationNumber) !in scannedKeys
                    }
                }
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Rounded.HourglassEmpty, contentDescription = "Pending") },
                    label = { Text("Pending ($pendingCheckInCount)", fontWeight = FontWeight.Bold, maxLines = 1) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = OrangePrimary,
                        selectedTextColor = OrangePrimary,
                        indicatorColor = OrangeContainer,
                        unselectedIconColor = SlateMuted,
                        unselectedTextColor = SlateMuted
                    )
                )
                if (isAdmin) {
                    NavigationBarItem(
                        selected = selectedTab == 3,
                        onClick = { selectedTab = 3 },
                        icon = { Icon(Icons.Rounded.PersonAdd, contentDescription = "New Registration") },
                        label = { Text("Register", fontWeight = FontWeight.Bold, maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = OrangePrimary,
                            selectedTextColor = OrangePrimary,
                            indicatorColor = OrangeContainer,
                            unselectedIconColor = SlateMuted,
                            unselectedTextColor = SlateMuted
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(WhitePure)
        ) {
            when (selectedTab) {
                0 -> {
                    Column(modifier = Modifier.fillMaxSize()) {
                        if (scanOutcome == null && rejectedQrMessage == null) {
                            SessionSelectorBar(
                                activeSession = activeSession,
                                todayRecords = todayRecords,
                                onSelectSession = { activeSession = it }
                            )
                        }

                        if (rejectedQrMessage != null) {
                            RejectedQrView(
                                reason = rejectedQrMessage!!,
                                onScanAgain = {
                                    rejectedQrMessage = null
                                    isScanningActive = true
                                }
                            )
                        } else if (scanOutcome == null && !isScanningActive) {
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxWidth()
                                    .padding(24.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Card(
                                    shape = RoundedCornerShape(24.dp),
                                    colors = CardDefaults.cardColors(containerColor = WhitePure),
                                    border = BorderStroke(1.5.dp, OrangeBorder),
                                    elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(
                                        modifier = Modifier.padding(26.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(14.dp)
                                    ) {
                                        Surface(
                                            color = OrangeSoft,
                                            shape = CircleShape,
                                            border = BorderStroke(1.5.dp, OrangeBorder),
                                            modifier = Modifier.size(72.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(
                                                    imageVector = Icons.Rounded.QrCodeScanner,
                                                    contentDescription = "QR Scanner",
                                                    tint = OrangePrimary,
                                                    modifier = Modifier.size(36.dp)
                                                )
                                            }
                                        }
                                        Text(
                                            text = "Hare Krishna! 🙏",
                                            fontSize = 26.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = OrangeDeep,
                                            textAlign = TextAlign.Center
                                        )
                                        Text(
                                            text = "ISKCON Durgapur Yatra Check-In\nSession: ${activeSession.label}",
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = SlateMuted,
                                            textAlign = TextAlign.Center
                                        )
                                        Spacer(Modifier.height(4.dp))
                                        Button(
                                            onClick = {
                                                if (!hasCameraPermission) {
                                                    permissionLauncher.launch(Manifest.permission.CAMERA)
                                                }
                                                isScanningActive = true
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
                                            shape = RoundedCornerShape(14.dp),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(54.dp)
                                        ) {
                                            Icon(Icons.Rounded.QrCodeScanner, contentDescription = null)
                                            Spacer(Modifier.width(8.dp))
                                            Text(
                                                text = "Scan QR Code",
                                                fontWeight = FontWeight.ExtraBold,
                                                fontSize = 16.sp
                                            )
                                        }
                                    }
                                }
                            }
                        } else if (!hasCameraPermission) {
                            CameraPermissionPrompt(
                                onRequestPermission = {
                                    permissionLauncher.launch(Manifest.permission.CAMERA)
                                }
                            )
                        } else if (scanOutcome == null) {
                            Box(modifier = Modifier.weight(1f)) {
                                ScannerLiveView(
                                    activeSession = activeSession,
                                    torchEnabled = torchEnabled,
                                    onToggleTorch = { torchEnabled = !torchEnabled },
                                    onQrDetected = handleQrDetected
                                )
                                Surface(
                                    onClick = { isScanningActive = false },
                                    color = SlateInk.copy(alpha = 0.72f),
                                    shape = RoundedCornerShape(50),
                                    modifier = Modifier
                                        .align(Alignment.TopEnd)
                                        .padding(14.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(Icons.Rounded.Clear, contentDescription = "Close Scanner", tint = WhitePure, modifier = Modifier.size(16.dp))
                                        Text("Close", color = WhitePure, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                                if (isVerifyingQr) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .background(SlateInk.copy(alpha = 0.45f)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Surface(
                                            color = WhitePure,
                                            shape = RoundedCornerShape(16.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(horizontal = 20.dp, vertical = 14.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                                            ) {
                                                CircularProgressIndicator(
                                                    color = OrangePrimary,
                                                    strokeWidth = 3.dp,
                                                    modifier = Modifier.size(22.dp)
                                                )
                                                Text(
                                                    text = "Verifying in Database...",
                                                    fontWeight = FontWeight.Bold,
                                                    color = SlateInk
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        } else {
                            val outcome = scanOutcome!!
                            ScannedOutcomeView(
                                outcome = outcome,
                                isAdmin = isAdmin,
                                registeredPasses = registeredPasses,
                                onCallPhone = dialPhone,
                                onEditSeatRoom = if (isAdmin) openSeatRoomEditor else null,
                                onUndo = {
                                    if (!outcome.alreadyTaken) {
                                        records = checkInRepo.undoRecord(outcome.record.id)
                                    }
                                    scanOutcome = null
                                },
                                onScanNext = {
                                    scanOutcome = null
                                }
                            )
                        }
                    }
                }
                1 -> {
                    RecordsHistoryView(
                        todayRecords = todayRecords,
                        allRecords = records,
                        registeredPasses = registeredPasses,
                        activeSession = activeSession,
                        isAdmin = isAdmin,
                        initialPendingTab = false,
                        sessionFilter = historySessionFilter,
                        onSessionFilterChange = { historySessionFilter = it },
                        searchQuery = searchQuery,
                        onSearchChange = { searchQuery = it },
                        onClearAll = {
                            records = checkInRepo.clearAll()
                        },
                        onSelectRecord = { rec ->
                            val parsedRec = QrPassParser.parse(rec.rawText, rec.timestampMillis)
                            val matchedPass = registeredPasses.firstOrNull {
                                SupabaseRepository.normalizePassNumber(it.registrationNumber) ==
                                    SupabaseRepository.normalizePassNumber(rec.passNumber)
                            }
                            val passData = parsedRec.copy(
                                seatInfo = listOf(matchedPass?.vehicleName ?: "", matchedPass?.seatNumber ?: "")
                                    .filter { it.isNotBlank() }
                                    .joinToString(" - ")
                                    .ifEmpty { parsedRec.seatInfo },
                                travelClass = matchedPass?.seatType?.ifBlank { parsedRec.travelClass } ?: parsedRec.travelClass,
                                status = matchedPass?.status?.uppercase() ?: parsedRec.status,
                                gender = matchedPass?.gender ?: "",
                                roomNumber = matchedPass?.roomNumber ?: "",
                                agreedFee = matchedPass?.agreedFee ?: 0.0,
                                paidAmount = matchedPass?.paidAmount ?: 0.0,
                                dueAmount = matchedPass?.dueAmount ?: 0.0,
                                photoUrl = matchedPass?.photoUrl ?: "",
                                aadhaarUrl = matchedPass?.aadhaarUrl ?: ""
                            )
                            val statuses = checkInRepo.getTodayStatusesForPass(records, rec.passKey, todayKey)
                            scanOutcome = ScanCheckInOutcome(
                                record = rec,
                                passData = passData,
                                alreadyTaken = true,
                                previousTimeMillis = rec.timestampMillis,
                                todayStatuses = statuses
                            )
                            rejectedQrMessage = null
                            selectedTab = 0
                        },
                        onSelectPendingPass = { pass, pendingSession ->
                            val passKey = SupabaseRepository.normalizePassNumber(pass.registrationNumber)
                            val seatMerged = listOf(pass.vehicleName, pass.seatNumber)
                                .filter { it.isNotBlank() }
                                .joinToString(" - ")
                            val yatraData = YatraPassData(
                                id = pass.id,
                                isYatraPass = true,
                                passNumber = pass.registrationNumber,
                                fullName = pass.fullName,
                                tourName = pass.tourName,
                                phone = pass.phoneNumber,
                                emergencyPhone = "",
                                leaderName = pass.leaderName,
                                seatInfo = seatMerged,
                                travelClass = pass.seatType,
                                trainInfo = "",
                                pnr = "",
                                boardingStation = "",
                                bloodGroup = "",
                                status = pass.status.uppercase(),
                                gender = pass.gender,
                                roomNumber = pass.roomNumber,
                                agreedFee = pass.agreedFee,
                                paidAmount = pass.paidAmount,
                                dueAmount = pass.dueAmount,
                                photoUrl = pass.photoUrl,
                                aadhaarUrl = pass.aadhaarUrl,
                                rawText = ""
                            )
                            val dummyRecord = CheckInRecord(
                                id = "preview_${pass.id}",
                                dateKey = todayKey,
                                session = pendingSession,
                                passKey = passKey,
                                passNumber = pass.registrationNumber,
                                fullName = pass.fullName,
                                tourName = pass.tourName,
                                leaderName = pass.leaderName,
                                emergencyPhone = "",
                                phone = pass.phoneNumber,
                                rawText = "",
                                timestampMillis = System.currentTimeMillis()
                            )
                            val statuses = checkInRepo.getTodayStatusesForPass(records, passKey, todayKey)
                            scanOutcome = ScanCheckInOutcome(
                                record = dummyRecord,
                                passData = yatraData,
                                alreadyTaken = false,
                                previousTimeMillis = null,
                                todayStatuses = statuses,
                                isPendingPreview = true
                            )
                            rejectedQrMessage = null
                            selectedTab = 0
                        },
                        onCallPhone = dialPhone,
                        onEditSeatRoom = if (isAdmin) openSeatRoomEditor else null
                    )
                }
                2 -> {
                    RecordsHistoryView(
                        todayRecords = todayRecords,
                        allRecords = records,
                        registeredPasses = registeredPasses,
                        activeSession = activeSession,
                        isAdmin = isAdmin,
                        initialPendingTab = true,
                        sessionFilter = historySessionFilter,
                        onSessionFilterChange = { historySessionFilter = it },
                        searchQuery = searchQuery,
                        onSearchChange = { searchQuery = it },
                        onClearAll = {
                            records = checkInRepo.clearAll()
                        },
                        onSelectRecord = { rec ->
                            val parsedRec = QrPassParser.parse(rec.rawText, rec.timestampMillis)
                            val matchedPass = registeredPasses.firstOrNull {
                                SupabaseRepository.normalizePassNumber(it.registrationNumber) ==
                                    SupabaseRepository.normalizePassNumber(rec.passNumber)
                            }
                            val passData = parsedRec.copy(
                                seatInfo = listOf(matchedPass?.vehicleName ?: "", matchedPass?.seatNumber ?: "")
                                    .filter { it.isNotBlank() }
                                    .joinToString(" - ")
                                    .ifEmpty { parsedRec.seatInfo },
                                travelClass = matchedPass?.seatType?.ifBlank { parsedRec.travelClass } ?: parsedRec.travelClass,
                                status = matchedPass?.status?.uppercase() ?: parsedRec.status,
                                gender = matchedPass?.gender ?: "",
                                roomNumber = matchedPass?.roomNumber ?: "",
                                agreedFee = matchedPass?.agreedFee ?: 0.0,
                                paidAmount = matchedPass?.paidAmount ?: 0.0,
                                dueAmount = matchedPass?.dueAmount ?: 0.0,
                                photoUrl = matchedPass?.photoUrl ?: "",
                                aadhaarUrl = matchedPass?.aadhaarUrl ?: ""
                            )
                            val statuses = checkInRepo.getTodayStatusesForPass(records, rec.passKey, todayKey)
                            scanOutcome = ScanCheckInOutcome(
                                record = rec,
                                passData = passData,
                                alreadyTaken = true,
                                previousTimeMillis = rec.timestampMillis,
                                todayStatuses = statuses
                            )
                            rejectedQrMessage = null
                            selectedTab = 0
                        },
                        onSelectPendingPass = { pass, pendingSession ->
                            val passKey = SupabaseRepository.normalizePassNumber(pass.registrationNumber)
                            val seatMerged = listOf(pass.vehicleName, pass.seatNumber)
                                .filter { it.isNotBlank() }
                                .joinToString(" - ")
                            val yatraData = YatraPassData(
                                id = pass.id,
                                isYatraPass = true,
                                passNumber = pass.registrationNumber,
                                fullName = pass.fullName,
                                tourName = pass.tourName,
                                phone = pass.phoneNumber,
                                emergencyPhone = "",
                                leaderName = pass.leaderName,
                                seatInfo = seatMerged,
                                travelClass = pass.seatType,
                                trainInfo = "",
                                pnr = "",
                                boardingStation = "",
                                bloodGroup = "",
                                status = pass.status.uppercase(),
                                gender = pass.gender,
                                roomNumber = pass.roomNumber,
                                agreedFee = pass.agreedFee,
                                paidAmount = pass.paidAmount,
                                dueAmount = pass.dueAmount,
                                photoUrl = pass.photoUrl,
                                aadhaarUrl = pass.aadhaarUrl,
                                rawText = ""
                            )
                            val dummyRecord = CheckInRecord(
                                id = "preview_${pass.id}",
                                dateKey = todayKey,
                                session = pendingSession,
                                passKey = passKey,
                                passNumber = pass.registrationNumber,
                                fullName = pass.fullName,
                                tourName = pass.tourName,
                                leaderName = pass.leaderName,
                                emergencyPhone = "",
                                phone = pass.phoneNumber,
                                rawText = "",
                                timestampMillis = System.currentTimeMillis()
                            )
                            val statuses = checkInRepo.getTodayStatusesForPass(records, passKey, todayKey)
                            scanOutcome = ScanCheckInOutcome(
                                record = dummyRecord,
                                passData = yatraData,
                                alreadyTaken = false,
                                previousTimeMillis = null,
                                todayStatuses = statuses,
                                isPendingPreview = true
                            )
                            rejectedQrMessage = null
                            selectedTab = 0
                        },
                        onCallPhone = dialPhone,
                        onEditSeatRoom = if (isAdmin) openSeatRoomEditor else null
                    )
                }
                else -> {
                    RegistrationScreen(
                        tours = tours,
                        supabaseRepo = supabaseRepo,
                        onRegistrationCreated = { newPass ->
                            registeredPasses = listOf(newPass) + registeredPasses.filterNot { it.id == newPass.id }
                        },
                        onRefreshTours = syncDatabase
                    )
                }
            }
        }
    }

    val targetPass = editingPass
    if (targetPass != null) {
        val previewAgreed = editAgreedFeeInput.toDoubleOrNull()?.coerceAtLeast(0.0) ?: 0.0
        val previewPaid = editPaidInput.toDoubleOrNull()?.coerceAtLeast(0.0) ?: 0.0
        val previewDue = (previewAgreed - previewPaid).coerceAtLeast(0.0).toInt()

        AlertDialog(
            onDismissRequest = {
                if (!isSavingSeatRoom) editingPass = null
            },
            containerColor = WhitePure,
            title = {
                Column {
                    Text(
                        text = "Edit Pilgrim Details",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        color = SlateInk
                    )
                    Text(
                        text = "#${targetPass.registrationNumber} • ${targetPass.tourName}",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = OrangeDeep
                    )
                }
            },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedTextField(
                        value = editNameInput,
                        onValueChange = { editNameInput = it },
                        label = { Text("Full Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = editPhoneInput,
                        onValueChange = { editPhoneInput = it.filter { ch -> ch.isDigit() || ch == '+' || ch == ' ' }.take(15) },
                        label = { Text("Contact No") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text(
                        text = "Gender",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = SlateMuted
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Male", "Female", "Other").forEach { g ->
                            val selected = editGenderInput.equals(g, ignoreCase = true)
                            Surface(
                                onClick = { editGenderInput = g },
                                color = if (selected) OrangePrimary else OrangeSoft,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, if (selected) OrangePrimary else OrangeBorder),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    text = g,
                                    textAlign = TextAlign.Center,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (selected) WhitePure else OrangeDeep,
                                    modifier = Modifier.padding(vertical = 8.dp)
                                )
                            }
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = editSeatInput,
                            onValueChange = { editSeatInput = it.uppercase() },
                            label = { Text("Seat No") },
                            placeholder = { Text("1A / S3-45") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = editRoomInput,
                            onValueChange = { editRoomInput = it.uppercase() },
                            label = { Text("Room No") },
                            placeholder = { Text("101 / A-204") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = editAgreedFeeInput,
                            onValueChange = { editAgreedFeeInput = it.filter { ch -> ch.isDigit() }.take(7) },
                            label = { Text("Total Fee (₹)") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = editPaidInput,
                            onValueChange = { editPaidInput = it.filter { ch -> ch.isDigit() }.take(7) },
                            label = { Text("Paid (₹)") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier = Modifier.weight(1f)
                        )
                    }

                    Text(
                        text = "Calculated Due: ₹$previewDue",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (previewDue > 0) RoseEmergency else EmeraldVerified
                    )

                    HorizontalDivider(color = SlateLightBorder)

                    OutlinedTextField(
                        value = editPasscodeInput,
                        onValueChange = {
                            editPasscodeInput = it.filter { ch -> ch.isDigit() }.take(4)
                            editSeatRoomError = null
                        },
                        label = { Text("4-Digit Admin Passcode (Required)") },
                        placeholder = { Text("••••") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (editSeatRoomError != null) {
                        Text(
                            text = editSeatRoomError!!,
                            color = RoseEmergency,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !isSavingSeatRoom,
                    colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
                    onClick = {
                        if (editPasscodeInput.trim() != "8354") {
                            editSeatRoomError = "Invalid 4-digit passcode! Nothing was changed."
                            return@Button
                        }
                        isSavingSeatRoom = true
                        editSeatRoomError = null
                        scope.launch {
                            val result = supabaseRepo.updatePilgrimDetails(
                                passId = targetPass.id,
                                registrationNumber = targetPass.registrationNumber,
                                fullName = editNameInput,
                                phoneNumber = editPhoneInput,
                                gender = editGenderInput,
                                seatNumber = editSeatInput,
                                roomNumber = editRoomInput,
                                agreedFee = previewAgreed,
                                paidAmount = previewPaid
                            )
                            isSavingSeatRoom = false
                            result.onSuccess { updated ->
                                registeredPasses = registeredPasses.map { existing ->
                                    if (existing.id == updated.id ||
                                        SupabaseRepository.normalizePassNumber(existing.registrationNumber) ==
                                        SupabaseRepository.normalizePassNumber(updated.registrationNumber)
                                    ) updated else existing
                                }
                                val curOutcome = scanOutcome
                                if (curOutcome != null &&
                                    SupabaseRepository.normalizePassNumber(curOutcome.record.passNumber) ==
                                    SupabaseRepository.normalizePassNumber(updated.registrationNumber)
                                ) {
                                    val mergedSeat = listOf(updated.vehicleName, updated.seatNumber)
                                        .filter { it.isNotBlank() }
                                        .joinToString(" - ")
                                    scanOutcome = curOutcome.copy(
                                        record = curOutcome.record.copy(
                                            fullName = updated.fullName,
                                            phone = updated.phoneNumber
                                        ),
                                        passData = curOutcome.passData.copy(
                                            fullName = updated.fullName,
                                            phone = updated.phoneNumber,
                                            gender = updated.gender,
                                            seatInfo = mergedSeat,
                                            roomNumber = updated.roomNumber,
                                            agreedFee = updated.agreedFee,
                                            paidAmount = updated.paidAmount,
                                            dueAmount = updated.dueAmount,
                                            status = updated.status.uppercase()
                                        )
                                    )
                                }
                                editingPass = null
                                Toast.makeText(
                                    context,
                                    "Updated details for ${updated.fullName}",
                                    Toast.LENGTH_SHORT
                                ).show()
                            }.onFailure { err ->
                                editSeatRoomError = err.localizedMessage ?: "Failed to update database"
                            }
                        }
                    }
                ) {
                    if (isSavingSeatRoom) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            color = WhitePure,
                            strokeWidth = 2.dp
                        )
                        Spacer(Modifier.width(8.dp))
                    }
                    Text(if (isSavingSeatRoom) "Saving..." else "Save", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(
                    enabled = !isSavingSeatRoom,
                    onClick = { editingPass = null }
                ) {
                    Text("Cancel", color = SlateMuted, fontWeight = FontWeight.Bold)
                }
            }
        )
    }
}

@Composable
private fun RejectedQrView(
    reason: String,
    onScanAgain: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Card(
            shape = RoundedCornerShape(22.dp),
            colors = CardDefaults.cardColors(containerColor = RoseSoft),
            border = BorderStroke(1.5.dp, RoseEmergency),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(RoseEmergency.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Block,
                        contentDescription = "Blocked QR",
                        tint = RoseEmergency,
                        modifier = Modifier.size(36.dp)
                    )
                }
                Text(
                    text = "QR Code Rejected",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 20.sp,
                    color = RoseEmergency
                )
                Text(
                    text = reason,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = SlateInk,
                    textAlign = TextAlign.Center
                )
            }
        }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = onScanAgain,
            colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp)
        ) {
            Icon(Icons.Rounded.QrCodeScanner, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Scan Valid Pass", fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }
    }
}

@Composable
private fun SessionSelectorBar(
    activeSession: CheckInSession,
    todayRecords: List<CheckInRecord>,
    onSelectSession: (CheckInSession) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(OrangeSoft)
            .horizontalScroll(rememberScrollState())
            .padding(horizontal = 12.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        CheckInSession.entries.forEach { session ->
            val isSelected = session == activeSession
            val count = todayRecords.count { it.session == session }
            Surface(
                onClick = { onSelectSession(session) },
                color = if (isSelected) OrangePrimary else WhitePure,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(
                    width = 1.5.dp,
                    color = if (isSelected) OrangePrimary else OrangeBorder
                ),
                shadowElevation = if (isSelected) 2.dp else 0.dp
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = sessionIcon(session),
                        contentDescription = null,
                        tint = if (isSelected) WhitePure else OrangePrimary,
                        modifier = Modifier.size(16.dp)
                    )
                    Text(
                        text = session.label,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = if (isSelected) WhitePure else SlateInk
                    )
                    Surface(
                        color = if (isSelected) WhitePure.copy(alpha = 0.25f) else OrangeSoft,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = count.toString(),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (isSelected) WhitePure else OrangeDeep,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CameraPermissionPrompt(onRequestPermission: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Surface(
            shape = CircleShape,
            color = OrangeSoft,
            modifier = Modifier.size(88.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Rounded.QrCodeScanner,
                    contentDescription = null,
                    tint = OrangePrimary,
                    modifier = Modifier.size(44.dp)
                )
            }
        }
        Spacer(Modifier.height(20.dp))
        Text(
            text = "Camera Permission Needed",
            fontSize = 20.sp,
            fontWeight = FontWeight.Bold,
            color = SlateInk
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = "Allow camera access to scan Pilgrim ID QR codes for Prasadam and Class attendance.",
            fontSize = 14.sp,
            color = SlateMuted,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(24.dp))
        Button(
            onClick = onRequestPermission,
            colors = ButtonDefaults.buttonColors(
                containerColor = OrangePrimary,
                contentColor = WhitePure
            ),
            shape = RoundedCornerShape(14.dp),
            contentPadding = PaddingValues(horizontal = 28.dp, vertical = 14.dp)
        ) {
            Text("Allow Camera", fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }
    }
}

@Composable
private fun ScannerLiveView(
    activeSession: CheckInSession,
    torchEnabled: Boolean,
    onToggleTorch: () -> Unit,
    onQrDetected: (String) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(WhitePure)
    ) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(16.dp)
                .clip(RoundedCornerShape(24.dp))
        ) {
            QrCameraPreview(
                isScanningActive = true,
                torchEnabled = torchEnabled,
                onQrDetected = onQrDetected,
                modifier = Modifier.fillMaxSize()
            )
        }

        Card(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp)
                .padding(bottom = 14.dp),
            colors = CardDefaults.cardColors(containerColor = OrangeSoft),
            border = BorderStroke(1.dp, OrangeBorder),
            shape = RoundedCornerShape(18.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Scanning: ${activeSession.actionTitle}",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 14.sp,
                        color = OrangeDeep
                    )
                    Text(
                        text = "Checks & marks automatically • 100% offline",
                        fontSize = 12.sp,
                        color = SlateMuted
                    )
                }
                Spacer(Modifier.width(10.dp))
                OutlinedButton(
                    onClick = onToggleTorch,
                    border = BorderStroke(1.dp, OrangePrimary),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = if (torchEnabled) OrangePrimary else WhitePure,
                        contentColor = if (torchEnabled) WhitePure else OrangePrimary
                    ),
                    shape = RoundedCornerShape(12.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Icon(
                        imageVector = if (torchEnabled) Icons.Rounded.FlashlightOn else Icons.Rounded.FlashlightOff,
                        contentDescription = "Flash",
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(5.dp))
                    Text(
                        text = if (torchEnabled) "ON" else "Flash",
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp
                    )
                }
            }
        }
    }
}

@Composable
private fun ScannedOutcomeView(
    outcome: ScanCheckInOutcome,
    isAdmin: Boolean,
    registeredPasses: List<RegisteredPass>,
    onCallPhone: (String) -> Unit,
    onEditSeatRoom: ((RegisteredPass) -> Unit)? = null,
    onUndo: () -> Unit,
    onScanNext: () -> Unit
) {
    val record = outcome.record
    val isDuplicate = outcome.alreadyTaken
    val isPending = outcome.isPendingPreview
    val session = record.session
    val photoUrl = outcome.passData.photoUrl
    val aadhaarUrl = outcome.passData.aadhaarUrl
    var devoteeBitmap by remember(photoUrl) { mutableStateOf<Bitmap?>(null) }
    var aadhaarBitmap by remember(aadhaarUrl) { mutableStateOf<Bitmap?>(null) }

    LaunchedEffect(photoUrl) {
        devoteeBitmap = if (photoUrl.isNotBlank()) {
            ImageUtils.loadBitmapFromPhotoUrl(photoUrl)
        } else {
            null
        }
    }

    LaunchedEffect(aadhaarUrl) {
        aadhaarBitmap = if (aadhaarUrl.isNotBlank()) {
            ImageUtils.loadBitmapFromPhotoUrl(aadhaarUrl)
        } else {
            null
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Primary Result Banner: Orange for Pending Preview, Green for Newly Marked, Rose for Already Taken
        Surface(
            color = when {
                isPending -> OrangeSoft
                isDuplicate -> RoseSoft
                else -> EmeraldSoft
            },
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(
                2.dp,
                when {
                    isPending -> OrangePrimary
                    isDuplicate -> RoseEmergency
                    else -> EmeraldVerified
                }
            ),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = when {
                        isPending -> Icons.Rounded.HourglassEmpty
                        isDuplicate -> Icons.Rounded.WarningAmber
                        else -> Icons.Rounded.CheckCircle
                    },
                    contentDescription = null,
                    tint = when {
                        isPending -> OrangePrimary
                        isDuplicate -> RoseEmergency
                        else -> EmeraldVerified
                    },
                    modifier = Modifier.size(34.dp)
                )
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = when {
                            isPending -> "PENDING: ${session.label.uppercase()}"
                            isDuplicate -> when (session) {
                                CheckInSession.CHECK_IN -> "ALREADY CHECKED IN!"
                                CheckInSession.CHECK_OUT -> "ALREADY CHECKED OUT!"
                                CheckInSession.CLASS -> "ALREADY MARKED: CLASS!"
                                else -> "ALREADY TAKEN: ${session.label.uppercase()}!"
                            }
                            else -> when (session) {
                                CheckInSession.CHECK_IN -> "CHECK-IN SUCCESSFUL"
                                CheckInSession.CHECK_OUT -> "CHECK-OUT SUCCESSFUL"
                                CheckInSession.CLASS -> "ATTENDANCE MARKED"
                                else -> "${session.label.uppercase()} PRASADAM MARKED"
                            }
                        },
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = when {
                            isPending -> OrangeDeep
                            isDuplicate -> RoseEmergency
                            else -> EmeraldVerified
                        }
                    )
                    Text(
                        text = when {
                            isPending -> "Not scanned yet today for ${session.label}"
                            isDuplicate -> "Already recorded today at ${formatTimeShort(outcome.previousTimeMillis ?: record.timestampMillis)}"
                            else -> "Verified & marked at ${formatTimeShort(record.timestampMillis)}"
                        },
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = when {
                            isPending -> SlateInk
                            isDuplicate -> RoseEmergency
                            else -> SlateInk
                        }
                    )
                }
                if (!isDuplicate && !isPending) {
                    TextButton(onClick = onUndo) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.Undo,
                            contentDescription = "Undo",
                            tint = SlateMuted,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text("Undo", color = SlateMuted, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Devotee Details Card (Orange & White)
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = WhitePure),
            border = BorderStroke(1.5.dp, OrangeBorder),
            shape = RoundedCornerShape(20.dp),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(OrangePrimary)
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = WhitePure.copy(alpha = 0.22f),
                        border = BorderStroke(2.dp, WhitePure),
                        modifier = Modifier.size(62.dp)
                    ) {
                        if (devoteeBitmap != null) {
                            Image(
                                bitmap = devoteeBitmap!!.asImageBitmap(),
                                contentDescription = "Devotee Photo",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                                Icon(
                                    imageVector = Icons.Rounded.Person,
                                    contentDescription = "Devotee",
                                    tint = WhitePure,
                                    modifier = Modifier.size(34.dp)
                                )
                            }
                        }
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = record.fullName,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = WhitePure
                        )
                        if (record.tourName.isNotEmpty()) {
                            Text(
                                text = record.tourName,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = WhitePure.copy(alpha = 0.92f)
                            )
                        }
                    }
                    if (record.passNumber.isNotEmpty()) {
                        Surface(
                            color = WhitePure.copy(alpha = 0.22f),
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text(
                                text = "#${record.passNumber}",
                                color = WhitePure,
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                            )
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (record.phone.isNotEmpty()) {
                        DetailRow("Contact No", record.phone, highlight = true, icon = Icons.Rounded.Phone)
                    }
                    if (outcome.passData.gender.isNotEmpty()) {
                        DetailRow("Gender", outcome.passData.gender, icon = Icons.Rounded.Person)
                    }
                    if (record.leaderName.isNotEmpty()) {
                        DetailRow("Group Leader", record.leaderName, highlight = true, icon = Icons.Rounded.Groups)
                    }

                    if (isAdmin) {
                        val seatDisplay = listOfNotNull(
                            outcome.passData.seatInfo.takeIf { it.isNotBlank() },
                            outcome.passData.pnr.takeIf { it.isNotBlank() }?.let { "PNR: $it" }
                        ).joinToString(" • ").ifEmpty { "Not Assigned" }
                        DetailRow("Train Seat No", seatDisplay, highlight = outcome.passData.seatInfo.isNotBlank(), icon = Icons.Rounded.AirlineSeatReclineNormal)
                        DetailRow(
                            "Seat Type",
                            outcome.passData.travelClass.takeIf { it.isNotBlank() && it != "None" } ?: "Not Assigned",
                            highlight = outcome.passData.travelClass.isNotBlank() && outcome.passData.travelClass != "None",
                            icon = Icons.Rounded.Train
                        )

                        val roomNo = outcome.passData.roomNumber.trim()
                        DetailRow(
                            "Room No",
                            roomNo.ifEmpty { "Not Assigned" },
                            highlight = roomNo.isNotEmpty(),
                            icon = Icons.Rounded.Bed
                        )

                        if (onEditSeatRoom != null) {
                            val currentPassNorm = SupabaseRepository.normalizePassNumber(record.passNumber)
                            val matchedRegistered = registeredPasses.firstOrNull {
                                SupabaseRepository.normalizePassNumber(it.registrationNumber) == currentPassNorm
                            } ?: RegisteredPass(
                                id = "",
                                registrationNumber = record.passNumber,
                                fullName = record.fullName,
                                tourName = record.tourName,
                                phoneNumber = record.phone,
                                leaderName = record.leaderName,
                                seatNumber = outcome.passData.seatInfo,
                                vehicleName = "",
                                status = outcome.passData.status,
                                agreedFee = outcome.passData.agreedFee,
                                paidAmount = outcome.passData.paidAmount,
                                dueAmount = outcome.passData.dueAmount,
                                gender = outcome.passData.gender,
                                seatType = outcome.passData.travelClass,
                                roomNumber = outcome.passData.roomNumber
                            )
                            OutlinedButton(
                                onClick = { onEditSeatRoom(matchedRegistered) },
                                border = BorderStroke(1.dp, OrangePrimary),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Edit,
                                    contentDescription = "Edit Seat or Room",
                                    tint = OrangePrimary,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = "Edit Pilgrim Details",
                                    color = OrangePrimary,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                            }
                        }

                        if (roomNo.isNotEmpty()) {
                            val currentPassNorm = SupabaseRepository.normalizePassNumber(record.passNumber)
                            val roommates = registeredPasses.filter { other ->
                                other.roomNumber.trim().equals(roomNo, ignoreCase = true) &&
                                    other.tourName.equals(record.tourName, ignoreCase = true) &&
                                    SupabaseRepository.normalizePassNumber(other.registrationNumber) != currentPassNorm
                            }
                            Surface(
                                color = OrangeSoft,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, OrangeBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Text(
                                        text = "Roommates in Room $roomNo (${roommates.size})",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = OrangeDeep
                                    )
                                    if (roommates.isEmpty()) {
                                        Text(
                                            text = "এই রুমে অন্য কোনো যাত্রী অ্যাসাইন করা নেই",
                                            fontSize = 12.sp,
                                            color = SlateMuted
                                        )
                                    } else {
                                        roommates.forEach { mate ->
                                            val matePhone = if (mate.phoneNumber.isNotBlank()) " • ${mate.phoneNumber}" else ""
                                            Text(
                                                text = "• ${mate.fullName} (#${mate.registrationNumber})$matePhone",
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = SlateInk
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        // Payment Details Card (Total, Paid, Due)
                        val totalAmt = outcome.passData.agreedFee.toInt()
                        val paidAmt = outcome.passData.paidAmount.toInt()
                        val dueAmt = outcome.passData.dueAmount.toInt()
                        val payStatus = outcome.passData.status.ifBlank { "UNPAID" }.uppercase()
                        Surface(
                            color = WhitePure,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, SlateLightBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "PAYMENT DETAILS",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = SlateMuted
                                    )
                                    Surface(
                                        color = if (dueAmt == 0 && totalAmt > 0) EmeraldSoft else RoseSoft,
                                        shape = RoundedCornerShape(6.dp)
                                    ) {
                                        Text(
                                            text = payStatus,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = if (dueAmt == 0 && totalAmt > 0) EmeraldVerified else RoseEmergency,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column {
                                        Text("Total", fontSize = 10.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
                                        Text("₹$totalAmt", fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                                    }
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text("Paid", fontSize = 10.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
                                        Text("₹$paidAmt", fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = EmeraldVerified)
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text("Due", fontSize = 10.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
                                        Text(
                                            "₹$dueAmt",
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = if (dueAmt > 0) RoseEmergency else SlateMuted
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Today's Full Check-In/Out, Prasadam & Class Status Grid
                    Text(
                        text = "TODAY'S CHECK-IN, PRASADAM & CLASS STATUS",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = SlateMuted,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            SessionStatusTile(
                                session = CheckInSession.CHECK_IN,
                                timeMillis = outcome.todayStatuses[CheckInSession.CHECK_IN],
                                modifier = Modifier.weight(1f)
                            )
                            SessionStatusTile(
                                session = CheckInSession.CHECK_OUT,
                                timeMillis = outcome.todayStatuses[CheckInSession.CHECK_OUT],
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            SessionStatusTile(
                                session = CheckInSession.BREAKFAST,
                                timeMillis = outcome.todayStatuses[CheckInSession.BREAKFAST],
                                modifier = Modifier.weight(1f)
                            )
                            SessionStatusTile(
                                session = CheckInSession.LUNCH,
                                timeMillis = outcome.todayStatuses[CheckInSession.LUNCH],
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            SessionStatusTile(
                                session = CheckInSession.DINNER,
                                timeMillis = outcome.todayStatuses[CheckInSession.DINNER],
                                modifier = Modifier.weight(1f)
                            )
                            SessionStatusTile(
                                session = CheckInSession.CLASS,
                                timeMillis = outcome.todayStatuses[CheckInSession.CLASS],
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    if (aadhaarBitmap != null) {
                        Text(
                            text = "AADHAAR / ID CARD",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = SlateMuted,
                            modifier = Modifier.padding(top = 6.dp)
                        )
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, SlateLightBorder),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(160.dp)
                        ) {
                            Image(
                                bitmap = aadhaarBitmap!!.asImageBitmap(),
                                contentDescription = "Aadhaar ID Card",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    }
                }
            }
        }

        // Action Buttons
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            val callTarget = record.phone
            val ctx = LocalContext.current
            if (callTarget.isNotEmpty()) {
                OutlinedButton(
                    onClick = { onCallPhone(callTarget) },
                    modifier = Modifier.weight(1f),
                    border = BorderStroke(1.5.dp, OrangePrimary),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = WhitePure,
                        contentColor = OrangePrimary
                    ),
                    shape = RoundedCornerShape(14.dp),
                    contentPadding = PaddingValues(vertical = 14.dp)
                ) {
                    Icon(Icons.Rounded.Call, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Call", fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1)
                }

                OutlinedButton(
                    onClick = {
                        val digits = callTarget.filter { it.isDigit() }
                        val waPhone = if (digits.length == 10) "91$digits" else digits
                        if (waPhone.isNotEmpty()) {
                            val msg = buildString {
                                append("Hare Krishna ${record.fullName}! 🙏\n")
                                append("Pass #${record.passNumber} (${record.tourName})")
                                if (outcome.passData.seatInfo.isNotBlank()) {
                                    append("\nSeat: ${outcome.passData.seatInfo}")
                                }
                                if (outcome.passData.roomNumber.isNotBlank()) {
                                    append("\nRoom: ${outcome.passData.roomNumber}")
                                }
                            }
                            val url = "https://wa.me/$waPhone?text=${Uri.encode(msg)}"
                            ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                        }
                    },
                    modifier = Modifier.weight(1.1f),
                    border = BorderStroke(1.5.dp, EmeraldVerified),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = EmeraldSoft,
                        contentColor = EmeraldVerified
                    ),
                    shape = RoundedCornerShape(14.dp),
                    contentPadding = PaddingValues(vertical = 14.dp)
                ) {
                    Icon(Icons.Rounded.Chat, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(5.dp))
                    Text("WhatsApp", fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1)
                }
            }

            Button(
                onClick = onScanNext,
                modifier = Modifier.weight(1.3f),
                colors = ButtonDefaults.buttonColors(
                    containerColor = OrangePrimary,
                    contentColor = WhitePure
                ),
                shape = RoundedCornerShape(14.dp),
                contentPadding = PaddingValues(vertical = 14.dp)
            ) {
                Icon(Icons.Rounded.QrCodeScanner, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Scan Next", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, maxLines = 1)
            }
        }
    }
}

@Composable
private fun SessionStatusTile(
    session: CheckInSession,
    timeMillis: Long?,
    modifier: Modifier = Modifier
) {
    val isDone = timeMillis != null
    Surface(
        modifier = modifier,
        color = if (isDone) EmeraldSoft else OrangeSoft.copy(alpha = 0.5f),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(
            1.dp,
            if (isDone) EmeraldVerified.copy(alpha = 0.5f) else SlateLightBorder
        )
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = sessionIcon(session),
                contentDescription = null,
                tint = if (isDone) EmeraldVerified else SlateMuted,
                modifier = Modifier.size(18.dp)
            )
            Column {
                Text(
                    text = session.label,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDone) EmeraldVerified else SlateInk
                )
                Text(
                    text = if (timeMillis != null) "Done • ${formatTimeShort(timeMillis)}" else "Pending",
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isDone) EmeraldVerified else SlateMuted
                )
            }
        }
    }
}

@Composable
private fun DetailRow(
    label: String,
    value: String,
    highlight: Boolean = false,
    isEmergency: Boolean = false,
    icon: androidx.compose.ui.graphics.vector.ImageVector? = null
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(
                when {
                    isEmergency -> RoseSoft
                    highlight -> OrangeSoft
                    else -> WhitePure
                },
                RoundedCornerShape(10.dp)
            )
            .padding(horizontal = 10.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(7.dp)
        ) {
            if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (isEmergency) RoseEmergency else OrangePrimary,
                    modifier = Modifier.size(16.dp)
                )
            }
            Text(
                text = label.uppercase(),
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = if (isEmergency) RoseEmergency else SlateMuted
            )
        }
        Spacer(Modifier.width(12.dp))
        Text(
            text = value,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            color = when {
                isEmergency -> RoseEmergency
                highlight -> OrangeDeep
                else -> SlateInk
            },
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1f)
        )
    }
    HorizontalDivider(color = SlateLightBorder.copy(alpha = 0.6f))
}

@Composable
private fun RecordsHistoryView(
    todayRecords: List<CheckInRecord>,
    allRecords: List<CheckInRecord>,
    registeredPasses: List<RegisteredPass>,
    activeSession: CheckInSession,
    isAdmin: Boolean,
    initialPendingTab: Boolean,
    sessionFilter: CheckInSession?,
    onSessionFilterChange: (CheckInSession?) -> Unit,
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    onClearAll: () -> Unit,
    onSelectRecord: (CheckInRecord) -> Unit,
    onSelectPendingPass: (RegisteredPass, CheckInSession) -> Unit,
    onCallPhone: (String) -> Unit,
    onEditSeatRoom: ((RegisteredPass) -> Unit)? = null
) {
    var showPendingTab by remember(initialPendingTab) { mutableStateOf(initialPendingTab) }
    val pendingSession = sessionFilter ?: activeSession

    val filtered = remember(allRecords, sessionFilter, searchQuery) {
        val q = searchQuery.trim().lowercase()
        allRecords.filter { rec ->
            if (sessionFilter != null && rec.session != sessionFilter) return@filter false
            if (q.isNotEmpty()) {
                val match = rec.fullName.lowercase().contains(q) ||
                    rec.passNumber.lowercase().contains(q) ||
                    rec.phone.lowercase().contains(q) ||
                    rec.leaderName.lowercase().contains(q)
                if (!match) return@filter false
            }
            true
        }
    }

    val pendingPasses = remember(registeredPasses, todayRecords, pendingSession, searchQuery) {
        val scannedKeys = todayRecords
            .filter { it.session == pendingSession }
            .map { SupabaseRepository.normalizePassNumber(it.passNumber) }
            .toSet()
        val q = searchQuery.trim().lowercase()
        registeredPasses.filter { pass ->
            val key = SupabaseRepository.normalizePassNumber(pass.registrationNumber)
            if (key in scannedKeys) return@filter false
            if (q.isNotEmpty()) {
                val match = pass.fullName.lowercase().contains(q) ||
                    pass.registrationNumber.lowercase().contains(q) ||
                    pass.phoneNumber.lowercase().contains(q) ||
                    pass.leaderName.lowercase().contains(q)
                if (!match) return@filter false
            }
            true
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(WhitePure)
    ) {
        // Today's 6-Session Counter Strip (scrollable)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(OrangeSoft)
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 12.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            CheckInSession.entries.forEach { session ->
                val count = todayRecords.count { it.session == session }
                val isSelected = sessionFilter == session
                Surface(
                    onClick = { onSessionFilterChange(if (isSelected) null else session) },
                    modifier = Modifier.width(78.dp),
                    color = if (isSelected) OrangePrimary else WhitePure,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, if (isSelected) OrangePrimary else OrangeBorder)
                ) {
                    Column(
                        modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = count.toString(),
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (isSelected) WhitePure else OrangePrimary
                        )
                        Text(
                            text = session.label,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isSelected) WhitePure else SlateMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }

        // Scanned vs Pending Toggle
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Surface(
                onClick = { showPendingTab = false },
                modifier = Modifier.weight(1f),
                color = if (!showPendingTab) OrangePrimary else OrangeSoft,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (!showPendingTab) OrangePrimary else OrangeBorder)
            ) {
                Text(
                    text = "Scanned (${filtered.size})",
                    textAlign = TextAlign.Center,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                    color = if (!showPendingTab) WhitePure else OrangeDeep,
                    modifier = Modifier.padding(vertical = 10.dp)
                )
            }
            Surface(
                onClick = { showPendingTab = true },
                modifier = Modifier.weight(1f),
                color = if (showPendingTab) OrangePrimary else OrangeSoft,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, if (showPendingTab) OrangePrimary else OrangeBorder)
            ) {
                Text(
                    text = "Pending ${pendingSession.label} (${pendingPasses.size})",
                    textAlign = TextAlign.Center,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                    color = if (showPendingTab) WhitePure else OrangeDeep,
                    modifier = Modifier.padding(vertical = 10.dp)
                )
            }
        }

        // Search + Clear Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = onSearchChange,
                modifier = Modifier.weight(1f),
                placeholder = { Text("Search name, pass #, mobile...", fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = OrangePrimary) },
                trailingIcon = {
                    if (searchQuery.isNotEmpty()) {
                        IconButton(onClick = { onSearchChange("") }) {
                            Icon(Icons.Rounded.Clear, contentDescription = "Clear", tint = SlateMuted)
                        }
                    }
                },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = OrangePrimary,
                    unfocusedBorderColor = SlateLightBorder,
                    focusedContainerColor = WhitePure,
                    unfocusedContainerColor = OrangeSoft.copy(alpha = 0.4f)
                )
            )
            if (isAdmin && !showPendingTab && allRecords.isNotEmpty()) {
                IconButton(
                    onClick = onClearAll,
                    modifier = Modifier
                        .size(48.dp)
                        .background(RoseSoft, RoundedCornerShape(14.dp))
                ) {
                    Icon(
                        imageVector = Icons.Rounded.DeleteSweep,
                        contentDescription = "Clear All",
                        tint = RoseEmergency
                    )
                }
            }
        }

        if (showPendingTab) {
            if (pendingPasses.isEmpty()) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.padding(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = EmeraldVerified,
                            modifier = Modifier.size(48.dp)
                        )
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = if (registeredPasses.isEmpty()) "No DB passes synced yet" else "All devotees scanned for ${pendingSession.label}!",
                            fontWeight = FontWeight.Bold,
                            color = SlateInk
                        )
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(pendingPasses, key = { it.id }) { pass ->
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onSelectPendingPass(pass, pendingSession) },
                            colors = CardDefaults.cardColors(containerColor = WhitePure),
                            border = BorderStroke(1.dp, RoseEmergency.copy(alpha = 0.35f)),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    color = RoseSoft,
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier.size(40.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            imageVector = Icons.Rounded.WarningAmber,
                                            contentDescription = null,
                                            tint = RoseEmergency,
                                            modifier = Modifier.size(20.dp)
                                        )
                                    }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            text = pass.fullName,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 14.sp,
                                            color = SlateInk,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f, fill = false)
                                        )
                                        Text(
                                            text = "#${pass.registrationNumber}",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = OrangePrimary,
                                            fontFamily = FontFamily.Monospace
                                        )
                                    }
                                    if (pass.phoneNumber.isNotEmpty()) {
                                        Text(
                                            text = "Mobile: ${pass.phoneNumber}",
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = SlateInk
                                        )
                                    }
                                    val subInfo = listOfNotNull(
                                        pass.tourName.takeIf { it.isNotBlank() },
                                        pass.leaderName.takeIf { it.isNotBlank() }?.let { "Leader: $it" }
                                    ).joinToString(" • ")
                                    if (subInfo.isNotEmpty()) {
                                        Text(
                                            text = subInfo,
                                            fontSize = 11.sp,
                                            color = SlateMuted,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                                if (isAdmin && onEditSeatRoom != null) {
                                    IconButton(onClick = { onEditSeatRoom(pass) }) {
                                        Icon(
                                            imageVector = Icons.Rounded.Edit,
                                            contentDescription = "Edit Seat / Room",
                                            tint = OrangeDeep
                                        )
                                    }
                                }
                                if (pass.phoneNumber.isNotEmpty()) {
                                    IconButton(onClick = { onCallPhone(pass.phoneNumber) }) {
                                        Icon(
                                            imageVector = Icons.Rounded.Call,
                                            contentDescription = "Call",
                                            tint = OrangePrimary
                                        )
                                    }
                                }
                            }
                        }
                    }
                    item { Spacer(Modifier.height(12.dp)) }
                }
            }
        } else if (filtered.isEmpty()) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.padding(24.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Person,
                        contentDescription = null,
                        tint = OrangeBorder,
                        modifier = Modifier.size(52.dp)
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = if (allRecords.isEmpty()) "No Prasadam or Class Scans Yet" else "No Matching Records",
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = SlateInk
                    )
                    Text(
                        text = "Select Breakfast, Lunch, Dinner, or Class and scan IDs.",
                        fontSize = 13.sp,
                        color = SlateMuted,
                        textAlign = TextAlign.Center
                    )
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filtered, key = { it.id }) { rec ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSelectRecord(rec) },
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, OrangeBorder.copy(alpha = 0.7f)),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                color = OrangeSoft,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = sessionIcon(rec.session),
                                        contentDescription = null,
                                        tint = OrangePrimary,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = rec.fullName,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = SlateInk,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f, fill = false)
                                    )
                                    if (rec.passNumber.isNotEmpty()) {
                                        Text(
                                            text = "#${rec.passNumber}",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = OrangePrimary,
                                            fontFamily = FontFamily.Monospace
                                        )
                                    }
                                }
                                val phoneSub = if (rec.phone.isNotEmpty()) " • ${rec.phone}" else ""
                                Text(
                                    text = "${rec.session.label} • ${formatTimeShort(rec.timestampMillis)}$phoneSub",
                                    fontSize = 11.sp,
                                    color = SlateMuted
                                )
                            }
                            val callNum = rec.phone
                            if (callNum.isNotEmpty()) {
                                IconButton(onClick = { onCallPhone(callNum) }) {
                                    Icon(
                                        imageVector = Icons.Rounded.Call,
                                        contentDescription = "Call",
                                        tint = OrangePrimary
                                    )
                                }
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(12.dp)) }
            }
        }
    }
}

private fun sessionIcon(session: CheckInSession): ImageVector {
    return when (session) {
        CheckInSession.CHECK_IN -> Icons.AutoMirrored.Rounded.Login
        CheckInSession.CHECK_OUT -> Icons.AutoMirrored.Rounded.Logout
        CheckInSession.BREAKFAST -> Icons.Rounded.FreeBreakfast
        CheckInSession.LUNCH -> Icons.Rounded.LunchDining
        CheckInSession.DINNER -> Icons.Rounded.DinnerDining
        CheckInSession.CLASS -> Icons.Rounded.School
    }
}

private fun formatTimeShort(millis: Long): String {
    if (millis <= 0L) return ""
    return SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date(millis))
}

private fun triggerFeedback(context: Context, isDuplicate: Boolean, tts: TextToSpeech? = null) {
    try {
        if (isDuplicate) {
            ToneGenerator(AudioManager.STREAM_MUSIC, 100).startTone(ToneGenerator.TONE_SUP_ERROR, 450)
        } else {
            ToneGenerator(AudioManager.STREAM_MUSIC, 95).startTone(ToneGenerator.TONE_PROP_ACK, 150)
            tts?.speak("Thank you", TextToSpeech.QUEUE_FLUSH, null, "yatra_thank_you")
        }
    } catch (_: Exception) {
    }
    try {
        val ms = if (isDuplicate) 280L else 90L
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vm?.defaultVibrator?.vibrate(
                VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE)
            )
        } else {
            @Suppress("DEPRECATION")
            val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                v?.vibrate(ms)
            }
        }
    } catch (_: Exception) {
    }
}
