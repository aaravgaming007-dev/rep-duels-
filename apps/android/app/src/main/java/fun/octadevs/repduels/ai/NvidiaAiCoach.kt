package `fun`.octadevs.repduels.ai

import `fun`.octadevs.repduels.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.SocketTimeoutException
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
        if (trimmed.isNotEmpty()) return trimmed
        val buildKey = BuildConfig.NVIDIA_API_KEY.trim()
        return buildKey.ifEmpty { KeyVault.getNvidiaKey() }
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
                    val detail = extractErrorDetail(raw)
                    val reason = when (resp.code) {
                        401, 403 -> "Unauthorized NVIDIA NIM API key (${resp.code})"
                        429 -> "NVIDIA NIM rate limit reached (429)"
                        in 500..599 -> "NVIDIA NIM service unavailable (${resp.code})"
                        else -> "NVIDIA NIM error (${resp.code})"
                    }
                    val message = if (detail.isNotBlank()) "$reason: $detail" else reason
                    return Result.failure(IllegalStateException(message))
                }
                val choices = JSONObject(raw).optJSONArray("choices")
                if (choices == null || choices.length() == 0) {
                    return Result.failure(IllegalStateException("NVIDIA NIM returned no choices"))
                }
                val content = choices
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .optString("content", "")
                    .trim()
                if (content.isEmpty()) {
                    return Result.failure(IllegalStateException("NVIDIA NIM returned an empty response"))
                }
                Result.success(content)
            }
        } catch (e: SocketTimeoutException) {
            Result.failure(IOException("NVIDIA NIM request timed out", e))
        } catch (e: IOException) {
            Result.failure(IOException("Network error contacting NVIDIA NIM: ${e.message ?: "unknown"}", e))
        } catch (e: JSONException) {
            Result.failure(IllegalStateException("Malformed NVIDIA NIM response: ${e.message ?: "invalid JSON"}", e))
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun extractErrorDetail(rawBody: String): String {
        if (rawBody.isBlank()) return ""
        return try {
            val json = JSONObject(rawBody)
            val errObj = json.optJSONObject("error")
            errObj?.optString("message")?.takeIf { it.isNotBlank() }
                ?: json.optString("detail").takeIf { it.isNotBlank() }
                ?: json.optString("message").takeIf { it.isNotBlank() }
                ?: rawBody.take(160)
        } catch (_: Exception) {
            rawBody.take(160)
        }
    }
}
