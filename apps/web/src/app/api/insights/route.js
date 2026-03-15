import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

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
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

function safeInt(val, fallback = 0) {
  const n = Number.parseInt(String(val ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
}

function parseAgeFromTraits(personalityTraits) {
  const safe = typeof personalityTraits === "string" ? personalityTraits : "";
  const re = /^Age:\s*(\d+)\s*$/gim;
  const match = re.exec(safe);
  if (!match) return null;
  const age = safeInt(match[1], NaN);
  return Number.isFinite(age) ? age : null;
}

function buildAlertFromEmotions(counts14, total14) {
  const negativeKeys = ["sad", "scared", "worried", "angry"];
  const negativeTotal = negativeKeys.reduce(
    (sum, k) => sum + (counts14[k] || 0),
    0,
  );
  const ratio = total14 > 0 ? negativeTotal / total14 : 0;

  // IMPORTANT: This is not diagnosis. Purely rule-based hints.
  if (total14 >= 12 && ratio >= 0.6) {
    return {
      level: "watch",
      title: "A lot of tough feelings are showing up lately",
      body: "In recent story check-ins, feelings lean more toward worried/scared/sad/angry than calm/happy. This can be totally normal — but if you’re also seeing similar feelings at home, it may help to check in, add extra comfort, and consider talking with a pediatrician or child therapist for guidance.",
      signals: [
        `Negative emotion ratio: ${Math.round(ratio * 100)}%`,
        `Samples (last 14 days): ${total14}`,
      ],
      professionalSupportSuggested: true,
    };
  }

  if (total14 >= 10 && ratio >= 0.4) {
    return {
      level: "info",
      title: "Keep an eye on big feelings",
      body: "We’re seeing more worried/scared/sad/angry moments in recent story check-ins. That doesn’t mean something is wrong. If this pattern continues for a couple of weeks and you’re concerned, consider chatting with a pediatrician or counselor.",
      signals: [
        `Negative emotion ratio: ${Math.round(ratio * 100)}%`,
        `Samples (last 14 days): ${total14}`,
      ],
      professionalSupportSuggested: false,
    };
  }

  return null;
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

    const [kid] = await sql`
      SELECT id, name, personality_traits
      FROM characters
      WHERE owner_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const kidAge = kid ? parseAgeFromTraits(kid.personality_traits) : null;

    // --- Core story content overview (existing) ---
    const [storyCountRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
    `;

    const [sceneLenRow] = await sql`
      SELECT COALESCE(SUM(LENGTH(ss.text)), 0)::int AS total_len
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
    `;

    const readingMinutes = Math.max(
      0,
      Math.ceil((sceneLenRow?.total_len || 0) / 800),
    );

    // --- Behavior signals (from interaction_events) ---
    const [behaviorAgg] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE event_type = 'story_open')::int AS story_opens,
        COUNT(*) FILTER (WHERE event_type = 'story_complete')::int AS story_completes,
        COUNT(DISTINCT DATE_TRUNC('day', created_at))::int AS active_days,
        COALESCE(
          SUM(duration_ms) FILTER (WHERE event_type IN ('scene_time','heart_lesson_view')),
          0
        )::bigint AS reading_duration_ms,
        COUNT(*) FILTER (
          WHERE event_type = 'story_close'
            AND COALESCE((meta->>'endedOnHeartLesson')::boolean, false) = false
        )::int AS unfinished_sessions
      FROM interaction_events
      WHERE owner_id = ${user.id}
        AND created_at >= (NOW() - INTERVAL '14 days')
    `;

    const storyOpens14 = behaviorAgg?.story_opens || 0;
    const storyCompletes14 = behaviorAgg?.story_completes || 0;
    const activeDays14FromEvents = behaviorAgg?.active_days || 0;
    const readingDurationMs14 = Number(behaviorAgg?.reading_duration_ms || 0);
    const unfinishedSessions14 = behaviorAgg?.unfinished_sessions || 0;

    const readingMinutes14 = Math.max(
      0,
      Math.round(readingDurationMs14 / 60000),
    );

    const completionRate14 =
      storyOpens14 > 0
        ? Math.round((storyCompletes14 / storyOpens14) * 100)
        : null;

    // NEW: recent activity (for parent transparency)
    const recentEvents = await sql`
      SELECT
        ie.id,
        ie.event_type,
        ie.emotion,
        ie.duration_ms,
        ie.created_at,
        ie.meta,
        ie.story_id,
        COALESCE(s.title, '') AS story_title,
        ie.scene_id,
        COALESCE(ss.title, '') AS scene_title
      FROM interaction_events ie
      LEFT JOIN stories s ON s.id = ie.story_id
      LEFT JOIN story_scenes ss ON ss.id = ie.scene_id
      WHERE ie.owner_id = ${user.id}
      ORDER BY ie.created_at DESC
      LIMIT 40
    `;

    // NEW: end-of-story reflections ("How did the story feel?" + "What did you learn?")
    const storyReflectionRows = await sql`
      SELECT
        ie.id,
        ie.created_at,
        ie.emotion,
        ie.meta,
        ie.story_id,
        COALESCE(s.title, '') AS story_title
      FROM interaction_events ie
      LEFT JOIN stories s ON s.id = ie.story_id
      WHERE ie.owner_id = ${user.id}
        AND ie.event_type = 'story_reflection_submit'
      ORDER BY ie.created_at DESC
      LIMIT 12
    `;

    const storyReflections = storyReflectionRows.map((r) => {
      const learned =
        r?.meta &&
        typeof r.meta === "object" &&
        typeof r.meta.learned === "string"
          ? String(r.meta.learned)
          : null;

      return {
        id: r.id,
        createdAt: r.created_at,
        storyId: r.story_id,
        storyTitle: r.story_title,
        emotion: r.emotion,
        learned,
      };
    });

    const topPickedEmotions = await sql`
      SELECT LOWER(emotion) AS emotion, COUNT(*)::int AS count
      FROM interaction_events
      WHERE owner_id = ${user.id}
        AND created_at >= (NOW() - INTERVAL '14 days')
        AND event_type = 'emotion_selected'
        AND emotion IS NOT NULL
        AND TRIM(emotion) <> ''
      GROUP BY LOWER(emotion)
      ORDER BY count DESC
      LIMIT 6
    `;

    // Keep canonical list stable for UI
    const canonicalEmotions = [
      "happy",
      "silly",
      "excited",
      "calm",
      "sad",
      "scared",
      "worried",
      "angry",
    ];

    const pickedCounts14 = {};
    for (const e of canonicalEmotions) pickedCounts14[e] = 0;
    for (const row of topPickedEmotions) {
      const key = String(row.emotion || "").toLowerCase();
      if (canonicalEmotions.includes(key)) {
        pickedCounts14[key] += row.count;
      }
    }

    const pickedTotal14 = canonicalEmotions.reduce(
      (sum, k) => sum + (pickedCounts14[k] || 0),
      0,
    );

    // --- Existing: active days based on scene creation (kept, but we’ll prefer events) ---
    const [activeDays14Row] = await sql`
      SELECT COUNT(DISTINCT (DATE_TRUNC('day', ss.created_at))::date)::int AS days
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
        AND ss.created_at >= (NOW() - INTERVAL '14 days')
    `;

    const activeDays14 = Math.max(
      activeDays14FromEvents,
      activeDays14Row?.days || 0,
    );

    const [favoriteLesson] = await sql`
      SELECT COALESCE(l.title, 'Unknown') AS title, COUNT(*)::int AS count
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      LEFT JOIN lessons l ON l.id = s.lesson_id
      WHERE c.owner_id = ${user.id}
        AND s.lesson_id IS NOT NULL
      GROUP BY COALESCE(l.title, 'Unknown')
      ORDER BY count DESC
      LIMIT 1
    `;

    const recentStories = await sql`
      SELECT s.id,
             s.title,
             s.created_at,
             COALESCE(l.title, '') AS lesson_title
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      LEFT JOIN lessons l ON l.id = s.lesson_id
      WHERE c.owner_id = ${user.id}
      ORDER BY s.created_at DESC
      LIMIT 6
    `;

    // Fallback: use scene emotion tags if no emotion selections exist yet
    const emotionRows14 = await sql`
      SELECT LOWER(ss.emotion) AS emotion, COUNT(*)::int AS count
      FROM story_scenes ss
      JOIN stories s ON s.id = ss.story_id
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
        AND ss.created_at >= (NOW() - INTERVAL '14 days')
        AND ss.emotion IS NOT NULL
        AND TRIM(ss.emotion) <> ''
      GROUP BY LOWER(ss.emotion)
      ORDER BY count DESC
    `;

    const sceneEmotionCounts14 = {};
    for (const e of canonicalEmotions) {
      sceneEmotionCounts14[e] = 0;
    }

    for (const row of emotionRows14) {
      const key = String(row.emotion || "").toLowerCase();
      const safeKey = canonicalEmotions.includes(key) ? key : null;
      if (safeKey) {
        sceneEmotionCounts14[safeKey] += row.count;
      }
    }

    const sceneTotal14 = canonicalEmotions.reduce(
      (sum, k) => sum + (sceneEmotionCounts14[k] || 0),
      0,
    );

    const usePicked = pickedTotal14 >= 6; // enough samples to trust child check-ins
    const emotionCounts14 = usePicked ? pickedCounts14 : sceneEmotionCounts14;
    const total14 = usePicked ? pickedTotal14 : sceneTotal14;

    // Build suggestions (expanded)
    const suggestions = [];

    const storyCount = storyCountRow?.count || 0;

    if (storyCount === 0) {
      suggestions.push({
        id: "start",
        type: "tip",
        title: "Create your first story",
        body: "Once you create a few stories, we can spot patterns and give you more helpful guidance.",
        cta: { label: "Create a story", href: "/create" },
        conversationStarter:
          "What kind of character would you like to build today?",
      });
    } else if (activeDays14 < 3) {
      suggestions.push({
        id: "routine",
        type: "tip",
        title: "Try a small routine",
        body: "If you want steadier progress, try a short story at the same time a few days a week (bedtime works great).",
        conversationStarter:
          "Do you want to read a quick story before we brush teeth?",
      });
    } else {
      suggestions.push({
        id: "praise",
        type: "positive",
        title: "Nice consistency",
        body: `Your child engaged on ${activeDays14} different days in the last 2 weeks. Consistency helps learning stick.`,
        conversationStarter:
          "You've been reading so much lately! What's your favorite story so far?",
      });
    }

    if (unfinishedSessions14 >= 3 && storyOpens14 >= 4) {
      suggestions.push({
        id: "unfinished",
        type: "tip",
        title: "Lots of stories are being paused",
        body: "We’re seeing several story sessions end before the heart lesson. That’s normal — but if you want more follow-through, try shorter stories or read at a calmer time of day.",
      });
    }

    if (completionRate14 !== null && storyOpens14 >= 3) {
      if (completionRate14 < 40) {
        suggestions.push({
          id: "completion",
          type: "tip",
          title: "Try shorter stories",
          body: "A lot of stories are being started but not finished. You might try a shorter length or fewer scenes to match attention right now.",
          conversationStarter:
            "Shall we make a really short, funny story today?",
        });
      } else if (completionRate14 >= 70) {
        suggestions.push({
          id: "completion-positive",
          type: "positive",
          title: "Strong follow‑through",
          body: "They finish most stories they start — that’s a nice sign of focus and interest.",
          conversationStarter:
            "I love how you finish your stories. Which ending was the best?",
        });
      }
    }

    if (favoriteLesson?.title) {
      suggestions.push({
        id: "favorite-theme",
        type: "positive",
        title: "A clear interest is forming",
        body: `They keep coming back to “${favoriteLesson.title}”. Repeating themes can help kids feel safe and confident.`,
        conversationStarter: `What do you like most about stories with ${favoriteLesson.title}?`,
      });
    }

    if (readingMinutes14 >= 30) {
      suggestions.push({
        id: "talk",
        type: "tip",
        title: "Add a 1‑minute chat",
        body: "After a story, ask one simple question like “What would you do next?” That turns story time into a learning moment.",
        conversationStarter:
          "If you were in the story, what would you have done differently?",
      });
    }

    // Variety hint (distinct lessons last 30 days)
    const [varietyRow] = await sql`
      SELECT COUNT(DISTINCT s.lesson_id)::int AS distinct_lessons
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE c.owner_id = ${user.id}
        AND s.created_at >= (NOW() - INTERVAL '30 days')
        AND s.lesson_id IS NOT NULL
    `;

    const distinctLessons30 = varietyRow?.distinct_lessons || 0;
    if (storyCount >= 4 && distinctLessons30 <= 1) {
      suggestions.push({
        id: "variety",
        type: "tip",
        title: "Add a bit more variety",
        body: "Most recent stories use the same lesson/theme. Trying one new lesson can help you learn what else resonates.",
        cta: { label: "Browse lessons", href: "/lessons" },
        conversationStarter:
          "Let's try a story about something completely new today!",
      });
    }

    // --- Patterns (NEW) ---
    const patterns = [];

    // Pattern 1: Emotion Trend
    const positiveEmotions =
      (pickedCounts14.happy || 0) +
      (pickedCounts14.silly || 0) +
      (pickedCounts14.excited || 0) +
      (pickedCounts14.calm || 0);
    const negativeEmotions =
      (pickedCounts14.sad || 0) +
      (pickedCounts14.scared || 0) +
      (pickedCounts14.worried || 0) +
      (pickedCounts14.angry || 0);

    if (usePicked && positiveEmotions + negativeEmotions > 3) {
      if (positiveEmotions > negativeEmotions) {
        patterns.push({
          title: "Positive Outlook",
          status: "High",
          description: "Frequently chooses happy or calm emotions.",
          trend: "increasing",
          icon: "Sun",
        });
      } else if (negativeEmotions > positiveEmotions) {
        patterns.push({
          title: "Processing Big Feelings",
          status: "Active",
          description: "Frequently exploring sad, scared, or worried emotions.",
          trend: "steady",
          icon: "CloudRain",
        });
      }
    } else {
      // Fallback pattern if not enough emotion data
      patterns.push({
        title: "Emotional Exploration",
        status: "Emerging",
        description: "Just starting to express feelings in stories.",
        trend: "neutral",
        icon: "Compass",
      });
    }

    // Pattern 2: Theme Interest
    if (favoriteLesson?.title) {
      patterns.push({
        title: `${favoriteLesson.title} Focus`,
        status: "Strong Interest",
        description: `Consistently chooses stories about ${favoriteLesson.title}.`,
        trend: "steady",
        icon: "BookOpen",
      });
    } else {
      patterns.push({
        title: "Topic Discovery",
        status: "Exploring",
        description: "Trying out different story themes.",
        trend: "fluctuating",
        icon: "Search",
      });
    }

    // Pattern 3: Engagement
    if (readingMinutes14 > 45) {
      patterns.push({
        title: "Deep Reader",
        status: "Very High",
        description: "Spending significant time engaged in stories.",
        trend: "increasing",
        icon: "Clock",
      });
    } else if (completionRate14 !== null && completionRate14 < 50) {
      patterns.push({
        title: "Quick Skimmer",
        status: "Short Sessions",
        description: "Often moves between stories quickly.",
        trend: "steady",
        icon: "Rabbit",
      });
    } else {
      patterns.push({
        title: "Steady Reader",
        status: "Balanced",
        description: "Regular reading habits developing.",
        trend: "steady",
        icon: "Coffee",
      });
    }

    const alert = buildAlertFromEmotions(emotionCounts14, total14);
    const alerts = alert ? [alert] : [];

    const professionalSupportSuggested = alerts.some(
      (a) => a.professionalSupportSuggested,
    );

    const payload = {
      user: { name: user.name || "" },
      kid: kid
        ? {
            name: kid.name || "",
            age: kidAge,
          }
        : null,
      overview: {
        storiesCreated: storyCount,
        readingMinutes,
        activeDaysLast14: activeDays14,
        favoriteLesson: favoriteLesson?.title || null,
      },
      behavior: {
        storyOpensLast14: storyOpens14,
        storyCompletesLast14: storyCompletes14,
        completionRateLast14: completionRate14,
        readingMinutesLast14: readingMinutes14,
        emotionCheckinsLast14: pickedTotal14,
        topPickedEmotionsLast14: topPickedEmotions.map((r) => ({
          emotion: r.emotion,
          count: r.count,
        })),
        unfinishedSessionsLast14: unfinishedSessions14,
      },
      emotions: {
        keys: canonicalEmotions,
        last14Days: emotionCounts14,
        totalLast14Days: total14,
        source: usePicked ? "checkins" : "story_scenes",
      },
      patterns,
      recentStories: recentStories.map((s) => ({
        id: s.id,
        title: s.title,
        createdAt: s.created_at,
        lessonTitle: s.lesson_title,
      })),
      storyReflections, // NEW
      recentActivity: recentEvents.map((e) => ({
        id: e.id,
        eventType: e.event_type,
        emotion: e.emotion,
        durationMs: e.duration_ms,
        createdAt: e.created_at,
        storyId: e.story_id,
        storyTitle: e.story_title,
        sceneId: e.scene_id,
        sceneTitle: e.scene_title,
        meta: e.meta,
      })),
      suggestions,
      alerts,
      professionalSupportSuggested,
      disclaimer:
        "These insights are educational and based on in-app story activity and optional child check-ins. They can’t diagnose mental health conditions. If you’re worried about your child’s wellbeing, please talk to a qualified professional.",
    };

    return Response.json(payload);
  } catch (error) {
    console.error("Error building insights:", error);
    return Response.json(
      { error: "Failed to build insights" },
      { status: 500 },
    );
  }
}
