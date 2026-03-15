import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { getGeminiNarrators } from "@/app/api/utils/geminiVoices";

export async function GET(request) {
  try {
    const session = await auth();

    let user = null;
    if (session?.user?.email) {
      [user] =
        await sql`SELECT id FROM auth_users WHERE email = ${session.user.email}`;
    }

    const query = user
      ? sql`SELECT * FROM voice_profiles WHERE owner_id = ${user.id} OR owner_id IS NULL ORDER BY created_at DESC`
      : sql`SELECT * FROM voice_profiles WHERE owner_id IS NULL ORDER BY created_at DESC`;

    const voices = await query;
    return Response.json({ voices });
  } catch (error) {
    console.error("Error fetching voice profiles:", error);
    return Response.json(
      { error: "Failed to fetch voice profiles" },
      { status: 500 },
    );
  }
}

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
    const { name, voiceId, sampleUrl } = body || {};

    const safeName = String(name || "").trim();
    const safeVoiceId = voiceId ? String(voiceId).trim() : "";

    if (!safeName) {
      return Response.json({ error: "Name is required" }, { status: 400 });
    }

    let finalVoiceId = safeVoiceId;

    // If no voiceId provided, assign a Gemini voice based on the name
    if (!finalVoiceId) {
      const geminiVoices = getGeminiNarrators();
      // Pick a voice deterministically based on the name
      let hash = 0;
      for (let i = 0; i < safeName.length; i++) {
        hash = (hash * 31 + safeName.charCodeAt(i)) >>> 0;
      }
      const pickedVoice = geminiVoices[hash % geminiVoices.length];
      finalVoiceId = pickedVoice.voiceId;
    }

    const descriptionText = sampleUrl
      ? `Family voice "${safeName}" (recording stored)`
      : `Family voice "${safeName}"`;

    const [voice] = await sql`
      INSERT INTO voice_profiles (name, voice_id, owner_id, description)
      VALUES (${safeName}, ${finalVoiceId}, ${user.id}, ${descriptionText})
      RETURNING *
    `;

    return Response.json({ voice });
  } catch (error) {
    console.error("Error creating voice profile:", error);
    return Response.json(
      { error: "Failed to create voice profile" },
      { status: 500 },
    );
  }
}
