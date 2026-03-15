import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

/**
 * Language code → human-readable name map.
 * Used to inject the correct language instruction into AI prompts.
 */
const LANGUAGE_NAMES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  it: "Italian",
  nl: "Dutch",
  pl: "Polish",
  ru: "Russian",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  ar: "Arabic",
  hi: "Hindi",
  tr: "Turkish",
  vi: "Vietnamese",
  th: "Thai",
  sv: "Swedish",
  da: "Danish",
  fi: "Finnish",
  uk: "Ukrainian",
  he: "Hebrew",
  id: "Indonesian",
  ro: "Romanian",
};

/**
 * Read the authenticated user's preferred story language from their preferences.
 * Returns { code, name } — defaults to { code: "en", name: "English" }.
 */
export async function getUserLanguage() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { code: "en", name: "English" };
    }

    const [user] = await sql`
      SELECT preferences FROM auth_users WHERE email = ${session.user.email} LIMIT 1
    `;

    const code = user?.preferences?.storyLanguage || "en";
    const name = LANGUAGE_NAMES[code] || code;
    return { code, name };
  } catch (e) {
    console.error("getUserLanguage failed, defaulting to English:", e);
    return { code: "en", name: "English" };
  }
}

/**
 * Build a short language instruction snippet for AI prompts.
 * Returns "" for English (no extra instruction needed).
 * Returns something like "IMPORTANT: Write the entire story in French." for non-English.
 */
export function buildLanguageInstruction(lang) {
  if (!lang || lang.code === "en") return "";
  return `\n\nIMPORTANT: Write the ENTIRE story text, titles, challenge questions, and answer options in ${lang.name}. All text output must be in ${lang.name}.`;
}

/**
 * Build a language instruction for dialogue/narration scripts.
 */
export function buildDialogueLanguageInstruction(lang) {
  if (!lang || lang.code === "en") return "";
  return `\n\nIMPORTANT: Write ALL dialogue text and narration in ${lang.name}. Every segment's text must be in ${lang.name}.`;
}

/**
 * Build a language instruction for heart lessons.
 */
export function buildHeartLessonLanguageInstruction(lang) {
  if (!lang || lang.code === "en") return "";
  return `\n\nIMPORTANT: Write the entire heart lesson script and takeaway points in ${lang.name}.`;
}
