import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] =
      await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const {
      name,
      imageUrl,
      description,
      personalityTraits,
      consistencyPrompt,
      characterType, // NEW: accept characterType ('buddy' or 'kid_profile')
    } = body;

    if (!name || !imageUrl) {
      return Response.json(
        { error: "Name and image are required" },
        { status: 400 },
      );
    }

    // SAFETY CHECK: Prevent saving raw base64/canvas data
    if (String(imageUrl).startsWith("data:")) {
      return Response.json(
        {
          error:
            "Cannot save raw drawing data. Only AI-generated character images are allowed.",
        },
        { status: 400 },
      );
    }

    // NEW: Validate characterType
    const validType = characterType === "kid_profile" ? "kid_profile" : "buddy";

    const [character] = await sql`
      INSERT INTO characters (name, image_url, description, personality_traits, consistency_prompt, owner_id, character_type)
      VALUES (${name}, ${imageUrl}, ${description || null}, ${personalityTraits || null}, ${consistencyPrompt || null}, ${user.id}, ${validType})
      RETURNING *
    `;

    return Response.json({ character });
  } catch (error) {
    console.error("Error creating character:", error);
    return Response.json(
      { error: "Failed to create character" },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  try {
    const session = await auth();
    let user = null;
    if (session?.user?.email) {
      [user] =
        await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
    }

    // NEW: Support filtering by character type via query parameter
    const url = new URL(request.url);
    const characterType = url.searchParams.get("type");

    let query;
    if (user) {
      if (characterType === "kid_profile") {
        // Only fetch kid profiles for this user
        query = sql`SELECT * FROM characters WHERE owner_id = ${user.id} AND character_type = 'kid_profile' ORDER BY created_at DESC`;
      } else if (characterType === "buddy") {
        // Only fetch buddies (user's + public)
        query = sql`SELECT * FROM characters WHERE (owner_id = ${user.id} OR owner_id IS NULL) AND character_type = 'buddy' ORDER BY created_at DESC`;
      } else {
        // Fetch all characters (default behavior)
        query = sql`SELECT * FROM characters WHERE owner_id = ${user.id} OR owner_id IS NULL ORDER BY created_at DESC`;
      }
    } else {
      if (characterType === "buddy") {
        query = sql`SELECT * FROM characters WHERE owner_id IS NULL AND character_type = 'buddy' ORDER BY created_at DESC`;
      } else if (characterType === "kid_profile") {
        // Non-authenticated users can't see kid profiles
        query = sql`SELECT * FROM characters WHERE 1=0`;
      } else {
        query = sql`SELECT * FROM characters WHERE owner_id IS NULL ORDER BY created_at DESC`;
      }
    }

    const characters = await query;

    return Response.json({ characters });
  } catch (error) {
    console.error("Error fetching characters:", error);
    return Response.json(
      { error: "Failed to fetch characters" },
      { status: 500 },
    );
  }
}
