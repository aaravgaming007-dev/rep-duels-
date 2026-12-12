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

/**
 * Normalized [0..1] pose landmark point, compatible with ML Kit PoseLandmark
 * and pure-JVM unit tests.
 */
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
    val minRepIntervalMs: Long
)

class PushUpDetector(
    pushupType: PushUpType = PushUpType.NORMAL,
    sensitivity: Sensitivity = Sensitivity.BALANCED
) {
    var pushupType: PushUpType = pushupType
        private set

    var sensitivity: Sensitivity = sensitivity
        private set

    private var state: PushUpState = PushUpState.UP_POSITION
    private var smoothedAngle: Float = 170f
    private var repCount: Int = 0
    private var lastRepTimestamp: Long = 0L
    private var repStartTimestamp: Long = 0L
    private var minElbowAngleInRep: Float = 180f
    private var maxElbowAngleInRep: Float = 0f
    private val alignmentSamples = mutableListOf<Float>()
    private val visibilitySamples = mutableListOf<Float>()
    private val stateSequence = mutableListOf(PushUpState.UP_POSITION)

    fun setPushUpType(type: PushUpType) {
        this.pushupType = type
    }

    fun setSensitivity(sensitivity: Sensitivity) {
        this.sensitivity = sensitivity
    }

    fun getRepCount(): Int = repCount

    fun getState(): PushUpState = state

    fun reset() {
        state = PushUpState.UP_POSITION
        smoothedAngle = 170f
        repCount = 0
        lastRepTimestamp = 0L
        repStartTimestamp = 0L
        minElbowAngleInRep = 180f
        maxElbowAngleInRep = 0f
        alignmentSamples.clear()
        visibilitySamples.clear()
        stateSequence.clear()
        stateSequence.add(PushUpState.UP_POSITION)
    }

    private fun thresholds(): SensitivityThresholds = when (sensitivity) {
        Sensitivity.STRICT -> SensitivityThresholds(
            alpha = 0.50f,
            topAngle = 150f,
            descendingAngle = 138f,
            bottomAngle = 98f,
            ascendingAngle = 114f,
            minRom = 44f,
            minRepIntervalMs = 340L
        )
        Sensitivity.BALANCED -> SensitivityThresholds(
            alpha = 0.55f,
            topAngle = 144f,
            descendingAngle = 134f,
            bottomAngle = 112f,
            ascendingAngle = 122f,
            minRom = 32f,
            minRepIntervalMs = 260L
        )
        Sensitivity.RELAXED -> SensitivityThresholds(
            alpha = 0.60f,
            topAngle = 138f,
            descendingAngle = 130f,
            bottomAngle = 122f,
            ascendingAngle = 126f,
            minRom = 24f,
            minRepIntervalMs = 220L
        )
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
        val useKnee = pushupType == PushUpType.KNEE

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

        val leftUpperVis = upperVisibility(leftShoulder, leftElbow, leftWrist)
        val rightUpperVis = upperVisibility(rightShoulder, rightElbow, rightWrist)

        val useLeft = leftUpperVis >= rightUpperVis
        val shoulder = if (useLeft) leftShoulder else rightShoulder
        val elbow = if (useLeft) leftElbow else rightElbow
        val wrist = if (useLeft) leftWrist else rightWrist
        val hip = if (useLeft) leftHip else rightHip
        val lower = if (useLeft) leftLower else rightLower
        val upperConfidence = max(leftUpperVis, rightUpperVis)

        if (shoulder == null || elbow == null || wrist == null || upperConfidence < 0.30f) {
            return FrameAnalysis(
                state = state,
                elbowAngle = smoothedAngle.roundToInt(),
                alignmentScore = 0f,
                confidence = round2(upperConfidence),
                framingValid = false,
                framingIssue = "Position shoulders, elbows & wrists inside the camera frame",
                repCount = repCount,
                pushupType = pushupType,
                completedRep = null,
                poseLocked = false,
                landmarks = landmarks
            )
        }

        val cfg = thresholds()
        val rawAngle = calculateAngle(shoulder, elbow, wrist)
        smoothedAngle = cfg.alpha * rawAngle + (1f - cfg.alpha) * smoothedAngle
        val angle = smoothedAngle

        // Soft form & lower-body check: NEVER block rep counting if knees/ankles are slightly clipped.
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
                    "Maintain straight plank alignment (avoid hip sag)"
                }
            }
        } else {
            // Neutral soft score when lower body is partially clipped
            alignmentScore = 0.78f
            softHint = if (useKnee) {
                "Knees partially clipped — tracking upper body"
            } else {
                "Ankles partially clipped — tracking upper body"
            }
        }

        val overallConfidence = if (lowerBodyVisible && hip != null && lower != null) {
            (upperConfidence * 3f + hip.visibility + lower.visibility) / 5f
        } else {
            upperConfidence
        }

        if (state == PushUpState.REP_COMPLETED) {
            state = PushUpState.UP_POSITION
            stateSequence.clear()
            stateSequence.add(PushUpState.UP_POSITION)
        }

        var completedRep: CompletedRep? = null

        when (state) {
            PushUpState.UP_POSITION -> {
                maxElbowAngleInRep = max(maxElbowAngleInRep, angle)
                if (angle <= cfg.descendingAngle) {
                    state = PushUpState.DESCENDING
                    repStartTimestamp = nowMs
                    minElbowAngleInRep = angle
                    maxElbowAngleInRep = max(maxElbowAngleInRep, cfg.topAngle)
                    alignmentSamples.clear()
                    alignmentSamples.add(alignmentScore)
                    visibilitySamples.clear()
                    visibilitySamples.add(overallConfidence)
                    stateSequence.add(PushUpState.DESCENDING)
                }
            }

            PushUpState.DESCENDING -> {
                minElbowAngleInRep = min(minElbowAngleInRep, angle)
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
                minElbowAngleInRep = min(minElbowAngleInRep, angle)
                alignmentSamples.add(alignmentScore)
                visibilitySamples.add(overallConfidence)

                if (angle >= cfg.ascendingAngle) {
                    state = PushUpState.ASCENDING
                    stateSequence.add(PushUpState.ASCENDING)
                }
            }

            PushUpState.ASCENDING -> {
                maxElbowAngleInRep = max(maxElbowAngleInRep, angle)
                alignmentSamples.add(alignmentScore)
                visibilitySamples.add(overallConfidence)

                if (angle >= cfg.topAngle) {
                    val sinceLast = if (lastRepTimestamp == 0L) Long.MAX_VALUE else (nowMs - lastRepTimestamp)
                    val durationMs = max(260L, nowMs - repStartTimestamp)
                    val rom = maxElbowAngleInRep - minElbowAngleInRep

                    if (sinceLast >= cfg.minRepIntervalMs && rom >= cfg.minRom) {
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
                            minElbowAngle = minElbowAngleInRep.roundToInt(),
                            maxElbowAngle = maxElbowAngleInRep.roundToInt(),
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
            completedRep = completedRep,
            poseLocked = true,
            landmarks = landmarks
        )
    }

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

    private fun upperVisibility(
        shoulder: PoseLandmarkPoint?,
        elbow: PoseLandmarkPoint?,
        wrist: PoseLandmarkPoint?
    ): Float {
        if (shoulder == null || elbow == null || wrist == null) return 0f
        return (shoulder.visibility + elbow.visibility + wrist.visibility) / 3f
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
