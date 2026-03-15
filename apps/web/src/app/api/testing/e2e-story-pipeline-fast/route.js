import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * FAST E2E Story Pipeline Test (skips Gemini — tests DB + Library only)
 * ─────────────────────────────────────────────────────────────────────
 * Same as the full E2E test but uses a hardcoded story instead of calling
 * Gemini, so it finishes in ~2 seconds instead of ~30 seconds.
 *
 * Tests:
 *   1. Auth check
 *   2. Character lookup
 *   3. Lesson lookup
 *   4. Story save via /api/stories POST (with 8 scenes)
 *   5. Library verification via /api/stories GET
 *   6. Direct DB verification
 *   7. Cleanup
 *
 * Hit GET /api/testing/e2e-story-pipeline-fast to run.
 */

const ORIGIN =
  process.env.NEXT_PUBLIC_CREATE_APP_URL || "http://localhost:3000";

async function getAuthenticatedUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  const [user] =
    await sql`SELECT id, email FROM auth_users WHERE email = ${session.user.email}`;
  return user || null;
}

function elapsed(startMs) {
  return `${((Date.now() - startMs) / 1000).toFixed(1)}s`;
}

function buildTestScenes(characterName, lessonTitle) {
  const emotions = [
    "curious",
    "happy",
    "worried",
    "brave",
    "kind",
    "proud",
    "thankful",
    "loving",
  ];
  return Array.from({ length: 8 }).map((_, idx) => ({
    title: `Test Scene ${idx + 1}`,
    text:
      idx === 0
        ? `${characterName} woke up and discovered something amazing about ${lessonTitle.toLowerCase()}. Today would be a very special day!`
        : idx === 7
          ? `${characterName} smiled warmly. Learning about ${lessonTitle.toLowerCase()} made everything feel brighter. The end!`
          : `${characterName} took a brave step and practiced ${lessonTitle.toLowerCase()}. Each moment brought a new surprise.`,
    emotion: emotions[idx],
    setting: `A cozy and magical place (scene ${idx + 1})`,
    image_url: null,
    audio_url: null,
    scene_number: idx + 1,
    challenge: {
      question: `Why do you think ${characterName} felt ${emotions[idx]} in this moment?`,
      options: [
        `Because ${characterName} was learning something new and that always brings good feelings when you try your best.`,
        `Because ${characterName} did not care about anything and just wanted to play alone without friends.`,
      ],
      correctIndex: 0,
    },
  }));
}

