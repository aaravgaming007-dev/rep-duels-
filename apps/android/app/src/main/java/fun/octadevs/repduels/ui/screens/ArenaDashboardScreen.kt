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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.SportsMartialArts
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `fun`.octadevs.repduels.R
import `fun`.octadevs.repduels.cv.ExerciseType
import `fun`.octadevs.repduels.cv.PushUpType
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.data.DuelConnectionState
import `fun`.octadevs.repduels.data.OnlineMatchSummary
import `fun`.octadevs.repduels.data.PracticeSessionLog
import `fun`.octadevs.repduels.data.PracticeStats
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.components.TallyMarks
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private data class TimePreset(val label: String, val seconds: Int)

private val TIME_PRESETS = listOf(
    TimePreset("1m", 60),
    TimePreset("2m", 120),
    TimePreset("5m", 300),
    TimePreset("10m", 600),
    TimePreset("15m", 900)
)

@Composable
fun ArenaDashboardScreen(
    isOnlineMode: Boolean,
    onToggleMode: (Boolean) -> Unit,
    selectedPushUpType: PushUpType,
    onSelectPushUpType: (PushUpType) -> Unit,
    selectedExerciseType: ExerciseType = ExerciseType.fromPushUpType(selectedPushUpType),
    onSelectExerciseType: (ExerciseType) -> Unit = { onSelectPushUpType(it.toPushUpType()) },
    selectedDurationSeconds: Int,
    onSelectDuration: (Int) -> Unit,
    practiceStats: PracticeStats,
    practiceLogs: List<PracticeSessionLog>,
    recentOnlineMatches: List<OnlineMatchSummary>,
    currentUser: AuthUser?,
    duelConnectionState: DuelConnectionState,
    duelError: String?,
    onStartPractice: (PushUpType, Int) -> Unit,
    onStartExercisePractice: (ExerciseType, Int) -> Unit = { ex, dur ->
        onStartPractice(ex.toPushUpType(), dur)
    },
    onStartOnlineQueue: (Int) -> Unit,
    onCancelOnlineQueue: () -> Unit,
    onOpenAuth: () -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        // Gallery Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Image(
                        painter = painterResource(id = R.drawable.repduels_logo),
                        contentDescription = "RepDuels",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(RepDuelsColors.EspressoSurface)
                            .border(1.dp, RepDuelsColors.EspressoBorder, CircleShape)
                            .padding(5.dp)
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = "REPDUELS ARENA",
                            style = MaterialTheme.typography.titleLarge.copy(letterSpacing = 1.4.sp),
                            color = RepDuelsColors.Alabaster
                        )
                        Text(
                            text = "PUSHUPS WITH A WITNESS",
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontSize = 10.sp,
                                color = RepDuelsColors.PrimaryVermilion
                            )
                        )
                    }
                }

                if (currentUser != null) {
                    GalleryBadge(
                        text = "${currentUser.elo} ELO",
                        accentColor = RepDuelsColors.Ochre,
                        dotColor = RepDuelsColors.Success
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .clip(PillShape)
                            .background(RepDuelsColors.EspressoSurface)
                            .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                            .clickable { onOpenAuth() }
                            .padding(horizontal = 12.dp, vertical = 7.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Outlined.Person,
                                contentDescription = "Sign In",
                                tint = RepDuelsColors.Alabaster,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "SIGN IN",
                                style = MaterialTheme.typography.labelSmall,
                                color = RepDuelsColors.Alabaster
                            )
                        }
                    }
                }
            }
        }

        // Online / Offline Mode Switcher
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(PillShape)
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                ModePillButton(
                    label = "OFFLINE · SOLO",
                    selected = !isOnlineMode,
                    accentColor = RepDuelsColors.Ochre,
                    onClick = { onToggleMode(false) },
                    modifier = Modifier.weight(1f)
                )
                ModePillButton(
                    label = "ONLINE · 1V1",
                    selected = isOnlineMode,
                    accentColor = RepDuelsColors.PrimaryVermilion,
                    onClick = { onToggleMode(true) },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Online 1v1 Banner if Online Mode active
        if (isOnlineMode) {
            item {
                OnlineDuelBanner(
                    currentUser = currentUser,
                    duelConnectionState = duelConnectionState,
                    duelError = duelError,
                    selectedDurationSeconds = selectedDurationSeconds,
                    onOpenAuth = onOpenAuth,
                    onStartQueue = { onStartOnlineQueue(selectedDurationSeconds) },
                    onCancelQueue = onCancelOnlineQueue
                )
            }
        }

        // Time Limit Selector (1m, 2m, 5m, 10m, 15m)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(20.dp))
                    .padding(16.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.Timer,
                        contentDescription = null,
                        tint = RepDuelsColors.Ochre,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "TIME LIMIT",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(TIME_PRESETS) { preset ->
                        val isSelected = selectedDurationSeconds == preset.seconds
                        Box(
                            modifier = Modifier
                                .clip(PillShape)
                                .background(
                                    if (isSelected) RepDuelsColors.PrimaryVermilion
                                    else RepDuelsColors.EspressoElevated
                                )
                                .border(
                                    width = 1.dp,
                                    color = if (isSelected) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoBorder,
                                    shape = PillShape
                                )
                                .clickable { onSelectDuration(preset.seconds) }
                                .padding(horizontal = 18.dp, vertical = 10.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = preset.label.uppercase(),
                                style = MaterialTheme.typography.labelLarge,
                                color = if (isSelected) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
                            )
                        }
                    }
                }
            }
        }

        // Separate, Prominent Format Section Header
        item {
            Text(
                text = "CHOOSE EXERCISE FORMAT",
                style = MaterialTheme.typography.labelSmall,
                color = RepDuelsColors.AlabasterMuted
            )
        }

        // Dedicated Cards for Normal Push-Ups, Knee Push-Ups, Squats, Lunges, Jumping Jacks & High Knees
        items(ExerciseType.entries) { ex ->
            val isPushup = ex == ExerciseType.NORMAL_PUSHUP || ex == ExerciseType.KNEE_PUSHUP
            val totalReps = practiceStats.totalRepsByExercise[ex] ?: 0
            val bestSet = practiceStats.bestSetByExercise[ex] ?: 0
            val accent = when (ex) {
                ExerciseType.NORMAL_PUSHUP -> RepDuelsColors.PrimaryVermilion
                ExerciseType.KNEE_PUSHUP -> RepDuelsColors.Ochre
                ExerciseType.SQUATS, ExerciseType.LUNGES -> RepDuelsColors.Success
                else -> RepDuelsColors.PrimaryVermilion
            }
            val exIcon = when (ex) {
                ExerciseType.NORMAL_PUSHUP -> Icons.Outlined.FitnessCenter
                ExerciseType.KNEE_PUSHUP -> Icons.Outlined.SportsMartialArts
                else -> Icons.Outlined.Bolt
            }

            FormatSectionCard(
                title = ex.displayName,
                badge = ex.category,
                description = ex.subtitle,
                totalReps = totalReps,
                bestSet = bestSet,
                isSelected = selectedExerciseType == ex,
                accentColor = accent,
                icon = exIcon,
                ctaLabel = if (isOnlineMode && isPushup) "SELECT ${ex.shortName}" else "START ${ex.shortName} (${selectedDurationSeconds / 60}M)",
                onSelect = { onSelectExerciseType(ex) },
                onAction = {
                    onSelectExerciseType(ex)
                    if (!isOnlineMode || !isPushup) {
                        onStartExercisePractice(ex, selectedDurationSeconds)
                    }
                }
            )
        }

        // Streak & Stats Card with Tally Marks
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
                    .padding(18.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.LocalFireDepartment,
                            contentDescription = "Streak",
                            tint = RepDuelsColors.PrimaryVermilion,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "TRAINING STREAK",
                            style = MaterialTheme.typography.labelLarge,
                            color = RepDuelsColors.Alabaster
                        )
                    }
                    GalleryBadge(
                        text = "${practiceStats.currentStreakDays} DAY${if (practiceStats.currentStreakDays == 1) "" else "S"}",
                        accentColor = RepDuelsColors.Ochre
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                TallyMarks(
                    count = practiceStats.totalSessions.coerceAtLeast(practiceStats.currentStreakDays),
                    color = RepDuelsColors.Ochre
                )

                Spacer(modifier = Modifier.height(14.dp))
                HorizontalDivider(color = RepDuelsColors.EspressoBorder)
                Spacer(modifier = Modifier.height(14.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    StatColumn(
                        label = "SESSIONS",
                        value = practiceStats.totalSessions.toString()
                    )
                    StatColumn(
                        label = "NORMAL REPS",
                        value = practiceStats.totalNormalReps.toString()
                    )
                    StatColumn(
                        label = "KNEE REPS",
                        value = practiceStats.totalKneeReps.toString()
                    )
                }
            }
        }

        // Recent History (Offline + Online)
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.History,
                    contentDescription = null,
                    tint = RepDuelsColors.AlabasterMuted,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = if (isOnlineMode) "RECENT ONLINE DUELS" else "RECENT SOLO SESSIONS",
                    style = MaterialTheme.typography.labelSmall,
                    color = RepDuelsColors.AlabasterMuted
                )
            }
        }

        if (isOnlineMode) {
            if (recentOnlineMatches.isEmpty()) {
                item {
                    EmptyHistoryCard("No online 1v1 duels recorded yet. Enter the queue above to face a live witness.")
                }
            } else {
                items(recentOnlineMatches.take(5)) { match ->
                    OnlineHistoryRow(match)
                }
            }
        } else {
            if (practiceLogs.isEmpty()) {
                item {
                    EmptyHistoryCard("No solo sessions yet. Choose Normal or Knee Push-Ups above to calibrate and begin.")
                }
            } else {
                items(practiceLogs.take(6)) { log ->
                    PracticeHistoryRow(log)
                }
            }
        }
    }
}

