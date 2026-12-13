package `fun`.octadevs.repduels.ui.screens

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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DirectionsRun
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.SportsMartialArts
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `fun`.octadevs.repduels.cv.ExerciseType
import `fun`.octadevs.repduels.data.PracticeStats
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors

private val WORKOUT_CATEGORIES = listOf("ALL", "UPPER BODY", "LOWER BODY", "CARDIO")
private val WORKOUT_DURATIONS = listOf(
    60 to "1m",
    120 to "2m",
    300 to "5m",
    600 to "10m",
    900 to "15m"
)

@Composable
fun WorkoutsScreen(
    selectedDurationSeconds: Int,
    onSelectDuration: (Int) -> Unit,
    practiceStats: PracticeStats,
    onStartExercise: (ExerciseType, Int) -> Unit,
    modifier: Modifier = Modifier
) {
    var selectedCategory by remember { mutableStateOf("ALL") }

    val filteredExercises = remember(selectedCategory) {
        if (selectedCategory == "ALL") {
            ExerciseType.entries
        } else {
            ExerciseType.entries.filter { it.category == selectedCategory }
        }
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Header
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.FitnessCenter,
                    contentDescription = null,
                    tint = RepDuelsColors.PrimaryVermilion,
                    modifier = Modifier.size(24.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                    Text("WORKOUTS", style = MaterialTheme.typography.titleLarge)
                    Text(
                        text = "6 POSE-VERIFIED EXERCISES · 1-TAP START",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                }
            }
        }

        // Category Filter Pills
        item {
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(WORKOUT_CATEGORIES) { category ->
                    val active = category == selectedCategory
                    Box(
                        modifier = Modifier
                            .clip(PillShape)
                            .background(
                                if (active) RepDuelsColors.PrimaryVermilion
                                else RepDuelsColors.EspressoSurface
                            )
                            .border(
                                1.dp,
                                if (active) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoBorder,
                                PillShape
                            )
                            .clickable { selectedCategory = category }
                            .padding(horizontal = 16.dp, vertical = 9.dp)
                    ) {
                        Text(
                            text = category,
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontWeight = if (active) FontWeight.Bold else FontWeight.SemiBold
                            ),
                            color = if (active) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
                        )
                    }
                }
            }
        }

        // Duration Selector
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(20.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.Timer,
                        contentDescription = null,
                        tint = RepDuelsColors.Ochre,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "SET DURATION",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    WORKOUT_DURATIONS.forEach { (sec, label) ->
                        val active = selectedDurationSeconds == sec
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
                                .clickable { onSelectDuration(sec) }
                                .padding(vertical = 9.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label.uppercase(),
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = if (active) RepDuelsColors.Espresso else RepDuelsColors.AlabasterMuted
                            )
                        }
                    }
                }
            }
        }

        // Exercise Cards
        items(filteredExercises, key = { it.name }) { exercise ->
            val best = practiceStats.bestSetByExercise[exercise]
                ?: when (exercise) {
                    ExerciseType.NORMAL_PUSHUP -> practiceStats.bestNormalSet
                    ExerciseType.KNEE_PUSHUP -> practiceStats.bestKneeSet
                    else -> 0
                }
            val total = practiceStats.totalRepsByExercise[exercise] ?: 0

            ExerciseWorkoutCard(
                exercise = exercise,
                bestReps = best,
                totalReps = total,
                durationLabel = WORKOUT_DURATIONS.firstOrNull { it.first == selectedDurationSeconds }?.second
                    ?: "${selectedDurationSeconds / 60}m",
                onStart = { onStartExercise(exercise, selectedDurationSeconds) }
            )
        }
    }
}

@Composable
private fun ExerciseWorkoutCard(
    exercise: ExerciseType,
    bestReps: Int,
    totalReps: Int,
    durationLabel: String,
    onStart: () -> Unit
) {
    val accent = when (exercise.category) {
        "UPPER BODY" -> RepDuelsColors.PrimaryVermilion
        "LOWER BODY" -> RepDuelsColors.Ochre
        else -> RepDuelsColors.Success
    }
    val icon: ImageVector = when (exercise.category) {
        "UPPER BODY" -> Icons.Outlined.FitnessCenter
        "LOWER BODY" -> Icons.Outlined.SportsMartialArts
        else -> Icons.Outlined.DirectionsRun
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
            .clickable { onStart() }
            .padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(end = 12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                GalleryBadge(
                    text = exercise.category,
                    accentColor = accent,
                    borderColor = accent.copy(alpha = 0.45f)
                )
                Text(
                    text = "BEST $bestReps · $totalReps ALL",
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                    color = RepDuelsColors.AlabasterDim
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = accent,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = exercise.displayName,
                    style = MaterialTheme.typography.titleLarge.copy(fontSize = 18.sp),
                    color = RepDuelsColors.Alabaster,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Text(
                text = exercise.subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = RepDuelsColors.AlabasterMuted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        Box(
            modifier = Modifier
                .clip(PillShape)
                .background(accent)
                .clickable { onStart() }
                .padding(horizontal = 16.dp, vertical = 12.dp),
            contentAlignment = Alignment.Center
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.PlayArrow,
                    contentDescription = "Start ${exercise.displayName}",
                    tint = if (accent == RepDuelsColors.Ochre) RepDuelsColors.Espresso else RepDuelsColors.Alabaster,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = durationLabel.uppercase(),
                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                    color = if (accent == RepDuelsColors.Ochre) RepDuelsColors.Espresso else RepDuelsColors.Alabaster
                )
            }
        }
    }
}
