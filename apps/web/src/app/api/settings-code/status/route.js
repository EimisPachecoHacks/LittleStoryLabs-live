import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows =
      await sql`SELECT preferences FROM auth_users WHERE id = ${userId} LIMIT 1`;
    const prefs = rows?.[0]?.preferences || {};

    const hasCode = !!prefs?.settingsCodeHash;

    return Response.json({ hasCode });
  } catch (error) {
    console.error("GET /api/settings-code/status error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