@Composable
private fun ModePillButton(
    label: String,
    selected: Boolean,
    accentColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .clip(PillShape)
            .background(if (selected) accentColor else Color.Transparent)
            .clickable { onClick() }
            .padding(vertical = 11.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
            color = if (selected) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
        )
    }
}

@Composable
private fun OnlineDuelBanner(
    currentUser: AuthUser?,
    duelConnectionState: DuelConnectionState,
    duelError: String?,
    selectedDurationSeconds: Int,
    onOpenAuth: () -> Unit,
    onStartQueue: () -> Unit,
    onCancelQueue: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.PrimaryVermilion.copy(alpha = 0.55f), RoundedCornerShape(22.dp))
            .padding(18.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.Bolt,
                    contentDescription = null,
                    tint = RepDuelsColors.PrimaryVermilion,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "LIVE 1V1 MATCHMAKING",
                    style = MaterialTheme.typography.labelLarge,
                    color = RepDuelsColors.Alabaster
                )
            }
            GalleryBadge(
                text = duelConnectionState.name,
                accentColor = if (duelConnectionState == DuelConnectionState.QUEUING) RepDuelsColors.Ochre else RepDuelsColors.Success
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        if (currentUser == null) {
            Text(
                text = "Sign in or create an athlete profile to compete in ranked 1v1 duels with real-time pose verification.",
                style = MaterialTheme.typography.bodyMedium
            )
            Spacer(modifier = Modifier.height(14.dp))
            Button(
                onClick = onOpenAuth,
                shape = PillShape,
                colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("SIGN IN TO DUEL", style = MaterialTheme.typography.labelLarge)
            }
        } else {
            Text(
                text = "${currentUser.username} · ${currentUser.rankTitle} · ${currentUser.wins}W-${currentUser.losses}L",
                style = MaterialTheme.typography.bodyLarge,
                color = RepDuelsColors.Alabaster
            )
            if (!duelError.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = duelError,
                    style = MaterialTheme.typography.bodyMedium,
                    color = RepDuelsColors.ErrorRed
                )
            }
            Spacer(modifier = Modifier.height(14.dp))
            if (duelConnectionState == DuelConnectionState.QUEUING || duelConnectionState == DuelConnectionState.CONNECTING) {
                OutlinedButton(
                    onClick = onCancelQueue,
                    shape = PillShape,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        strokeWidth = 2.dp,
                        color = RepDuelsColors.PrimaryVermilion
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text("SEARCHING OPPONENT... CANCEL", style = MaterialTheme.typography.labelLarge)
                }
            } else {
                Button(
                    onClick = onStartQueue,
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "FIND 1V1 DUEL (${selectedDurationSeconds / 60}M)",
                        style = MaterialTheme.typography.labelLarge
                    )
                }
            }
        }
    }
}

