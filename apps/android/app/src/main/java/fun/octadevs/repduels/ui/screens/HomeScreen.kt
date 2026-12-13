package `fun`.octadevs.repduels.ui.screens

import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.TrendingUp
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `fun`.octadevs.repduels.R
import `fun`.octadevs.repduels.cv.ExerciseType
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.data.BodyProfile
import `fun`.octadevs.repduels.data.OnlineMatchSummary
import `fun`.octadevs.repduels.data.PracticeSessionLog
import `fun`.octadevs.repduels.data.PracticeStats
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.components.TallyMarks
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private data class DailyVolumePoint(
    val dayLabel: String,
    val reps: Int,
    val isToday: Boolean
)

@Composable
fun HomeScreen(
    currentUser: AuthUser?,
    bodyProfile: BodyProfile? = null,
    onEditBodyProfile: () -> Unit = {},
    practiceStats: PracticeStats,
    practiceLogs: List<PracticeSessionLog>,
    recentOnlineMatches: List<OnlineMatchSummary>,
    onOpenWorkouts: () -> Unit,
    onOpenDuels: () -> Unit,
    onStartExercise: (ExerciseType) -> Unit,
    onOpenAuth: () -> Unit,
    onOpenSettings: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val greeting = remember {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        when {
            hour < 12 -> "GOOD MORNING"
            hour < 18 -> "GOOD AFTERNOON"
            else -> "GOOD EVENING"
        }
    }

    val todayStats = remember(practiceLogs) {
        val cal = Calendar.getInstance()
        val todayYear = cal.get(Calendar.YEAR)
        val todayDay = cal.get(Calendar.DAY_OF_YEAR)
        val todayLogs = practiceLogs.filter { log ->
            cal.timeInMillis = log.timestampMs
            cal.get(Calendar.YEAR) == todayYear && cal.get(Calendar.DAY_OF_YEAR) == todayDay
        }
        val reps = todayLogs.sumOf { it.reps }
        val activeMinutes = (todayLogs.sumOf { it.durationSeconds } / 60f).let { mins ->
            if (todayLogs.isNotEmpty() && mins < 1f) 1 else mins.toInt()
        }
        Triple(reps, activeMinutes, todayLogs.size)
    }

    val sevenDayVolume = remember(practiceLogs) {
        val dayFormat = SimpleDateFormat("EEE", Locale.US)
        val cal = Calendar.getInstance()
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)

        (6 downTo 0).map { daysAgo ->
            val dayStart = Calendar.getInstance().apply {
                timeInMillis = cal.timeInMillis
                add(Calendar.DAY_OF_YEAR, -daysAgo)
            }
            val targetYear = dayStart.get(Calendar.YEAR)
            val targetDay = dayStart.get(Calendar.DAY_OF_YEAR)
            val dayReps = practiceLogs.filter { log ->
                val logCal = Calendar.getInstance().apply { timeInMillis = log.timestampMs }
                logCal.get(Calendar.YEAR) == targetYear && logCal.get(Calendar.DAY_OF_YEAR) == targetDay
            }.sumOf { it.reps }
            DailyVolumePoint(
                dayLabel = dayFormat.format(dayStart.time).uppercase().take(3),
                reps = dayReps,
                isToday = daysAgo == 0
            )
        }
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        // Header: Greeting & Athlete Rank Pill
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            painter = painterResource(id = R.drawable.repduels_logo),
                            contentDescription = "RepDuels",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .width(44.dp)
                                .height(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = greeting,
                            style = MaterialTheme.typography.labelSmall.copy(
                                letterSpacing = 1.6.sp,
                                color = RepDuelsColors.PrimaryVermilion
                            )
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = currentUser?.username?.uppercase()
                            ?: bodyProfile?.name?.takeIf { it.isNotBlank() }?.uppercase()
                            ?: "ATHLETE HUB",
                        style = MaterialTheme.typography.headlineMedium,
                        color = RepDuelsColors.Alabaster,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (currentUser != null) {
                        GalleryBadge(
                            text = "${currentUser.rankTitle.uppercase()} · ${currentUser.elo}",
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
                                .padding(horizontal = 12.dp, vertical = 8.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Outlined.Person,
                                    contentDescription = "Sign In",
                                    tint = RepDuelsColors.Alabaster,
                                    modifier = Modifier.size(15.dp)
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

                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(androidx.compose.foundation.shape.CircleShape)
                            .background(RepDuelsColors.EspressoSurface)
                            .border(1.dp, RepDuelsColors.EspressoBorder, androidx.compose.foundation.shape.CircleShape)
                            .clickable { onOpenSettings() },
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Settings,
                            contentDescription = "Settings",
                            tint = RepDuelsColors.AlabasterMuted,
                            modifier = Modifier.size(17.dp)
                        )
                    }
                }
            }
        }

        // Body Profile & Slim Goal Estimate Card
        if (bodyProfile != null) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(RepDuelsColors.EspressoSurface)
                        .border(1.dp, RepDuelsColors.Success.copy(alpha = 0.45f), RoundedCornerShape(20.dp))
                        .clickable { onEditBodyProfile() }
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "SLIM TIMELINE ESTIMATE",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.Success
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = bodyProfile.timelineHeadline(),
                            style = MaterialTheme.typography.titleMedium,
                            color = RepDuelsColors.Alabaster
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = String.format(
                                Locale.US,
                                "%s · %dy · %.0fkg · %.0fcm · BMI %.1f",
                                bodyProfile.gender.label,
                                bodyProfile.age,
                                bodyProfile.weightKg,
                                bodyProfile.heightCm,
                                bodyProfile.bmi()
                            ),
                            style = MaterialTheme.typography.bodyMedium,
                            color = RepDuelsColors.AlabasterMuted
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    GalleryBadge(text = "EDIT", accentColor = RepDuelsColors.Ochre)
                }
            }
        }

        // Today's Summary & Streak Card
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(24.dp))
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "TODAY'S SUMMARY",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.LocalFireDepartment,
                            contentDescription = null,
                            tint = RepDuelsColors.PrimaryVermilion,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = "${practiceStats.currentStreakDays}D STREAK",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.Ochre
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    SummaryMetricTile(
                        label = "REPS",
                        value = "${todayStats.first}",
                        accent = RepDuelsColors.PrimaryVermilion,
                        modifier = Modifier.weight(1f)
                    )
                    SummaryMetricTile(
                        label = "ACTIVE MIN",
                        value = "${todayStats.second}m",
                        accent = RepDuelsColors.Ochre,
                        modifier = Modifier.weight(1f)
                    )
                    SummaryMetricTile(
                        label = "SESSIONS",
                        value = "${todayStats.third}",
                        accent = RepDuelsColors.Success,
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(RepDuelsColors.EspressoElevated)
                        .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(16.dp))
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "CONSISTENCY TALLY",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.AlabasterMuted
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "${practiceStats.totalSessions} total sessions logged",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RepDuelsColors.Alabaster
                        )
                    }
                    TallyMarks(count = practiceStats.currentStreakDays.coerceAtLeast(1))
                }

                // Quick Action Row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(PillShape)
                            .background(RepDuelsColors.PrimaryVermilion)
                            .clickable { onOpenWorkouts() }
                            .padding(vertical = 12.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Outlined.FitnessCenter,
                                contentDescription = null,
                                tint = RepDuelsColors.Alabaster,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "START WORKOUT",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = RepDuelsColors.Alabaster
                            )
                        }
                    }

                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(PillShape)
                            .background(RepDuelsColors.EspressoElevated)
                            .border(1.dp, RepDuelsColors.Ochre.copy(alpha = 0.7f), PillShape)
                            .clickable { onOpenDuels() }
                            .padding(vertical = 12.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Outlined.Bolt,
                                contentDescription = null,
                                tint = RepDuelsColors.Ochre,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "1V1 DUEL",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = RepDuelsColors.Ochre
                            )
                        }
                    }
                }
            }
        }

        // 7-Day Volume Bar Chart
        item {
            SevenDayVolumeCard(points = sevenDayVolume)
        }

        // Personal Bests Strip
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "PERSONAL BESTS",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                    Text(
                        text = "TAP TO TRAIN",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = RepDuelsColors.Ochre
                    )
                }

                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(ExerciseType.entries) { exercise ->
                        val best = practiceStats.bestSetByExercise[exercise]
                            ?: when (exercise) {
                                ExerciseType.NORMAL_PUSHUP -> practiceStats.bestNormalSet
                                ExerciseType.KNEE_PUSHUP -> practiceStats.bestKneeSet
                                else -> 0
                            }
                        val total = practiceStats.totalRepsByExercise[exercise] ?: 0
                        PersonalBestCard(
                            exercise = exercise,
                            bestReps = best,
                            totalReps = total,
                            onClick = { onStartExercise(exercise) }
                        )
                    }
                }
            }
        }

        // Recent Activity (Solo + Online Duels)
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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.History,
                            contentDescription = null,
                            tint = RepDuelsColors.Ochre,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "RECENT ACTIVITY",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.AlabasterMuted
                        )
                    }
                    Text(
                        text = "${practiceLogs.size + recentOnlineMatches.size} TOTAL",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterDim
                    )
                }

                if (practiceLogs.isEmpty() && recentOnlineMatches.isEmpty()) {
                    Text(
                        text = "No workouts or duels recorded yet. Start a solo set or enter a 1v1 duel to build your gallery record.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = RepDuelsColors.AlabasterMuted
                    )
                } else {
                    recentOnlineMatches.take(3).forEach { match ->
                        val badgeColor = when (match.won) {
                            true -> RepDuelsColors.Success
                            false -> RepDuelsColors.PrimaryVermilion
                            null -> RepDuelsColors.Ochre
                        }
                        val verdict = when (match.won) {
                            true -> "WIN"
                            false -> "LOSS"
                            null -> "DRAW"
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "1V1 vs ${match.opponentUsername}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = RepDuelsColors.Alabaster,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "ONLINE DUEL · ${match.durationSeconds}s",
                                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                                    color = RepDuelsColors.AlabasterMuted
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = "${match.myReps} - ${match.opponentReps}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = RepDuelsColors.Alabaster
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                GalleryBadge(
                                    text = verdict,
                                    accentColor = badgeColor,
                                    borderColor = badgeColor.copy(alpha = 0.5f)
                                )
                            }
                        }
                        HorizontalDivider(color = RepDuelsColors.EspressoBorder.copy(alpha = 0.55f))
                    }

                    val fmt = remember { SimpleDateFormat("MMM d · HH:mm", Locale.US) }
                    practiceLogs.take(5).forEachIndexed { idx, log ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = log.exerciseType.displayName,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = RepDuelsColors.Alabaster,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "SOLO · ${fmt.format(Date(log.timestampMs))} · ${(log.avgAlignment * 100).toInt()}% FORM",
                                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                                    color = RepDuelsColors.AlabasterMuted
                                )
                            }
                            Text(
                                text = "${log.reps} REPS",
                                style = MaterialTheme.typography.labelLarge,
                                color = RepDuelsColors.PrimaryVermilion
                            )
                        }
                        if (idx < practiceLogs.take(5).lastIndex) {
                            HorizontalDivider(color = RepDuelsColors.EspressoBorder.copy(alpha = 0.55f))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryMetricTile(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(RepDuelsColors.EspressoElevated)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(16.dp))
            .padding(horizontal = 12.dp, vertical = 12.dp)
    ) {
        Text(
            text = value,
            style = MaterialTheme.typography.headlineMedium,
            color = accent
        )
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
            color = RepDuelsColors.AlabasterMuted
        )
    }
}

