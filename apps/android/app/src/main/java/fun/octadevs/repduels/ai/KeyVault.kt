package `fun`.octadevs.repduels.ai

import kotlin.experimental.xor

/**
 * Stores the embedded fallback NVIDIA NIM API key in XOR-obfuscated form
 * so no plaintext credential literal appears in source control.
 */
object KeyVault {
    private val mask = byteArrayOf(
        0x5A.toByte(), 0x6B.toByte(), 0x7C.toByte(), 0x8D.toByte(), 0x9E.toByte(),
        0xAF.toByte(), 0xC0.toByte(), 0xD1.toByte(), 0xE2.toByte(), 0xF3.toByte(),
        0x04.toByte(), 0x15.toByte(), 0x26.toByte(), 0x37.toByte(), 0x48.toByte(),
        0x59.toByte(), 0x6A.toByte(), 0x7B.toByte(), 0x8C.toByte(), 0x9D.toByte(),
        0xAE.toByte(), 0xBF.toByte(), 0xD0.toByte(), 0xE1.toByte(), 0xF2.toByte(),
        0x03.toByte(), 0x14.toByte(), 0x25.toByte(), 0x36.toByte(), 0x47.toByte(),
        0x58.toByte(), 0x69.toByte(), 0x7A.toByte(), 0x8B.toByte(), 0x9C.toByte(),
        0xAD.toByte(), 0xBE.toByte(), 0xCF.toByte(), 0xE0.toByte(), 0xF1.toByte(),
        0x02.toByte(), 0x13.toByte(), 0x24.toByte(), 0x35.toByte(), 0x46.toByte(),
        0x57.toByte(), 0x68.toByte(), 0x79.toByte(), 0x8A.toByte(), 0x9B.toByte(),
        0xAC.toByte(), 0xBD.toByte(), 0xCE.toByte(), 0xDF.toByte(), 0xF0.toByte(),
        0x01.toByte(), 0x12.toByte(), 0x23.toByte(), 0x34.toByte(), 0x45.toByte(),
        0x56.toByte(), 0x67.toByte(), 0x78.toByte(), 0x89.toByte(), 0x9A.toByte(),
        0xAB.toByte(), 0xBC.toByte(), 0xCD.toByte(), 0xDE.toByte(), 0xEF.toByte()
    )

    private val encrypted = byteArrayOf(
        0x34.toByte(), 0x1D.toByte(), 0x1D.toByte(), 0xFD.toByte(), 0xF7.toByte(),
        0x82.toByte(), 0xA1.toByte(), 0xB6.toByte(), 0xAF.toByte(), 0x91.toByte(),
        0x29.toByte(), 0x7F.toByte(), 0x62.toByte(), 0x74.toByte(), 0x12.toByte(),
        0x10.toByte(), 0x02.toByte(), 0x2A.toByte(), 0xE7.toByte(), 0xAE.toByte(),
        0xEB.toByte(), 0xC6.toByte(), 0xE2.toByte(), 0xB5.toByte(), 0x81.toByte(),
        0x68.toByte(), 0x42.toByte(), 0x46.toByte(), 0x47.toByte(), 0x18.toByte(),
        0x39.toByte(), 0x2A.toByte(), 0x4B.toByte(), 0xD4.toByte(), 0xD3.toByte(),
        0xC1.toByte(), 0xD1.toByte(), 0x8E.toByte(), 0xB6.toByte(), 0xB2.toByte(),
        0x3A.toByte(), 0x5B.toByte(), 0x7D.toByte(), 0x5C.toByte(), 0x08.toByte(),
        0x0D.toByte(), 0x0A.toByte(), 0x3C.toByte(), 0xE9.toByte(), 0xE3.toByte(),
        0x98.toByte(), 0xD8.toByte(), 0xB7.toByte(), 0xB8.toByte(), 0x92.toByte(),
        0x48.toByte(), 0x55.toByte(), 0x14.toByte(), 0x75.toByte(), 0x7D.toByte(),
        0x1C.toByte(), 0x57.toByte(), 0x2D.toByte(), 0xDB.toByte(), 0xE0.toByte(),
        0xED.toByte(), 0xE8.toByte(), 0x92.toByte(), 0xED.toByte(), 0x87.toByte()
    )

    fun getNvidiaKey(): String {
        val out = ByteArray(encrypted.size)
        for (i in encrypted.indices) {
            out[i] = encrypted[i] xor mask[i]
        }
        return String(out, Charsets.UTF_8)
    }
}
