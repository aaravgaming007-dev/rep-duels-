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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import `fun`.octadevs.repduels.data.LeaderboardEntry
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import kotlinx.coroutines.launch

@Composable
fun LeaderboardScreen(
    onFetchLeaderboard: suspend (String) -> Result<List<LeaderboardEntry>>,
    currentUserId: String?
) {
    val scope = rememberCoroutineScope()
    var selectedPeriod by remember { mutableStateOf("all") }
    var entries by remember { mutableStateOf<List<LeaderboardEntry>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    fun load(period: String) {
        scope.launch {
            isLoading = true
            errorMessage = null
            onFetchLeaderboard(period)
                .onSuccess { entries = it }
                .onFailure { errorMessage = it.message ?: "Failed to load rankings" }
            isLoading = false
        }
    }

    LaunchedEffect(selectedPeriod) {
        load(selectedPeriod)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
            .statusBarsPadding(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.EmojiEvents,
                        contentDescription = null,
                        tint = RepDuelsColors.Ochre,
                        modifier = Modifier.size(26.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "GLOBAL BOARD",
                            style = MaterialTheme.typography.titleLarge,
                            color = RepDuelsColors.Alabaster
                        )
                        Text(
                            text = "VERIFIED WITNESS RANKINGS",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.AlabasterMuted
                        )
                    }
                }

                IconButton(onClick = { load(selectedPeriod) }) {
                    Icon(
                        imageVector = Icons.Outlined.Refresh,
                        contentDescription = "Refresh",
                        tint = RepDuelsColors.Alabaster
                    )
                }
            }
        }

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
                listOf("all" to "ALL TIME", "weekly" to "WEEKLY", "daily" to "TODAY").forEach { (key, label) ->
                    val active = selectedPeriod == key
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(PillShape)
                            .background(if (active) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoSurface)
                            .clickable { selectedPeriod = key }
                            .padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = label,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (active) RepDuelsColors.Alabaster else RepDuelsColors.AlabasterMuted
                        )
                    }
                }
            }
        }

        if (isLoading) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 48.dp),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(color = RepDuelsColors.PrimaryVermilion)
                }
            }
        } else if (errorMessage != null) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(RepDuelsColors.EspressoSurface)
                        .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(18.dp))
                        .padding(18.dp)
                ) {
                    Text(
                        text = errorMessage ?: "Unable to load leaderboard.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = RepDuelsColors.ErrorRed
                    )
                }
            }
        } else if (entries.isEmpty()) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(RepDuelsColors.EspressoSurface)
                        .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(18.dp))
                        .padding(18.dp)
                ) {
                    Text(
                        text = "No ranked athletes found for this period yet.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }
        } else {
            items(entries) { entry ->
                val isMe = currentUserId != null && entry.userId == currentUserId
                val rankColor = when (entry.rank) {
                    1 -> RepDuelsColors.Ochre
                    2 -> RepDuelsColors.Alabaster
                    3 -> RepDuelsColors.PrimaryVermilion
                    else -> RepDuelsColors.AlabasterMuted
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(
                            if (isMe) RepDuelsColors.EspressoElevated else RepDuelsColors.EspressoSurface
                        )
                        .border(
                            width = if (isMe) 1.5.dp else 1.dp,
                            color = if (isMe) RepDuelsColors.PrimaryVermilion else RepDuelsColors.EspressoBorder,
                            shape = RoundedCornerShape(18.dp)
                        )
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(CircleShape)
                            .background(RepDuelsColors.Espresso)
                            .border(1.dp, rankColor.copy(alpha = 0.6f), CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "#${entry.rank}",
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = rankColor
                        )
                    }

                    Spacer(modifier = Modifier.width(12.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = entry.username,
                                style = MaterialTheme.typography.titleMedium,
                                color = RepDuelsColors.Alabaster,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (entry.country.isNotBlank()) {
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = entry.country,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = RepDuelsColors.AlabasterDim
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "${entry.rankTitle} · ${entry.wins}W-${entry.losses}L (${entry.winRate}%) · ${entry.verifiedReps} reps",
                            style = MaterialTheme.typography.bodyMedium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Spacer(modifier = Modifier.width(8.dp))
                    GalleryBadge(
                        text = "${entry.elo}",
                        accentColor = RepDuelsColors.Ochre
                    )
                }
            }
        }
    }
}
