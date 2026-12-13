package `fun`.octadevs.repduels.cv

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

enum class PushUpType {
    NORMAL,
    KNEE
}

enum class ExerciseType(
    val displayName: String,
    val shortName: String,
    val subtitle: String,
    val category: String
) {
    NORMAL_PUSHUP(
        displayName = "Normal Push-Ups",
        shortName = "NORMAL",
        subtitle = "Full plank · Chest, Triceps & Core",
        category = "UPPER BODY"
    ),
    KNEE_PUSHUP(
        displayName = "Knee Push-Ups",
        shortName = "KNEE",
        subtitle = "Modified form · Controlled depth",
        category = "UPPER BODY"
    ),
    SQUATS(
        displayName = "Air Squats",
        shortName = "SQUATS",
        subtitle = "Knee & hip flexion · Quads & Glutes",
        category = "LOWER BODY"
    ),
    LUNGES(
        displayName = "Alternating Lunges",
        shortName = "LUNGES",
        subtitle = "Single-leg drive · Balance & Power",
        category = "LOWER BODY"
    ),
    JUMPING_JACKS(
        displayName = "Jumping Jacks",
        shortName = "JACKS",
        subtitle = "Full-body cardio · Arm & foot sync",
        category = "CARDIO"
    ),
    HIGH_KNEES(
        displayName = "High Knees",
        shortName = "HI-KNEES",
        subtitle = "Explosive sprint · Hip flexor & Core",
        category = "CARDIO"
    );

    fun toPushUpType(): PushUpType = when (this) {
        KNEE_PUSHUP -> PushUpType.KNEE
        else -> PushUpType.NORMAL
    }

    companion object {
        fun fromPushUpType(type: PushUpType): ExerciseType = when (type) {
            PushUpType.NORMAL -> NORMAL_PUSHUP
            PushUpType.KNEE -> KNEE_PUSHUP
        }
    }
}

enum class Sensitivity {
    STRICT,
    BALANCED,
    RELAXED
}

enum class PushUpState {
    UP_POSITION,
    DESCENDING,
    BOTTOM_POSITION,
    ASCENDING,
    REP_COMPLETED
}

object PoseIndices {
    const val LEFT_SHOULDER = 11
    const val RIGHT_SHOULDER = 12
    const val LEFT_ELBOW = 13
    const val RIGHT_ELBOW = 14
    const val LEFT_WRIST = 15
    const val RIGHT_WRIST = 16
    const val LEFT_HIP = 23
    const val RIGHT_HIP = 24
    const val LEFT_KNEE = 25
    const val RIGHT_KNEE = 26
    const val LEFT_ANKLE = 27
    const val RIGHT_ANKLE = 28
}

data class PoseLandmarkPoint(
    val x: Float,
    val y: Float,
    val z: Float = 0f,
    val visibility: Float = 1f
)

data class CompletedRep(
    val repNumber: Int,
    val timestampMs: Long,
    val durationMs: Long,
    val minElbowAngle: Int,
    val maxElbowAngle: Int,
    val avgVisibility: Float,
    val alignmentScore: Float,
    val stateSequence: List<PushUpState>
)

data class FrameAnalysis(
    val state: PushUpState,
    val elbowAngle: Int,
    val alignmentScore: Float,
    val confidence: Float,
    val framingValid: Boolean,
    val framingIssue: String?,
    val repCount: Int,
    val pushupType: PushUpType,
    val exerciseType: ExerciseType = ExerciseType.NORMAL_PUSHUP,
    val completedRep: CompletedRep?,
    val poseLocked: Boolean = framingValid,
    val landmarks: Map<Int, PoseLandmarkPoint> = emptyMap()
)

private data class SensitivityThresholds(
    val alpha: Float,
    val topAngle: Float,
    val descendingAngle: Float,
    val bottomAngle: Float,
    val ascendingAngle: Float,
    val minRom: Float,
    val minRepIntervalMs: Long,
    val minRepDurationMs: Long
)

