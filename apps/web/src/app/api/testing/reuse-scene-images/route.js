import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const requestedCount = Number(body?.count);
    const count =
      Number.isFinite(requestedCount) && requestedCount > 0
        ? requestedCount
        : 8;

    const rows = await sql(
      "SELECT image_url FROM story_scenes WHERE image_url IS NOT NULL ORDER BY created_at DESC LIMIT $1",
      [count],
    );

    const urls = (Array.isArray(rows) ? rows : [])
      .map((r) => r?.image_url)
      .filter(Boolean);

    return Response.json({ urls });
  } catch (error) {
    console.error("Error reusing scene images:", error);
    return Response.json(
      { error: "Failed to fetch reusable scene images" },
      { status: 500 },
    );
  }
}
