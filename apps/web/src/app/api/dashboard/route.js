import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

const CANONICAL_EMOTIONS = [
  "happy",
  "silly",
  "excited",
  "calm",
  "sad",
  "scared",
  "worried",
  "angry",
];

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeekMonday(date) {
  const d = startOfDay(date);
  // JS: 0=Sun..6=Sat. We want Monday start.
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return startOfDay(d);
}

function diffDays(fromDate, toDate) {
  const a = startOfDay(fromDate).getTime();
  const b = startOfDay(toDate).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function relativeDayLabel(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  const days = diffDays(date, new Date());
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1) return `${days} days ago`;
  return "";
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id, name, email
      FROM auth_users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Core counts
    const [storyCountRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
    `;

    const [lessonCountRow] = await sql`
      SELECT COUNT(DISTINCT s.lesson_id)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id} AND s.lesson_id IS NOT NULL
    `;

    const [sceneLenRow] = await sql`
      SELECT COALESCE(SUM(LENGTH(ss.text)), 0)::int AS total_len
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
    `;

    // Super rough: ~800 chars per minute reading time
    const readingMinutes = Math.max(
      0,
      Math.ceil((sceneLenRow?.total_len || 0) / 800),
    );

    // Top mood (from BOTH story scene emotions + child check-in emotions)
    const moodRows = await sql`
      SELECT LOWER(emotion) AS emotion, COUNT(*)::int AS count
      FROM (
        SELECT ss.emotion AS emotion
        FROM story_scenes ss
        JOIN stories s ON s.id = ss.story_id
        JOIN characters c ON c.id = s.character_id
        WHERE c.owner_id = ${user.id}
          AND ss.emotion IS NOT NULL AND TRIM(ss.emotion) <> ''

        UNION ALL

        SELECT ie.emotion AS emotion
        FROM interaction_events ie
        WHERE ie.owner_id = ${user.id}
          AND ie.emotion IS NOT NULL AND TRIM(ie.emotion) <> ''
      ) t
      GROUP BY LOWER(emotion)
      ORDER BY count DESC
      LIMIT 1
    `;

    const topMood = moodRows?.[0]?.emotion || "happy";

    // 7-day emotions (stacked bar) - include story scene emotions + check-in emotions
    const sceneEmotionRows7 = await sql`
      SELECT (DATE_TRUNC('day', ss.created_at))::date AS day,
             LOWER(ss.emotion) AS emotion,
             COUNT(*)::int AS count
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
        AND ss.created_at >= (NOW() - INTERVAL '7 days')
        AND ss.emotion IS NOT NULL
        AND TRIM(ss.emotion) <> ''
      GROUP BY day, LOWER(ss.emotion)
      ORDER BY day ASC
    `;

    const eventEmotionRows7 = await sql`
      SELECT (DATE_TRUNC('day', ie.created_at))::date AS day,
             LOWER(ie.emotion) AS emotion,
             COUNT(*)::int AS count
      FROM interaction_events ie
      WHERE ie.owner_id = ${user.id}
        AND ie.created_at >= (NOW() - INTERVAL '7 days')
        AND ie.emotion IS NOT NULL
        AND TRIM(ie.emotion) <> ''
      GROUP BY day, LOWER(ie.emotion)
      ORDER BY day ASC
    `;

    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = daysAgo(i);
      days.push({ date: toISODate(d) });
    }

    const byDay = new Map();
    for (const d of days) {
      const row = { date: d.date };
      for (const e of CANONICAL_EMOTIONS) {
        row[e] = 0;
      }
      byDay.set(d.date, row);
    }

    const all7 = [...sceneEmotionRows7, ...eventEmotionRows7];
    for (const r of all7) {
      const dayKey = String(r.day);
      const emotionKey = String(r.emotion || "").toLowerCase();
      const safeEmotion = CANONICAL_EMOTIONS.includes(emotionKey)
        ? emotionKey
        : "happy";

      const current = byDay.get(dayKey);
      if (current) {
        current[safeEmotion] += r.count;
      }
    }

    const emotions7Days = Array.from(byDay.values());

    // 12-week trend (line chart) - include story scene emotions + check-in emotions
    const sceneTrendRows = await sql`
      SELECT (DATE_TRUNC('week', ss.created_at))::date AS week,
             LOWER(ss.emotion) AS emotion,
             COUNT(*)::int AS count
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
        AND ss.created_at >= (NOW() - INTERVAL '3 months')
        AND ss.emotion IS NOT NULL
        AND TRIM(ss.emotion) <> ''
      GROUP BY week, LOWER(ss.emotion)
      ORDER BY week ASC
    `;

    const eventTrendRows = await sql`
      SELECT (DATE_TRUNC('week', ie.created_at))::date AS week,
             LOWER(ie.emotion) AS emotion,
             COUNT(*)::int AS count
      FROM interaction_events ie
      WHERE ie.owner_id = ${user.id}
        AND ie.created_at >= (NOW() - INTERVAL '3 months')
        AND ie.emotion IS NOT NULL
        AND TRIM(ie.emotion) <> ''
      GROUP BY week, LOWER(ie.emotion)
      ORDER BY week ASC
    `;

    // Build last 12 weeks keys (aligned to Postgres date_trunc('week') which starts on Monday)
    const weekPoints = [];
    const now = new Date();
    const currentWeekStart = startOfWeekMonday(now);
    const start = new Date(currentWeekStart);
    start.setDate(currentWeekStart.getDate() - 7 * 11);

    for (let i = 0; i < 12; i += 1) {
      const wk = new Date(start);
      wk.setDate(start.getDate() + i * 7);
      const label = wk.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      weekPoints.push({ week: toISODate(wk), label });
    }

    const byWeek = new Map();
    for (const w of weekPoints) {
      const row = { label: w.label };
      for (const e of CANONICAL_EMOTIONS) {
        row[e] = 0;
      }
      byWeek.set(w.week, row);
    }

    const allTrend = [...sceneTrendRows, ...eventTrendRows];
    for (const r of allTrend) {
      const weekKey = String(r.week);
      const emotionKey = String(r.emotion || "").toLowerCase();
      const safeEmotion = CANONICAL_EMOTIONS.includes(emotionKey)
        ? emotionKey
        : "happy";
      const current = byWeek.get(weekKey);
      if (current) {
        current[safeEmotion] += r.count;
      }
    }

    const emotionsTrend = Array.from(byWeek.values());

    // Favorite themes (using lessons as a proxy)
    const favoriteThemes = await sql`
      SELECT COALESCE(l.title, 'Unknown') AS label, COUNT(*)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      LEFT JOIN lessons l ON l.id = s.lesson_id
      WHERE c.owner_id = ${user.id}
      GROUP BY COALESCE(l.title, 'Unknown')
      ORDER BY count DESC
      LIMIT 6
    `;

    // Milestones (simple, real data)
    const [lastStory] = await sql`
      SELECT s.created_at
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
      ORDER BY s.created_at DESC
      LIMIT 1
    `;

    const [lastVoice] = await sql`
      SELECT created_at
      FROM voice_profiles
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const [lastKid] = await sql`
      SELECT created_at
      FROM characters
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const milestones = [];

    if (lastKid?.created_at) {
      const dateString = toISODate(new Date(lastKid.created_at));
      milestones.push({
        title: "Kid profile created",
        subtitle: "You added your kid’s details.",
        when: relativeDayLabel(dateString),
      });
    }

    if (lastVoice?.created_at) {
      const dateString = toISODate(new Date(lastVoice.created_at));
      milestones.push({
        title: "Family voice added",
        subtitle: "A new voice is ready for stories.",
        when: relativeDayLabel(dateString),
      });
    }

    if (lastStory?.created_at) {
      const dateString = toISODate(new Date(lastStory.created_at));
      milestones.push({
        title: "New story created",
        subtitle: "A fresh story was added to your library.",
        when: relativeDayLabel(dateString),
      });
    }

    const payload = {
      user: { name: user.name || "" },
      stats: {
        storiesRead: storyCountRow?.count || 0,
        lessonsLearned: lessonCountRow?.count || 0,
        readingMinutes,
        topMood,
      },
      emotions: {
        keys: CANONICAL_EMOTIONS,
        last7Days: emotions7Days,
        trend: emotionsTrend,
      },
      favoriteThemes,
      milestones,
    };

    return Response.json(payload);
  } catch (error) {
    console.error("Error building dashboard:", error);
    return Response.json(
      { error: "Failed to build dashboard" },
      { status: 500 },
    );
  }
}
