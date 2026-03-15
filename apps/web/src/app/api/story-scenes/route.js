import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const storyId = url.searchParams.get("storyId");

    if (!storyId) {
      return Response.json(
        { error: "storyId query parameter is required" },
        { status: 400 },
      );
    }

    const scenes = await sql`
      SELECT ss.* FROM story_scenes ss
      JOIN stories s ON ss.story_id = s.id
      JOIN characters c ON s.character_id = c.id
      JOIN auth_users u ON c.owner_id = u.id
      WHERE ss.story_id = ${storyId} AND u.email = ${session.user.email}
      ORDER BY ss.scene_number ASC
    `;

    return Response.json({ scenes });
  } catch (error) {
    console.error("Error fetching scenes:", error);
    return Response.json({ error: "Failed to fetch scenes" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      storyId,
      sceneNumber,
      title,
      text,
      imageUrl,
      audioUrl,
      emotion,
      setting,
      challenge, // NEW
    } = body;

    if (!storyId || sceneNumber === undefined || !title || !text) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const challengeJson = challenge ? JSON.stringify(challenge) : null;

    const [scene] = await sql`
      INSERT INTO story_scenes (story_id, scene_number, title, text, image_url, audio_url, emotion, setting, challenge)
      VALUES (${storyId}, ${sceneNumber}, ${title}, ${text}, ${imageUrl || null}, ${audioUrl || null}, ${emotion || null}, ${setting || null}, ${challengeJson}::jsonb)
      RETURNING *
    `;

    return Response.json({ scene });
  } catch (error) {
    console.error("Error creating scene:", error);
    return Response.json({ error: "Failed to create scene" }, { status: 500 });
  }
}
