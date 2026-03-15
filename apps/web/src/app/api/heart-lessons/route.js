import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const body = await request.json();
    const { storyId, script, takeawayPoints, audioUrl, videoUrl } = body;

    if (!storyId || !script) {
      return Response.json(
        { error: "Story ID and script are required" },
        { status: 400 },
      );
    }

    const [heartLesson] = await sql`
      INSERT INTO heart_lessons (story_id, script, takeaway_points, audio_url, video_url)
      VALUES (${storyId}, ${script}, ${takeawayPoints || null}, ${audioUrl || null}, ${videoUrl || null})
      RETURNING *
    `;

    return Response.json({ heartLesson });
  } catch (error) {
    console.error("Error creating heart lesson:", error);
    return Response.json(
      { error: "Failed to create heart lesson" },
      { status: 500 },
    );
  }
}
