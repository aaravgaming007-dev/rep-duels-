package `fun`.octadevs.repduels.cv

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

class PushUpDetectorTest {

    private fun buildFrame(
        elbowAngleDeg: Float,
        lowerBodyVisibility: Float = 0.95f,
        hipSagYOffset: Float = 0f,
        kneeMode: Boolean = false
    ): List<PoseLandmarkPoint> {
        val list = MutableList(33) { PoseLandmarkPoint(0.5f, 0.5f, 0f, 0.95f) }

        val shoulder = PoseLandmarkPoint(0.35f, 0.45f, 0f, 0.98f)
        val elbow = PoseLandmarkPoint(0.35f, 0.60f, 0f, 0.98f)

        // Place wrist relative to elbow->shoulder vector at `elbowAngleDeg`
        // Vector elbow->shoulder is (0, -0.15), angle = -90 deg
        val rad = ((elbowAngleDeg - 90f) * PI / 180.0)
        val wrist = PoseLandmarkPoint(
            x = (elbow.x + 0.15 * cos(rad)).toFloat(),
            y = (elbow.y + 0.15 * sin(rad)).toFloat(),
            z = 0f,
            visibility = 0.98f
        )

        val hip = PoseLandmarkPoint(0.58f, 0.45f + hipSagYOffset, 0f, lowerBodyVisibility)
        val knee = PoseLandmarkPoint(0.74f, if (kneeMode) 0.52f else 0.45f, 0f, lowerBodyVisibility)
        val ankle = PoseLandmarkPoint(0.90f, 0.45f, 0f, lowerBodyVisibility)

        list[PoseIndices.LEFT_SHOULDER] = shoulder
        list[PoseIndices.LEFT_ELBOW] = elbow
        list[PoseIndices.LEFT_WRIST] = wrist
        list[PoseIndices.LEFT_HIP] = hip
        list[PoseIndices.LEFT_KNEE] = knee
        list[PoseIndices.LEFT_ANKLE] = ankle

        // Right side lower visibility so left side is consistently chosen
        list[PoseIndices.RIGHT_SHOULDER] = shoulder.copy(visibility = 0.4f)
        list[PoseIndices.RIGHT_ELBOW] = elbow.copy(visibility = 0.4f)
        list[PoseIndices.RIGHT_WRIST] = wrist.copy(visibility = 0.4f)

        return list
    }

    private fun runRepCycle(
        detector: PushUpDetector,
        startTimeMs: Long,
        bottomAngle: Float = 95f,
        topAngle: Float = 165f,
        lowerBodyVisibility: Float = 0.95f,
        hipSagYOffset: Float = 0f,
        kneeMode: Boolean = false
    ): Pair<FrameAnalysis?, Long> {
        val angles = listOf(
            topAngle, 150f, 132f, 118f, bottomAngle, bottomAngle,
            116f, 130f, 148f, topAngle
        )
        var t = startTimeMs
        var completed: FrameAnalysis? = null
        for (a in angles) {
            val res = detector.processLandmarks(
                buildFrame(
                    elbowAngleDeg = a,
                    lowerBodyVisibility = lowerBodyVisibility,
                    hipSagYOffset = hipSagYOffset,
                    kneeMode = kneeMode
                ),
                nowMs = t
            )
            if (res.completedRep != null) {
                completed = res
            }
            t += 80L
        }
        return completed to t
    }

    @Test
    fun `normal pushups count 10 out of 10 reps`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        var now = 1_000L
        var completedCount = 0

        for (i in 1..10) {
            val (completed, nextTime) = runRepCycle(detector, now, bottomAngle = 100f, topAngle = 162f)
            assertNotNull("Expected rep $i to complete", completed?.completedRep)
            completedCount++
            now = nextTime + 200L
        }

