import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const ALLOWED_TYPES = new Set([
  "story_open",
  "story_close",
  "scene_view",
  "scene_time",
  "heart_lesson_view",
  "story_complete",
  "emotion_selected",
  // NEW: end-of-story reflection (emotion + what they learned)
  "story_reflection_submit",
  // NEW: per-scene mini challenge answers
  "scene_challenge_answer",
  // --- How did today go? (child reflection) ---
  "day_reflection_start",
  "day_reflection_text_submit",
  "day_reflection_audio_record",
  "day_reflection_audio_upload",
]);

function safeInt(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number.parseInt(String(val), 10);
  return Number.isFinite(n) ? n : null;
}

function safeText(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s : null;
}

function safeJson(val) {
  if (!val || typeof val !== "object") return {};
  try {
    return JSON.parse(JSON.stringify(val));
  } catch {
    return {};
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id
      FROM auth_users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();

    const eventType = safeText(body?.eventType);
    if (!eventType || !ALLOWED_TYPES.has(eventType)) {
      return Response.json({ error: "Invalid eventType" }, { status: 400 });
    }

    const requestedStoryId = safeInt(body?.storyId);
    const requestedSceneId = safeInt(body?.sceneId);
    const durationMs = safeInt(body?.durationMs);
    const emotion = safeText(body?.emotion);
    const meta = safeJson(body?.meta);

    // Validate story/scene ownership when IDs are present.
    // If the IDs don't belong to the current user (or don't exist), we safely store null.
    let storyId = requestedStoryId;
    if (storyId !== null) {
      const [row] = await sql`
        SELECT 1
        FROM stories s
        JOIN characters c ON c.id = s.character_id
        WHERE s.id = ${storyId} AND c.owner_id = ${user.id}
        LIMIT 1
      `;
      if (!row) storyId = null;
    }

    let sceneId = requestedSceneId;
    if (sceneId !== null) {
      const [row] = await sql`
        SELECT 1
        FROM story_scenes ss
        JOIN stories s ON s.id = ss.story_id
        JOIN characters c ON c.id = s.character_id
        WHERE ss.id = ${sceneId} AND c.owner_id = ${user.id}
        LIMIT 1
      `;
      if (!row) sceneId = null;
    }

    const metaJson = JSON.stringify(meta || {});

    await sql`
      INSERT INTO interaction_events (owner_id, story_id, scene_id, event_type, emotion, duration_ms, meta)
      VALUES (${user.id}, ${storyId}, ${sceneId}, ${eventType}, ${emotion}, ${durationMs}, ${metaJson}::jsonb)
    `;

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error saving interaction event:", error);
    return Response.json(
      { error: "Failed to save interaction event" },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id
      FROM auth_users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const rows = await sql`
      SELECT id, story_id, scene_id, event_type, emotion, duration_ms, meta, created_at
      FROM interaction_events
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 100
    `;

    return Response.json({ events: rows });
  } catch (error) {
    console.error("Error listing interaction events:", error);
    return Response.json(
      { error: "Failed to list interaction events" },
      { status: 500 },
    );
  }
}
