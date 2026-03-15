import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * E2E Story Pipeline Integration Test
 * ─────────────────────────────────────
 * Tests the FULL story creation pipeline end-to-end:
 *
 *   1. Auth check ─ ensures user session exists
 *   2. Character lookup ─ picks an existing buddy character
 *   3. Lesson lookup ─ picks an existing lesson
 *   4. Story generation ─ calls /api/generate-story (Gemini text)
 *   5. Story save ─ calls /api/stories (POST) to persist to DB
 *   6. Library verification ─ calls /api/stories (GET) & confirms it appears
 *   7. Cleanup ─ deletes the test story from DB
 *
 * Hit GET /api/testing/e2e-story-pipeline to run.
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

export async function GET(request) {
  const t0 = Date.now();
  const testId = `e2e-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  const log = [];
  const push = (step, status, detail) => {
    const entry = { step, status, detail, elapsed: elapsed(t0) };
    log.push(entry);
    const icon = status === "pass" ? "✅" : status === "fail" ? "❌" : "⏳";
    console.log(`[${testId}] ${icon} ${step}: ${detail}`);
  };

  let createdStoryId = null; // for cleanup

  try {
    // ────────────────────────────────────────────────────────────
    // STEP 1 — Auth
    // ────────────────────────────────────────────────────────────
    push("1_auth", "running", "Checking user session...");
    const user = await getAuthenticatedUser();
    if (!user) {
      push(
        "1_auth",
        "fail",
        "No authenticated user session found. Please sign in first.",
      );
      return Response.json({ ok: false, testId, log }, { status: 401 });
    }
    push("1_auth", "pass", `Authenticated as user #${user.id} (${user.email})`);

    // ────────────────────────────────────────────────────────────
    // STEP 2 — Pick a character (buddy) owned by this user
    // ────────────────────────────────────────────────────────────
    push(
      "2_character",
      "running",
      "Looking for an existing buddy character...",
    );
    const characters = await sql`
      SELECT id, name, image_url, description, consistency_prompt, personality_traits
      FROM characters
      WHERE owner_id = ${user.id} AND character_type = 'buddy'
      ORDER BY id DESC
      LIMIT 1
    `;
    if (characters.length === 0) {
      push(
        "2_character",
        "fail",
        "No buddy character found for this user. Create one via 'Paint a Little Buddy' first.",
      );
      return Response.json({ ok: false, testId, log }, { status: 404 });
    }
    const character = characters[0];
    push(
      "2_character",
      "pass",
      `Using character: "${character.name}" (id: ${character.id})`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 3 — Pick a lesson
    // ────────────────────────────────────────────────────────────
    push("3_lesson", "running", "Looking for an existing lesson...");
    const lessons = await sql`
      SELECT id, title, description
      FROM lessons
      WHERE is_custom = false
      ORDER BY id ASC
      LIMIT 1
    `;
    if (lessons.length === 0) {
      push("3_lesson", "fail", "No lessons found in the database.");
      return Response.json({ ok: false, testId, log }, { status: 404 });
    }
    const lesson = lessons[0];
    push(
      "3_lesson",
      "pass",
      `Using lesson: "${lesson.title}" (id: ${lesson.id})`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 4 — Generate story via Gemini (the /api/generate-story route)
    // ────────────────────────────────────────────────────────────
    push(
      "4_generate",
      "running",
      `Calling /api/generate-story with character=${character.id}, lesson=${lesson.id}...`,
    );
    const genStart = Date.now();

    // Forward the user's auth cookie/headers
    const cookieHeader = request.headers.get("cookie") || "";
    const authHeader = request.headers.get("authorization") || "";

    const genRes = await fetch(`${ORIGIN}/api/generate-story`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(authHeader ? { authorization: authHeader } : {}),
      },
      body: JSON.stringify({
        characterId: character.id,
        lessonId: lesson.id,
        fast: false, // use real Gemini, not fast-mode placeholder
      }),
    });

    const genElapsed = `${((Date.now() - genStart) / 1000).toFixed(1)}s`;

    if (!genRes.ok) {
      let errDetail = `HTTP ${genRes.status}`;
      try {
        const errJson = await genRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await genRes.text().catch(() => "")}`;
      }
      push(
        "4_generate",
        "fail",
        `Story generation failed after ${genElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const genJson = await genRes.json();
    const draft = genJson.draft;

    if (!draft || !draft.title || !Array.isArray(draft.scenes)) {
      push(
        "4_generate",
        "fail",
        `Story generation returned unexpected shape after ${genElapsed}. Keys: ${Object.keys(genJson || {}).join(", ")}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const sceneCount = draft.scenes.length;
    const hasChallenges = draft.scenes.every(
      (s) => s.challenge && s.challenge.question,
    );
    push(
      "4_generate",
      "pass",
      `Generated "${draft.title}" with ${sceneCount} scenes in ${genElapsed}. Challenges: ${hasChallenges ? "all present" : "some missing"}`,
    );

    // Log scene details for analysis
    for (let i = 0; i < draft.scenes.length; i++) {
      const s = draft.scenes[i];
      console.log(
        `[${testId}]   Scene ${i + 1}: title="${s.title}", emotion=${s.emotion}, setting="${(s.setting || "").slice(0, 40)}...", text=${(s.text || "").length} chars`,
      );
      if (s.challenge) {
        console.log(
          `[${testId}]     Challenge: "${(s.challenge.question || "").slice(0, 60)}..." | options: ${s.challenge.options?.length || 0} | correct: ${s.challenge.correctIndex}`,
        );
      }
    }

    // ────────────────────────────────────────────────────────────
    // STEP 5 — Save story to the database via /api/stories (POST)
    // ────────────────────────────────────────────────────────────
    push(
      "5_save",
      "running",
      "Saving story to database via /api/stories POST...",
    );
    const saveStart = Date.now();

    const saveBody = {
      characterId: draft.characterId,
      lessonId: draft.lessonId,
      voiceProfileId: draft.voiceProfileId || null,
      title: draft.title,
      coverImageUrl: null, // no cover image for test
      scenes: draft.scenes.map((s) => ({
        title: s.title,
        text: s.text,
        image_url: s.image_url || null,
        audio_url: s.audio_url || null,
        emotion: s.emotion || null,
        setting: s.setting || null,
        challenge: s.challenge || null,
        scene_number: s.scene_number,
      })),
      heartLesson: null,
    };

    const saveRes = await fetch(`${ORIGIN}/api/stories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(authHeader ? { authorization: authHeader } : {}),
      },
      body: JSON.stringify(saveBody),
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
      push(
        "5_save",
        "fail",
        `Story save failed after ${saveElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const saveJson = await saveRes.json();
    const savedStoryId = saveJson?.story?.id;
    const savedScenesCount = saveJson?.scenes?.length || 0;

    if (!savedStoryId) {
      push(
        "5_save",
        "fail",
        `Story save returned no story ID after ${saveElapsed}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    createdStoryId = savedStoryId;
    push(
      "5_save",
      "pass",
      `Saved story #${savedStoryId} with ${savedScenesCount} scenes in ${saveElapsed}`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 6 — Verify story appears in the library (GET /api/stories)
    // ────────────────────────────────────────────────────────────
    push(
      "6_library_check",
      "running",
      "Checking story appears in library via GET /api/stories...",
    );

    const libRes = await fetch(`${ORIGIN}/api/stories`, {
      method: "GET",
      headers: {
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
        ...(authHeader ? { authorization: authHeader } : {}),
      },
    });

    if (!libRes.ok) {
      push(
        "6_library_check",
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
        "6_library_check",
        "fail",
        `Story #${savedStoryId} was saved but NOT found in library (${allStories.length} stories total)`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    push(
      "6_library_check",
      "pass",
      `Story #${savedStoryId} confirmed in library (${allStories.length} stories total)`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 7 — Verify story details from DB directly
    // ────────────────────────────────────────────────────────────
    push(
      "7_db_verify",
      "running",
      "Verifying story and scene data directly in database...",
    );

    const [dbStory] =
      await sql`SELECT id, title, saved, character_id, lesson_id FROM stories WHERE id = ${savedStoryId}`;
    const dbScenes =
      await sql`SELECT id, scene_number, title, text, emotion, setting, challenge FROM story_scenes WHERE story_id = ${savedStoryId} ORDER BY scene_number`;

    if (!dbStory) {
      push(
        "7_db_verify",
        "fail",
        `Story #${savedStoryId} not found directly in database`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const dbScenesWithChallenges = dbScenes.filter(
      (s) =>
        s.challenge && typeof s.challenge === "object" && s.challenge.question,
    );
    const dbScenesWithText = dbScenes.filter(
      (s) => s.text && s.text.trim().length > 0,
    );

    const dbDetails = {
      storyTitle: dbStory.title,
      saved: dbStory.saved,
      characterId: dbStory.character_id,
      lessonId: dbStory.lesson_id,
      totalScenes: dbScenes.length,
      scenesWithText: dbScenesWithText.length,
      scenesWithChallenges: dbScenesWithChallenges.length,
    };

    const allGood =
      dbStory.saved === true &&
      dbScenes.length === 8 &&
      dbScenesWithText.length === 8;

    if (allGood) {
      push(
        "7_db_verify",
        "pass",
        `DB verified: "${dbStory.title}", saved=true, ${dbScenes.length} scenes, ${dbScenesWithChallenges.length}/8 challenges, ${dbScenesWithText.length}/8 have text`,
      );
    } else {
      push(
        "7_db_verify",
        "fail",
        `DB verification issues: saved=${dbStory.saved}, scenes=${dbScenes.length}, withText=${dbScenesWithText.length}. Expected: saved=true, scenes=8, withText=8`,
      );
    }

    // ────────────────────────────────────────────────────────────
    // STEP 8 — Cleanup: delete test story
    // ────────────────────────────────────────────────────────────
    push("8_cleanup", "running", `Cleaning up test story #${savedStoryId}...`);

    try {
      // Delete scenes first (FK constraint)
      await sql`DELETE FROM story_scenes WHERE story_id = ${savedStoryId}`;
      await sql`DELETE FROM stories WHERE id = ${savedStoryId}`;
      createdStoryId = null; // cleaned up
      push(
        "8_cleanup",
        "pass",
        `Test story #${savedStoryId} and its scenes deleted`,
      );
    } catch (cleanErr) {
      push(
        "8_cleanup",
        "fail",
        `Cleanup failed: ${cleanErr.message}. Story #${savedStoryId} may still exist in DB.`,
      );
    }

    // ────────────────────────────────────────────────────────────
    // FINAL RESULT
    // ────────────────────────────────────────────────────────────
    const completedSteps = log.filter((l) => l.status !== "running");
    const allPassed = completedSteps.every((l) => l.status === "pass");
    const totalElapsed = elapsed(t0);

    console.log(`[${testId}] ═══════════════════════════════════════`);
    console.log(
      `[${testId}] E2E PIPELINE TEST: ${allPassed ? "ALL PASSED ✅" : "SOME FAILED ❌"}`,
    );
    console.log(`[${testId}] Total time: ${totalElapsed}`);
    console.log(`[${testId}] ═══════════════════════════════════════`);

    return Response.json({
      ok: allPassed,
      testId,
      totalElapsed,
      summary: {
        passed: completedSteps.filter((l) => l.status === "pass").length,
        failed: completedSteps.filter((l) => l.status === "fail").length,
        total: completedSteps.length,
      },
      storyGenerated: {
        title: draft.title,
        sceneCount: sceneCount,
        challengesPresent: hasChallenges,
        character: character.name,
        lesson: lesson.title,
      },
      log,
    });
  } catch (err) {
    console.error(`[${testId}] 💥 Unexpected error in E2E test:`, err);
    push("unexpected_error", "fail", `${err.message || String(err)}`);

    // Attempt cleanup on crash
    if (createdStoryId) {
      try {
        await sql`DELETE FROM story_scenes WHERE story_id = ${createdStoryId}`;
        await sql`DELETE FROM stories WHERE id = ${createdStoryId}`;
        push(
          "crash_cleanup",
          "pass",
          `Cleaned up story #${createdStoryId} after crash`,
        );
      } catch {
        push(
          "crash_cleanup",
          "fail",
          `Could not clean up story #${createdStoryId}`,
        );
      }
    }

    return Response.json(
      {
        ok: false,
        testId,
        totalElapsed: elapsed(t0),
        log,
      },
      { status: 500 },
    );
  }
}
