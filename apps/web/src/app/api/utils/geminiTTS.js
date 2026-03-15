/**
 * Gemini TTS via @google/genai SDK
 *
 * Uses model: gemini-2.5-flash-preview-tts
 *
 * How it works:
 *   1. Sends text to Gemini TTS model via GoogleGenAI SDK generateContent
 *   2. Receives raw PCM 24kHz audio as base64 inline data
 *   3. Converts PCM → WAV buffer
 *   4. Uploads WAV to storage → returns URL
 */

import { upload } from "@/app/api/utils/upload";
import { generateAudio } from "@/app/api/utils/genai";

const SAMPLE_RATE = 24000;
const BITS_PER_SAMPLE = 16;
const NUM_CHANNELS = 1;

/**
 * Convert raw PCM data to a WAV file buffer.
 */
function pcmToWav(pcmBuffer) {
  const byteRate = SAMPLE_RATE * NUM_CHANNELS * (BITS_PER_SAMPLE / 8);
  const blockAlign = NUM_CHANNELS * (BITS_PER_SAMPLE / 8);
  const dataSize = pcmBuffer.length;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;

  const wav = Buffer.alloc(totalSize);

  // RIFF header
  wav.write("RIFF", 0);
  wav.writeUInt32LE(totalSize - 8, 4);
  wav.write("WAVE", 8);

  // fmt sub-chunk
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16); // Sub-chunk size
  wav.writeUInt16LE(1, 20); // Audio format (1 = PCM)
  wav.writeUInt16LE(NUM_CHANNELS, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(byteRate, 28);
  wav.writeUInt16LE(blockAlign, 32);
  wav.writeUInt16LE(BITS_PER_SAMPLE, 34);

  // data sub-chunk
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);
  pcmBuffer.copy(wav, headerSize);

  return wav;
}

/**
 * Generate TTS audio using Gemini TTS model via @google/genai SDK.
 *
 * @param {Object} params
 * @param {string} params.text - The text to narrate
 * @param {string} [params.voiceName] - Gemini voice name (e.g. "Kore", "Puck", "Aoede")
 * @param {string} [params.language] - Language code (e.g. "en", "es", "fr")
 * @param {string} [params.systemPrompt] - Optional director notes for the narrator style
 * @param {string} [params.requestId] - For logging
 * @returns {Promise<string>} - Uploaded audio URL
 */
export async function callGeminiTTS({
  text,
  voiceName,
  language,
  systemPrompt,
  requestId,
}) {
  const rid = requestId || `gemini-tts-${Date.now()}`;

  const cleanText = String(text || "").trim();
  if (!cleanText) {
    throw new Error("No text provided for TTS");
  }

  const voice = voiceName || "Kore";

  // Build the full prompt: director notes + text to speak
  const directorNotes =
    systemPrompt ||
    `You are a warm, expressive children's storyteller. Read the following text naturally and expressively as if reading aloud to a young child. Use appropriate emotion, pacing, and tone. Do not add any extra commentary — just read the text beautifully.${language && language !== "en" ? ` Speak in the language of the text.` : ""}`;

  console.log(
    `[${rid}] 🎤 Gemini TTS (SDK): voice=${voice}, text="${cleanText.slice(0, 40)}..."`,
  );

  // Use the @google/genai SDK via our central utility
  const audioResult = await generateAudio({
    text: cleanText,
    voiceName: voice,
    systemPrompt: directorNotes,
  });

  if (!audioResult?.data) {
    console.error(`[${rid}] ❌ No audio data in Gemini SDK response`);
    throw new Error(`Gemini TTS returned no audio data. (requestId: ${rid})`);
  }

  // Decode base64 to buffer
  const audioBuffer = Buffer.from(audioResult.data, "base64");

  // The Gemini native audio model returns raw PCM 24kHz 16-bit LE mono
  // Convert to WAV for browser compatibility
  const wavBuffer = pcmToWav(audioBuffer);

  console.log(
    `[${rid}] ✅ Audio generated: ${audioBuffer.length} bytes PCM → ${wavBuffer.length} bytes WAV`,
  );

  // Upload
  const { url: audioUrl, error } = await upload({ buffer: wavBuffer });
  if (error) {
    throw new Error(`Audio upload failed: ${error}`);
  }

  console.log(`[${rid}] ✅ Uploaded to: ${audioUrl}`);
  return audioUrl;
}

export default callGeminiTTS;