@Composable
private fun FormatSectionCard(
    title: String,
    badge: String,
    description: String,
    totalReps: Int,
    bestSet: Int,
    isSelected: Boolean,
    accentColor: Color,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    ctaLabel: String,
    onSelect: () -> Unit,
    onAction: () -> Unit
) {
    val borderColor = if (isSelected) accentColor else RepDuelsColors.EspressoBorder
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(if (isSelected) 1.5.dp else 1.dp, borderColor, RoundedCornerShape(22.dp))
            .clickable { onSelect() }
            .padding(18.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .background(accentColor.copy(alpha = 0.16f))
                        .border(1.dp, accentColor.copy(alpha = 0.5f), CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = title,
                        tint = accentColor,
                        modifier = Modifier.size(20.dp)
                    )
                }
                Spacer(modifier = Modifier.width(12.dp))
                Column {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleLarge,
                        color = RepDuelsColors.Alabaster
                    )
                    Text(
                        text = badge,
                        style = MaterialTheme.typography.labelSmall.copy(color = accentColor)
                    )
                }
            }

            if (isSelected) {
                GalleryBadge(
                    text = "ACTIVE",
                    accentColor = accentColor,
                    dotColor = accentColor
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
        Text(
            text = description,
            style = MaterialTheme.typography.bodyMedium,
            color = RepDuelsColors.AlabasterMuted
        )

        Spacer(modifier = Modifier.height(14.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                Column {
                    Text("TOTAL", style = MaterialTheme.typography.labelSmall)
                    Text("$totalReps reps", style = MaterialTheme.typography.titleMedium)
                }
                Column {
                    Text("BEST SET", style = MaterialTheme.typography.labelSmall)
                    Text("$bestSet reps", style = MaterialTheme.typography.titleMedium)
                }
            }

            Button(
                onClick = onAction,
                shape = PillShape,
                colors = ButtonDefaults.buttonColors(containerColor = accentColor),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.PlayArrow,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = ctaLabel,
                    style = MaterialTheme.typography.labelSmall.copy(
                        color = RepDuelsColors.Alabaster,
                        fontWeight = FontWeight.Bold
                    )
                )
            }
        }
    }
}

