import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

function safeText(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s : null;
}

function safeInt(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number.parseInt(String(val), 10);
  return Number.isFinite(n) ? n : null;
}

function safeJsonObject(val) {
  if (!val) return null;
  if (typeof val === "object") {
    try {
      return JSON.stringify(val);
    } catch {
      return null;
    }
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return JSON.stringify(parsed);
    } catch {
      return null;
    }
  }
  return null;
}

async function getAuthenticatedUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  const [user] =
    await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
  return user || null;
}

export async function POST(request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      characterId,
      lessonId,
      voiceProfileId,
      title,
      coverImageUrl,
      scenes,
      heartLesson,
    } = body;

    const parsedCharacterId = safeInt(characterId);
    const parsedLessonId = safeInt(lessonId);
    const parsedVoiceProfileId = safeInt(voiceProfileId);
    const parsedTitle = safeText(title);

    if (!parsedCharacterId || !parsedLessonId || !parsedTitle) {
      return Response.json(
        { error: "Character, lesson, and title are required" },
        { status: 400 },
      );
    }

    // Verify the character belongs to this user
    const [ownedChar] =
      await sql`SELECT id FROM characters WHERE id = ${parsedCharacterId} AND owner_id = ${user.id}`;
    if (!ownedChar) {
      return Response.json(
        { error: "Character not found or not owned by you" },
        { status: 403 },
      );
    }

    // IMPORTANT: do NOT default voice_profile_id to 1.
    const [defaultVoiceProfile] = await sql`
      SELECT id
      FROM voice_profiles
      WHERE is_default = true
      ORDER BY id ASC
      LIMIT 1
    `;
    const resolvedVoiceProfileId =
      parsedVoiceProfileId || defaultVoiceProfile?.id || null;

    const hasScenes = Array.isArray(scenes) && scenes.length > 0;

    if (!hasScenes) {
      const [story] = await sql`
        INSERT INTO stories (character_id, lesson_id, voice_profile_id, title, cover_image_url, saved)
        VALUES (${parsedCharacterId}, ${parsedLessonId}, ${resolvedVoiceProfileId}, ${parsedTitle}, ${coverImageUrl || null}, true)
        RETURNING *
      `;

      return Response.json({ story });
    }

    const [story] = await sql`
      INSERT INTO stories (character_id, lesson_id, voice_profile_id, title, cover_image_url, saved)
      VALUES (${parsedCharacterId}, ${parsedLessonId}, ${resolvedVoiceProfileId}, ${parsedTitle}, ${coverImageUrl || null}, true)
      RETURNING *
    `;

    const storyId = story?.id;
    if (!storyId) {
      throw new Error("Could not create story");
    }

    const insertedScenes = [];

    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i] || {};
      const sceneTitle = safeText(s.title) || `Scene ${i + 1}`;
      const sceneText = safeText(s.text) || "";

      if (!sceneText) {
        throw new Error("Each scene must include text");
      }

      const sceneNumber = safeInt(s.scene_number) || i + 1;
      const imageUrl = safeText(s.image_url);
      const audioUrl = safeText(s.audio_url);
      const emotion = safeText(s.emotion);
      const setting = safeText(s.setting);

      const challengeVal = safeJsonObject(s.challenge);
      const audioSegmentsVal = safeJsonObject(s.audio_segments);

      const [sceneRow] = await sql`
        INSERT INTO story_scenes (story_id, scene_number, title, text, image_url, audio_url, audio_segments, emotion, setting, challenge)
        VALUES (
          ${storyId},
          ${sceneNumber},
          ${sceneTitle},
          ${sceneText},
          ${imageUrl},
          ${audioUrl},
          ${audioSegmentsVal}::jsonb,
          ${emotion},
          ${setting},
          ${challengeVal}::jsonb
        )
        RETURNING *
      `;

      insertedScenes.push(sceneRow);
    }

    const script = safeText(heartLesson?.script);
    if (script) {
      const takeawayPoints = heartLesson?.takeaway_points
        ? safeText(heartLesson.takeaway_points)
        : heartLesson?.takeawayPoints
          ? JSON.stringify(heartLesson.takeawayPoints)
          : null;

      await sql`
        INSERT INTO heart_lessons (story_id, script, takeaway_points, audio_url, video_url)
        VALUES (${storyId}, ${script}, ${takeawayPoints || null}, ${null}, ${null})
      `;
    }

    return Response.json({ story, scenes: insertedScenes });
  } catch (error) {
    console.error("Error creating story:", error);
    return Response.json(
      {
        error: "Failed to create story",
        detail: error?.message || null,
      },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stories = await sql`
      SELECT 
        s.*,
        c.name as character_name,
        c.image_url as character_image,
        l.title as lesson_title,
        v.name as voice_name
      FROM stories s
      LEFT JOIN characters c ON s.character_id = c.id
      LEFT JOIN lessons l ON s.lesson_id = l.id
      LEFT JOIN voice_profiles v ON s.voice_profile_id = v.id
      WHERE s.saved = true
        AND c.owner_id = ${user.id}
      ORDER BY s.created_at DESC
    `;

    return Response.json({ stories });
  } catch (error) {
    console.error("Error fetching stories:", error);
    return Response.json({ error: "Failed to fetch stories" }, { status: 500 });
  }
}
