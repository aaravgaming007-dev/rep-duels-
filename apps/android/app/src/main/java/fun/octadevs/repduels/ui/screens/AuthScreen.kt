package `fun`.octadevs.repduels.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import `fun`.octadevs.repduels.R
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import kotlinx.coroutines.launch

@Composable
fun AuthScreen(
    onLogin: suspend (String, String) -> Result<AuthUser>,
    onRegister: suspend (String, String, String, String) -> Result<AuthUser>,
    onSuccess: () -> Unit,
    onBack: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var isRegisterMode by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var username by remember { mutableStateOf("") }
    var country by remember { mutableStateOf("IN") }
    var isSubmitting by remember { mutableStateOf(false) }
    var errorText by remember { mutableStateOf<String?>(null) }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = RepDuelsColors.PrimaryVermilion,
        unfocusedBorderColor = RepDuelsColors.EspressoBorder,
        focusedLabelColor = RepDuelsColors.PrimaryVermilion,
        unfocusedLabelColor = RepDuelsColors.AlabasterMuted,
        focusedTextColor = RepDuelsColors.Alabaster,
        unfocusedTextColor = RepDuelsColors.Alabaster,
        cursorColor = RepDuelsColors.PrimaryVermilion
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        IconButton(onClick = onBack) {
            Icon(
                imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                contentDescription = "Back",
                tint = RepDuelsColors.Alabaster
            )
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(
                painter = painterResource(id = R.drawable.repduels_logo),
                contentDescription = "RepDuels",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .size(52.dp)
                    .clip(CircleShape)
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, CircleShape)
                    .padding(6.dp)
            )
            Spacer(modifier = Modifier.width(14.dp))
            Column {
                Text(
                    text = if (isRegisterMode) "CREATE ATHLETE" else "SIGN IN TO ARENA",
                    style = MaterialTheme.typography.headlineMedium,
                    color = RepDuelsColors.Alabaster
                )
                Text(
                    text = "ONLINE 1V1 DUELS & GLOBAL BOARD",
                    style = MaterialTheme.typography.labelSmall,
                    color = RepDuelsColors.PrimaryVermilion
                )
            }
        }

        Spacer(modifier = Modifier.height(22.dp))

        // Mode toggle pill
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(PillShape)
                .background(RepDuelsColors.EspressoSurface)
                .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf(false to "SIGN IN", true to "REGISTER").forEach { (reg, title) ->
                val active = isRegisterMode == reg
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(PillShape)
                        .background(if (active) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoSurface)
                        .clickable {
                            isRegisterMode = reg
                            errorText = null
                        }
                        .padding(vertical = 10.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.labelLarge,
                        color = if (active) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(RepDuelsColors.EspressoSurface)
                .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            if (isRegisterMode) {
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("Username") },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("Email") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Password") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            if (isRegisterMode) {
                OutlinedTextField(
                    value = country,
                    onValueChange = { country = it.take(3).uppercase() },
                    label = { Text("Country Code (e.g. IN, US)") },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            if (errorText != null) {
                Text(
                    text = errorText ?: "",
                    style = MaterialTheme.typography.bodyMedium,
                    color = RepDuelsColors.ErrorRed
                )
            }

            Button(
                onClick = {
                    errorText = null
                    if (email.isBlank() || password.isBlank() || (isRegisterMode && username.isBlank())) {
                        errorText = "Please fill in all required fields."
                        return@Button
                    }
                    scope.launch {
                        isSubmitting = true
                        val result = if (isRegisterMode) {
                            onRegister(email.trim(), password, username.trim(), country.trim().ifBlank { "US" })
                        } else {
                            onLogin(email.trim(), password)
                        }
                        isSubmitting = false
                        result
                            .onSuccess { onSuccess() }
                            .onFailure { errorText = it.message ?: "Authentication failed" }
                    }
                },
                enabled = !isSubmitting,
                shape = PillShape,
                colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = RepDuelsColors.Alabaster
                    )
                } else {
                    Text(
                        text = if (isRegisterMode) "CREATE ACCOUNT" else "ENTER ARENA",
                        style = MaterialTheme.typography.labelLarge
                    )
                }
            }
        }
    }
}