@Composable
private fun StatColumn(label: String, value: String) {
    Column {
        Text(text = label, style = MaterialTheme.typography.labelSmall)
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.headlineMedium,
            color = RepDuelsColors.Alabaster
        )
    }
}

@Composable
private fun EmptyHistoryCard(message: String) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(18.dp))
            .padding(18.dp)
    ) {
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = RepDuelsColors.AlabasterMuted
        )
    }
}

@Composable
private fun PracticeHistoryRow(log: PracticeSessionLog) {
    val dateStr = SimpleDateFormat("MMM d · HH:mm", Locale.getDefault()).format(Date(log.timestampMs))
    val isNormal = log.pushupType == PushUpType.NORMAL
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(16.dp))
            .padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                GalleryBadge(
                    text = log.exerciseType.shortName,
                    accentColor = if (isNormal) RepDuelsColors.PrimaryVermilion else RepDuelsColors.Ochre
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = dateStr,
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Form ${(log.avgAlignment * 100).toInt()}% · ${log.durationSeconds / 60}m ${log.durationSeconds % 60}s",
                style = MaterialTheme.typography.bodyMedium
            )
        }
        Text(
            text = "${log.reps}",
            style = MaterialTheme.typography.headlineMedium,
            color = RepDuelsColors.Alabaster
        )
    }
}

@Composable
private fun OnlineHistoryRow(match: OnlineMatchSummary) {
    val resultLabel = when (match.won) {
        true -> "WIN"
        false -> "LOSS"
        null -> "DRAW"
    }
    val resultColor = when (match.won) {
        true -> RepDuelsColors.Success
        false -> RepDuelsColors.PrimaryVermilion
        null -> RepDuelsColors.Ochre
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(16.dp))
            .padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                GalleryBadge(text = resultLabel, accentColor = resultColor)
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "vs ${match.opponentUsername}",
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "${match.durationSeconds / 60}m duel · ${match.status}",
                style = MaterialTheme.typography.bodyMedium
            )
        }
        Text(
            text = "${match.myReps} - ${match.opponentReps}",
            style = MaterialTheme.typography.titleLarge,
            color = RepDuelsColors.Alabaster
        )
    }
}
