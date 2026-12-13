package `fun`.octadevs.repduels.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import `fun`.octadevs.repduels.data.BodyProfile
import `fun`.octadevs.repduels.data.Gender
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import java.util.Locale

@Composable
fun BodyProfileDialog(
    initialProfile: BodyProfile?,
    canDismiss: Boolean,
    onDismiss: () -> Unit,
    onSave: (name: String, age: Int, weightKg: Float, heightCm: Float, gender: Gender) -> Unit
) {
    var nameText by remember(initialProfile) { mutableStateOf(initialProfile?.name ?: "") }
    var gender by remember(initialProfile) { mutableStateOf(initialProfile?.gender ?: Gender.MALE) }
    var ageText by remember(initialProfile) { mutableStateOf((initialProfile?.age ?: 22).toString()) }
    var weightText by remember(initialProfile) {
        mutableStateOf((initialProfile?.weightKg?.toInt() ?: 74).toString())
    }
    var heightText by remember(initialProfile) {
        mutableStateOf((initialProfile?.heightCm?.toInt() ?: 175).toString())
    }

    val parsedAge = ageText.toIntOrNull()?.coerceIn(13, 99) ?: 22
    val parsedWeight = weightText.toFloatOrNull()?.coerceIn(30f, 250f) ?: 74f
    val parsedHeight = heightText.toFloatOrNull()?.coerceIn(120f, 230f) ?: 175f
    val previewProfile = BodyProfile(
        age = parsedAge,
        weightKg = parsedWeight,
        heightCm = parsedHeight,
        gender = gender
    )

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = RepDuelsColors.PrimaryVermilion,
        unfocusedBorderColor = RepDuelsColors.EspressoBorder,
        focusedLabelColor = RepDuelsColors.PrimaryVermilion,
        unfocusedLabelColor = RepDuelsColors.AlabasterMuted,
        focusedTextColor = RepDuelsColors.Alabaster,
        unfocusedTextColor = RepDuelsColors.Alabaster,
        cursorColor = RepDuelsColors.PrimaryVermilion
    )

    Dialog(
        onDismissRequest = { if (canDismiss) onDismiss() },
        properties = DialogProperties(dismissOnBackPress = canDismiss, dismissOnClickOutside = canDismiss)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(RepDuelsColors.EspressoSurface)
                .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(24.dp))
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Column {
                Text(
                    text = "ATHLETE CALIBRATION",
                    style = MaterialTheme.typography.labelSmall,
                    color = RepDuelsColors.PrimaryVermilion
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Your Body & Slim Timeline",
                    style = MaterialTheme.typography.headlineMedium,
                    color = RepDuelsColors.Alabaster
                )
                Text(
                    text = "Set your baseline to estimate how fast RepDuels workouts can get you lean.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = RepDuelsColors.AlabasterMuted
                )
            }

            // Athlete Name
            OutlinedTextField(
                value = nameText,
                onValueChange = { nameText = it.take(32) },
                label = { Text("Your Name") },
                placeholder = { Text("e.g. Aarav") },
                singleLine = true,
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            // Gender Selector
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("GENDER", style = MaterialTheme.typography.labelSmall, color = RepDuelsColors.AlabasterMuted)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Gender.entries.forEach { g ->
                        val selected = g == gender
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(PillShape)
                                .background(
                                    if (selected) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoElevated
                                )
                                .border(
                                    1.dp,
                                    if (selected) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoBorder,
                                    PillShape
                                )
                                .clickable { gender = g }
                                .padding(vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = g.label.uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = if (selected) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }

            // Age, Weight, Height
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = ageText,
                    onValueChange = { ageText = it.filter { ch -> ch.isDigit() }.take(2) },
                    label = { Text("Age") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = fieldColors,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = weightText,
                    onValueChange = { weightText = it.filter { ch -> ch.isDigit() || ch == '.' }.take(5) },
                    label = { Text("Weight kg") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    colors = fieldColors,
                    modifier = Modifier.weight(1.2f)
                )
                OutlinedTextField(
                    value = heightText,
                    onValueChange = { heightText = it.filter { ch -> ch.isDigit() }.take(3) },
                    label = { Text("Height cm") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = fieldColors,
                    modifier = Modifier.weight(1.2f)
                )
            }

            // Live Estimate Preview Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(RepDuelsColors.Espresso)
                    .border(1.dp, RepDuelsColors.Success.copy(alpha = 0.55f), RoundedCornerShape(16.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text("ESTIMATED SLIM TIMELINE", style = MaterialTheme.typography.labelSmall, color = RepDuelsColors.Success)
                Text(
                    text = previewProfile.timelineHeadline(),
                    style = MaterialTheme.typography.titleMedium,
                    color = RepDuelsColors.Alabaster
                )
                Text(
                    text = String.format(
                        Locale.US,
                        "BMI %.1f · Daily Burn ~%d kcal",
                        previewProfile.bmi(),
                        previewProfile.dailyMaintenanceCalories()
                    ),
                    style = MaterialTheme.typography.bodyMedium,
                    color = RepDuelsColors.AlabasterMuted
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (canDismiss) {
                    TextButton(onClick = onDismiss) {
                        Text("CANCEL", style = MaterialTheme.typography.labelLarge, color = RepDuelsColors.AlabasterMuted)
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                }
                Button(
                    onClick = { onSave(nameText.trim(), parsedAge, parsedWeight, parsedHeight, gender) },
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                    modifier = if (!canDismiss) Modifier.fillMaxWidth() else Modifier
                ) {
                    Text("SAVE & CONTINUE", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}
