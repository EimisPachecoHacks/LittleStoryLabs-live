import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";
import { hash } from "argon2";

function normalizeCode(code) {
  const safe = typeof code === "string" ? code : "";
  return safe.trim();
}

export async function POST(request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const code = normalizeCode(body?.code);

    // simple + kid-proof: numeric PIN, 4-8 digits
    const isValid = /^[0-9]{4,8}$/.test(code);
    if (!isValid) {
      return Response.json(
        { error: "Settings code must be 4–8 digits." },
        { status: 400 },
      );
    }

    const settingsCodeHash = await hash(code);

    // Store in auth_users.preferences JSONB
    await sql(
      `UPDATE auth_users
       SET preferences = jsonb_set(COALESCE(preferences, '{}'::jsonb), '{settingsCodeHash}', to_jsonb($2::text), true)
       WHERE id = $1`,
      [userId, settingsCodeHash],
    );

    return Response.json({ ok: true });
  } catch (error) {
    console.error("POST /api/settings-code/set error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
