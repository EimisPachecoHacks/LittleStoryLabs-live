import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { imageUrl, effectName, tabName } = await request.json();

    if (!imageUrl) {
      return Response.json({ error: "Missing image URL" }, { status: 400 });
    }

    const rows = await sql(
      "INSERT INTO mirror_snapshots (owner_id, image_url, effect_name, tab_name) VALUES ($1, $2, $3, $4) RETURNING id, image_url, effect_name, tab_name, created_at",
      [session.user.id, imageUrl, effectName || null, tabName || null],
    );

    return Response.json({ snapshot: rows[0] });
  } catch (err) {
    console.error("[mirror-snapshots] Save error:", err);
    return Response.json(
      { error: err.message || "Failed to save snapshot" },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const rows = await sql(
      "SELECT id, image_url, effect_name, tab_name, created_at FROM mirror_snapshots WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 50",
      [session.user.id],
    );

    return Response.json({ snapshots: rows });
  } catch (err) {
    console.error("[mirror-snapshots] List error:", err);
    return Response.json(
      { error: err.message || "Failed to fetch snapshots" },
      { status: 500 },
    );
  }
}

export async function DELETE(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { id } = await request.json();

    if (!id) {
      return Response.json({ error: "Missing snapshot id" }, { status: 400 });
    }

    const rows = await sql(
      "DELETE FROM mirror_snapshots WHERE id = $1 AND owner_id = $2 RETURNING id",
      [id, session.user.id],
    );

    if (rows.length === 0) {
      return Response.json({ error: "Snapshot not found" }, { status: 404 });
    }

    return Response.json({ deleted: true, id: rows[0].id });
  } catch (err) {
    console.error("[mirror-snapshots] Delete error:", err);
    return Response.json(
      { error: err.message || "Failed to delete snapshot" },
      { status: 500 },
    );
  }
}
