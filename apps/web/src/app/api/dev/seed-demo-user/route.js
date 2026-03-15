import sql from "@/app/api/utils/sql";
import { hash } from "argon2";

const DEMO_EMAIL = "demo@littlestorylab.test";
const DEMO_PASSWORD = "DemoPassword123!";
const DEMO_NAME = "Demo Parent";
const DEMO_SETTINGS_CODE = "1234";

export async function POST() {
  try {
    // Safety: never allow this in production.
    // (Values vary by environment, so we check a couple common flags.)
    const nodeEnv = process.env.NODE_ENV;
    const anythingEnv = process.env.ENV;
    if (nodeEnv === "production" || anythingEnv === "production") {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const existing =
      await sql`SELECT id, email FROM auth_users WHERE email = ${DEMO_EMAIL} LIMIT 1`;
    if (existing?.[0]?.id) {
      return Response.json({ ok: true, existed: true, email: DEMO_EMAIL });
    }

    const createdUsers = await sql`
      INSERT INTO auth_users (name, email, "emailVerified", image)
      VALUES (${DEMO_NAME}, ${DEMO_EMAIL}, NULL, NULL)
      RETURNING id, name, email
    `;
    const user = createdUsers?.[0];

    if (!user?.id) {
      return Response.json(
        { error: "Failed to create demo user" },
        { status: 500 },
      );
    }

    const passwordHash = await hash(DEMO_PASSWORD);

    await sql`
      INSERT INTO auth_accounts (
        "userId",
        type,
        provider,
        "providerAccountId",
        refresh_token,
        access_token,
        expires_at,
        id_token,
        scope,
        session_state,
        token_type,
        password
      )
      VALUES (
        ${user.id},
        'credentials',
        'credentials',
        ${String(user.id)},
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        ${passwordHash}
      )
    `;

    // Set a demo parent Settings code so the demo can access Settings.
    const settingsCodeHash = await hash(DEMO_SETTINGS_CODE);
    await sql(
      `UPDATE auth_users
       SET preferences = jsonb_set(COALESCE(preferences, '{}'::jsonb), '{settingsCodeHash}', to_jsonb($2::text), true)
       WHERE id = $1`,
      [user.id, settingsCodeHash],
    );

    return Response.json({ ok: true, existed: false, email: DEMO_EMAIL });
  } catch (error) {
    console.error("POST /api/dev/seed-demo-user error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
