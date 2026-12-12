package `fun`.octadevs.repduels.cv

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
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
}