export async function GET(request) {
  const t0 = Date.now();
  const testId = `e2e-fast-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  const log = [];
  const push = (step, status, detail) => {
    const entry = { step, status, detail, elapsed: elapsed(t0) };
    log.push(entry);
    const icon = status === "pass" ? "✅" : status === "fail" ? "❌" : "⏳";
    console.log(`[${testId}] ${icon} ${step}: ${detail}`);
  };

  let createdStoryId = null;

  try {
    // STEP 1 — Auth
    push("1_auth", "running", "Checking user session...");
    const user = await getAuthenticatedUser();
    if (!user) {
      push(
        "1_auth",
        "fail",
        "No authenticated user session. Please sign in first.",
      );
      return Response.json({ ok: false, testId, log }, { status: 401 });
    }
    push("1_auth", "pass", `Authenticated as user #${user.id} (${user.email})`);

    // STEP 2 — Character
    push("2_character", "running", "Looking for a buddy character...");
    const characters = await sql`
      SELECT id, name FROM characters
      WHERE owner_id = ${user.id} AND character_type = 'buddy'
      ORDER BY id DESC LIMIT 1
    `;
    if (characters.length === 0) {
      push(
        "2_character",
        "fail",
        "No buddy character found. Create one via 'Paint a Little Buddy' first.",
      );
      return Response.json({ ok: false, testId, log }, { status: 404 });
    }
    const character = characters[0];
    push(
      "2_character",
      "pass",
      `Using character: "${character.name}" (id: ${character.id})`,
    );

    // STEP 3 — Lesson
    push("3_lesson", "running", "Looking for a lesson...");
    const lessons = await sql`
      SELECT id, title FROM lessons WHERE is_custom = false ORDER BY id ASC LIMIT 1
    `;
    if (lessons.length === 0) {
      push("3_lesson", "fail", "No lessons found in DB.");
      return Response.json({ ok: false, testId, log }, { status: 404 });
    }
    const lesson = lessons[0];
    push(
      "3_lesson",
      "pass",
      `Using lesson: "${lesson.title}" (id: ${lesson.id})`,
    );

    // STEP 4 — Save story (using test data, skipping Gemini)
    push("4_save", "running", "Saving test story via /api/stories POST...");
    const saveStart = Date.now();

    const cookieHeader = request.headers.get("cookie") || "";
    const authHeader = request.headers.get("authorization") || "";

    const testTitle = `[E2E Test] ${character.name} and ${lesson.title} (${testId})`;
    const testScenes = buildTestScenes(character.name, lesson.title);

    const saveRes = await fetch(`${ORIGIN}/api/stories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(authHeader ? { authorization: authHeader } : {}),
      },
      body: JSON.stringify({
        characterId: character.id,
        lessonId: lesson.id,
        voiceProfileId: null,
        title: testTitle,
        coverImageUrl: null,
        scenes: testScenes,
        heartLesson: null,
      }),
    });

    const saveElapsed = `${((Date.now() - saveStart) / 1000).toFixed(1)}s`;

    if (!saveRes.ok) {
      let errDetail = `HTTP ${saveRes.status}`;
      try {
        const errJson = await saveRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await saveRes.text().catch(() => "")}`;
      }
      push("4_save", "fail", `Save failed after ${saveElapsed}: ${errDetail}`);
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const saveJson = await saveRes.json();
    const savedStoryId = saveJson?.story?.id;
    const savedScenesCount = saveJson?.scenes?.length || 0;

    if (!savedStoryId) {
      push("4_save", "fail", `Save returned no story ID after ${saveElapsed}`);
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    createdStoryId = savedStoryId;
    push(
      "4_save",
      "pass",
      `Saved story #${savedStoryId} with ${savedScenesCount} scenes in ${saveElapsed}`,
    );

    // STEP 5 — Library check
    push("5_library_check", "running", "Checking story appears in library...");

    const libRes = await fetch(`${ORIGIN}/api/stories`, {
      method: "GET",
      headers: {
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(authHeader ? { authorization: authHeader } : {}),
      },
    });

    if (!libRes.ok) {
      push(
        "5_library_check",
        "fail",
        `Library fetch returned HTTP ${libRes.status}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const libJson = await libRes.json();
    const allStories = libJson.stories || [];
    const foundInLibrary = allStories.some((s) => s.id === savedStoryId);

    if (!foundInLibrary) {
      push(
        "5_library_check",
        "fail",
        `Story #${savedStoryId} NOT found in library (${allStories.length} total stories)`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    push(
      "5_library_check",
      "pass",
      `Story #${savedStoryId} confirmed in library (${allStories.length} total)`,
    );

    // STEP 6 — DB verification
    push("6_db_verify", "running", "Verifying DB data...");

    const [dbStory] =
      await sql`SELECT id, title, saved, character_id, lesson_id FROM stories WHERE id = ${savedStoryId}`;
    const dbScenes =
      await sql`SELECT id, scene_number, title, text, challenge FROM story_scenes WHERE story_id = ${savedStoryId} ORDER BY scene_number`;

    if (!dbStory) {
      push("6_db_verify", "fail", `Story #${savedStoryId} not found in DB`);
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const scenesWithText = dbScenes.filter(
      (s) => s.text && s.text.trim().length > 0,
    ).length;
    const scenesWithChallenges = dbScenes.filter(
      (s) =>
        s.challenge && typeof s.challenge === "object" && s.challenge.question,
    ).length;
    const allGood =
      dbStory.saved === true && dbScenes.length === 8 && scenesWithText === 8;

    if (allGood) {
      push(
        "6_db_verify",
        "pass",
        `DB OK: "${dbStory.title}", saved=true, ${dbScenes.length} scenes, ${scenesWithChallenges}/8 challenges, ${scenesWithText}/8 have text`,
      );
    } else {
      push(
        "6_db_verify",
        "fail",
        `DB issues: saved=${dbStory.saved}, scenes=${dbScenes.length}, withText=${scenesWithText}. Expected 8/8`,
      );
    }

    // STEP 7 — Cleanup
    push("7_cleanup", "running", `Deleting test story #${savedStoryId}...`);
    try {
      await sql`DELETE FROM story_scenes WHERE story_id = ${savedStoryId}`;
      await sql`DELETE FROM stories WHERE id = ${savedStoryId}`;
      createdStoryId = null;
      push(
        "7_cleanup",
        "pass",
        `Test story #${savedStoryId} deleted successfully`,
      );
    } catch (cleanErr) {
      push("7_cleanup", "fail", `Cleanup failed: ${cleanErr.message}`);
    }

    // FINAL RESULT
    const completedSteps = log.filter((l) => l.status !== "running");
    const allPassed = completedSteps.every((l) => l.status === "pass");
    const totalElapsed = elapsed(t0);

    console.log(`[${testId}] ═══════════════════════════════`);
    console.log(
      `[${testId}] FAST E2E TEST: ${allPassed ? "ALL PASSED ✅" : "SOME FAILED ❌"}`,
    );
    console.log(`[${testId}] Total: ${totalElapsed}`);
    console.log(`[${testId}] ═══════════════════════════════`);

    return Response.json({
      ok: allPassed,
      testId,
      totalElapsed,
      mode: "fast (no Gemini)",
      summary: {
        passed: completedSteps.filter((l) => l.status === "pass").length,
        failed: completedSteps.filter((l) => l.status === "fail").length,
        total: completedSteps.length,
      },
      log,
    });
  } catch (err) {
    console.error(`[${testId}] 💥 Unexpected error:`, err);
    push("unexpected_error", "fail", `${err.message || String(err)}`);

    if (createdStoryId) {
      try {
        await sql`DELETE FROM story_scenes WHERE story_id = ${createdStoryId}`;
        await sql`DELETE FROM stories WHERE id = ${createdStoryId}`;
        push("crash_cleanup", "pass", `Cleaned up story #${createdStoryId}`);
      } catch {
        push(
          "crash_cleanup",
          "fail",
          `Could not clean up story #${createdStoryId}`,
        );
      }
    }

    return Response.json(
      { ok: false, testId, totalElapsed: elapsed(t0), log },
      { status: 500 },
    );
  }
}
