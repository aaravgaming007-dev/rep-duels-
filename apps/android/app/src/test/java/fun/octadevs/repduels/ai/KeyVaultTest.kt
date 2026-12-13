package `fun`.octadevs.repduels.ai

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.security.MessageDigest

class KeyVaultTest {

    @Test
    fun `getNvidiaKey decodes to exact 70-char key`() {
        val decoded = KeyVault.getNvidiaKey()
        assertEquals(70, decoded.length)
        assertTrue(decoded.startsWith("nvapi-"))
        assertTrue(decoded.endsWith("_3h"))

        val digest = MessageDigest.getInstance("SHA-256")
            .digest(decoded.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }
        assertEquals(
            "c86eaf88cf3867240872fd36a7ae6e4fdd11da89855b0f951a85a7123ed32d95",
            digest
        )
    }

    @Test
    fun `resolveApiKey falls back to KeyVault when user key is blank`() {
        assertEquals(KeyVault.getNvidiaKey(), NvidiaAiCoach.resolveApiKey(""))
        assertEquals(KeyVault.getNvidiaKey(), NvidiaAiCoach.resolveApiKey("   "))
        assertEquals("custom-user-key", NvidiaAiCoach.resolveApiKey("  custom-user-key  "))
    }
}
