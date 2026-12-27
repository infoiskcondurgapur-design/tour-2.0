package com.iskcondurgapur.yatrascanner.ui.registration

import android.graphics.Bitmap
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.iskcondurgapur.yatrascanner.data.CreateRegistrationResult
import com.iskcondurgapur.yatrascanner.data.ImageUtils
import com.iskcondurgapur.yatrascanner.data.NewRegistrationInput
import com.iskcondurgapur.yatrascanner.data.RegisteredPass
import com.iskcondurgapur.yatrascanner.data.SupabaseRepository
import com.iskcondurgapur.yatrascanner.data.TourInfo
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
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RegistrationScreen(
    tours: List<TourInfo>,
    supabaseRepo: SupabaseRepository,
    onRegistrationCreated: (RegisteredPass) -> Unit,
    onRefreshTours: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val scrollState = rememberScrollState()

    var selectedTour by remember { mutableStateOf<TourInfo?>(null) }
    var tourMenuExpanded by remember { mutableStateOf(false) }

    var fullName by remember { mutableStateOf("") }
    var phoneNumber by remember { mutableStateOf("") }
    var sameAsPhone by remember { mutableStateOf(true) }
    var whatsappNumber by remember { mutableStateOf("") }
    var gender by remember { mutableStateOf("Male") }
    var ageText by remember { mutableStateOf("") }
    var leaderName by remember { mutableStateOf("") }
    var address by remember { mutableStateOf("") }
    var agreedFeeText by remember { mutableStateOf("") }
    var paidAmountText by remember { mutableStateOf("0") }
    var paymentMethod by remember { mutableStateOf("Cash") }
    var vehicleName by remember { mutableStateOf("") }
    var seatNumber by remember { mutableStateOf("") }
    var roomNumber by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var photoBase64 by remember { mutableStateOf("") }
    var photoPreviewBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var aadhaarBase64 by remember { mutableStateOf("") }
    var aadhaarPreviewBitmap by remember { mutableStateOf<Bitmap?>(null) }

    val cameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview()
    ) { bmp ->
        if (bmp != null) {
            photoPreviewBitmap = bmp
            photoBase64 = ImageUtils.encodeBitmapToDataUri(bmp)
        }
    }

    val galleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            val encoded = ImageUtils.uriToDataUri(context, uri)
            if (encoded != null) {
                photoBase64 = encoded
                scope.launch {
                    photoPreviewBitmap = ImageUtils.loadBitmapFromPhotoUrl(encoded)
                }
            }
        }
    }

    val aadhaarCameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview()
    ) { bmp ->
        if (bmp != null) {
            aadhaarPreviewBitmap = bmp
            aadhaarBase64 = ImageUtils.encodeBitmapToDataUri(bmp, maxDim = 540, quality = 65)
        }
    }

    val aadhaarGalleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            val encoded = ImageUtils.uriToDataUri(context, uri, maxDim = 540, quality = 65)
            if (encoded != null) {
                aadhaarBase64 = encoded
                scope.launch {
                    aadhaarPreviewBitmap = ImageUtils.loadBitmapFromPhotoUrl(encoded)
                }
            }
        }
    }

    var isSubmitting by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var createdPass by remember { mutableStateOf<RegisteredPass?>(null) }

    LaunchedEffect(tours) {
        if (selectedTour == null && tours.isNotEmpty()) {
            val defaultTour = tours.firstOrNull { it.status == "registration_open" } ?: tours.first()
            selectedTour = defaultTour
            if (agreedFeeText.isBlank() && defaultTour.defaultFee > 0) {
                agreedFeeText = defaultTour.defaultFee.toInt().toString()
            }
        }
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = OrangePrimary,
        unfocusedBorderColor = SlateLightBorder,
        focusedLabelColor = OrangePrimary,
        focusedTextColor = SlateInk,
        unfocusedTextColor = SlateInk
    )

    if (createdPass != null) {
        val pass = createdPass!!
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = EmeraldSoft),
                border = BorderStroke(1.5.dp, EmeraldVerified),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(56.dp)
                            .clip(CircleShape)
                            .background(EmeraldVerified.copy(alpha = 0.15f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = "Success",
                            tint = EmeraldVerified,
                            modifier = Modifier.size(34.dp)
                        )
                    }
                    Text(
                        text = "Registration Saved!",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 20.sp,
                        color = EmeraldVerified
                    )
                    Surface(
                        color = WhitePure,
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, EmeraldVerified.copy(alpha = 0.4f))
                    ) {
                        Text(
                            text = "Pass #${pass.registrationNumber}",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp,
                            color = SlateInk,
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                        )
                    }
                    Text(
                        text = "${pass.fullName} • ${pass.tourName}",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = SlateInk
                    )
                    Text(
                        text = "Phone: ${pass.phoneNumber} • Status: ${pass.status.uppercase()}",
                        fontSize = 13.sp,
                        color = SlateMuted
                    )
                    Text(
                        text = "Fee: ₹${pass.agreedFee.toInt()} | Paid: ₹${pass.paidAmount.toInt()} | Due: ₹${pass.dueAmount.toInt()}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = SlateInk
                    )
                }
            }

            Button(
                onClick = {
                    createdPass = null
                    fullName = ""
                    phoneNumber = ""
                    whatsappNumber = ""
                    ageText = ""
                    address = ""
                    paidAmountText = "0"
                    vehicleName = ""
                    seatNumber = ""
                    roomNumber = ""
                    notes = ""
                    photoBase64 = ""
                    photoPreviewBitmap = null
                    aadhaarBase64 = ""
                    aadhaarPreviewBitmap = null
                    errorMessage = null
                },
                colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
            ) {
                Icon(Icons.Rounded.PersonAdd, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Register Another Devotee", fontWeight = FontWeight.Bold, fontSize = 15.sp)
            }
        }
        return
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(scrollState)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Header banner
        Surface(
            color = OrangeSoft,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, OrangeBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Admin New Registration",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = OrangeDeep
                    )
                    Text(
                        text = "Directly saves to Supabase database",
                        fontSize = 12.sp,
                        color = SlateMuted
                    )
                }
                OutlinedButton(
                    onClick = onRefreshTours,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, OrangeBorder)
                ) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = OrangePrimary, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Sync", fontSize = 12.sp, color = OrangePrimary, fontWeight = FontWeight.Bold)
                }
            }
        }

        if (errorMessage != null) {
            Surface(
                color = RoseSoft,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, RoseEmergency),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = RoseEmergency)
                    Text(
                        text = errorMessage!!,
                        color = RoseEmergency,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // Devotee Photo picker
        Surface(
            color = WhitePure,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, SlateLightBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(OrangeContainer),
                    contentAlignment = Alignment.Center
                ) {
                    if (photoPreviewBitmap != null) {
                        Image(
                            bitmap = photoPreviewBitmap!!.asImageBitmap(),
                            contentDescription = "Devotee Photo",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Rounded.Person,
                            contentDescription = "No Photo",
                            tint = OrangePrimary,
                            modifier = Modifier.size(32.dp)
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Devotee Photo (Optional)",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = SlateInk
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { cameraLauncher.launch(null) },
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, OrangeBorder)
                        ) {
                            Icon(Icons.Rounded.CameraAlt, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Camera", fontSize = 12.sp, color = OrangePrimary, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { galleryLauncher.launch("image/*") },
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, SlateLightBorder)
                        ) {
                            Icon(Icons.Rounded.PhotoLibrary, contentDescription = null, tint = SlateInk, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Gallery", fontSize = 12.sp, color = SlateInk, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Aadhaar / ID Card Upload
        Surface(
            color = WhitePure,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, SlateLightBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(width = 84.dp, height = 56.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(OrangeContainer),
                        contentAlignment = Alignment.Center
                    ) {
                        if (aadhaarPreviewBitmap != null) {
                            Image(
                                bitmap = aadhaarPreviewBitmap!!.asImageBitmap(),
                                contentDescription = "Aadhaar ID",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Rounded.Badge,
                                contentDescription = "No Aadhaar ID",
                                tint = OrangePrimary,
                                modifier = Modifier.size(30.dp)
                            )
                        }
                    }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = "Aadhaar / ID Card (Optional)",
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                            color = SlateInk
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(
                                onClick = { aadhaarCameraLauncher.launch(null) },
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, OrangeBorder)
                            ) {
                                Icon(Icons.Rounded.CameraAlt, contentDescription = null, tint = OrangePrimary, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Camera", fontSize = 12.sp, color = OrangePrimary, fontWeight = FontWeight.Bold)
                            }
                            OutlinedButton(
                                onClick = { aadhaarGalleryLauncher.launch("image/*") },
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, SlateLightBorder)
                            ) {
                                Icon(Icons.Rounded.PhotoLibrary, contentDescription = null, tint = SlateInk, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Gallery", fontSize = 12.sp, color = SlateInk, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }

        // Tour selector
        ExposedDropdownMenuBox(
            expanded = tourMenuExpanded,
            onExpandedChange = { tourMenuExpanded = !tourMenuExpanded }
        ) {
            OutlinedTextField(
                value = selectedTour?.name ?: "Select Tour *",
                onValueChange = {},
                readOnly = true,
                label = { Text("Tour *") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = tourMenuExpanded) },
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                    .fillMaxWidth()
            )
            ExposedDropdownMenu(
                expanded = tourMenuExpanded,
                onDismissRequest = { tourMenuExpanded = false }
            ) {
                if (tours.isEmpty()) {
                    DropdownMenuItem(
                        text = { Text("No tours found — tap Sync") },
                        onClick = { tourMenuExpanded = false }
                    )
                } else {
                    tours.forEach { tour ->
                        DropdownMenuItem(
                            text = {
                                Column {
                                    Text(tour.name, fontWeight = FontWeight.Bold)
                                    Text("Fee: ₹${tour.defaultFee.toInt()} • ${tour.status}", fontSize = 12.sp, color = SlateMuted)
                                }
                            },
                            onClick = {
                                selectedTour = tour
                                if (tour.defaultFee > 0) {
                                    agreedFeeText = tour.defaultFee.toInt().toString()
                                }
                                tourMenuExpanded = false
                            }
                        )
                    }
                }
            }
        }

        OutlinedTextField(
            value = fullName,
            onValueChange = { fullName = it },
            label = { Text("Full Name *") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            colors = fieldColors,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        )

        OutlinedTextField(
            value = phoneNumber,
            onValueChange = { phoneNumber = it },
            label = { Text("Phone Number *") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            colors = fieldColors,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
        ) {
            Checkbox(
                checked = sameAsPhone,
                onCheckedChange = { sameAsPhone = it },
                colors = CheckboxDefaults.colors(checkedColor = OrangePrimary)
            )
            Text("WhatsApp same as Phone", fontSize = 13.sp, color = SlateInk)
        }

        if (!sameAsPhone) {
            OutlinedTextField(
                value = whatsappNumber,
                onValueChange = { whatsappNumber = it },
                label = { Text("WhatsApp Number") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Gender & Age row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Male", "Female").forEach { g ->
                    FilterChip(
                        selected = gender == g,
                        onClick = { gender = g },
                        label = { Text(g, fontWeight = FontWeight.SemiBold) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = OrangeContainer,
                            selectedLabelColor = OrangeDeep
                        )
                    )
                }
            }
            OutlinedTextField(
                value = ageText,
                onValueChange = { ageText = it.filter { ch -> ch.isDigit() } },
                label = { Text("Age") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
        }

        OutlinedTextField(
            value = leaderName,
            onValueChange = { leaderName = it },
            label = { Text("Group / Leader Name") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            colors = fieldColors,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        )

        OutlinedTextField(
            value = address,
            onValueChange = { address = it },
            label = { Text("Address") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            colors = fieldColors,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        )

        HorizontalDivider(color = SlateLightBorder)
        Text("Fee & Payment", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = SlateInk)

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = agreedFeeText,
                onValueChange = { agreedFeeText = it.filter { ch -> ch.isDigit() || ch == '.' } },
                label = { Text("Agreed Fee (₹)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = paidAmountText,
                onValueChange = { paidAmountText = it.filter { ch -> ch.isDigit() || ch == '.' } },
                label = { Text("Paid Now (₹)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
        }

        val agreedVal = agreedFeeText.toDoubleOrNull() ?: 0.0
        val paidVal = paidAmountText.toDoubleOrNull() ?: 0.0
        val dueVal = (agreedVal - paidVal).coerceAtLeast(0.0)
        Text(
            text = "Due Amount: ₹${dueVal.toInt()}",
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            color = if (dueVal > 0) OrangeDeep else EmeraldVerified
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Cash", "UPI", "Bank Transfer").forEach { method ->
                FilterChip(
                    selected = paymentMethod == method,
                    onClick = { paymentMethod = method },
                    label = { Text(method, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = OrangeContainer,
                        selectedLabelColor = OrangeDeep
                    )
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = vehicleName,
                onValueChange = { vehicleName = it },
                label = { Text("Coach / Bus") },
                singleLine = true,
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = seatNumber,
                onValueChange = { seatNumber = it },
                label = { Text("Seat No.") },
                singleLine = true,
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
            OutlinedTextField(
                value = roomNumber,
                onValueChange = { roomNumber = it },
                label = { Text("Room No.") },
                singleLine = true,
                colors = fieldColors,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.weight(1f)
            )
        }

        OutlinedTextField(
            value = notes,
            onValueChange = { notes = it },
            label = { Text("Notes (Optional)") },
            colors = fieldColors,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        )

        Button(
            enabled = !isSubmitting,
            onClick = {
                val tour = selectedTour
                if (tour == null) {
                    errorMessage = "Please select a tour first (tap Sync if list is empty)."
                    return@Button
                }
                if (fullName.trim().isEmpty()) {
                    errorMessage = "Full Name is required."
                    return@Button
                }
                val cleanPhone = phoneNumber.filter { it.isDigit() }
                if (cleanPhone.length < 10) {
                    errorMessage = "Please enter a valid 10-digit Phone Number."
                    return@Button
                }

                errorMessage = null
                isSubmitting = true
                scope.launch {
                    val result = supabaseRepo.createRegistration(
                        NewRegistrationInput(
                            fullName = fullName,
                            phoneNumber = phoneNumber,
                            whatsappNumber = if (sameAsPhone) phoneNumber else whatsappNumber,
                            gender = gender,
                            age = ageText.toIntOrNull(),
                            address = address,
                            tourId = tour.id,
                            tourName = tour.name,
                            leaderName = leaderName,
                            agreedFee = agreedVal,
                            paidAmount = paidVal,
                            paymentMethod = paymentMethod,
                            vehicleName = vehicleName,
                            seatNumber = seatNumber,
                            roomNumber = roomNumber,
                            notes = notes,
                            photoBase64 = photoBase64,
                            aadhaarBase64 = aadhaarBase64
                        )
                    )
                    isSubmitting = false
                    when (result) {
                        is CreateRegistrationResult.Success -> {
                            onRegistrationCreated(result.pass)
                            createdPass = result.pass
                        }
                        is CreateRegistrationResult.Error -> {
                            errorMessage = result.message
                        }
                    }
                }
            },
            colors = ButtonDefaults.buttonColors(containerColor = OrangePrimary),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
        ) {
            if (isSubmitting) {
                CircularProgressIndicator(
                    color = WhitePure,
                    strokeWidth = 2.5.dp,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(Modifier.width(10.dp))
                Text("Saving to Database...", fontWeight = FontWeight.Bold)
            } else {
                Icon(Icons.Rounded.PersonAdd, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Save & Register", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
            }
        }

        Spacer(Modifier.height(16.dp))
    }
}
