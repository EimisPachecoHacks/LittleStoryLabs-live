/**
 * getUserPreferences.js
 *
 * Loads the authenticated user's full preferences from the database.
 * Used by story generation, image generation, narration, and companion agents
 * to adapt content to the user's chosen settings.
 */

import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

/**
 * Default preferences — used when no preferences are saved yet.
 */
const DEFAULTS = {
  storyTheme: "adventure",
  tone: "educational",
  artStyle: "watercolor",
  storyLanguage: "en",
  languageLevel: "normal",
  avoidScary: true,
  useChildName: true,
  includeHeartLesson: true,
  interleavedMode: false,
};

/**
 * Fetches the current user's preferences from auth_users.preferences.
 * Returns merged defaults + saved prefs, so every key is always present.
 * Returns DEFAULTS if not authenticated or on error (non-fatal).
 */
export async function getUserPreferences() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { ...DEFAULTS };
    }

    const [user] = await sql`
      SELECT preferences FROM auth_users WHERE email = ${session.user.email} LIMIT 1
    `;

    const saved = user?.preferences || {};
    return { ...DEFAULTS, ...saved };
  } catch (e) {
    console.error("[getUserPreferences] Failed:", e.message);
    return { ...DEFAULTS };
  }
}

export default getUserPreferences;
