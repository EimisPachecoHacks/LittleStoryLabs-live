import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";
import { verify } from "argon2";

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

    if (!code) {
      return Response.json({ error: "Code is required" }, { status: 400 });
    }

    const rows =
      await sql`SELECT preferences FROM auth_users WHERE id = ${userId} LIMIT 1`;
    const prefs = rows?.[0]?.preferences || {};
    const settingsCodeHash = prefs?.settingsCodeHash;

    if (!settingsCodeHash) {
      return Response.json({ error: "Settings code not set" }, { status: 409 });
    }

    const ok = await verify(settingsCodeHash, code);
    if (!ok) {
      return Response.json({ error: "Invalid code" }, { status: 401 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("POST /api/settings-code/verify error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
