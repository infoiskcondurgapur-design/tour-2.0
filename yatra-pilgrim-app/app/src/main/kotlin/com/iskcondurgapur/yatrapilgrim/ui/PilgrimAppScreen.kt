package com.iskcondurgapur.yatrapilgrim.ui

import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.AirlineSeatReclineNormal
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Bed
import androidx.compose.material.icons.rounded.Cake
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.ConfirmationNumber
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Phone
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.SupportAgent
import androidx.compose.material.icons.rounded.Train
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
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
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.iskcondurgapur.yatrapilgrim.R
import com.iskcondurgapur.yatrapilgrim.data.PilgrimLookupResult
import com.iskcondurgapur.yatrapilgrim.data.PilgrimPass
import com.iskcondurgapur.yatrapilgrim.data.PilgrimRepository
import com.iskcondurgapur.yatrapilgrim.data.TourDetails
import com.iskcondurgapur.yatrapilgrim.ui.theme.EmeraldSoft
import com.iskcondurgapur.yatrapilgrim.ui.theme.EmeraldVerified
import com.iskcondurgapur.yatrapilgrim.ui.theme.OrangeBorder
import com.iskcondurgapur.yatrapilgrim.ui.theme.OrangeContainer
import com.iskcondurgapur.yatrapilgrim.ui.theme.OrangeDeep
import com.iskcondurgapur.yatrapilgrim.ui.theme.OrangePrimary
import com.iskcondurgapur.yatrapilgrim.ui.theme.OrangeSoft
import com.iskcondurgapur.yatrapilgrim.ui.theme.RoseEmergency
import com.iskcondurgapur.yatrapilgrim.ui.theme.RoseSoft
import com.iskcondurgapur.yatrapilgrim.ui.theme.SlateInk
import com.iskcondurgapur.yatrapilgrim.ui.theme.SlateLightBorder
import com.iskcondurgapur.yatrapilgrim.ui.theme.SlateMuted
import com.iskcondurgapur.yatrapilgrim.ui.theme.WhitePure
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PilgrimAppScreen() {
    val context = LocalContext.current
    val repo = remember { PilgrimRepository(context) }
    val scope = rememberCoroutineScope()

    var savedMobile by remember { mutableStateOf(repo.getSavedMobile()) }
    var savedBirthYear by remember { mutableStateOf(repo.getSavedBirthYear()) }
    var passes by remember { mutableStateOf(repo.loadCachedPasses()) }
    var tours by remember { mutableStateOf(repo.loadCachedTours()) }
    var selectedPassIndex by remember { mutableIntStateOf(0) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var isRefreshing by remember { mutableStateOf(false) }
    var isFromCache by remember { mutableStateOf(false) }

    var mobileInput by remember { mutableStateOf(savedMobile ?: "") }
    var birthYearInput by remember { mutableStateOf(savedBirthYear ?: "") }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val dialPhone: (String) -> Unit = { phone ->
        val clean = phone.filter { it.isDigit() || it == '+' }
        if (clean.isNotEmpty()) {
            context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clean")))
        }
    }

    val performLookup: (String, String) -> Unit = { mobile, birthYear ->
        isLoading = true
        errorMessage = null
        scope.launch {
            when (val res = repo.lookupByMobileAndBirthYear(mobile, birthYear)) {
                is PilgrimLookupResult.Success -> {
                    passes = res.passes
                    tours = res.tours
                    isFromCache = res.fromCache
                    savedMobile = repo.getSavedMobile()
                    savedBirthYear = repo.getSavedBirthYear()
                    selectedPassIndex = 0
                }
                is PilgrimLookupResult.NotFound -> {
                    errorMessage = res.message
                }
                is PilgrimLookupResult.Error -> {
                    errorMessage = res.message
                }
            }
            isLoading = false
        }
    }

    LaunchedEffect(savedMobile, savedBirthYear) {
        if (savedMobile != null && savedBirthYear != null && !isRefreshing) {
            isRefreshing = true
            when (val res = repo.lookupByMobileAndBirthYear(savedMobile!!, savedBirthYear!!)) {
                is PilgrimLookupResult.Success -> {
                    passes = res.passes
                    tours = res.tours
                    isFromCache = res.fromCache
                }
                else -> {}
            }
            isRefreshing = false
        }
    }

    if (savedMobile == null || savedBirthYear == null || passes.isEmpty()) {
        PilgrimLoginScreen(
            mobileInput = mobileInput,
            onMobileChange = {
                mobileInput = it.filter { ch -> ch.isDigit() || ch == '+' }.take(13)
                errorMessage = null
            },
            birthYearInput = birthYearInput,
            onBirthYearChange = {
                birthYearInput = it.filter { ch -> ch.isDigit() }.take(4)
                errorMessage = null
            },
            isLoading = isLoading,
            errorMessage = errorMessage,
            onSubmit = { performLookup(mobileInput, birthYearInput) }
        )
        return
    }

    val activePass = passes.getOrElse(selectedPassIndex) { passes.first() }
    val activeTour = tours.firstOrNull { it.name.equals(activePass.tourName, ignoreCase = true) }

    Scaffold(
        containerColor = OrangeSoft,
        topBar = {
            CenterAlignedTopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = OrangePrimary,
                    titleContentColor = WhitePure
                ),
                title = {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("Yatra Pilgrim Pass", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                        Text(
                            text = "ISKCON Durgapur • Pilgrim Portal",
                            fontSize = 11.sp,
                            color = WhitePure.copy(alpha = 0.92f)
                        )
                    }
                },
                actions = {
                    IconButton(
                        enabled = !isRefreshing,
                        onClick = {
                            if (savedMobile != null && savedBirthYear != null) {
                                isRefreshing = true
                                scope.launch {
                                    when (val res = repo.lookupByMobileAndBirthYear(savedMobile!!, savedBirthYear!!)) {
                                        is PilgrimLookupResult.Success -> {
                                            passes = res.passes
                                            tours = res.tours
                                            isFromCache = res.fromCache
                                        }
                                        else -> {}
                                    }
                                    isRefreshing = false
                                }
                            }
                        }
                    ) {
                        if (isRefreshing) {
                            CircularProgressIndicator(
                                color = WhitePure,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(18.dp)
                            )
                        } else {
                            Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = WhitePure)
                        }
                    }
                    IconButton(onClick = {
                        repo.logout()
                        savedMobile = null
                        savedBirthYear = null
                        passes = emptyList()
                        mobileInput = ""
                        birthYearInput = ""
                        errorMessage = null
                        selectedTab = 0
                    }) {
                        Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = "Logout", tint = WhitePure)
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(
                containerColor = WhitePure,
                tonalElevation = 2.dp
            ) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Rounded.Badge, contentDescription = "Pass") },
                    label = { Text("My Pass", fontWeight = FontWeight.Bold) },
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
                    icon = { Icon(Icons.Rounded.Schedule, contentDescription = "Schedule") },
                    label = { Text("Schedule", fontWeight = FontWeight.Bold) },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = OrangePrimary,
                        selectedTextColor = OrangePrimary,
                        indicatorColor = OrangeContainer,
                        unselectedIconColor = SlateMuted,
                        unselectedTextColor = SlateMuted
                    )
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Rounded.SupportAgent, contentDescription = "Helpline") },
                    label = { Text("Helpline", fontWeight = FontWeight.Bold) },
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
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Synced / Offline Availability Badge
            Surface(
                color = EmeraldSoft,
                shape = RoundedCornerShape(50),
                border = BorderStroke(1.dp, EmeraldVerified.copy(alpha = 0.35f))
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.CloudDone,
                        contentDescription = null,
                        tint = EmeraldVerified,
                        modifier = Modifier.size(15.dp)
                    )
                    Text(
                        text = if (isFromCache) "Offline Mode • Cached Pass" else "Available Offline • Synced",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = EmeraldVerified
                    )
                }
            }

            if (passes.size > 1) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    passes.forEachIndexed { idx, p ->
                        FilterChip(
                            selected = idx == selectedPassIndex,
                            onClick = { selectedPassIndex = idx },
                            label = { Text("${p.fullName} (#${p.registrationNumber})", fontSize = 12.sp, fontWeight = FontWeight.SemiBold) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = OrangePrimary,
                                selectedLabelColor = WhitePure,
                                containerColor = WhitePure,
                                labelColor = OrangeDeep
                            )
                        )
                    }
                }
            }

            when (selectedTab) {
                0 -> {
                    // TAB 0: TICKET-STYLE DIGITAL QR PASS
                    val photoBmp = remember(activePass.photoUrl) {
                        PilgrimRepository.decodePhotoBitmap(activePass.photoUrl)
                    }
                    val qrBmp = remember(activePass.id, activePass.registrationNumber, activePass.seatNumber, activePass.roomNumber, activePass.status) {
                        PilgrimRepository.generateQrBitmap(activePass, activeTour, 512)
                    }
                    val seatLabel = listOf(activePass.vehicleName, activePass.seatNumber)
                        .filter { it.isNotBlank() }
                        .joinToString(" - ")
                        .ifBlank { "Not Assigned" }
                    val roomLabel = activePass.roomNumber.ifBlank { "Not Assigned" }

                    Card(
                        shape = RoundedCornerShape(22.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.5.dp, OrangeBorder),
                        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "ISKCON DURGAPUR YATRA",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = OrangeDeep,
                                    letterSpacing = 0.8.sp
                                )
                                Surface(
                                    color = EmeraldVerified,
                                    shape = RoundedCornerShape(50)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.Verified,
                                            contentDescription = null,
                                            tint = WhitePure,
                                            modifier = Modifier.size(13.dp)
                                        )
                                        Text(
                                            text = "VERIFIED",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = WhitePure
                                        )
                                    }
                                }
                            }

                            Text(
                                text = activePass.tourName,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = SlateInk
                            )

                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = OrangeSoft,
                                    border = BorderStroke(1.5.dp, OrangeBorder),
                                    modifier = Modifier.size(54.dp)
                                ) {
                                    if (photoBmp != null) {
                                        Image(
                                            bitmap = photoBmp.asImageBitmap(),
                                            contentDescription = "Photo",
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize()
                                        )
                                    } else {
                                        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                                            Icon(Icons.Rounded.Person, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(30.dp))
                                        }
                                    }
                                }
                                Column {
                                    Text(
                                        text = activePass.fullName,
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = SlateInk
                                    )
                                    Text(
                                        text = "(#${activePass.registrationNumber})",
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        fontFamily = FontFamily.Monospace,
                                        color = SlateMuted
                                    )
                                }
                            }

                            HorizontalDivider(color = SlateLightBorder)

                            InfoRow(
                                label = "Group Leader",
                                value = activePass.leaderName.ifBlank { "Not Assigned" },
                                icon = Icons.Rounded.Groups
                            )
                            InfoRow(
                                label = "Bus/Train Seat",
                                value = seatLabel,
                                icon = Icons.Rounded.AirlineSeatReclineNormal
                            )
                            InfoRow(
                                label = "Room",
                                value = roomLabel,
                                icon = Icons.Rounded.Bed
                            )

                            HorizontalDivider(color = OrangeBorder)

                            if (qrBmp != null) {
                                Column(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Surface(
                                        color = WhitePure,
                                        shape = RoundedCornerShape(16.dp),
                                        border = BorderStroke(1.5.dp, OrangeBorder)
                                    ) {
                                        Image(
                                            bitmap = qrBmp.asImageBitmap(),
                                            contentDescription = "Yatra QR Pass",
                                            modifier = Modifier
                                                .padding(10.dp)
                                                .size(180.dp)
                                        )
                                    }
                                    Text(
                                        text = "Present pass at boarding & check-in",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = SlateMuted,
                                        textAlign = TextAlign.Center
                                    )
                                }
                            }
                        }
                    }
                }

                1 -> {
                    // TAB 1: TOUR SCHEDULE & BOARDING + PAYMENT SUMMARY
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, OrangeBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(OrangePrimary)
                                    .padding(horizontal = 16.dp, vertical = 12.dp)
                            ) {
                                Text(
                                    text = activePass.tourName,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = WhitePure
                                )
                            }
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                if (activeTour != null) {
                                    if (activeTour.destination.isNotBlank()) {
                                        InfoRow("Destination", activeTour.destination, Icons.Rounded.LocationOn)
                                    }
                                    if (activeTour.startDate.isNotBlank()) {
                                        InfoRow("Dates", "${activeTour.startDate} – ${activeTour.endDate}", Icons.Rounded.CalendarMonth)
                                    }
                                    if (activeTour.trainNumber.isNotBlank() || activeTour.trainName.isNotBlank()) {
                                        InfoRow("Train", "${activeTour.trainNumber} ${activeTour.trainName}".trim(), Icons.Rounded.Train)
                                    }
                                }
                                if (activePass.boardingStation.isNotBlank()) {
                                    InfoRow("Boarding Station", activePass.boardingStation, Icons.Rounded.DirectionsBus)
                                }
                                val seatLabel = listOf(activePass.vehicleName, activePass.seatNumber)
                                    .filter { it.isNotBlank() }
                                    .joinToString(" / ")
                                    .ifBlank { "Not Assigned" }
                                InfoRow("Coach & Seat", seatLabel, Icons.Rounded.AirlineSeatReclineNormal)
                                InfoRow("Room No", activePass.roomNumber.ifBlank { "Not Assigned" }, Icons.Rounded.Bed)
                                InfoRow("Group Leader", activePass.leaderName.ifBlank { "Not Assigned" }, Icons.Rounded.Groups)
                                if (activePass.pnrNumber.isNotBlank()) {
                                    InfoRow("PNR Number", activePass.pnrNumber, Icons.Rounded.ConfirmationNumber)
                                }
                            }
                        }
                    }

                    // Payment Summary Card
                    val totalAmt = activePass.agreedFee.toInt()
                    val paidAmt = activePass.paidAmount.toInt()
                    val dueAmt = activePass.dueAmount.toInt()
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.5.dp, if (dueAmt > 0) RoseEmergency.copy(alpha = 0.5f) else EmeraldVerified.copy(alpha = 0.5f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Icon(Icons.Rounded.Payments, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                    Text("Payment Summary", fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                                }
                                Surface(
                                    color = if (dueAmt == 0 && totalAmt > 0) EmeraldSoft else RoseSoft,
                                    shape = RoundedCornerShape(50)
                                ) {
                                    Text(
                                        text = if (dueAmt == 0 && totalAmt > 0) "PAID" else "DUE ₹$dueAmt",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = if (dueAmt == 0 && totalAmt > 0) EmeraldVerified else RoseEmergency,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }

                            HorizontalDivider(color = SlateLightBorder)
                            InfoRow("Total", "₹$totalAmt")
                            InfoRow("Paid", "₹$paidAmt")
                            InfoRow("Due", "₹$dueAmt")

                            if (dueAmt > 0) {
                                Surface(color = RoseSoft, shape = RoundedCornerShape(10.dp), modifier = Modifier.fillMaxWidth()) {
                                    Text(
                                        text = "আপনার ₹$dueAmt বকেয়া রয়েছে। পেমেন্ট বা তথ্যের জন্য Helpline ট্যাবে যোগাযোগ করুন।",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = RoseEmergency,
                                        modifier = Modifier.padding(10.dp)
                                    )
                                }
                            }
                        }
                    }

                    if ((activeTour?.notes?.isNotBlank() == true) || activePass.notes.isNotBlank()) {
                        Card(
                            shape = RoundedCornerShape(18.dp),
                            colors = CardDefaults.cardColors(containerColor = WhitePure),
                            border = BorderStroke(1.dp, SlateLightBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Icon(Icons.Rounded.Info, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                    Text("YATRA NOTES", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = OrangeDeep)
                                }
                                if (activeTour != null && activeTour.notes.isNotBlank()) {
                                    Text(activeTour.notes, fontSize = 12.sp, color = SlateInk)
                                }
                                if (activePass.notes.isNotBlank()) {
                                    Text("Note: ${activePass.notes}", fontSize = 12.sp, color = SlateInk)
                                }
                            }
                        }
                    }
                }

                else -> {
                    // TAB 2: 24x7 HELPLINE & GUIDELINES
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.5.dp, OrangeBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Icon(Icons.Rounded.SupportAgent, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(20.dp))
                                    Text("24x7 Yatra Helpline", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                                }
                                Surface(color = OrangeSoft, shape = RoundedCornerShape(50)) {
                                    Text(
                                        text = "Emergency",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = OrangeDeep,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }
                            PilgrimRepository.HELPLINE_NUMBERS.forEach { (label, number) ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(label, fontSize = 11.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
                                        Text(number, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                                    }
                                    Surface(
                                        onClick = { dialPhone(number) },
                                        shape = CircleShape,
                                        color = OrangePrimary,
                                        modifier = Modifier.size(42.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Rounded.Call, contentDescription = "Call $label", tint = WhitePure, modifier = Modifier.size(20.dp))
                                        }
                                    }
                                }
                                HorizontalDivider(color = SlateLightBorder)
                            }
                            if (activePass.leaderName.isNotBlank()) {
                                Surface(
                                    color = OrangeSoft,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.padding(12.dp)) {
                                        Text("Group Leader: ${activePass.leaderName}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = SlateInk)
                                        Text("Contact for Group Coordination", fontSize = 11.sp, color = SlateMuted)
                                    }
                                }
                            }
                        }
                    }

                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, SlateLightBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Rounded.DirectionsBus, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                Text("Important Yatra Guidelines", fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                            }
                            listOf(
                                "Carry Original Govt ID" to "Aadhaar card, Voter ID, or Passport required",
                                "Keep Luggage Tagged" to "Ensure name, reg no & emergency phone on tags",
                                "Boarding 30 mins early" to "Report early at designated assembly points",
                                "Prasadam Timing" to "Follow group leader meal & darshan timings"
                            ).forEach { (title, sub) ->
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp).padding(top = 2.dp))
                                    Column {
                                        Text(title, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = SlateInk)
                                        Text(sub, fontSize = 11.sp, color = SlateMuted)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun PilgrimLoginScreen(
    mobileInput: String,
    onMobileChange: (String) -> Unit,
    birthYearInput: String,
    onBirthYearChange: (String) -> Unit,
    isLoading: Boolean,
    errorMessage: String?,
    onSubmit: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(OrangeSoft)
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Image(
                painter = painterResource(id = R.drawable.bhaktiyatra_logo),
                contentDescription = "BhaktiYatra Logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(88.dp)
                    .clip(RoundedCornerShape(22.dp))
            )

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("ISKCON Durgapur Yatra", fontSize = 23.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                Text(
                    "ACCESS YOUR DIGITAL YATRA PASS",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = OrangeDeep,
                    letterSpacing = 1.sp
                )
            }

            Card(
                shape = RoundedCornerShape(22.dp),
                colors = CardDefaults.cardColors(containerColor = WhitePure),
                border = BorderStroke(1.5.dp, OrangeBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Surface(color = OrangePrimary, shape = CircleShape, modifier = Modifier.size(7.dp)) {}
                        Text("PILGRIM LOGIN", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = SlateMuted, letterSpacing = 0.8.sp)
                    }
                    Text(
                        text = "আপনার রেজিস্টার্ড মোবাইল নম্বর এবং জন্ম সাল (যেমন: 1985) দিয়ে লগইন করুন।",
                        fontSize = 12.sp,
                        color = SlateMuted
                    )

                    if (errorMessage != null) {
                        Surface(
                            color = RoseSoft,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, RoseEmergency),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = RoseEmergency, modifier = Modifier.size(18.dp))
                                Text(errorMessage, color = RoseEmergency, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }

                    OutlinedTextField(
                        value = mobileInput,
                        onValueChange = onMobileChange,
                        label = { Text("10-Digit Mobile Number") },
                        leadingIcon = { Icon(Icons.Rounded.Phone, contentDescription = null, tint = OrangePrimary) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone, imeAction = ImeAction.Next),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = OrangePrimary,
                            unfocusedBorderColor = SlateLightBorder,
                            focusedLabelColor = OrangePrimary
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = birthYearInput,
                        onValueChange = onBirthYearChange,
                        label = { Text("Birth Year (জন্ম সাল, e.g. 1985)") },
                        leadingIcon = { Icon(Icons.Rounded.Cake, contentDescription = null, tint = OrangePrimary) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { onSubmit() }),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = OrangePrimary,
                            unfocusedBorderColor = SlateLightBorder,
                            focusedLabelColor = OrangePrimary
                        ),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    Button(
                        enabled = !isLoading,
                        onClick = onSubmit,
                        colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(color = WhitePure, strokeWidth = 2.5.dp, modifier = Modifier.size(20.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Checking...", fontWeight = FontWeight.Bold)
                        } else {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("View My Yatra Pass", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun InfoRow(
    label: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector? = null
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (icon != null) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = OrangePrimary,
                    modifier = Modifier.size(18.dp)
                )
            }
            Text(label, fontSize = 12.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
        }
        Spacer(Modifier.width(8.dp))
        Text(value, fontSize = 13.sp, color = SlateInk, fontWeight = FontWeight.Bold, textAlign = TextAlign.End)
    }
}

@Composable
private fun HighlightBox(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    value: String,
    assigned: Boolean,
    modifier: Modifier = Modifier
) {
    Surface(
        color = if (assigned) OrangeSoft else SlateLightBorder.copy(alpha = 0.35f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, if (assigned) OrangeBorder else SlateLightBorder),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Icon(icon, contentDescription = null, tint = if (assigned) OrangePrimary else SlateMuted, modifier = Modifier.size(16.dp))
                Text(label, fontSize = 11.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
            }
            Text(
                text = value,
                fontSize = 15.sp,
                fontWeight = FontWeight.ExtraBold,
                color = if (assigned) OrangeDeep else SlateMuted
            )
        }
    }
}
