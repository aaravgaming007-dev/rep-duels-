package `fun`.octadevs.repduels.ui.screens

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.ViewGroup
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Cameraswitch
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Videocam
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import `fun`.octadevs.repduels.ai.NvidiaAiCoach
import `fun`.octadevs.repduels.cv.ExerciseType
import `fun`.octadevs.repduels.cv.FrameAnalysis
import `fun`.octadevs.repduels.cv.PoseCameraAnalyzer
import `fun`.octadevs.repduels.cv.PoseIndices
import `fun`.octadevs.repduels.cv.PoseLandmarkPoint
import `fun`.octadevs.repduels.cv.PushUpDetector
import `fun`.octadevs.repduels.cv.PushUpType
import `fun`.octadevs.repduels.data.AppSettings
import `fun`.octadevs.repduels.data.AuthUser
import `fun`.octadevs.repduels.data.DuelMatchState
import `fun`.octadevs.repduels.ui.components.GalleryBadge
import `fun`.octadevs.repduels.ui.theme.PillShape
import `fun`.octadevs.repduels.ui.theme.RepDuelsColors
import kotlinx.coroutines.delay
import java.util.concurrent.Executors

private enum class CameraSessionPhase {
    SETUP,
    COUNTDOWN,
    ACTIVE
}

@Composable
fun CameraDuelScreen(
    isOnlineDuel: Boolean,
    initialPushUpType: PushUpType,
    initialExerciseType: ExerciseType = ExerciseType.fromPushUpType(initialPushUpType),
    durationSeconds: Int,
    settings: AppSettings,
    currentUser: AuthUser?,
    activeMatch: DuelMatchState?,
    onFinishSolo: (PushUpType, Int, Int, Float) -> Unit,
    onFinishSoloExercise: (ExerciseType, Int, Int, Float) -> Unit = { ex, reps, dur, align ->
        onFinishSolo(ex.toPushUpType(), reps, dur, align)
    },
    onOnlineReady: (String, Boolean) -> Unit,
    onOnlineTelemetry: (String, String, Float, Boolean) -> Unit,
    onOnlineSubmitRep: (String, `fun`.octadevs.repduels.cv.CompletedRep) -> Unit,
    onOnlineForfeit: (String) -> Unit,
    onOnlineFinished: (SessionResultData) -> Unit,
    onCancelExit: () -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    // Prevent phone screen from turning off during camera setup & workouts
    DisposableEffect(context) {
        val window = (context as? Activity)?.window
        window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        onDispose {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
    }

    LaunchedEffect(Unit) {
        if (!hasCameraPermission) {
            permissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    var useFrontCamera by remember { mutableStateOf(true) }
    var activeExercise by remember { mutableStateOf(initialExerciseType) }
    val activeType = activeExercise.toPushUpType()
    var remainingSeconds by remember { mutableIntStateOf(durationSeconds) }
    var elapsedSeconds by remember { mutableIntStateOf(0) }
    var alignmentSum by remember { mutableFloatStateOf(0f) }
    var alignmentSamples by remember { mutableIntStateOf(0) }
    var lastCelebratedRep by remember { mutableIntStateOf(0) }
    var repPopTrigger by remember { mutableStateOf(false) }
    var aiCoachTip by remember { mutableStateOf<String?>(null) }
    var sessionPhase by remember(isOnlineDuel) {
        mutableStateOf(if (isOnlineDuel) CameraSessionPhase.ACTIVE else CameraSessionPhase.SETUP)
    }
    var countdownText by remember { mutableStateOf("3") }

    val detector = remember {
        PushUpDetector(
            pushupType = activeType,
            sensitivity = settings.sensitivity,
            exerciseType = activeExercise
        ).apply {
            disarm()
        }
    }
    LaunchedEffect(activeExercise, settings.sensitivity) {
        detector.setExerciseType(activeExercise)
        detector.setSensitivity(settings.sensitivity)
    }

    // Online 1v1: arm detector ONLY when activeMatch.status == "ACTIVE"
    LaunchedEffect(isOnlineDuel, activeMatch?.status) {
        if (isOnlineDuel) {
            if (activeMatch?.status.equals("ACTIVE", ignoreCase = true)) {
                detector.arm()
            } else {
                detector.disarm()
            }
        }
    }

    val toneGenerator = remember {
        runCatching { ToneGenerator(AudioManager.STREAM_NOTIFICATION, 75) }.getOrNull()
    }
    val vibrator = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(VibratorManager::class.java)
            vm?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Vibrator::class.java)
        }
    }

    // Solo 3-second countdown -> arm detector
    LaunchedEffect(sessionPhase, isOnlineDuel) {
        if (!isOnlineDuel && sessionPhase == CameraSessionPhase.COUNTDOWN) {
            detector.disarm()
            for (step in listOf("3", "2", "1")) {
                countdownText = step
                if (settings.soundEnabled) {
                    runCatching { toneGenerator?.startTone(ToneGenerator.TONE_PROP_BEEP, 90) }
                }
                delay(850L)
            }
            countdownText = "GO!"
            if (settings.soundEnabled) {
                runCatching { toneGenerator?.startTone(ToneGenerator.TONE_PROP_ACK, 150) }
            }
            delay(450L)
            detector.reset()
            detector.arm()
            lastCelebratedRep = 0
            elapsedSeconds = 0
            remainingSeconds = durationSeconds
            sessionPhase = CameraSessionPhase.ACTIVE
        }
    }

    val analyzer = remember {
        PoseCameraAnalyzer(
            detector = detector,
            isFrontCamera = useFrontCamera
        )
    }
    LaunchedEffect(useFrontCamera) {
        analyzer.isFrontCamera = useFrontCamera
    }

    val analysis by analyzer.latestAnalysis.collectAsState()

    DisposableEffect(Unit) {
        onDispose {
            analyzer.close()
            toneGenerator?.release()
        }
    }

    // Track alignment & rep cues
    LaunchedEffect(analysis) {
        val current = analysis ?: return@LaunchedEffect
        if (current.poseLocked) {
            alignmentSum += current.alignmentScore
            alignmentSamples++
        }
        val completed = current.completedRep
        if (completed != null && completed.repNumber > lastCelebratedRep) {
            lastCelebratedRep = completed.repNumber
            repPopTrigger = true
            if (settings.soundEnabled) {
                runCatching { toneGenerator?.startTone(ToneGenerator.TONE_PROP_ACK, 120) }
            }
            if (settings.hapticsEnabled) {
                runCatching {
                    vibrator?.vibrate(
                        VibrationEffect.createOneShot(45L, VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                }
            }
            if (isOnlineDuel && activeMatch != null) {
                onOnlineSubmitRep(activeMatch.matchId, completed)
            }
            if (settings.aiCoachEnabled && completed.repNumber % 5 == 0) {
                val formPct = (current.alignmentScore * 100).toInt()
                NvidiaAiCoach.getLiveCalibrationTip(
                    exerciseName = activeExercise.displayName,
                    reps = completed.repNumber,
                    currentAngle = current.elbowAngle,
                    formPct = formPct,
                    userApiKey = settings.nvidiaApiKey
                ).onSuccess { tip ->
                    aiCoachTip = tip
                }
            }
        }
    }

    LaunchedEffect(repPopTrigger) {
        if (repPopTrigger) {
            delay(180L)
            repPopTrigger = false
        }
    }

    // Solo timer countdown (runs only when ACTIVE)
    LaunchedEffect(isOnlineDuel, hasCameraPermission, sessionPhase) {
        if (!isOnlineDuel && hasCameraPermission && sessionPhase == CameraSessionPhase.ACTIVE) {
            while (remainingSeconds > 0) {
                delay(1000L)
                remainingSeconds--
                elapsedSeconds++
            }
            val avgAlign = if (alignmentSamples > 0) alignmentSum / alignmentSamples else 0.85f
            onFinishSoloExercise(activeExercise, detector.getRepCount(), elapsedSeconds.coerceAtLeast(1), avgAlign)
        }
    }

    // Online telemetry heartbeat & match completion watcher
    LaunchedEffect(isOnlineDuel, activeMatch?.matchId, activeMatch?.status) {
        if (isOnlineDuel && activeMatch != null) {
            val match = activeMatch
            if (match.status.equals("FINISHED", ignoreCase = true) ||
                match.status.equals("COMPLETED", ignoreCase = true) ||
                match.status.equals("FORFEITED", ignoreCase = true)
            ) {
                val myParticipant = match.participants.find { it.userId == currentUser?.id }
                val oppParticipant = match.participants.find { it.userId != currentUser?.id }
                val avgAlign = if (alignmentSamples > 0) alignmentSum / alignmentSamples else 0.85f
                onOnlineFinished(
                    SessionResultData(
                        isOnline = true,
                        pushupType = activeType,
                        myReps = myParticipant?.reps ?: detector.getRepCount(),
                        durationSeconds = match.durationSeconds,
                        avgAlignment = avgAlign,
                        opponentUsername = oppParticipant?.username ?: "Opponent",
                        opponentReps = oppParticipant?.reps ?: 0,
                        won = match.winnerId != null && match.winnerId == currentUser?.id,
                        isDraw = match.isDraw
                    )
                )
            }
        }
    }

    LaunchedEffect(isOnlineDuel, activeMatch?.matchId) {
        if (isOnlineDuel && activeMatch != null) {
            while (true) {
                val current = analysis
                onOnlineTelemetry(
                    activeMatch.matchId,
                    current?.state?.name ?: "UP_POSITION",
                    current?.confidence ?: 0f,
                    current?.poseLocked ?: false
                )
                delay(1000L)
            }
        }
    }

    if (!hasCameraPermission) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(RepDuelsColors.Espresso)
                .padding(28.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(RepDuelsColors.EspressoSurface)
                    .border(1.dp, RepDuelsColors.EspressoBorder, RoundedCornerShape(24.dp))
                    .padding(24.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.Videocam,
                    contentDescription = null,
                    tint = RepDuelsColors.PrimaryVermilion,
                    modifier = Modifier.size(44.dp)
                )
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "CAMERA WITNESS REQUIRED",
                    style = MaterialTheme.typography.titleLarge,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "RepDuels uses on-device ML Kit Pose Detection to verify every push-up privately. No video is ever uploaded.",
                    style = MaterialTheme.typography.bodyMedium,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(20.dp))
                Button(
                    onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) },
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("GRANT CAMERA ACCESS", style = MaterialTheme.typography.labelLarge)
                }
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onCancelExit,
                    shape = PillShape,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("BACK TO ARENA", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
        return
    }

    val displaySeconds = if (isOnlineDuel && activeMatch != null) {
        activeMatch.timeRemaining.coerceAtLeast(0)
    } else {
        remainingSeconds
    }
    val timeText = String.format("%02d:%02d LEFT", displaySeconds / 60, displaySeconds % 60)
    val poseLocked = analysis?.poseLocked == true
    val repCount = analysis?.repCount ?: detector.getRepCount()
    val elbowAngle = analysis?.elbowAngle ?: 170
    val alignmentPct = ((analysis?.alignmentScore ?: 1f) * 100).toInt()
    val framingIssue = analysis?.framingIssue

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(RepDuelsColors.Espresso)
    ) {
        // Native CameraX PreviewView
        CameraPreviewLayer(
            lifecycleOwner = lifecycleOwner,
            useFrontCamera = useFrontCamera,
            analyzer = analyzer,
            modifier = Modifier.fillMaxSize()
        )

        // Real-time Compose Canvas Pose Skeleton Overlay
        PoseSkeletonOverlay(
            analysis = analysis,
            pushUpType = activeType,
            modifier = Modifier.fillMaxSize()
        )

        // Gallery Corner Reticles
        GalleryCornerReticles(
            color = if (poseLocked) RepDuelsColors.Success else RepDuelsColors.Alabaster.copy(alpha = 0.65f),
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(16.dp)
        )

        // Frosted Telemetry Header
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(PillShape)
                    .background(RepDuelsColors.Espresso.copy(alpha = 0.78f))
                    .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                GalleryBadge(
                    text = if (poseLocked) "POSE LOCKED" else "SEEKING POSE",
                    accentColor = if (poseLocked) RepDuelsColors.Success else RepDuelsColors.Ochre,
                    dotColor = if (poseLocked) RepDuelsColors.Success else RepDuelsColors.Ochre
                )

                GalleryBadge(
                    text = activeExercise.shortName,
                    accentColor = if (activeType == PushUpType.NORMAL) RepDuelsColors.PrimaryVermilion else RepDuelsColors.Ochre
                )

                Text(
                    text = timeText,
                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                    color = RepDuelsColors.Alabaster
                )
            }

            // Online 1v1 Opponent Score Strip
            if (isOnlineDuel && activeMatch != null) {
                val opp = activeMatch.participants.find { it.userId != currentUser?.id }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(PillShape)
                        .background(RepDuelsColors.EspressoSurface.copy(alpha = 0.85f))
                        .border(1.dp, RepDuelsColors.PrimaryVermilion.copy(alpha = 0.6f), PillShape)
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "OPPONENT: ${opp?.username ?: "Waiting..."}",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.AlabasterMuted
                    )
                    Text(
                        text = "${opp?.reps ?: 0} REPS",
                        style = MaterialTheme.typography.labelLarge,
                        color = RepDuelsColors.PrimaryVermilion
                    )
                }
            }
        }

        // Large Center Rep Counter / Setup / Countdown
        val repScale by animateFloatAsState(
            targetValue = if (repPopTrigger) 1.24f else 1f,
            animationSpec = spring(
                dampingRatio = Spring.DampingRatioMediumBouncy,
                stiffness = Spring.StiffnessMediumLow
            ),
            label = "rep_pop_scale"
        )
        val depthProgress by animateFloatAsState(
            targetValue = ((170f - elbowAngle.toFloat()) / 80f).coerceIn(0.05f, 1f),
            animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
            label = "depth_arc"
        )

        val showOnlineCountdown = isOnlineDuel && activeMatch?.status.equals("COUNTDOWN", ignoreCase = true)

        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .padding(horizontal = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            if (!isOnlineDuel && sessionPhase == CameraSessionPhase.SETUP) {
                GalleryBadge(
                    text = "SETUP · DETECTOR DISARMED",
                    accentColor = RepDuelsColors.Ochre,
                    dotColor = RepDuelsColors.Ochre
                )
                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = "POSITION YOUR PHONE",
                    style = MaterialTheme.typography.headlineMedium,
                    color = RepDuelsColors.Alabaster,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Frame your full body or upper torso. Reps will only count after the 3s countdown.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = RepDuelsColors.AlabasterMuted,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(20.dp))
                Button(
                    onClick = { sessionPhase = CameraSessionPhase.COUNTDOWN },
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                    modifier = Modifier.height(54.dp)
                ) {
                    Icon(Icons.Outlined.PlayArrow, contentDescription = null, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("START SET (3S COUNTDOWN)", style = MaterialTheme.typography.labelLarge)
                }
            } else if ((!isOnlineDuel && sessionPhase == CameraSessionPhase.COUNTDOWN) || showOnlineCountdown) {
                val displayCountdown = if (showOnlineCountdown) {
                    (activeMatch?.countdownRemaining ?: 3).coerceAtLeast(1).toString()
                } else {
                    countdownText
                }
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(164.dp)
                        .clip(CircleShape)
                        .background(RepDuelsColors.Espresso.copy(alpha = 0.82f))
                        .border(2.dp, RepDuelsColors.PrimaryVermilion, CircleShape)
                ) {
                    Text(
                        text = displayCountdown,
                        style = MaterialTheme.typography.displayLarge.copy(
                            fontSize = if (displayCountdown == "GO!") 52.sp else 76.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = if (displayCountdown == "GO!") RepDuelsColors.Success else RepDuelsColors.PrimaryVermilion
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                GalleryBadge(
                    text = "GET INTO POSITION",
                    accentColor = RepDuelsColors.Alabaster
                )
            } else {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier.size(172.dp)
                ) {
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val strokeW = 6.dp.toPx()
                        drawArc(
                            color = RepDuelsColors.EspressoBorder.copy(alpha = 0.6f),
                            startAngle = 0f,
                            sweepAngle = 360f,
                            useCenter = false,
                            style = Stroke(width = strokeW, cap = StrokeCap.Round),
                            topLeft = Offset(strokeW, strokeW),
                            size = Size(size.width - strokeW * 2, size.height - strokeW * 2)
                        )
                        drawArc(
                            color = if (repPopTrigger) RepDuelsColors.Success else RepDuelsColors.PrimaryVermilion,
                            startAngle = -90f,
                            sweepAngle = depthProgress * 360f,
                            useCenter = false,
                            style = Stroke(width = strokeW, cap = StrokeCap.Round),
                            topLeft = Offset(strokeW, strokeW),
                            size = Size(size.width - strokeW * 2, size.height - strokeW * 2)
                        )
                    }
                    Text(
                        text = "$repCount",
                        style = MaterialTheme.typography.displayLarge.copy(
                            fontSize = 78.sp,
                            lineHeight = 80.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = RepDuelsColors.Alabaster.copy(alpha = 0.95f),
                        modifier = Modifier.scale(repScale)
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .clip(PillShape)
                        .background(RepDuelsColors.Espresso.copy(alpha = 0.78f))
                        .border(1.dp, RepDuelsColors.EspressoBorder, PillShape)
                        .padding(horizontal = 14.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = "${activeExercise.shortName} · ${elbowAngle}° · FORM ${alignmentPct}%",
                        style = MaterialTheme.typography.labelSmall,
                        color = RepDuelsColors.Ochre
                    )
                }

                AnimatedVisibility(
                    visible = !aiCoachTip.isNullOrBlank(),
                    enter = fadeIn() + slideInVertically { it / 2 },
                    exit = fadeOut()
                ) {
                    Box(
                        modifier = Modifier
                            .padding(top = 10.dp)
                            .clip(PillShape)
                            .background(RepDuelsColors.EspressoSurface.copy(alpha = 0.92f))
                            .border(1.dp, RepDuelsColors.Success, PillShape)
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = "AI COACH: ${aiCoachTip.orEmpty()}",
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.Alabaster,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                if (!framingIssue.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Box(
                        modifier = Modifier
                            .clip(PillShape)
                            .background(RepDuelsColors.PrimaryVermilion.copy(alpha = 0.88f))
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = framingIssue,
                            style = MaterialTheme.typography.labelSmall,
                            color = RepDuelsColors.Alabaster,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }
        }

        // Bottom Controls: Flip Camera, Toggle Normal/Knee (Solo), Finish & Save / Forfeit
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 18.dp, vertical = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = { useFrontCamera = !useFrontCamera },
                modifier = Modifier
                    .size(50.dp)
                    .clip(CircleShape)
                    .background(RepDuelsColors.EspressoSurface.copy(alpha = 0.88f))
                    .border(1.dp, RepDuelsColors.EspressoBorder, CircleShape)
            ) {
                Icon(
                    imageVector = Icons.Outlined.Cameraswitch,
                    contentDescription = "Flip Camera",
                    tint = RepDuelsColors.Alabaster
                )
            }

            if (!isOnlineDuel) {
                OutlinedButton(
                    onClick = {
                        val all = ExerciseType.entries
                        val nextIdx = (all.indexOf(activeExercise) + 1) % all.size
                        activeExercise = all[nextIdx]
                        detector.reset()
                    },
                    shape = PillShape,
                    modifier = Modifier.height(50.dp)
                ) {
                    Text(
                        text = activeExercise.shortName,
                        style = MaterialTheme.typography.labelLarge
                    )
                }

                if (sessionPhase == CameraSessionPhase.SETUP) {
                    OutlinedButton(
                        onClick = onCancelExit,
                        shape = PillShape,
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp)
                    ) {
                        Icon(Icons.Outlined.Close, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("CANCEL", style = MaterialTheme.typography.labelLarge)
                    }
                } else {
                    Button(
                        onClick = {
                            val avgAlign = if (alignmentSamples > 0) alignmentSum / alignmentSamples else 0.85f
                            onFinishSoloExercise(
                                activeExercise,
                                detector.getRepCount(),
                                elapsedSeconds.coerceAtLeast(1),
                                avgAlign
                            )
                        },
                        shape = PillShape,
                        colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.Success),
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp)
                    ) {
                        Icon(Icons.Outlined.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("FINISH & SAVE", style = MaterialTheme.typography.labelLarge)
                    }
                }
            } else {
                val match = activeMatch
                val myParticipant = match?.participants?.find { it.userId == currentUser?.id }
                if (match != null && myParticipant?.ready == false && match.status.equals("WAITING", ignoreCase = true)) {
                    Button(
                        onClick = { onOnlineReady(match.matchId, poseLocked) },
                        shape = PillShape,
                        colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.Success),
                        modifier = Modifier
                            .weight(1f)
                            .height(50.dp)
                    ) {
                        Text("I'M READY", style = MaterialTheme.typography.labelLarge)
                    }
                }

                Button(
                    onClick = {
                        if (match != null) {
                            onOnlineForfeit(match.matchId)
                        } else {
                            onCancelExit()
                        }
                    },
                    shape = PillShape,
                    colors = ButtonDefaults.buttonColors(containerColor = RepDuelsColors.PrimaryVermilion),
                    modifier = Modifier
                        .weight(1f)
                        .height(50.dp)
                ) {
                    Icon(Icons.Outlined.Close, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("FORFEIT", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
private fun CameraPreviewLayer(
    lifecycleOwner: androidx.lifecycle.LifecycleOwner,
    useFrontCamera: Boolean,
    analyzer: PoseCameraAnalyzer,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val analysisExecutor = remember { Executors.newSingleThreadExecutor() }

    DisposableEffect(Unit) {
        onDispose {
            analysisExecutor.shutdown()
        }
    }

    val previewView = remember {
        PreviewView(context).apply {
            keepScreenOn = true
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            scaleType = PreviewView.ScaleType.FILL_CENTER
        }
    }

    LaunchedEffect(useFrontCamera) {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        cameraProviderFuture.addListener({
            val cameraProvider = cameraProviderFuture.get()
            val preview = Preview.Builder().build().also {
                it.surfaceProvider = previewView.surfaceProvider
            }
            val imageAnalysis = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
                .also {
                    it.setAnalyzer(analysisExecutor, analyzer)
                }

            val selector = if (useFrontCamera) {
                CameraSelector.DEFAULT_FRONT_CAMERA
            } else {
                CameraSelector.DEFAULT_BACK_CAMERA
            }

            runCatching {
                cameraProvider.unbindAll()
                cameraProvider.bindToLifecycle(
                    lifecycleOwner,
                    selector,
                    preview,
                    imageAnalysis
                )
            }
        }, ContextCompat.getMainExecutor(context))
    }

    AndroidView(
        factory = { previewView },
        modifier = modifier
    )
}

@Composable
private fun PoseSkeletonOverlay(
    analysis: FrameAnalysis?,
    pushUpType: PushUpType,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val landmarks = analysis?.landmarks ?: return@Canvas
        if (landmarks.isEmpty()) return@Canvas

        fun pt(index: Int): PoseLandmarkPoint? {
            val p = landmarks[index] ?: return null
            return if (p.visibility >= 0.25f) p else null
        }

        fun drawBone(aIdx: Int, bIdx: Int, color: Color) {
            val a = pt(aIdx) ?: return
            val b = pt(bIdx) ?: return
            drawLine(
                color = color,
                start = Offset(a.x * size.width, a.y * size.height),
                end = Offset(b.x * size.width, b.y * size.height),
                strokeWidth = 4.dp.toPx(),
                cap = StrokeCap.Round
            )
        }

        val lineColor = if (analysis.poseLocked) {
            RepDuelsColors.Success.copy(alpha = 0.85f)
        } else {
            RepDuelsColors.Ochre.copy(alpha = 0.85f)
        }

        // Shoulders & torso
        drawBone(PoseIndices.LEFT_SHOULDER, PoseIndices.RIGHT_SHOULDER, lineColor)
        drawBone(PoseIndices.LEFT_SHOULDER, PoseIndices.LEFT_HIP, lineColor)
        drawBone(PoseIndices.RIGHT_SHOULDER, PoseIndices.RIGHT_HIP, lineColor)
        drawBone(PoseIndices.LEFT_HIP, PoseIndices.RIGHT_HIP, lineColor)

        // Arms
        drawBone(PoseIndices.LEFT_SHOULDER, PoseIndices.LEFT_ELBOW, RepDuelsColors.PrimaryVermilion)
        drawBone(PoseIndices.LEFT_ELBOW, PoseIndices.LEFT_WRIST, RepDuelsColors.PrimaryVermilion)
        drawBone(PoseIndices.RIGHT_SHOULDER, PoseIndices.RIGHT_ELBOW, RepDuelsColors.PrimaryVermilion)
        drawBone(PoseIndices.RIGHT_ELBOW, PoseIndices.RIGHT_WRIST, RepDuelsColors.PrimaryVermilion)

        // Lower body (hips -> knees, and -> ankles for Normal)
        drawBone(PoseIndices.LEFT_HIP, PoseIndices.LEFT_KNEE, lineColor)
        drawBone(PoseIndices.RIGHT_HIP, PoseIndices.RIGHT_KNEE, lineColor)
        if (pushUpType == PushUpType.NORMAL) {
            drawBone(PoseIndices.LEFT_KNEE, PoseIndices.LEFT_ANKLE, lineColor)
            drawBone(PoseIndices.RIGHT_KNEE, PoseIndices.RIGHT_ANKLE, lineColor)
        }

        // Key joints
        val keyJoints = listOf(
            PoseIndices.LEFT_SHOULDER, PoseIndices.RIGHT_SHOULDER,
            PoseIndices.LEFT_ELBOW, PoseIndices.RIGHT_ELBOW,
            PoseIndices.LEFT_WRIST, PoseIndices.RIGHT_WRIST,
            PoseIndices.LEFT_HIP, PoseIndices.RIGHT_HIP,
            PoseIndices.LEFT_KNEE, PoseIndices.RIGHT_KNEE,
            PoseIndices.LEFT_ANKLE, PoseIndices.RIGHT_ANKLE
        )

        keyJoints.forEach { idx ->
            val p = pt(idx) ?: return@forEach
            val center = Offset(p.x * size.width, p.y * size.height)
            drawCircle(
                color = RepDuelsColors.Alabaster,
                radius = 6.dp.toPx(),
                center = center
            )
            drawCircle(
                color = RepDuelsColors.PrimaryVermilion,
                radius = 3.5.dp.toPx(),
                center = center
            )
        }
    }
}

@Composable
private fun GalleryCornerReticles(
    color: Color,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val len = 28.dp.toPx()
        val stroke = 2.5.dp.toPx()

        // Top-left
        drawLine(color, Offset(0f, 0f), Offset(len, 0f), stroke, StrokeCap.Round)
        drawLine(color, Offset(0f, 0f), Offset(0f, len), stroke, StrokeCap.Round)

        // Top-right
        drawLine(color, Offset(size.width, 0f), Offset(size.width - len, 0f), stroke, StrokeCap.Round)
        drawLine(color, Offset(size.width, 0f), Offset(size.width, len), stroke, StrokeCap.Round)

        // Bottom-left
        drawLine(color, Offset(0f, size.height), Offset(len, size.height), stroke, StrokeCap.Round)
        drawLine(color, Offset(0f, size.height), Offset(0f, size.height - len), stroke, StrokeCap.Round)

        // Bottom-right
        drawLine(color, Offset(size.width, size.height), Offset(size.width - len, size.height), stroke, StrokeCap.Round)
        drawLine(color, Offset(size.width, size.height), Offset(size.width, size.height - len), stroke, StrokeCap.Round)
    }
}
