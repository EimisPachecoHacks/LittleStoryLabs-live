import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request) {
  try {
    const lessons = await sql`
      SELECT * FROM lessons 
      ORDER BY is_custom ASC, created_at ASC
    `;

    return Response.json({ lessons });
  } catch (error) {
    console.error("Error fetching lessons:", error);
    return Response.json({ error: "Failed to fetch lessons" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description } = body;

    if (!title || !description) {
      return Response.json(
        { error: "Title and description are required" },
        { status: 400 },
      );
    }

    const [lesson] = await sql`
      INSERT INTO lessons (title, description, icon, is_custom)
      VALUES (${title}, ${description}, '⭐', true)
      RETURNING *
    `;

    return Response.json({ lesson });
  } catch (error) {
    console.error("Error creating lesson:", error);
    return Response.json({ error: "Failed to create lesson" }, { status: 500 });
  }
}
