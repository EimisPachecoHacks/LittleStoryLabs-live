import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

function isProd() {
  const nodeEnv = process.env.NODE_ENV;
  const anythingEnv = process.env.ENV;
  return nodeEnv === "production" || anythingEnv === "production";
}

function daysAgoDate(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

const ONE_PIXEL_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2rj3UAAAAASUVORK5CYII=";

export async function POST(request) {
  try {
    if (isProd()) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id, email, preferences
      FROM auth_users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (!user?.id) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const prefs = user.preferences || {};
    const already = !!prefs.mockChildSeededV1;

    // Allow a manual override (still non-destructive; it will just add more rows).
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const force = body?.force === true;
    if (already && !force) {
      return Response.json({ ok: true, existed: true });
    }

    // 1) Ensure lessons exist (the app uses lessons as a “theme” proxy)
    const [lessonCountRow] =
      await sql`SELECT COUNT(*)::int AS count FROM lessons`;
    const lessonCount = lessonCountRow?.count || 0;

    if (lessonCount === 0) {
      await sql`
        INSERT INTO lessons (title, description, icon, is_custom)
        VALUES
          ('Kindness', 'Practice being kind to others', 'Heart', false),
          ('Bravery', 'Try something new even when it feels hard', 'Shield', false),
          ('Sharing', 'Learn to take turns and share', 'Gift', false),
          ('Calm Down', 'Tools for big feelings', 'Cloud', false)
      `;
    }

    const lessons = await sql`
      SELECT id, title
      FROM lessons
      ORDER BY created_at ASC
      LIMIT 8
    `;

    const lessonIds = lessons.map((l) => l.id);

    // 2) Ensure the parent has at least one kid profile (character)
    let [kid] = await sql`
      SELECT id, name
      FROM characters
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    if (!kid?.id) {
      const created = await sql`
        INSERT INTO characters (name, image_url, description, personality_traits, consistency_prompt, owner_id)
        VALUES (
          'Milo',
          ${ONE_PIXEL_PNG},
          'A curious kid who loves stories.',
          'Age: 5\nLikes: animals, silly jokes\nBedtime: 7:30pm',
          'Keep Milo consistent: curious, gentle, playful.',
          ${user.id}
        )
        RETURNING id, name
      `;
      kid = created?.[0];
    }

    // 3) Ensure a voice profile exists for the parent
    const [voiceExisting] = await sql`
      SELECT id
      FROM voice_profiles
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    if (!voiceExisting?.id) {
      await sql`
        INSERT INTO voice_profiles (name, voice_id, is_default, owner_id)
        VALUES ('Parent (sample)', NULL, true, ${user.id})
      `;
    }

    const [voice] = await sql`
      SELECT id
      FROM voice_profiles
      WHERE owner_id = ${user.id}
      ORDER BY is_default DESC, created_at DESC
      LIMIT 1
    `;

    // 4) Create a few stories + scenes spread across the last month
    const storyTemplates = [
      {
        title: "Milo and the Brave Little Lantern",
        emotions: ["worried", "scared", "brave", "calm"],
      },
      {
        title: "The Silly Squirrel Surprise",
        emotions: ["silly", "excited", "happy"],
      },
      {
        title: "A Calm Walk in the Cloud Garden",
        emotions: ["calm", "happy"],
      },
      {
        title: "When Milo Felt Angry",
        emotions: ["angry", "sad", "calm"],
      },
      {
        title: "Worried Thoughts, Gentle Talk",
        emotions: ["worried", "sad", "calm", "happy"],
      },
    ];

    // Note: dashboard/insights only track canonical emotions in their charts.
    // We will only store canonical ones in scene emotion fields.
    const canonical = new Set([
      "happy",
      "silly",
      "excited",
      "calm",
      "sad",
      "scared",
      "worried",
      "angry",
    ]);

    // Seed some stories if there are none for this parent.
    const [existingStoryCountRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
    `;

    const existingStoryCount = existingStoryCountRow?.count || 0;

    if (existingStoryCount === 0) {
      for (let i = 0; i < storyTemplates.length; i += 1) {
        const t = storyTemplates[i];
        const createdAt = daysAgoDate(24 - i * 4);
        const lessonId = lessonIds[i % Math.max(1, lessonIds.length)] || null;

        const [story] = await sql`
          INSERT INTO stories (character_id, lesson_id, voice_profile_id, cover_image_url, title, created_at)
          VALUES (${kid.id}, ${lessonId}, ${voice?.id || null}, NULL, ${t.title}, ${createdAt})
          RETURNING id
        `;

        const storyId = story?.id;

        const sceneCount = 4;
        for (let s = 1; s <= sceneCount; s += 1) {
          const emotionRaw = t.emotions[(s - 1) % t.emotions.length] || "happy";
          const emotion = canonical.has(emotionRaw) ? emotionRaw : null;
          const sceneCreatedAt = daysAgoDate(24 - i * 4 - (sceneCount - s));

          const sceneTitle = `Scene ${s}`;
          const text =
            s === 1
              ? "Once upon a time, Milo started a small adventure."
              : s === sceneCount
                ? "In the end, Milo felt safe and proud of trying."
                : "Milo met a new friend and learned something important.";

          await sql`
            INSERT INTO story_scenes (story_id, scene_number, title, text, image_url, audio_url, emotion, setting, created_at)
            VALUES (
              ${storyId},
              ${s},
              ${sceneTitle},
              ${text},
              NULL,
              NULL,
              ${emotion},
              'Home',
              ${sceneCreatedAt}
            )
          `;
        }

        // Track some engagement events for insights.
        await sql`
          INSERT INTO interaction_events (owner_id, story_id, scene_id, event_type, emotion, duration_ms, meta, created_at)
          VALUES
            (${user.id}, ${storyId}, NULL, 'story_open', NULL, NULL, '{}'::jsonb, ${createdAt}),
            (${user.id}, ${storyId}, NULL, 'story_complete', NULL, NULL, '{}'::jsonb, ${createdAt})
        `;
      }
    }

    // 5) Seed child check-ins for the last 14 days (emotion_selected)
    const emotionSequence = [
      "happy",
      "calm",
      "silly",
      "excited",
      "worried",
      "sad",
      "scared",
      "angry",
    ];

    const [existingCheckinsRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM interaction_events
      WHERE owner_id = ${user.id}
        AND event_type = 'emotion_selected'
    `;

    const existingCheckins = existingCheckinsRow?.count || 0;

    if (existingCheckins < 10 || force) {
      for (let d = 13; d >= 0; d -= 1) {
        const createdAt = daysAgoDate(d);
        // Two check-ins some days so charts look more “real”.
        const picksToday = d % 3 === 0 ? 2 : 1;
        for (let p = 0; p < picksToday; p += 1) {
          const idx = (d + p) % emotionSequence.length;
          const emotion = emotionSequence[idx];
          await sql`
            INSERT INTO interaction_events (owner_id, story_id, scene_id, event_type, emotion, duration_ms, meta, created_at)
            VALUES (${user.id}, NULL, NULL, 'emotion_selected', ${emotion}, NULL, '{"source":"seed"}'::jsonb, ${createdAt})
          `;
        }
      }
    }

    // Mark as seeded.
    await sql(
      `UPDATE auth_users
       SET preferences = jsonb_set(COALESCE(preferences, '{}'::jsonb), '{mockChildSeededV1}', 'true'::jsonb, true)
       WHERE id = $1`,
      [user.id],
    );

    return Response.json({ ok: true, existed: false });
  } catch (error) {
    console.error("POST /api/dev/seed-mock-child-data error", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
