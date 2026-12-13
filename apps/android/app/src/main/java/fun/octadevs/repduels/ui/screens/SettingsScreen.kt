package `fun`.octadevs.repduels.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Logout
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import `fun`.octadevs.repduels.R
import `fun`.octadevs.repduels.cv.Sensitivity
import `fun`.octadevs.repduels.data.AppSettings
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors

@Composable
fun SettingsScreen(
    settings: AppSettings,
    currentUser: AuthUser?,
    onUpdateSettings: ((AppSettings) -> AppSettings) -> Unit,
    onClearPracticeLogs: () -> Unit,
    onLogout: () -> Unit,
    onOpenAuth: () -> Unit
) {
    val uriHandler = LocalUriHandler.current
    var serverUrlInput by remember(settings.serverUrl) { mutableStateOf(settings.serverUrl) }
    var nvidiaKeyInput by remember(settings.nvidiaApiKey) { mutableStateOf(settings.nvidiaApiKey) }
    var savedNotice by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.Settings,
                    contentDescription = null,
                    tint = RepDuelsColors.Ochre,
                    modifier = Modifier.size(24.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                    Text("SETTINGS", style = MaterialTheme.typography.titleLarge)
                    Text(
                        text = "CALIBRATION · AUDIO · SERVER",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                }
            }
        }

        // Camera & Calibration Sensitivity
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                    .padding(18.dp)
            ) {
                Text("CALIBRATION SENSITIVITY", style = MaterialTheme.typography.labelSmall)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Adjust elbow depth & range-of-motion strictness for Normal and Knee push-ups.",
                    style = MaterialTheme.typography.bodyMedium
                )
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Sensitivity.entries.forEach { level ->
                        val active = settings.sensitivity == level
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(PillShape)
                                .background(
                                    if (active) RepDuelsColors.PrimaryVermilion
                                    else RepDuelsColors.EspressoElevated
                                )
                                .border(
                                    1.dp,
                                    if (active) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoBorder,
                                    PillShape
                                )
                                .clickable {
                                    onUpdateSettings { it.copy(sensitivity = level) }
                                }
                                .padding(vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = level.name,
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = if (active) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
                            )
                        }
                    }
                }
            }
        }

        // Sound & Haptic Feedback Toggles
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("FEEDBACK CUES", style = MaterialTheme.typography.labelSmall)
                ToggleRow(
                    title = "Sound Effects",
                    subtitle = "Audible confirmation tone on each verified rep",
                    checked = settings.soundEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateSettings { it.copy(soundEnabled = enabled) }
                    }
                )
                HorizontalDivider(color = RepDuelsColors.EspressoBorder)
                ToggleRow(
                    title = "Haptic Pulse",
                    subtitle = "Subtle vibration when a rep locks in",
                    checked = settings.hapticsEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateSettings { it.copy(hapticsEnabled = enabled) }
                    }
                )
                HorizontalDivider(color = RepDuelsColors.EspressoBorder)
                ToggleRow(
                    title = "NVIDIA AI Form Coach",
                    subtitle = "Built-in encrypted NIM key enabled out of the box",
                    checked = settings.aiCoachEnabled,
                    onCheckedChange = { enabled ->
                        onUpdateSettings { it.copy(aiCoachEnabled = enabled) }
                    }
                )
                OutlinedTextField(
                    value = nvidiaKeyInput,
                    onValueChange = { nvidiaKeyInput = it },
                    label = { Text("Custom NVIDIA NIM Key Override (optional)") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = RepDuelsColors.PrimaryVermilion,
                        unfocusedBorderColor = RepDuelsColors.EspressoBorder,
                        focusedTextColor = RepDuelsColors.Alabaster,
                        unfocusedTextColor = RepDuelsColors.Alabaster
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        onUpdateSettings { it.copy(nvidiaApiKey = nvidiaKeyInput.trim()) }
                        savedNotice = true
                    },
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.EspressoElevated),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("SAVE CUSTOM KEY", style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        // Default Time Limit
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                    .padding(18.dp)
            ) {
                Text("DEFAULT TIME LIMIT", style = MaterialTheme.typography.labelSmall)
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf(60 to "1m", 120 to "2m", 300 to "5m", 600 to "10m", 900 to "15m").forEach { (sec, label) ->
                        val active = settings.preferredDurationSeconds == sec
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(PillShape)
                                .background(
                                    if (active) RepDuelsColors.Ochre else RepDuelsColors.EspressoElevated
                                )
                                .border(
                                    1.dp,
                                    if (active) RepDuelsColors.Ochre else RepDuelsColors.EspressoBorder,
                                    PillShape
                                )
                                .clickable {
                                    onUpdateSettings { it.copy(preferredDurationSeconds = sec) }
                                }
                                .padding(vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label.uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = if (active) RepDuelsColors.Espresso else RepDuelsColors.AlabasterMuted
                            )
                        }
                    }
                }
            }
        }

        // Backend Server URL & Account
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("BACKEND SERVER URL", style = MaterialTheme.typography.labelSmall)
                OutlinedTextField(
                    value = serverUrlInput,
                    onValueChange = {
                        serverUrlInput = it
                        savedNotice = false
                    },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = RepDuelsColors.PrimaryVermilion,
                        unfocusedBorderColor = RepDuelsColors.EspressoBorder,
                        focusedTextColor = RepDuelsColors.Alabaster,
                        unfocusedTextColor = RepDuelsColors.Alabaster
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (savedNotice) {
                        GalleryBadge(text = "SAVED", accentColor = RepDuelsColors.Success)
                    } else {
                        Spacer(modifier = Modifier.width(1.dp))
                    }
                    Button(
                        onClick = {
                            val trimmed = serverUrlInput.trim().ifBlank { AppSettings.DEFAULT_SERVER_URL }
                            onUpdateSettings { it.copy(serverUrl = trimmed) }
                            savedNotice = true
                        },
                        shape = PillShape,
                        colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion)
                    ) {
                        Text("SAVE URL", style = MaterialTheme.typography.labelSmall)
                    }
                }

                HorizontalDivider(color = RepDuelsColors.EspressoBorder)

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = onClearPracticeLogs,
                        shape = PillShape,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Outlined.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("CLEAR LOGS", style = MaterialTheme.typography.labelSmall)
                    }

                    if (currentUser != null) {
                        OutlinedButton(
                            onClick = onLogout,
                            shape = PillShape,
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Outlined.Logout, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("SIGN OUT", style = MaterialTheme.typography.labelSmall)
                        }
                    } else {
                        Button(
                            onClick = onOpenAuth,
                            shape = PillShape,
                            colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.Ochre),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("SIGN IN", style = MaterialTheme.typography.labelSmall, color = RepDuelsColors.Espresso)
                        }
                    }
                }
            }
        }

        // About OctaDevs
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.Ochre.copy(alpha = 0.5f), RoundedCornerShape(22.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("ABOUT OCTADEVS", style = MaterialTheme.typography.labelSmall, color = RepDuelsColors.Ochre)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Image(
                        painter = painterResource(id = R.drawable.octadevs_logo),
                        contentDescription = "OctaDevs Logo",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(56.dp)
                            .clip(CircleShape)
                            .border(1.dp, RepDuelsColors.EspressoBorder, CircleShape)
                    )
                    Spacer(modifier = Modifier.width(14.dp))
                    Column {
                        Text(
                            text = "OctaDevs",
                            style = MaterialTheme.typography.titleLarge,
                            color = RepDuelsColors.Alabaster
                        )
                        Text(
                            text = "App Development Agency",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RepDuelsColors.AlabasterMuted
                        )
                    }
                }

                Text(
                    text = "Octa Devs is an app development agency founded by Aarav Sharma and Akshansh Sinha.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = RepDuelsColors.Alabaster
                )

                Row(
                    modifier = Modifier
                        .clip(PillShape)
                        .background(RepDuelsColors.EspressoElevated)
                        .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                        .clickable { uriHandler.openUri("https://octadevs.fun") }
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "https://octadevs.fun",
                        style = MaterialTheme.typography.labelLarge,
                        color = RepDuelsColors.PrimaryVermilion
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Icon(
                        imageVector = Icons.Outlined.OpenInNew,
                        contentDescription = "Open octadevs.fun",
                        tint = RepDuelsColors.PrimaryVermilion,
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun ToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(subtitle, style = MaterialTheme.typography.bodyMedium)
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = RepDuelsColors.Alabaster,
                checkedTrackColor = RepDuelsColors.PrimaryVermilion,
                uncheckedThumbColor = RepDuelsColors.AlabasterMuted,
                uncheckedTrackColor = RepDuelsColors.EspressoElevated
            )
        )
    }
}
