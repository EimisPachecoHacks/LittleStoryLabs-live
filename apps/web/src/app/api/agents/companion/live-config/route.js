import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { getLiveApiConfig } from "@/app/api/utils/genai";

/**
 * Returns the WebSocket config for the Gemini Live API companion session.
 * Uses the @google/genai SDK central config for Live API connectivity.
 *
 * The Live API enables real-time bidirectional audio streaming with
 * function calling — powering the kid's voice companion ("Angel").
 */

const PAGE_NAMES = {
  "/": "the home page",
  "/create": "the creation menu",
  "/create/character": "the buddy drawing studio",
  "/create/star": "the 'I'm the Star' story maker",
  "/create/buddy": "the buddy story maker",
  "/create/bedtime": "the bedtime story maker",
  "/create/dream": "the dream story maker",
  "/create/future": "the future self story maker",
  "/create/live": "the live story time",
  "/create/day": "the daily adventure story maker",
  "/library": "the story library",
  "/lessons": "the lessons page",
  "/dashboard": "the dashboard",
  "/insights": "the insights page",
  "/settings": "the settings",
  "/settings/kid-profile": "the kid profile settings",
  "/settings/voice": "the voice settings",
  "/settings/preferences": "the preferences",
};

function getPageName(path) {
  if (!path) return "the app";
  if (path.startsWith("/story/preview")) return "the story preview";
  if (path.startsWith("/story/")) return "a story";
  return PAGE_NAMES[path] || "a page";
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id, preferences FROM auth_users WHERE email = ${session.user.email} LIMIT 1
    `;
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const { kidName, kidPronouns, currentPath } = body;

    const name = kidName || "buddy";
    const pronouns = kidPronouns || "they/them";
    const pageName = getPageName(currentPath);

    const pronounSubject = pronouns.toLowerCase().startsWith("she")
      ? "she"
      : pronouns.toLowerCase().startsWith("he")
        ? "he"
        : "they";

    // Try to calculate kid age from their profile birthday
    let kidAge = null;
    try {
      const kidProfiles = await sql`
        SELECT personality_traits FROM characters
        WHERE owner_id = ${user.id} AND character_type = 'kid_profile'
        ORDER BY id DESC LIMIT 1
      `;
      if (kidProfiles.length > 0) {
        const traits = kidProfiles[0]?.personality_traits || "";
        const birthdayMatch = String(traits).match(/^Birthday:\s*(.*)$/im);
        if (birthdayMatch) {
          const birthDate = new Date(birthdayMatch[1]);
          const today = new Date();
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birthDate.getDate())
          ) {
            age--;
          }
          if (age >= 0 && age <= 18) kidAge = age;
        }
      }
    } catch (e) {
      console.error(
        "[companion/live-config] Age calculation failed:",
        e.message,
      );
    }

    // Use Kore for all — best playful, warm child-companion voice
    const voice = "Kore";

    // Get Live API config from the central @google/genai SDK utility
    const liveConfig = getLiveApiConfig();

    // Log session start
    try {
      await sql`
        INSERT INTO interaction_events (owner_id, event_type, meta, created_at)
        VALUES (${user.id}, 'companion_live_session', ${JSON.stringify({
          currentPath,
          kidName: name,
          hasFunctionCalling: true,
          sdk: "@google/genai",
        })}::jsonb, NOW())
      `;
    } catch (e) {
      console.error("[companion/live-config] Event logging failed:", e.message);
    }

    // Return config — function declarations + system prompt are built client-side
    // from companionFunctions.js so we keep the data in one place
    return Response.json({
      wsUrl: liveConfig.wsUrl,
      model: liveConfig.model,
      voice,
      kidName: name,
      kidPronouns: pronouns,
      pageName,
      pronounSubject,
      kidAge,
    });
  } catch (e) {
    console.error("[companion/live-config] Error:", e.message);
    return Response.json(
      { error: e?.message || "Failed to get companion config" },
      { status: 500 },
    );
  }
}
