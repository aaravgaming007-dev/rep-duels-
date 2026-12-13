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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Person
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.data.DuelConnectionState
import `fun`.octadevs.repduels.data.OnlineMatchSummary
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors

private val DUEL_DURATIONS = listOf(
    60 to "1m",
    120 to "2m",
    300 to "5m",
    600 to "10m",
    900 to "15m"
)

@Composable
fun DuelsScreen(
    currentUser: AuthUser?,
    selectedDurationSeconds: Int,
    onSelectDuration: (Int) -> Unit,
    duelConnectionState: DuelConnectionState,
    duelError: String?,
    recentOnlineMatches: List<OnlineMatchSummary>,
    onStartOnlineQueue: (Int) -> Unit,
    onCancelOnlineQueue: () -> Unit,
    onOpenAuth: () -> Unit,
    onOpenLeaderboard: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        // Header
        item {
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
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text("ONLINE 1V1 DUELS", style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "REAL-TIME POSE WITNESS · RANKED ELO",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.AlabasterMuted
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    GalleryBadge(
                        text = "BOARD",
                        accentColor = RepDuelsColors.AlabasterMuted,
                        modifier = Modifier.clickable { onOpenLeaderboard() }
                    )
                    if (currentUser != null) {
                        GalleryBadge(
                            text = "${currentUser.elo} ELO",
                            accentColor = RepDuelsColors.Ochre,
                            dotColor = RepDuelsColors.Success
                        )
                    }
                }
            }
        }

        // Sign-in prompt if logged out
        if (currentUser == null) {
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(24.dp))
                        .background(RepDuelsColors.EspressoSurface)
                        .border(1.dp, RepDuelsColors.PrimaryVermilion.copy(alpha = 0.55f), RoundedCornerShape(24.dp))
                        .padding(22.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    GalleryBadge(
                        text = "ATHLETE ACCOUNT REQUIRED",
                        accentColor = RepDuelsColors.PrimaryVermilion
                    )
                    Text(
                        text = "SIGN IN TO COMPETE 1V1",
                        style = MaterialTheme.typography.headlineMedium,
                        color = RepDuelsColors.Alabaster
                    )
                    Text(
                        text = "Challenge verified athletes worldwide in live push-up duels, earn ELO rank, and climb the global board.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = RepDuelsColors.AlabasterMuted
                    )
                    Button(
                        onClick = onOpenAuth,
                        shape = PillShape,
                        colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                    ) {
                        Icon(Icons.Outlined.Person, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("SIGN IN / REGISTER", style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        } else {
            // Athlete Ranked Record Strip
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(RepDuelsColors.EspressoSurface)
                        .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(20.dp))
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = currentUser.username.uppercase(),
                            style = MaterialTheme.typography.titleMedium,
                            color = RepDuelsColors.Alabaster
                        )
                        Text(
                            text = "${currentUser.rankTitle.uppercase()} · ${currentUser.country}",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.Ochre
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        DuelStatPill("W", "${currentUser.wins}", RepDuelsColors.Success)
                        DuelStatPill("L", "${currentUser.losses}", RepDuelsColors.PrimaryVermilion)
                        DuelStatPill("D", "${currentUser.draws}", RepDuelsColors.Ochre)
                    }
                }
            }

            // Duration Selector & Matchmaking Queue Card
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
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Outlined.Timer,
                                contentDescription = null,
                                tint = RepDuelsColors.Ochre,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "DUEL DURATION",
                                style = MaterialTheme.typography.labelSmall,
                                color = RepDuelsColors.AlabasterMuted
                            )
                        }

                        GalleryBadge(
                            text = when (duelConnectionState) {
                                DuelConnectionState.DISCONNECTED -> "OFFLINE"
                                DuelConnectionState.CONNECTING -> "CONNECTING"
                                DuelConnectionState.CONNECTED -> "READY"
                                DuelConnectionState.QUEUING -> "QUEUING"
                                DuelConnectionState.IN_MATCH -> "IN MATCH"
                            },
                            accentColor = when (duelConnectionState) {
                                DuelConnectionState.QUEUING, DuelConnectionState.IN_MATCH -> RepDuelsColors.PrimaryVermilion
                                DuelConnectionState.CONNECTED -> RepDuelsColors.Success
                                else -> RepDuelsColors.Ochre
                            }
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        DUEL_DURATIONS.forEach { (sec, label) ->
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
                                    .clickable(enabled = duelConnectionState != DuelConnectionState.QUEUING) {
                                        onSelectDuration(sec)
                                    }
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

                    if (!duelError.isNullOrBlank()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(RepDuelsColors.ErrorRed.copy(alpha = 0.14f))
                                .border(1.dp, RepDuelsColors.ErrorRed.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
                                .padding(12.dp)
                        ) {
                            Text(
                                text = duelError,
                                style = MaterialTheme.typography.bodyMedium,
                                color = RepDuelsColors.ErrorRed
                            )
                        }
                    }

                    if (duelConnectionState == DuelConnectionState.QUEUING ||
                        duelConnectionState == DuelConnectionState.CONNECTING
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(18.dp))
                                .background(RepDuelsColors.EspressoElevated)
                                .border(1.dp, RepDuelsColors.PrimaryVermilion.copy(alpha = 0.5f), RoundedCornerShape(18.dp))
                                .padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                CircularProgressIndicator(
                                    color = RepDuelsColors.PrimaryVermilion,
                                    strokeWidth = 2.5.dp,
                                    modifier = Modifier.size(22.dp)
                                )
                                Spacer(modifier = Modifier.width(12.dp))
                                Column {
                                    Text(
                                        text = if (duelConnectionState == DuelConnectionState.CONNECTING) {
                                            "CONNECTING TO ARENA..."
                                        } else {
                                            "SEEKING OPPONENT..."
                                        },
                                        style = MaterialTheme.typography.labelLarge,
                                        color = RepDuelsColors.Alabaster
                                    )
                                    Text(
                                        text = "${selectedDurationSeconds / 60}m Ranked Push-Up Duel",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = RepDuelsColors.AlabasterMuted
                                    )
                                }
                            }
                        }

                        OutlinedButton(
                            onClick = onCancelOnlineQueue,
                            shape = PillShape,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                        ) {
                            Text("CANCEL QUEUE", style = MaterialTheme.typography.labelLarge)
                        }
                    } else {
                        Button(
                            onClick = { onStartOnlineQueue(selectedDurationSeconds) },
                            shape = PillShape,
                            colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(52.dp)
                        ) {
                            Icon(Icons.Outlined.Bolt, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("FIND 1V1 OPPONENT", style = MaterialTheme.typography.labelLarge)
                        }
                    }
                }
            }
        }

        // Recent 1v1 Duels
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
                Text(
                    text = "RECENT 1V1 DUELS",
                    style = MaterialTheme.typography.labelSmall,
                    color = RepDuelsColors.AlabasterMuted
                )

                if (recentOnlineMatches.isEmpty()) {
                    Text(
                        text = if (currentUser == null) {
                            "Sign in to view your online 1v1 match history."
                        } else {
                            "No 1v1 duels completed yet. Enter matchmaking above to face an opponent."
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = RepDuelsColors.AlabasterMuted
                    )
                } else {
                    recentOnlineMatches.forEachIndexed { idx, match ->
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
                                    text = "vs ${match.opponentUsername}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = RepDuelsColors.Alabaster,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${match.durationSeconds}s · ${match.status}",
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
                        if (idx < recentOnlineMatches.lastIndex) {
                            HorizontalDivider(color = RepDuelsColors.EspressoBorder.copy(alpha = 0.55f))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DuelStatPill(label: String, value: String, color: androidx.compose.ui.graphics.Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge,
            color = color
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
            color = RepDuelsColors.AlabasterMuted
        )
    }
}
