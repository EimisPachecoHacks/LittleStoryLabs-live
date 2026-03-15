import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function GET(request) {
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user] = await sql`
    SELECT preferences FROM auth_users WHERE email = ${session.user.email}
  `;

  return Response.json({ preferences: user?.preferences || {} });
}

export async function PUT(request) {
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const isObject = body && typeof body === "object" && !Array.isArray(body);

  if (!isObject) {
    return Response.json(
      { error: "Invalid preferences payload" },
      { status: 400 },
    );
  }

  // Merge new keys into existing preferences to avoid accidentally wiping fields
  // saved by other settings pages.
  const [user] = await sql`
    UPDATE auth_users
    SET preferences = COALESCE(preferences, '{}'::jsonb) || ${body}
    WHERE email = ${session.user.email}
    RETURNING preferences
  `;

  return Response.json({ preferences: user.preferences });
}
