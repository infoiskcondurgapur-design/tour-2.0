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
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.Info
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
                    // TAB 0: DIGITAL PASS & QUICK SEAT/ROOM SUMMARY
                    val photoBmp = remember(activePass.photoUrl) {
                        PilgrimRepository.decodePhotoBitmap(activePass.photoUrl)
                    }
                    Card(
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.5.dp, OrangeBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column {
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
                                    if (photoBmp != null) {
                                        Image(
                                            bitmap = photoBmp.asImageBitmap(),
                                            contentDescription = "Photo",
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize()
                                        )
                                    } else {
                                        Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                                            Icon(Icons.Rounded.Person, contentDescription = null, tint = WhitePure, modifier = Modifier.size(34.dp))
                                        }
                                    }
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            activePass.fullName,
                                            fontSize = 19.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = WhitePure,
                                            modifier = Modifier.weight(1f, fill = false)
                                        )
                                        Icon(
                                            imageVector = Icons.Rounded.Verified,
                                            contentDescription = "Verified",
                                            tint = WhitePure,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                    Text(activePass.tourName, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = WhitePure.copy(alpha = 0.92f))
                                }
                                Surface(color = WhitePure.copy(alpha = 0.22f), shape = RoundedCornerShape(8.dp)) {
                                    Text(
                                        text = "#${activePass.registrationNumber}",
                                        color = WhitePure,
                                        fontWeight = FontWeight.Bold,
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 12.sp,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    )
                                }
                            }

                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                InfoRow("Registered Mobile", activePass.phoneNumber)
                                if (activePass.gender.isNotBlank()) {
                                    InfoRow("Gender / Age", "${activePass.gender}${activePass.age?.let { " • $it yrs" } ?: ""}")
                                }
                                if (activePass.leaderName.isNotBlank()) {
                                    InfoRow("Group Leader", activePass.leaderName)
                                }
                            }
                        }
                    }

                    // Quick Seat & Room Allocation Highlights
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, SlateLightBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(
                                text = "SEAT & ROOM ALLOCATION",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = OrangeDeep
                            )

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                val seatLabel = listOf(activePass.vehicleName, activePass.seatNumber)
                                    .filter { it.isNotBlank() }
                                    .joinToString(" - ")
                                HighlightBox(
                                    icon = Icons.Rounded.AirlineSeatReclineNormal,
                                    label = "Seat / Berth No",
                                    value = seatLabel.ifBlank { "Not Assigned" },
                                    assigned = seatLabel.isNotBlank(),
                                    modifier = Modifier.weight(1f)
                                )
                                HighlightBox(
                                    icon = Icons.Rounded.Bed,
                                    label = "Room No",
                                    value = activePass.roomNumber.ifBlank { "Not Assigned" },
                                    assigned = activePass.roomNumber.isNotBlank(),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }

                1 -> {
                    // TAB 1: TOUR SCHEDULE, JOURNEY & PAYMENT SUMMARY
                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, OrangeBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Rounded.Train, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                Text("TOUR SCHEDULE & BOARDING", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = OrangeDeep)
                            }
                            InfoRow("Tour", activePass.tourName)
                            if (activeTour != null) {
                                if (activeTour.destination.isNotBlank()) InfoRow("Destination", activeTour.destination)
                                if (activeTour.startDate.isNotBlank()) {
                                    InfoRow("Yatra Dates", "${activeTour.startDate} to ${activeTour.endDate}")
                                }
                                if (activeTour.trainNumber.isNotBlank() || activeTour.trainName.isNotBlank()) {
                                    InfoRow("Train", "${activeTour.trainNumber} ${activeTour.trainName}".trim())
                                }
                            }
                            if (activePass.boardingStation.isNotBlank()) {
                                InfoRow("Boarding Station", activePass.boardingStation)
                            }
                            InfoRow(
                                "Seat Type",
                                activePass.seatType.takeIf { it.isNotBlank() && it != "None" } ?: "Not Assigned"
                            )
                            if (activePass.pnrNumber.isNotBlank()) {
                                InfoRow("PNR Number", activePass.pnrNumber)
                            }
                        }
                    }

                    // Payment Status Card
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
                                    Text("PAYMENT STATUS", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = SlateMuted)
                                }
                                Surface(
                                    color = if (dueAmt == 0 && totalAmt > 0) EmeraldSoft else RoseSoft,
                                    shape = RoundedCornerShape(8.dp)
                                ) {
                                    Text(
                                        text = if (dueAmt == 0 && totalAmt > 0) "PAID IN FULL" else "DUE: ₹$dueAmt",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = if (dueAmt == 0 && totalAmt > 0) EmeraldVerified else RoseEmergency,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text("Total Fee", fontSize = 11.sp, color = SlateMuted)
                                    Text("₹$totalAmt", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, color = SlateInk)
                                }
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("Paid", fontSize = 11.sp, color = SlateMuted)
                                    Text("₹$paidAmt", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, color = EmeraldVerified)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Balance Due", fontSize = 11.sp, color = SlateMuted)
                                    Text(
                                        "₹$dueAmt",
                                        fontSize = 17.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = if (dueAmt > 0) RoseEmergency else SlateMuted
                                    )
                                }
                            }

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
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(
                                text = "24x7 YATRA HELPLINE (ক্লিক করে কল করুন)",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = OrangeDeep
                            )
                            PilgrimRepository.HELPLINE_NUMBERS.forEach { (label, number) ->
                                OutlinedButton(
                                    onClick = { dialPhone(number) },
                                    shape = RoundedCornerShape(12.dp),
                                    border = BorderStroke(1.dp, OrangeBorder),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Icon(Icons.Rounded.Call, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = "$label: $number",
                                        fontWeight = FontWeight.Bold,
                                        color = SlateInk,
                                        fontSize = 13.sp
                                    )
                                }
                            }
                            if (activePass.leaderName.isNotBlank()) {
                                HorizontalDivider(color = SlateLightBorder)
                                InfoRow("Your Group Leader", activePass.leaderName)
                            }
                        }
                    }

                    Card(
                        shape = RoundedCornerShape(18.dp),
                        colors = CardDefaults.cardColors(containerColor = WhitePure),
                        border = BorderStroke(1.dp, SlateLightBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Rounded.DirectionsBus, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(18.dp))
                                Text("IMPORTANT YATRA GUIDELINES", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = OrangeDeep)
                            }
                            listOf(
                                "Carry Original Govt Photo ID (Aadhaar / Voter ID) during train & hotel check-in.",
                                "Keep your Luggage Tagged with your Reg No & Emergency Phone.",
                                "Reach the boarding station or temple gate at least 30 minutes before departure.",
                                "Follow group leader announcements for prasadam & darshan timings."
                            ).forEach { tip ->
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Top) {
                                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = EmeraldVerified, modifier = Modifier.size(15.dp).padding(top = 2.dp))
                                    Text(tip, fontSize = 12.sp, color = SlateInk)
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
                    Text(
                        text = "আপনার রেজিস্টার্ড মোবাইল নম্বর এবং জন্ম সাল (যেমন: 1985) দিয়ে লগইন করুন — শুধুমাত্র আপনার তথ্যই দেখতে পারবেন।",
                        fontSize = 13.sp,
                        color = SlateMuted,
                        textAlign = TextAlign.Center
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
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, fontSize = 12.sp, color = SlateMuted, fontWeight = FontWeight.SemiBold)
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
