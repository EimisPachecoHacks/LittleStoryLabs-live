import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

async function getAuthenticatedUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  const [user] =
    await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
  return user || null;
}

export async function GET(request, { params }) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;

    const [story] = await sql`
      SELECT 
        s.*,
        c.name as character_name,
        c.image_url as character_image,
        c.consistency_prompt as character_consistency_prompt,
        l.title as lesson_title,
        l.description as lesson_description,
        v.name as voice_name
      FROM stories s
      LEFT JOIN characters c ON s.character_id = c.id
      LEFT JOIN lessons l ON s.lesson_id = l.id
      LEFT JOIN voice_profiles v ON s.voice_profile_id = v.id
      WHERE s.id = ${id} AND s.saved = true
        AND c.owner_id = ${user.id}
    `;

    if (!story) {
      return Response.json({ error: "Story not found" }, { status: 404 });
    }

    const scenes = await sql`
      SELECT * FROM story_scenes
      WHERE story_id = ${id}
      ORDER BY scene_number ASC
    `;

    const [heartLesson] = await sql`
      SELECT * FROM heart_lessons
      WHERE story_id = ${id}
    `;

    return Response.json({ story, scenes, heartLesson });
  } catch (error) {
    console.error("Error fetching story:", error);
    return Response.json({ error: "Failed to fetch story" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    console.log("[API DELETE /api/stories/:id] Attempting to delete story...");
    const user = await getAuthenticatedUser();
    if (!user) {
      console.log("[API DELETE /api/stories/:id] Unauthorized");
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    console.log(
      `[API DELETE /api/stories/:id] Story ID: ${id}, User ID: ${user.id}`,
    );

    // Verify the story belongs to this user (via character ownership)
    const [story] = await sql`
      SELECT s.id, s.title
      FROM stories s
      LEFT JOIN characters c ON s.character_id = c.id
      WHERE s.id = ${id}
        AND c.owner_id = ${user.id}
    `;

    if (!story) {
      console.log(
        "[API DELETE /api/stories/:id] Story not found or not owned by user",
      );
      return Response.json({ error: "Story not found" }, { status: 404 });
    }

    console.log(
      `[API DELETE /api/stories/:id] Found story: "${story.title}". Deleting...`,
    );

    // Delete in correct order due to foreign keys
    // 1. Delete interaction events referencing this story's scenes
    await sql`DELETE FROM interaction_events WHERE story_id = ${id}`;
    console.log("[API DELETE /api/stories/:id] Deleted interaction events");

    // 2. Delete heart lessons
    await sql`DELETE FROM heart_lessons WHERE story_id = ${id}`;
    console.log("[API DELETE /api/stories/:id] Deleted heart lessons");

    // 3. Delete scenes
    await sql`DELETE FROM story_scenes WHERE story_id = ${id}`;
    console.log("[API DELETE /api/stories/:id] Deleted scenes");

    // 4. Delete the story itself
    await sql`DELETE FROM stories WHERE id = ${id}`;
    console.log(
      `[API DELETE /api/stories/:id] Story "${story.title}" deleted successfully`,
    );

    return Response.json({ success: true, deletedTitle: story.title });
  } catch (error) {
    console.error("[API DELETE /api/stories/:id] Error:", error);
    return Response.json({ error: "Failed to delete story" }, { status: 500 });
  }
}
