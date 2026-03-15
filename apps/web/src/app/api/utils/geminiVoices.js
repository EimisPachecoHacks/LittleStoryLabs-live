/**
 * Gemini Native Audio Voices
 *
 * These are the built-in voices available through the Gemini Live API
 * (model: gemini-2.5-flash-native-audio-preview-12-2025).
 *
 * Replaces ElevenLabs narrators with Google's native audio output.
 * Voices support affective dialog (emotion-aware narration) — perfect for storytelling.
 */

const GEMINI_VOICES = [
  {
    voiceId: "Kore",
    name: "Kore",
    blurb: "Warm, clear, friendly",
    emoji: "🌸",
    gender: "female",
    style: "warm",
  },
  {
    voiceId: "Aoede",
    name: "Aoede",
    blurb: "Gentle, storybook vibe",
    emoji: "📖",
    gender: "female",
    style: "gentle",
  },
  {
    voiceId: "Puck",
    name: "Puck",
    blurb: "Bright, expressive, playful",
    emoji: "✨",
    gender: "male",
    style: "playful",
  },
  {
    voiceId: "Charon",
    name: "Charon",
    blurb: "Calm, confident, deep",
    emoji: "🌊",
    gender: "male",
    style: "calm",
  },
  {
    voiceId: "Leda",
    name: "Leda",
    blurb: "Soft, caring, soothing",
    emoji: "🌙",
    gender: "female",
    style: "soothing",
  },
  {
    voiceId: "Fenrir",
    name: "Fenrir",
    blurb: "Bold, adventurous",
    emoji: "🐺",
    gender: "male",
    style: "bold",
  },
  {
    voiceId: "Orus",
    name: "Orus",
    blurb: "Wise, steady, storyteller",
    emoji: "🦉",
    gender: "male",
    style: "wise",
  },
  {
    voiceId: "Zephyr",
    name: "Zephyr",
    blurb: "Light, breezy, cheerful",
    emoji: "🍃",
    gender: "neutral",
    style: "cheerful",
  },
];

/**
 * Supported story languages for Gemini native audio.
 * Gemini Live natively supports 24+ languages and auto-detects,
 * but we let parents pick so the AI writes & narrates in their language.
 */
const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", flag: "🇺🇸", native: "English" },
  { code: "es", label: "Spanish", flag: "🇪🇸", native: "Español" },
  { code: "fr", label: "French", flag: "🇫🇷", native: "Français" },
  { code: "de", label: "German", flag: "🇩🇪", native: "Deutsch" },
  { code: "pt", label: "Portuguese", flag: "🇧🇷", native: "Português" },
  { code: "it", label: "Italian", flag: "🇮🇹", native: "Italiano" },
  { code: "nl", label: "Dutch", flag: "🇳🇱", native: "Nederlands" },
  { code: "pl", label: "Polish", flag: "🇵🇱", native: "Polski" },
  { code: "ru", label: "Russian", flag: "🇷🇺", native: "Русский" },
  { code: "ja", label: "Japanese", flag: "🇯🇵", native: "日本語" },
  { code: "ko", label: "Korean", flag: "🇰🇷", native: "한국어" },
  { code: "zh", label: "Chinese", flag: "🇨🇳", native: "中文" },
  { code: "ar", label: "Arabic", flag: "🇸🇦", native: "العربية" },
  { code: "hi", label: "Hindi", flag: "🇮🇳", native: "हिन्दी" },
  { code: "tr", label: "Turkish", flag: "🇹🇷", native: "Türkçe" },
  { code: "vi", label: "Vietnamese", flag: "🇻🇳", native: "Tiếng Việt" },
  { code: "th", label: "Thai", flag: "🇹🇭", native: "ไทย" },
  { code: "sv", label: "Swedish", flag: "🇸🇪", native: "Svenska" },
  { code: "da", label: "Danish", flag: "🇩🇰", native: "Dansk" },
  { code: "fi", label: "Finnish", flag: "🇫🇮", native: "Suomi" },
  { code: "uk", label: "Ukrainian", flag: "🇺🇦", native: "Українська" },
  { code: "he", label: "Hebrew", flag: "🇮🇱", native: "עברית" },
  { code: "id", label: "Indonesian", flag: "🇮🇩", native: "Bahasa Indonesia" },
  { code: "ro", label: "Romanian", flag: "🇷🇴", native: "Română" },
];

/**
 * Returns the list of Gemini narrators for the app.
 * This replaces getLittleStoryLabsNarrators / getStoryLabsNarrators.
 */
export function getGeminiNarrators() {
  return GEMINI_VOICES;
}

/**
 * Returns the list of supported languages for multi-language narration.
 */
export function getSupportedLanguages() {
  return SUPPORTED_LANGUAGES;
}

/**
 * Get a single voice by voiceId (name).
 */
export function getGeminiVoiceById(voiceId) {
  return (
    GEMINI_VOICES.find(
      (v) => v.voiceId.toLowerCase() === String(voiceId || "").toLowerCase(),
    ) || GEMINI_VOICES[0]
  );
}

/**
 * Get a language by code.
 */
export function getLanguageByCode(code) {
  return (
    SUPPORTED_LANGUAGES.find(
      (l) => l.code === String(code || "").toLowerCase(),
    ) || SUPPORTED_LANGUAGES[0]
  ); // Default to English
}

// Keep the old name too so nothing breaks during migration.
export const getLittleStoryLabsNarrators = getGeminiNarrators;
export const getStoryLabsNarrators = getGeminiNarrators;