        assertEquals(10, completedCount)
        assertEquals(10, detector.getRepCount())
    }

    @Test
    fun `knee pushups count 10 out of 10 reps`() {
        val detector = PushUpDetector(PushUpType.KNEE, Sensitivity.BALANCED)
        var now = 2_000L
        var completedCount = 0

        for (i in 1..10) {
            val (completed, nextTime) = runRepCycle(
                detector = detector,
                startTimeMs = now,
                bottomAngle = 104f,
                topAngle = 158f,
                kneeMode = true
            )
            assertNotNull("Expected knee rep $i to complete", completed?.completedRep)
            completedCount++
            now = nextTime + 200L
        }

        assertEquals(10, completedCount)
        assertEquals(10, detector.getRepCount())
    }

    @Test
    fun `clipped ankles or knees do not block rep counting`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        var now = 5_000L

        for (i in 1..10) {
            val (completed, nextTime) = runRepCycle(
                detector = detector,
                startTimeMs = now,
                bottomAngle = 102f,
                topAngle = 160f,
                lowerBodyVisibility = 0.05f
            )
            assertNotNull("Rep $i should still count when ankles are clipped", completed?.completedRep)
            assertTrue(completed!!.framingValid)
            now = nextTime + 200L
        }

        assertEquals(10, detector.getRepCount())
    }

    @Test
    fun `hip sag emits soft hint without dropping rep`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        val (completed, _) = runRepCycle(
            detector = detector,
            startTimeMs = 1_000L,
            bottomAngle = 100f,
            topAngle = 162f,
            hipSagYOffset = 0.30f
        )
        assertNotNull(completed?.completedRep)
        assertEquals(1, detector.getRepCount())
    }

    @Test
    fun `shallow half-reps do not count`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        val (completed, _) = runRepCycle(
            detector = detector,
            startTimeMs = 1_000L,
            bottomAngle = 136f,
            topAngle = 162f
        )
        assertEquals(null, completed)
        assertEquals(0, detector.getRepCount())
    }

    @Test
    fun `squats count 5 out of 5 reps`() {
        val detector = PushUpDetector(exerciseType = ExerciseType.SQUATS, sensitivity = Sensitivity.BALANCED)
        var now = 1_000L
        val angles = listOf(165f, 150f, 130f, 105f, 95f, 95f, 120f, 138f, 155f, 165f)
        for (i in 1..5) {
            for (ang in angles) {
                val rad = ((ang - 90f) * PI / 180.0)
                val hip = PoseLandmarkPoint(0.50f, 0.40f, 0f, 0.95f)
                val knee = PoseLandmarkPoint(0.50f, 0.60f, 0f, 0.95f)
                val ankle = PoseLandmarkPoint(
                    x = (knee.x + 0.20 * cos(rad)).toFloat(),
                    y = (knee.y + 0.20 * sin(rad)).toFloat(),
                    z = 0f,
                    visibility = 0.95f
                )
                val map = mapOf(
                    PoseIndices.LEFT_HIP to hip,
                    PoseIndices.LEFT_KNEE to knee,
                    PoseIndices.LEFT_ANKLE to ankle
                )
                detector.processLandmarkMap(map, now)
                now += 80L
            }
            now += 250L
        }
        assertEquals(5, detector.getRepCount())
    }

    @Test
    fun `jumping jacks count 5 out of 5 reps`() {
        val detector = PushUpDetector(exerciseType = ExerciseType.JUMPING_JACKS, sensitivity = Sensitivity.BALANCED)
        var now = 1_000L
        val wristYs = listOf(0.58f, 0.48f, 0.35f, 0.22f, 0.20f, 0.35f, 0.50f, 0.60f)
        for (i in 1..5) {
            for (wy in wristYs) {
                val spread = if (wy < 0.35f) 0.32f else 0.10f
                val map = mapOf(
                    PoseIndices.LEFT_SHOULDER to PoseLandmarkPoint(0.42f, 0.40f, 0f, 0.95f),
                    PoseIndices.RIGHT_SHOULDER to PoseLandmarkPoint(0.58f, 0.40f, 0f, 0.95f),
                    PoseIndices.LEFT_WRIST to PoseLandmarkPoint(0.35f, wy, 0f, 0.95f),
                    PoseIndices.RIGHT_WRIST to PoseLandmarkPoint(0.65f, wy, 0f, 0.95f),
                    PoseIndices.LEFT_ANKLE to PoseLandmarkPoint(0.50f - spread / 2f, 0.85f, 0f, 0.95f),
                    PoseIndices.RIGHT_ANKLE to PoseLandmarkPoint(0.50f + spread / 2f, 0.85f, 0f, 0.95f)
                )
                detector.processLandmarkMap(map, now)
                now += 70L
            }
            now += 220L
        }
        assertEquals(5, detector.getRepCount())
    }

    @Test
    fun `disarmed setup frames count 0 reps`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        assertTrue(detector.isArmed())
        detector.disarm()
        assertFalse(detector.isArmed())

        var now = 1_000L
        for (i in 1..3) {
            val (completed, nextTime) = runRepCycle(detector, now, bottomAngle = 95f, topAngle = 165f)
            assertNull("Disarmed detector must not complete reps", completed)
            now = nextTime + 200L
        }
        assertEquals(0, detector.getRepCount())

        // Arming allows valid reps to count normally
        detector.arm()
        assertTrue(detector.isArmed())
        val (armedCompleted, _) = runRepCycle(detector, now, bottomAngle = 95f, topAngle = 165f)
        assertNotNull(armedCompleted?.completedRep)
        assertEquals(1, detector.getRepCount())
    }

    @Test
    fun `standing and waving frames in normal pushup count 0 reps`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        var now = 1_000L

        // Standing upright: shoulder.y = 0.25, hip.y = 0.68 -> |0.25 - 0.68| = 0.43 >= 0.36
        // Waving hands above shoulders: wrist.y moves between 0.15 and 0.28
        val waveAngles = listOf(165f, 140f, 110f, 95f, 120f, 150f, 165f)
        for (cycle in 1..3) {
            for ((idx, _) in waveAngles.withIndex()) {
                val wristY = if (idx % 2 == 0) 0.18f else 0.26f
                val map = mapOf(
                    PoseIndices.LEFT_SHOULDER to PoseLandmarkPoint(0.42f, 0.25f, 0f, 0.98f),
                    PoseIndices.LEFT_ELBOW to PoseLandmarkPoint(0.32f, 0.22f, 0f, 0.98f),
                    PoseIndices.LEFT_WRIST to PoseLandmarkPoint(0.28f, wristY, 0f, 0.98f),
                    PoseIndices.LEFT_HIP to PoseLandmarkPoint(0.44f, 0.68f, 0f, 0.95f),
                    PoseIndices.LEFT_ANKLE to PoseLandmarkPoint(0.45f, 0.92f, 0f, 0.95f)
                )
                val res = detector.processLandmarkMap(map, now)
                assertNull(res.completedRep)
                assertFalse(res.framingValid)
                assertEquals("Get into push-up position to begin", res.framingIssue)
                now += 90L
            }
        }
        assertEquals(0, detector.getRepCount())
    }

    @Test
    fun `fast jitter below minRepDurationMs does not count as pushup rep`() {
        val detector = PushUpDetector(PushUpType.NORMAL, Sensitivity.BALANCED)
        val angles = listOf(165f, 130f, 100f, 95f, 125f, 165f)
        var now = 1_000L
        var anyCompleted = false
        for (a in angles) {
            val res = detector.processLandmarks(
                buildFrame(elbowAngleDeg = a),
                nowMs = now
            )
            if (res.completedRep != null) anyCompleted = true
            now += 40L // total cycle ~200ms < 360ms
        }
        assertFalse(anyCompleted)
        assertEquals(0, detector.getRepCount())
    }
}
