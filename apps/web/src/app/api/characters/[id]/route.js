import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request, { params }) {
  const { id } = params;

  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] =
    await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 401 });
  }

  const [character] =
    await sql`SELECT * FROM characters WHERE id = ${id} AND owner_id = ${user.id}`;

  if (!character) {
    return Response.json({ error: "Character not found" }, { status: 404 });
  }

  return Response.json({ character });
}

export async function PUT(request, { params }) {
  const { id } = params;

  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] =
    await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 401 });
  }

  // Verify ownership before updating
  const [existing] =
    await sql`SELECT id FROM characters WHERE id = ${id} AND owner_id = ${user.id}`;
  if (!existing) {
    return Response.json({ error: "Character not found" }, { status: 404 });
  }

  const body = await request.json();
  const {
    name,
    imageUrl,
    description,
    personalityTraits,
    consistencyPrompt,
    characterType,
  } = body;

  // SAFETY CHECK: Prevent saving raw base64/canvas data
  if (imageUrl && String(imageUrl).startsWith("data:")) {
    return Response.json(
      {
        error:
          "Cannot save raw drawing data. Only AI-generated character images are allowed.",
      },
      { status: 400 },
    );
  }

  try {
    // Determine if we need to include character_type in the update
    const includeType =
      characterType === "kid_profile" || characterType === "buddy";

    let character;

    if (includeType) {
      // Update with character_type
      const rows = await sql(
        `UPDATE characters 
         SET name = $1, image_url = $2, description = $3, personality_traits = $4, consistency_prompt = $5, character_type = $6
         WHERE id = $7
         RETURNING *`,
        [
          name,
          imageUrl,
          description,
          personalityTraits,
          consistencyPrompt,
          characterType,
          id,
        ],
      );
      character = rows[0];
    } else {
      // Update without character_type
      const rows = await sql(
        `UPDATE characters 
         SET name = $1, image_url = $2, description = $3, personality_traits = $4, consistency_prompt = $5
         WHERE id = $6
         RETURNING *`,
        [name, imageUrl, description, personalityTraits, consistencyPrompt, id],
      );
      character = rows[0];
    }

    if (!character) {
      return Response.json({ error: "Character not found" }, { status: 404 });
    }

    return Response.json({ character });
  } catch (error) {
    console.error("Error updating character:", error);
    return Response.json(
      { error: "Failed to update character" },
      { status: 500 },
    );
  }
}
