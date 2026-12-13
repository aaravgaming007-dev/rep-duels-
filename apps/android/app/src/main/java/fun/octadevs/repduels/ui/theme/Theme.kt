package `fun`.octadevs.repduels.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object RepDuelsColors {
    val Espresso = Color(0xFF171412)
    val EspressoSurface = Color(0xFF231F1C)
    val EspressoElevated = Color(0xFF2C2723)
    val EspressoBorder = Color(0xFF3A342F)
    val Alabaster = Color(0xFFF2EDE4)
    val AlabasterMuted = Color(0xFFB5ADA0)
    val AlabasterDim = Color(0xFF7D746B)
    val PrimaryVermilion = Color(0xFFD9350B)
    val VermilionSoft = Color(0x33D9350B)
    val Ochre = Color(0xFF9A6F28)
    val OchreSoft = Color(0x2B9A6F28)
    val Success = Color(0xFF1F6B45)
    val SuccessSoft = Color(0x2B1F6B45)
    val ErrorRed = Color(0xFFE04836)
}

private val RepDuelsDarkColorScheme = darkColorScheme(
    primary = RepDuelsColors.PrimaryVermilion,
    onPrimary = RepDuelsColors.Alabaster,
    primaryContainer = RepDuelsColors.VermilionSoft,
    onPrimaryContainer = RepDuelsColors.Alabaster,
    secondary = RepDuelsColors.Ochre,
    onSecondary = RepDuelsColors.Espresso,
    secondaryContainer = RepDuelsColors.OchreSoft,
    onSecondaryContainer = RepDuelsColors.Alabaster,
    tertiary = RepDuelsColors.Success,
    onTertiary = RepDuelsColors.Alabaster,
    tertiaryContainer = RepDuelsColors.SuccessSoft,
    onTertiaryContainer = RepDuelsColors.Alabaster,
    background = RepDuelsColors.Espresso,
    onBackground = RepDuelsColors.Alabaster,
    surface = RepDuelsColors.EspressoSurface,
    onSurface = RepDuelsColors.Alabaster,
    surfaceVariant = RepDuelsColors.EspressoElevated,
    onSurfaceVariant = RepDuelsColors.AlabasterMuted,
    outline = RepDuelsColors.EspressoBorder,
    outlineVariant = RepDuelsColors.EspressoBorder,
    error = RepDuelsColors.ErrorRed,
    onError = RepDuelsColors.Alabaster
)

val RepDuelsTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Black,
        fontSize = 42.sp,
        lineHeight = 46.sp,
        letterSpacing = (-0.8).sp,
        color = RepDuelsColors.Alabaster
    ),
    displayMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 30.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.4).sp,
        color = RepDuelsColors.Alabaster
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 23.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.2).sp,
        color = RepDuelsColors.Alabaster
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        letterSpacing = 0.2.sp,
        color = RepDuelsColors.Alabaster
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        letterSpacing = 0.15.sp,
        color = RepDuelsColors.Alabaster
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp,
        color = RepDuelsColors.Alabaster
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        color = RepDuelsColors.AlabasterMuted
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Bold,
        fontSize = 13.sp,
        lineHeight = 16.sp,
        letterSpacing = 1.2.sp,
        color = RepDuelsColors.Alabaster
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        letterSpacing = 1.4.sp,
        color = RepDuelsColors.AlabasterMuted
    )
)

val RepDuelsShapes = Shapes(
    small = RoundedCornerShape(50),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp)
)

val PillShape = RoundedCornerShape(50)

@Composable
fun RepDuelsTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = RepDuelsDarkColorScheme,
        typography = RepDuelsTypography,
        shapes = RepDuelsShapes,
        content = content
    )
}