class PushUpDetector(
    pushupType: PushUpType = PushUpType.NORMAL,
    sensitivity: Sensitivity = Sensitivity.BALANCED,
    exerciseType: ExerciseType = ExerciseType.fromPushUpType(pushupType)
) {
    var pushupType: PushUpType = pushupType
        private set

    var exerciseType: ExerciseType = exerciseType
        private set

    var sensitivity: Sensitivity = sensitivity
        private set

    private var armed: Boolean = true
    private var state: PushUpState = PushUpState.UP_POSITION
    private var smoothedAngle: Float = 170f
    private var repCount: Int = 0
    private var lastRepTimestamp: Long = 0L
    private var repStartTimestamp: Long = 0L
    private var minAngleInRep: Float = 180f
    private var maxAngleInRep: Float = 0f
    private val alignmentSamples = mutableListOf<Float>()
    private val visibilitySamples = mutableListOf<Float>()
    private val stateSequence = mutableListOf(PushUpState.UP_POSITION)

    fun setPushUpType(type: PushUpType) {
        this.pushupType = type
        this.exerciseType = ExerciseType.fromPushUpType(type)
    }

    fun setExerciseType(type: ExerciseType) {
        this.exerciseType = type
        this.pushupType = type.toPushUpType()
    }

    fun setSensitivity(sensitivity: Sensitivity) {
        this.sensitivity = sensitivity
    }

    fun arm() {
        armed = true
    }

    fun disarm() {
        armed = false
    }

    fun isArmed(): Boolean = armed

    fun getRepCount(): Int = repCount

    fun getState(): PushUpState = state

    fun reset() {
        state = PushUpState.UP_POSITION
        smoothedAngle = 170f
        repCount = 0
        lastRepTimestamp = 0L
        repStartTimestamp = 0L
        minAngleInRep = 180f
        maxAngleInRep = 0f
        alignmentSamples.clear()
        visibilitySamples.clear()
        stateSequence.clear()
        stateSequence.add(PushUpState.UP_POSITION)
    }

    private fun thresholds(): SensitivityThresholds {
        val base = when (sensitivity) {
            Sensitivity.STRICT -> SensitivityThresholds(
                alpha = 0.50f,
                topAngle = 150f,
                descendingAngle = 138f,
                bottomAngle = 98f,
                ascendingAngle = 114f,
                minRom = 44f,
                minRepIntervalMs = 340L,
                minRepDurationMs = 360L
            )
            Sensitivity.BALANCED -> SensitivityThresholds(
                alpha = 0.55f,
                topAngle = 144f,
                descendingAngle = 134f,
                bottomAngle = 112f,
                ascendingAngle = 122f,
                minRom = 32f,
                minRepIntervalMs = 260L,
                minRepDurationMs = 360L
            )
            Sensitivity.RELAXED -> SensitivityThresholds(
                alpha = 0.60f,
                topAngle = 138f,
                descendingAngle = 130f,
                bottomAngle = 122f,
                ascendingAngle = 126f,
                minRom = 24f,
                minRepIntervalMs = 220L,
                minRepDurationMs = 360L
            )
        }
        return when (exerciseType) {
            ExerciseType.JUMPING_JACKS, ExerciseType.HIGH_KNEES ->
                base.copy(alpha = 0.65f, minRepIntervalMs = 180L, minRepDurationMs = 180L, minRom = 28f)
            else -> base
        }
    }

    fun processLandmarks(
        landmarks: List<PoseLandmarkPoint>,
        nowMs: Long = System.currentTimeMillis()
    ): FrameAnalysis {
        if (landmarks.size < 29) {
            return FrameAnalysis(
                state = state,
                elbowAngle = smoothedAngle.roundToInt(),
                alignmentScore = 0f,
                confidence = 0f,
                framingValid = false,
                framingIssue = "No full body detected in frame",
                repCount = repCount,
                pushupType = pushupType,
                exerciseType = exerciseType,
                completedRep = null,
                poseLocked = false
            )
        }

        val landmarkMap = buildLandmarkMap(landmarks)
        return processLandmarkMap(landmarkMap, nowMs)
    }

    fun processLandmarkMap(
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long = System.currentTimeMillis()
    ): FrameAnalysis {
        if (!armed) {
            return FrameAnalysis(
                state = state,
                elbowAngle = smoothedAngle.roundToInt(),
                alignmentScore = 0f,
                confidence = 0f,
                framingValid = false,
                framingIssue = "Setup mode — get ready",
                repCount = repCount,
                pushupType = pushupType,
                exerciseType = exerciseType,
                completedRep = null,
                poseLocked = false,
                landmarks = landmarks
            )
        }
        return when (exerciseType) {
            ExerciseType.NORMAL_PUSHUP, ExerciseType.KNEE_PUSHUP ->
                processPushUp(landmarks, nowMs)
            ExerciseType.SQUATS ->
                processSquatOrLunge(landmarks, nowMs, isLunge = false)
            ExerciseType.LUNGES ->
                processSquatOrLunge(landmarks, nowMs, isLunge = true)
            ExerciseType.JUMPING_JACKS ->
                processJumpingJacks(landmarks, nowMs)
            ExerciseType.HIGH_KNEES ->
                processHighKnees(landmarks, nowMs)
        }
    }

    private fun processPushUp(
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long
    ): FrameAnalysis {
        val useKnee = exerciseType == ExerciseType.KNEE_PUSHUP

        val leftShoulder = landmarks[PoseIndices.LEFT_SHOULDER]
        val leftElbow = landmarks[PoseIndices.LEFT_ELBOW]
        val leftWrist = landmarks[PoseIndices.LEFT_WRIST]
        val leftHip = landmarks[PoseIndices.LEFT_HIP]
        val leftLower = landmarks[if (useKnee) PoseIndices.LEFT_KNEE else PoseIndices.LEFT_ANKLE]

        val rightShoulder = landmarks[PoseIndices.RIGHT_SHOULDER]
        val rightElbow = landmarks[PoseIndices.RIGHT_ELBOW]
        val rightWrist = landmarks[PoseIndices.RIGHT_WRIST]
        val rightHip = landmarks[PoseIndices.RIGHT_HIP]
        val rightLower = landmarks[if (useKnee) PoseIndices.RIGHT_KNEE else PoseIndices.RIGHT_ANKLE]

        val leftUpperVis = avgVisibility(leftShoulder, leftElbow, leftWrist)
        val rightUpperVis = avgVisibility(rightShoulder, rightElbow, rightWrist)

        val useLeft = leftUpperVis >= rightUpperVis
        val shoulder = if (useLeft) leftShoulder else rightShoulder
        val elbow = if (useLeft) leftElbow else rightElbow
        val wrist = if (useLeft) leftWrist else rightWrist
        val hip = if (useLeft) leftHip else rightHip
        val lower = if (useLeft) leftLower else rightLower
        val upperConfidence = max(leftUpperVis, rightUpperVis)

        if (shoulder == null || elbow == null || wrist == null || upperConfidence < 0.30f) {
            return unframedResult(upperConfidence, "Position shoulders, elbows & wrists inside frame", landmarks)
        }

        val hipVisible = hip != null && hip.visibility >= 0.30f && inFrame(hip)
        val plankOrientationOk = if (hipVisible && hip != null) abs(shoulder.y - hip.y) < 0.36f else true
        val handsBelowShoulders = wrist.y > shoulder.y + 0.02f
        if (!plankOrientationOk || !handsBelowShoulders) {
            return unframedResult(upperConfidence, "Get into push-up position to begin", landmarks)
        }

        val rawAngle = calculateAngle(shoulder, elbow, wrist)
        val lowerBodyVisible = hip != null && lower != null &&
            hip.visibility >= 0.30f && lower.visibility >= 0.30f &&
            inFrame(hip) && inFrame(lower)

        val alignmentScore: Float
        var softHint: String? = null
        if (lowerBodyVisible && hip != null && lower != null) {
            alignmentScore = calculateAlignmentScore(shoulder, hip, lower)
            if (alignmentScore < 0.50f) {
                softHint = if (useKnee) {
                    "Keep torso straight from shoulders to knees"
                } else {
                    "Maintain straight plank alignment"
                }
            }
        } else {
            alignmentScore = 0.78f
            softHint = if (useKnee) "Tracking upper body (knees clipped)" else "Tracking upper body (ankles clipped)"
        }

        val overallConfidence = if (lowerBodyVisible && hip != null && lower != null) {
            (upperConfidence * 3f + hip.visibility + lower.visibility) / 5f
        } else {
            upperConfidence
        }

        return advanceStateMachine(rawAngle, alignmentScore, overallConfidence, softHint, landmarks, nowMs)
    }

    private fun processSquatOrLunge(
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long,
        isLunge: Boolean
    ): FrameAnalysis {
        val lHip = landmarks[PoseIndices.LEFT_HIP]
        val lKnee = landmarks[PoseIndices.LEFT_KNEE]
        val lAnkle = landmarks[PoseIndices.LEFT_ANKLE]

        val rHip = landmarks[PoseIndices.RIGHT_HIP]
        val rKnee = landmarks[PoseIndices.RIGHT_KNEE]
        val rAnkle = landmarks[PoseIndices.RIGHT_ANKLE]

        val lVis = avgVisibility(lHip, lKnee, lAnkle)
        val rVis = avgVisibility(rHip, rKnee, rAnkle)
        val conf = max(lVis, rVis)

        if (conf < 0.30f) {
            return unframedResult(conf, "Step back so hips, knees & ankles are visible", landmarks)
        }

        val lAngle = if (lHip != null && lKnee != null && lAnkle != null && lVis >= 0.30f) {
            calculateAngle(lHip, lKnee, lAnkle)
        } else 180f

        val rAngle = if (rHip != null && rKnee != null && rAnkle != null && rVis >= 0.30f) {
            calculateAngle(rHip, rKnee, rAnkle)
        } else 180f

        val rawAngle = if (isLunge) {
            min(lAngle, rAngle)
        } else {
            if (lVis >= rVis) lAngle else rAngle
        }

        val alignment = 0.90f
        val hint = if (rawAngle > 125f && state == PushUpState.DESCENDING) {
            if (isLunge) "Drop back knee lower for full lunge" else "Sit hips deeper below parallel"
        } else null

        return advanceStateMachine(rawAngle, alignment, conf, hint, landmarks, nowMs)
    }

    private fun processJumpingJacks(
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long
    ): FrameAnalysis {
        val lShoulder = landmarks[PoseIndices.LEFT_SHOULDER]
        val rShoulder = landmarks[PoseIndices.RIGHT_SHOULDER]
        val lWrist = landmarks[PoseIndices.LEFT_WRIST]
        val rWrist = landmarks[PoseIndices.RIGHT_WRIST]
        val lAnkle = landmarks[PoseIndices.LEFT_ANKLE]
        val rAnkle = landmarks[PoseIndices.RIGHT_ANKLE]

        val upperConf = max(avgVisibility(lShoulder, lWrist, rShoulder), avgVisibility(rShoulder, rWrist, lShoulder))
        if (lShoulder == null || rShoulder == null || lWrist == null || rWrist == null || upperConf < 0.30f) {
            return unframedResult(upperConf, "Step back so full arms & shoulders are visible", landmarks)
        }

        // Arm raise metric: positive when wrists are above shoulders
        val avgShoulderY = (lShoulder.y + rShoulder.y) / 2f
        val avgWristY = (lWrist.y + rWrist.y) / 2f
        val armElevation = avgShoulderY - avgWristY // ~ -0.25 at sides, +0.20 overhead

        val legSpread = if (lAnkle != null && rAnkle != null) abs(lAnkle.x - rAnkle.x) else 0.15f
        // Map openness to [75..170] so unified state machine works seamlessly
        val openness = ((armElevation + 0.15f) / 0.35f).coerceIn(0f, 1f)
        val spreadBoost = if (legSpread > 0.24f) 0.15f else 0f
        val combinedOpen = (openness + spreadBoost).coerceIn(0f, 1f)
        val pseudoAngle = 170f - combinedOpen * 95f

        return advanceStateMachine(pseudoAngle, 0.92f, upperConf, null, landmarks, nowMs)
    }

    private fun processHighKnees(
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long
    ): FrameAnalysis {
        val lHip = landmarks[PoseIndices.LEFT_HIP]
        val rHip = landmarks[PoseIndices.RIGHT_HIP]
        val lKnee = landmarks[PoseIndices.LEFT_KNEE]
        val rKnee = landmarks[PoseIndices.RIGHT_KNEE]

        val conf = max(avgVisibility(lHip, lKnee, lHip), avgVisibility(rHip, rKnee, rHip))
        if (lHip == null || rHip == null || lKnee == null || rKnee == null || conf < 0.30f) {
            return unframedResult(conf, "Step back so hips & knees are visible", landmarks)
        }

        // Smaller Y means higher on screen. When knee rises toward hip, (hip.y - knee.y) increases.
        val leftLift = lHip.y - lKnee.y
        val rightLift = rHip.y - rKnee.y
        val maxLift = max(leftLift, rightLift) // ~ -0.22 standing, ~ 0.0 to +0.10 knee up

        val liftNorm = ((maxLift + 0.18f) / 0.22f).coerceIn(0f, 1f)
        val pseudoAngle = 170f - liftNorm * 90f

        return advanceStateMachine(pseudoAngle, 0.90f, conf, null, landmarks, nowMs)
    }

    private fun advanceStateMachine(
        rawAngle: Float,
        alignmentScore: Float,
        overallConfidence: Float,
        softHint: String?,
        landmarks: Map<Int, PoseLandmarkPoint>,
        nowMs: Long
    ): FrameAnalysis {
        val cfg = thresholds()
        smoothedAngle = cfg.alpha * rawAngle + (1f - cfg.alpha) * smoothedAngle
        val angle = smoothedAngle

        if (state == PushUpState.REP_COMPLETED) {
            state = PushUpState.UP_POSITION
            stateSequence.clear()
            stateSequence.add(PushUpState.UP_POSITION)
        }

        var completedRep: CompletedRep? = null

        when (state) {
            PushUpState.UP_POSITION -> {
                maxAngleInRep = max(maxAngleInRep, angle)
                if (angle <= cfg.descendingAngle) {
                    state = PushUpState.DESCENDING
                    repStartTimestamp = nowMs
                    minAngleInRep = angle
                    maxAngleInRep = max(maxAngleInRep, cfg.topAngle)
                    alignmentSamples.clear()
                    alignmentSamples.add(alignmentScore)
                    visibilitySamples.clear()
                    visibilitySamples.add(overallConfidence)
                    stateSequence.add(PushUpState.DESCENDING)
                }
            }

            PushUpState.DESCENDING -> {
                minAngleInRep = min(minAngleInRep, angle)
                alignmentSamples.add(alignmentScore)
                visibilitySamples.add(overallConfidence)

                if (angle <= cfg.bottomAngle) {
                    state = PushUpState.BOTTOM_POSITION
                    stateSequence.add(PushUpState.BOTTOM_POSITION)
                } else if (angle >= cfg.topAngle) {
                    state = PushUpState.UP_POSITION
                    stateSequence.clear()
                    stateSequence.add(PushUpState.UP_POSITION)
                }
            }

            PushUpState.BOTTOM_POSITION -> {
                minAngleInRep = min(minAngleInRep, angle)
                alignmentSamples.add(alignmentScore)
                visibilitySamples.add(overallConfidence)

                if (angle >= cfg.ascendingAngle) {
                    state = PushUpState.ASCENDING
                    stateSequence.add(PushUpState.ASCENDING)
                }
            }

            PushUpState.ASCENDING -> {
                maxAngleInRep = max(maxAngleInRep, angle)
                alignmentSamples.add(alignmentScore)
                visibilitySamples.add(overallConfidence)

                if (angle >= cfg.topAngle) {
                    val sinceLast = if (lastRepTimestamp == 0L) Long.MAX_VALUE else (nowMs - lastRepTimestamp)
                    val rawDurationMs = nowMs - repStartTimestamp
                    val durationMs = max(cfg.minRepDurationMs, rawDurationMs)
                    val rom = maxAngleInRep - minAngleInRep

                    if (sinceLast >= cfg.minRepIntervalMs && rawDurationMs >= cfg.minRepDurationMs && rom >= cfg.minRom) {
                        state = PushUpState.REP_COMPLETED
                        stateSequence.add(PushUpState.REP_COMPLETED)
                        repCount += 1
                        lastRepTimestamp = nowMs

                        val avgVis = if (visibilitySamples.isEmpty()) overallConfidence else visibilitySamples.average().toFloat()
                        val avgAlign = if (alignmentSamples.isEmpty()) alignmentScore else alignmentSamples.average().toFloat()

                        completedRep = CompletedRep(
                            repNumber = repCount,
                            timestampMs = nowMs,
                            durationMs = durationMs,
                            minElbowAngle = minAngleInRep.roundToInt(),
                            maxElbowAngle = maxAngleInRep.roundToInt(),
                            avgVisibility = round2(avgVis),
                            alignmentScore = round2(avgAlign),
                            stateSequence = stateSequence.toList()
                        )
                    } else {
                        state = PushUpState.UP_POSITION
                        stateSequence.clear()
                        stateSequence.add(PushUpState.UP_POSITION)
                    }
                }
            }

            PushUpState.REP_COMPLETED -> Unit
        }

        return FrameAnalysis(
            state = state,
            elbowAngle = angle.roundToInt(),
            alignmentScore = round2(alignmentScore),
            confidence = round2(overallConfidence),
            framingValid = true,
            framingIssue = softHint,
            repCount = repCount,
            pushupType = pushupType,
            exerciseType = exerciseType,
            completedRep = completedRep,
            poseLocked = true,
            landmarks = landmarks
        )
    }

    private fun unframedResult(
        confidence: Float,
        issue: String,
        landmarks: Map<Int, PoseLandmarkPoint>
    ): FrameAnalysis = FrameAnalysis(
        state = state,
        elbowAngle = smoothedAngle.roundToInt(),
        alignmentScore = 0f,
        confidence = round2(confidence),
        framingValid = false,
        framingIssue = issue,
        repCount = repCount,
        pushupType = pushupType,
        exerciseType = exerciseType,
        completedRep = null,
        poseLocked = false,
        landmarks = landmarks
    )

    private fun buildLandmarkMap(landmarks: List<PoseLandmarkPoint>): Map<Int, PoseLandmarkPoint> {
        val indices = intArrayOf(
            PoseIndices.LEFT_SHOULDER, PoseIndices.RIGHT_SHOULDER,
            PoseIndices.LEFT_ELBOW, PoseIndices.RIGHT_ELBOW,
            PoseIndices.LEFT_WRIST, PoseIndices.RIGHT_WRIST,
            PoseIndices.LEFT_HIP, PoseIndices.RIGHT_HIP,
            PoseIndices.LEFT_KNEE, PoseIndices.RIGHT_KNEE,
            PoseIndices.LEFT_ANKLE, PoseIndices.RIGHT_ANKLE
        )
        val map = HashMap<Int, PoseLandmarkPoint>(indices.size)
        for (idx in indices) {
            if (idx < landmarks.size) {
                map[idx] = landmarks[idx]
            }
        }
        return map
    }

    private fun avgVisibility(
        a: PoseLandmarkPoint?,
        b: PoseLandmarkPoint?,
        c: PoseLandmarkPoint?
    ): Float {
        if (a == null || b == null || c == null) return 0f
        return (a.visibility + b.visibility + c.visibility) / 3f
    }

    private fun inFrame(pt: PoseLandmarkPoint): Boolean {
        return pt.x in 0.01f..0.99f && pt.y in 0.01f..0.99f
    }

    companion object {
        fun calculateAngle(
            a: PoseLandmarkPoint,
            b: PoseLandmarkPoint,
            c: PoseLandmarkPoint
        ): Float {
            val abX = (a.x - b.x).toDouble()
            val abY = (a.y - b.y).toDouble()
            val cbX = (c.x - b.x).toDouble()
            val cbY = (c.y - b.y).toDouble()

            val dot = abX * cbX + abY * cbY
            val magAB = hypot(abX, abY)
            val magCB = hypot(cbX, cbY)
            if (magAB == 0.0 || magCB == 0.0) return 180f

            val cos = (dot / (magAB * magCB)).coerceIn(-1.0, 1.0)
            return ((acos(cos) * 180.0) / PI).toFloat()
        }

        fun calculateAlignmentScore(
            shoulder: PoseLandmarkPoint,
            hip: PoseLandmarkPoint,
            lowerPivot: PoseLandmarkPoint
        ): Float {
            val bodyAngle = calculateAngle(shoulder, hip, lowerPivot)
            val deviation = abs(180f - bodyAngle)
            return (1f - deviation / 65f).coerceIn(0f, 1f)
        }

        private fun round2(v: Float): Float = ((v * 100f).roundToInt()) / 100f
    }
}
