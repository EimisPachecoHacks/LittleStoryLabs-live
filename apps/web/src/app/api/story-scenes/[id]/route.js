import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

async function getAuthenticatedUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  const [user] =
    await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
  return user || null;
}

export async function PATCH(request, { params }) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { imageUrl, audioUrl, challenge } = body;

    if (!id) {
      return Response.json({ error: "Scene id is required" }, { status: 400 });
    }

    // Verify the scene belongs to a story owned by this user
    const [ownership] = await sql`
      SELECT ss.id
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE ss.id = ${id} AND c.owner_id = ${user.id}
    `;

    if (!ownership) {
      return Response.json(
        { error: "Scene not found or not owned by you" },
        { status: 403 },
      );
    }

    // Only update provided fields
    const setClauses = [];
    const values = [];
    let i = 1;

    if (imageUrl !== undefined) {
      setClauses.push(`image_url = $${i++}`);
      values.push(imageUrl || null);
    }

    if (audioUrl !== undefined) {
      setClauses.push(`audio_url = $${i++}`);
      values.push(audioUrl || null);
    }

    if (challenge !== undefined) {
      setClauses.push(`challenge = $${i++}::jsonb`);
      values.push(challenge ? JSON.stringify(challenge) : null);
    }

    if (setClauses.length === 0) {
      return Response.json({ error: "Nothing to update" }, { status: 400 });
    }

    values.push(id);
    const query = `UPDATE story_scenes SET ${setClauses.join(", ")} WHERE id = $${i} RETURNING *`;

    const rows = await sql(query, values);
    const scene = rows?.[0] || null;

    if (!scene) {
      return Response.json({ error: "Scene not found" }, { status: 404 });
    }

    return Response.json({ scene });
  } catch (error) {
    console.error("Error updating scene:", error);
    return Response.json({ error: "Failed to update scene" }, { status: 500 });
  }
}