@Composable
private fun SevenDayVolumeCard(points: List<DailyVolumePoint>) {
    val maxReps = (points.maxOfOrNull { it.reps } ?: 0).coerceAtLeast(10)
    val total7d = points.sumOf { it.reps }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(22.dp))
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.TrendingUp,
                    contentDescription = null,
                    tint = RepDuelsColors.PrimaryVermilion,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "7-DAY VOLUME",
                    style = MaterialTheme.typography.labelSmall,
                    color = RepDuelsColors.AlabasterMuted
                )
            }
            Text(
                text = "$total7d REPS",
                style = MaterialTheme.typography.labelLarge,
                color = RepDuelsColors.Alabaster
            )
        }

        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(116.dp)
        ) {
            val count = points.size.coerceAtLeast(1)
            val slotWidth = size.width / count
            val barWidth = (slotWidth * 0.48f).coerceAtMost(32.dp.toPx())
            val chartBottom = size.height - 4.dp.toPx()
            val chartHeight = chartBottom - 8.dp.toPx()

            // Subtle baseline & mid gridline
            drawLine(
                color = RepDuelsColors.EspressoBorder,
                start = Offset(0f, chartBottom),
                end = Offset(size.width, chartBottom),
                strokeWidth = 1.dp.toPx()
            )
            drawLine(
                color = RepDuelsColors.EspressoBorder.copy(alpha = 0.45f),
                start = Offset(0f, chartBottom - chartHeight * 0.5f),
                end = Offset(size.width, chartBottom - chartHeight * 0.5f),
                strokeWidth = 1.dp.toPx()
            )

            points.forEachIndexed { index, pt ->
                val ratio = if (pt.reps > 0) (pt.reps.toFloat() / maxReps.toFloat()).coerceIn(0.08f, 1f) else 0.04f
                val barHeight = chartHeight * ratio
                val left = index * slotWidth + (slotWidth - barWidth) / 2f
                val top = chartBottom - barHeight

                val brush = if (pt.isToday) {
                    Brush.verticalGradient(
                        colors = listOf(RepDuelsColors.PrimaryVermilion, RepDuelsColors.Ochre)
                    )
                } else if (pt.reps > 0) {
                    Brush.verticalGradient(
                        colors = listOf(RepDuelsColors.Ochre, RepDuelsColors.Ochre.copy(alpha = 0.55f))
                    )
                } else {
                    Brush.verticalGradient(
                        colors = listOf(RepDuelsColors.EspressoBorder, RepDuelsColors.EspressoBorder)
                    )
                }

                drawRoundRect(
                    brush = brush,
                    topLeft = Offset(left, top),
                    size = Size(barWidth, barHeight),
                    cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx())
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            points.forEach { pt ->
                Column(
                    modifier = Modifier.weight(1f),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = if (pt.reps > 0) "${pt.reps}" else "·",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = if (pt.isToday) RepDuelsColors.PrimaryVermilion else RepDuelsColors.Alabaster
                    )
                    Text(
                        text = pt.dayLabel,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
                        color = if (pt.isToday) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterDim
                    )
                }
            }
        }
    }
}

@Composable
private fun PersonalBestCard(
    exercise: ExerciseType,
    bestReps: Int,
    totalReps: Int,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .width(146.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(RepDuelsColors.EspressoSurface)
            .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(18.dp))
            .clickable { onClick() }
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Text(
            text = exercise.category,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
            color = RepDuelsColors.Ochre
        )
        Text(
            text = exercise.displayName,
            style = MaterialTheme.typography.titleMedium.copy(fontSize = 14.sp),
            color = RepDuelsColors.Alabaster,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Text(
            text = "$bestReps",
            style = MaterialTheme.typography.headlineMedium,
            color = RepDuelsColors.PrimaryVermilion
        )
        Text(
            text = "BEST SET · $totalReps ALL",
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
            color = RepDuelsColors.AlabasterMuted
        )
    }
}
