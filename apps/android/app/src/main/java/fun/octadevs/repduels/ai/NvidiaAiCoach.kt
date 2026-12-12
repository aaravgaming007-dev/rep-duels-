package `fun`.octadevs.repduels.ai

import `fun`.octadevs.repduels.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

object NvidiaAiCoach {
    private const val NIM_ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions"
    private const val DEFAULT_MODEL = "meta/llama-3.1-8b-instruct"

    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()

    fun resolveApiKey(userProvidedKey: String): String {
        val trimmed = userProvidedKey.trim()
        return trimmed.ifEmpty { BuildConfig.NVIDIA_API_KEY }
    }

    suspend fun getFormVerdict(
        exerciseName: String,
        reps: Int,
        durationSeconds: Int,
        formPct: Int,
        userApiKey: String
    ): Result<String> = withContext(Dispatchers.IO) {
        val key = resolveApiKey(userApiKey)
        if (key.isBlank()) {
            return@withContext Result.failure(
                IllegalStateException("Add your NVIDIA NIM API key in Settings to enable AI Coach.")
            )
        }

        val prompt = buildString {
            append("You are RepDuels AI Fitness Coach. ")
            append("Athlete just finished $reps reps of $exerciseName in ${durationSeconds}s ")
            append("with ${formPct}% biomechanical form alignment. ")
            append("Give 1 punchy coaching insight (max 24 words) on rep efficiency and next target.")
        }

        callNim(prompt, key)
    }

    suspend fun getLiveCalibrationTip(
        exerciseName: String,
        reps: Int,
        currentAngle: Int,
        formPct: Int,
        userApiKey: String
    ): Result<String> = withContext(Dispatchers.IO) {
        val key = resolveApiKey(userApiKey)
        if (key.isBlank()) {
            return@withContext Result.failure(IllegalStateException("No NVIDIA API key configured"))
        }

        val prompt = "Athlete doing $exerciseName: $reps reps, joint angle ${currentAngle}deg, form ${formPct}%. " +
            "Reply with 1 ultra-short real-time form cue (max 10 words)."

        callNim(prompt, key)
    }

    private fun callNim(prompt: String, apiKey: String): Result<String> {
        return try {
            val bodyJson = JSONObject()
                .put("model", DEFAULT_MODEL)
                .put(
                    "messages",
                    JSONArray()
                        .put(JSONObject().put("role", "system").put("content", "Be concise, motivating, and biomechanically accurate."))
                        .put(JSONObject().put("role", "user").put("content", prompt))
                )
                .put("max_tokens", 80)
                .put("temperature", 0.4)

            val req = Request.Builder()
                .url(NIM_ENDPOINT)
                .addHeader("Authorization", "Bearer $apiKey")
                .addHeader("Content-Type", "application/json")
                .post(bodyJson.toString().toRequestBody("application/json".toMediaType()))
                .build()

            client.newCall(req).execute().use { resp ->
                val raw = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) {
                    return Result.failure(Exception("NVIDIA NIM error (${resp.code})"))
                }
                val content = JSONObject(raw)
                    .getJSONArray("choices")
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .getString("content")
                    .trim()
                Result.success(content)
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
