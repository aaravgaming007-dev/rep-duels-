package `fun`.octadevs.repduels.cv

import android.annotation.SuppressLint
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.pose.Pose
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.PoseDetector
import com.google.mlkit.vision.pose.defaults.PoseDetectorOptions
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.concurrent.atomic.AtomicBoolean

class PoseCameraAnalyzer(
    val detector: PushUpDetector = PushUpDetector(),
    var isFrontCamera: Boolean = true,
    private val onFrameAnalyzed: ((FrameAnalysis) -> Unit)? = null
) : ImageAnalysis.Analyzer {

    private val options = PoseDetectorOptions.Builder()
        .setDetectorMode(PoseDetectorOptions.STREAM_MODE)
        .build()

    private val poseDetector: PoseDetector = PoseDetection.getClient(options)
    private val isProcessing = AtomicBoolean(false)

    private val _latestAnalysis = MutableStateFlow<FrameAnalysis?>(null)
    val latestAnalysis: StateFlow<FrameAnalysis?> = _latestAnalysis.asStateFlow()

    @SuppressLint("UnsafeOptInUsageError")
    override fun analyze(imageProxy: ImageProxy) {
        val mediaImage = imageProxy.image
        if (mediaImage == null || !isProcessing.compareAndSet(false, true)) {
            imageProxy.close()
            return
        }

        val rotation = imageProxy.imageInfo.rotationDegrees
        val isRotated = rotation == 90 || rotation == 270
        val effectiveWidth = if (isRotated) imageProxy.height.toFloat() else imageProxy.width.toFloat()
        val effectiveHeight = if (isRotated) imageProxy.width.toFloat() else imageProxy.height.toFloat()

        val inputImage = InputImage.fromMediaImage(mediaImage, rotation)

        poseDetector.process(inputImage)
            .addOnSuccessListener { pose ->
                val landmarkMap = extractNormalizedLandmarks(
                    pose = pose,
                    imageWidth = effectiveWidth,
                    imageHeight = effectiveHeight,
                    mirrorX = isFrontCamera
                )
                val analysis = detector.processLandmarkMap(landmarkMap, System.currentTimeMillis())
                _latestAnalysis.value = analysis
                onFrameAnalyzed?.invoke(analysis)
            }
            .addOnFailureListener {
                val fallback = FrameAnalysis(
                    state = detector.getState(),
                    elbowAngle = 170,
                    alignmentScore = 0f,
                    confidence = 0f,
                    framingValid = false,
                    framingIssue = "Pose detection unavailable — check lighting",
                    repCount = detector.getRepCount(),
                    pushupType = detector.pushupType,
                    exerciseType = detector.exerciseType,
                    completedRep = null,
                    poseLocked = false
                )
                _latestAnalysis.value = fallback
                onFrameAnalyzed?.invoke(fallback)
            }
            .addOnCompleteListener {
                isProcessing.set(false)
                imageProxy.close()
            }
    }

    private fun extractNormalizedLandmarks(
        pose: Pose,
        imageWidth: Float,
        imageHeight: Float,
        mirrorX: Boolean
    ): Map<Int, PoseLandmarkPoint> {
        val all = pose.allPoseLandmarks
        if (all.isEmpty() || imageWidth <= 0f || imageHeight <= 0f) return emptyMap()

        val result = HashMap<Int, PoseLandmarkPoint>(all.size)
        for (lm in all) {
            val rawX = (lm.position.x / imageWidth).coerceIn(0f, 1f)
            val normX = if (mirrorX) (1f - rawX) else rawX
            val normY = (lm.position.y / imageHeight).coerceIn(0f, 1f)
            result[lm.landmarkType] = PoseLandmarkPoint(
                x = normX,
                y = normY,
                z = lm.position3D.z,
                visibility = lm.inFrameLikelihood
            )
        }
        return result
    }

    fun close() {
        poseDetector.close()
    }
}
