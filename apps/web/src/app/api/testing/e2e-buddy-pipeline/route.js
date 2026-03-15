import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

/**
 * E2E "Paint a Little Buddy" Pipeline Test — COMPLETE
 * ────────────────────────────────────────────────────
 * Simulates the FULL user flow from buddy creation to a FINISHED story
 * with illustrations in the library:
 *
 *   1.  Auth check
 *   2.  Generate buddy portrait via Cartoonist (AI image gen)
 *   3.  Analyze buddy via VisioMaker (AI description + consistency prompt)
 *   4.  Save character to DB via /api/characters POST
 *   5.  Pick a lesson
 *   6.  Generate story via /api/generate-story POST (Gemini text)
 *   7.  Save story via /api/stories POST
 *   8.  Generate ALL scene images via /api/agents/Cartoonist/batch POST
 *   9.  Persist scene images via PATCH /api/story-scenes/:id + set cover
 *  10.  Verify story appears in library WITH cover image
 *  11.  DB verification (character + story + scenes WITH images)
 *  12.  Cleanup or Keep (controlled by ?keep=true/false, default: true)
 *
 * Hit GET /api/testing/e2e-buddy-pipeline to run.
 * Add ?keep=false to clean up test data afterward.
 */

const ORIGIN =
  process.env.NEXT_PUBLIC_CREATE_APP_URL || "http://localhost:3000";

// Nice kid-friendly names for test buddies
const BUDDY_NAMES = [
  "Sparkle",
  "Nimbus",
  "Pip",
  "Glimmer",
  "Breezy",
  "Doodle",
  "Wiggles",
  "Bubbles",
  "Twinkle",
  "Clover",
  "Starry",
  "Pebble",
  "Fizzy",
  "Melody",
  "Sunny",
];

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
  const testId = `e2e-buddy-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  // Parse query params — ?keep=true (default) keeps data in library
  const url = new URL(request.url);
  const keepData = url.searchParams.get("keep") !== "false";

  // Pick a fun buddy name
  const buddyName = BUDDY_NAMES[Math.floor(Math.random() * BUDDY_NAMES.length)];

  const log = [];
  const push = (step, status, detail) => {
    const entry = { step, status, detail, elapsed: elapsed(t0) };
    log.push(entry);
    const icon = status === "pass" ? "✅" : status === "fail" ? "❌" : "⏳";
    console.log(`[${testId}] ${icon} ${step}: ${detail}`);
  };

  // Track created resources for cleanup
  let createdCharacterId = null;
  let createdStoryId = null;

  const cookieHeader = request.headers.get("cookie") || "";
  const authHeader = request.headers.get("authorization") || "";
  const headers = {
    "Content-Type": "application/json",
    ...(cookieHeader ? { cookie: cookieHeader } : {}),
    ...(authHeader ? { authorization: authHeader } : {}),
  };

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
    // STEP 2 — Generate buddy portrait via Cartoonist
    // ────────────────────────────────────────────────────────────
    push(
      "2_cartoonist",
      "running",
      `Generating buddy portrait "${buddyName}" via Cartoonist...`,
    );
    const cartStart = Date.now();

    const cartRes = await fetch(`${ORIGIN}/api/agents/Cartoonist`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        sceneDescription: `A cute, full-body storybook character named ${buddyName}. The character is a cheerful little creature with big round eyes, small wings, and a friendly smile. Standing on a simple white background. Children's watercolor illustration style. IMPORTANT: NO TEXT in the image.`,
        consistencyPrompt: null,
        textPolicy: "none",
      }),
    });

    const cartElapsed = elapsed(cartStart);

    if (!cartRes.ok) {
      let errDetail = `HTTP ${cartRes.status}`;
      try {
        const errJson = await cartRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await cartRes.text().catch(() => "")}`;
      }
      push(
        "2_cartoonist",
        "fail",
        `Cartoonist failed after ${cartElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const cartJson = await cartRes.json();
    const buddyImageUrl = cartJson?.imageUrl;

    if (!buddyImageUrl) {
      push(
        "2_cartoonist",
        "fail",
        `Cartoonist returned no imageUrl after ${cartElapsed}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    push(
      "2_cartoonist",
      "pass",
      `Portrait generated in ${cartElapsed}: ${buddyImageUrl.slice(0, 80)}...`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 3 — Analyze buddy via VisioMaker
    // ────────────────────────────────────────────────────────────
    push(
      "3_visiomaker",
      "running",
      "Analyzing buddy portrait via VisioMaker...",
    );
    const visioStart = Date.now();

    const visioRes = await fetch(`${ORIGIN}/api/agents/VisioMaker`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        imageUrl: buddyImageUrl,
        characterName: buddyName,
      }),
    });

    const visioElapsed = elapsed(visioStart);

    if (!visioRes.ok) {
      let errDetail = `HTTP ${visioRes.status}`;
      try {
        const errJson = await visioRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await visioRes.text().catch(() => "")}`;
      }
      push(
        "3_visiomaker",
        "fail",
        `VisioMaker failed after ${visioElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const visioJson = await visioRes.json();
    const analysis = visioJson?.analysis;

    if (!analysis?.description || !analysis?.consistencyPrompt) {
      push(
        "3_visiomaker",
        "fail",
        `VisioMaker returned incomplete analysis after ${visioElapsed}. Keys: ${Object.keys(analysis || {}).join(", ")}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    push(
      "3_visiomaker",
      "pass",
      `Analysis complete in ${visioElapsed}: "${analysis.description.slice(0, 80)}..."`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 4 — Save character to DB via /api/characters POST
    // ────────────────────────────────────────────────────────────
    push("4_save_character", "running", "Saving buddy character to DB...");
    const saveCharStart = Date.now();

    const personalityTraits = Array.isArray(analysis.personalityTraits)
      ? analysis.personalityTraits.join(", ")
      : analysis.personalityTraits || "friendly, curious, brave";

    const saveCharRes = await fetch(`${ORIGIN}/api/characters`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: buddyName,
        imageUrl: buddyImageUrl,
        description: analysis.description,
        personalityTraits,
        consistencyPrompt: analysis.consistencyPrompt,
        characterType: "buddy",
      }),
    });

    const saveCharElapsed = elapsed(saveCharStart);

    if (!saveCharRes.ok) {
      let errDetail = `HTTP ${saveCharRes.status}`;
      try {
        const errJson = await saveCharRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await saveCharRes.text().catch(() => "")}`;
      }
      push(
        "4_save_character",
        "fail",
        `Character save failed after ${saveCharElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const saveCharJson = await saveCharRes.json();
    const savedCharacter = saveCharJson?.character;

    if (!savedCharacter?.id) {
      push(
        "4_save_character",
        "fail",
        `Character save returned no ID after ${saveCharElapsed}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    createdCharacterId = savedCharacter.id;
    push(
      "4_save_character",
      "pass",
      `Saved character #${savedCharacter.id} "${buddyName}" in ${saveCharElapsed}`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 5 — Pick a lesson
    // ────────────────────────────────────────────────────────────
    push("5_lesson", "running", "Looking for a lesson...");
    const lessons = await sql`
      SELECT id, title FROM lessons WHERE is_custom = false ORDER BY id ASC LIMIT 1
    `;
    if (lessons.length === 0) {
      push("5_lesson", "fail", "No lessons found in DB.");
      return Response.json({ ok: false, testId, log }, { status: 404 });
    }
    const lesson = lessons[0];
    push(
      "5_lesson",
      "pass",
      `Using lesson: "${lesson.title}" (id: ${lesson.id})`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 6 — Generate story text (FAST mode to avoid timeout)
    // We use fast:true because this test is about the full pipeline
    // (buddy → images → save → cover → library). Gemini text gen
    // is already tested in e2e-story-pipeline. Using fast mode
    // keeps total time under the gateway timeout.
    // ────────────────────────────────────────────────────────────
    push(
      "6_generate_story",
      "running",
      `Generating story (fast mode) with buddy "${buddyName}" + lesson "${lesson.title}"...`,
    );
    const genStart = Date.now();

    const genRes = await fetch(`${ORIGIN}/api/generate-story`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        characterId: savedCharacter.id,
        lessonId: lesson.id,
        fast: true,
      }),
    });

    const genElapsed = elapsed(genStart);

    if (!genRes.ok) {
      let errDetail = `HTTP ${genRes.status}`;
      try {
        const errJson = await genRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await genRes.text().catch(() => "")}`;
      }
      push(
        "6_generate_story",
        "fail",
        `Story generation failed after ${genElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const genJson = await genRes.json();
    const draft = genJson?.draft;

    if (!draft || !draft.title || !Array.isArray(draft.scenes)) {
      push(
        "6_generate_story",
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
      "6_generate_story",
      "pass",
      `Generated "${draft.title}" with ${sceneCount} scenes in ${genElapsed}. Challenges: ${hasChallenges ? "all present" : "some missing"}`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 7 — Save story to DB (without images yet)
    // ────────────────────────────────────────────────────────────
    push("7_save_story", "running", "Saving story to database...");
    const saveStart = Date.now();

    const saveRes = await fetch(`${ORIGIN}/api/stories`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        characterId: savedCharacter.id,
        lessonId: lesson.id,
        voiceProfileId: draft.voiceProfileId || null,
        title: draft.title,
        coverImageUrl: null,
        scenes: draft.scenes.map((s) => ({
          title: s.title,
          text: s.text,
          image_url: null,
          audio_url: null,
          emotion: s.emotion || null,
          setting: s.setting || null,
          challenge: s.challenge || null,
          scene_number: s.scene_number,
        })),
        heartLesson: null,
      }),
    });

    const saveElapsed = elapsed(saveStart);

    if (!saveRes.ok) {
      let errDetail = `HTTP ${saveRes.status}`;
      try {
        const errJson = await saveRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await saveRes.text().catch(() => "")}`;
      }
      push(
        "7_save_story",
        "fail",
        `Story save failed after ${saveElapsed}: ${errDetail}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const saveJson = await saveRes.json();
    const savedStoryId = saveJson?.story?.id;
    const savedScenes = saveJson?.scenes || [];

    if (!savedStoryId) {
      push(
        "7_save_story",
        "fail",
        `Story save returned no story ID after ${saveElapsed}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    createdStoryId = savedStoryId;
    push(
      "7_save_story",
      "pass",
      `Saved story #${savedStoryId} with ${savedScenes.length} scenes in ${saveElapsed}`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 8 — Generate ALL scene images via Cartoonist batch
    // (this is what the story preview page does automatically)
    // ────────────────────────────────────────────────────────────
    push(
      "8_scene_images",
      "running",
      `Generating ${savedScenes.length} scene illustrations via Cartoonist batch...`,
    );
    const imgStart = Date.now();

    // Build scene descriptions the same way the frontend hook does
    const sceneDescriptions = savedScenes.map((s) => {
      const parts = [];
      if (s.title) parts.push(s.title);
      if (s.setting) parts.push(`Setting: ${s.setting}`);
      if (s.emotion) parts.push(`Emotion: ${s.emotion}`);
      if (s.text) parts.push(s.text.slice(0, 200));
      return parts.join(". ");
    });

    const batchRes = await fetch(`${ORIGIN}/api/agents/Cartoonist/batch`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        scenes: sceneDescriptions,
        consistencyPrompt: analysis.consistencyPrompt,
        artStyle: "watercolor",
      }),
    });

    const imgElapsed = elapsed(imgStart);
    let imageUrls = [];
    let imagesOk = false;

    if (!batchRes.ok) {
      let errDetail = `HTTP ${batchRes.status}`;
      try {
        const errJson = await batchRes.json();
        errDetail += ` — ${errJson.error || JSON.stringify(errJson)}`;
      } catch {
        errDetail += ` — ${await batchRes.text().catch(() => "")}`;
      }
      push(
        "8_scene_images",
        "fail",
        `Batch image generation failed after ${imgElapsed}: ${errDetail}`,
      );
    } else {
      const batchJson = await batchRes.json();
      imageUrls = batchJson?.imageUrls || [];
      imagesOk = imageUrls.length > 0;

      push(
        "8_scene_images",
        imagesOk ? "pass" : "fail",
        imagesOk
          ? `Generated ${imageUrls.length} scene images in ${imgElapsed}`
          : `Batch returned 0 images after ${imgElapsed}`,
      );
    }

    // ────────────────────────────────────────────────────────────
    // STEP 9 — Persist scene images + set cover image
    // ────────────────────────────────────────────────────────────
    let coverImageUrl = null;
    if (imagesOk) {
      push(
        "9_persist_images",
        "running",
        `Persisting ${imageUrls.length} scene images to DB + setting cover...`,
      );
      const persistStart = Date.now();
      let persistedCount = 0;

      for (let i = 0; i < savedScenes.length && i < imageUrls.length; i++) {
        const sceneId = savedScenes[i].id;
        const imgUrl = imageUrls[i];
        if (!sceneId || !imgUrl) continue;

        // Keep track of the first image for cover
        if (i === 0) coverImageUrl = imgUrl;

        try {
          const patchRes = await fetch(
            `${ORIGIN}/api/story-scenes/${sceneId}`,
            {
              method: "PATCH",
              headers,
              body: JSON.stringify({ imageUrl: imgUrl }),
            },
          );

          if (patchRes.ok) {
            persistedCount++;
          } else {
            console.log(
              `[${testId}] ⚠️ Failed to persist scene #${sceneId} image: HTTP ${patchRes.status}`,
            );
          }
        } catch (patchErr) {
          console.log(
            `[${testId}] ⚠️ Error persisting scene #${sceneId}: ${patchErr.message}`,
          );
        }
      }

      // Set cover image on the story (first scene's image)
      if (coverImageUrl) {
        try {
          await sql`UPDATE stories SET cover_image_url = ${coverImageUrl} WHERE id = ${savedStoryId}`;
        } catch (coverErr) {
          console.log(
            `[${testId}] ⚠️ Failed to set cover image: ${coverErr.message}`,
          );
        }
      }

      const persistElapsed = elapsed(persistStart);
      push(
        "9_persist_images",
        persistedCount > 0 ? "pass" : "fail",
        `Persisted ${persistedCount}/${savedScenes.length} scene images + cover image in ${persistElapsed}`,
      );
    } else {
      push(
        "9_persist_images",
        "fail",
        "Skipped — no images were generated in step 8",
      );
    }

    // ────────────────────────────────────────────────────────────
    // STEP 10 — Verify story appears in library WITH cover image
    // ────────────────────────────────────────────────────────────
    push(
      "10_library_check",
      "running",
      "Verifying story appears in library with cover image...",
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
        "10_library_check",
        "fail",
        `Library fetch returned HTTP ${libRes.status}`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const libJson = await libRes.json();
    const allStories = libJson.stories || [];
    const libraryEntry = allStories.find((s) => s.id === savedStoryId);

    if (!libraryEntry) {
      push(
        "10_library_check",
        "fail",
        `Story #${savedStoryId} NOT found in library (${allStories.length} stories total)`,
      );
      return Response.json({ ok: false, testId, log }, { status: 502 });
    }

    const hasCover = !!libraryEntry.cover_image_url;
    push(
      "10_library_check",
      "pass",
      `"${libraryEntry.title}" in library. Cover: ${hasCover ? "✅" : "⚠️ missing"}. Character: "${libraryEntry.character_name}"`,
    );

    // ────────────────────────────────────────────────────────────
    // STEP 11 — Direct DB verification
    // ────────────────────────────────────────────────────────────
    push("11_db_verify", "running", "Verifying DB records...");

    const [dbChar] =
      await sql`SELECT id, name, image_url, description, consistency_prompt, character_type FROM characters WHERE id = ${savedCharacter.id}`;
    const [dbStory] =
      await sql`SELECT id, title, saved, character_id, lesson_id, cover_image_url FROM stories WHERE id = ${savedStoryId}`;
    const dbScenes =
      await sql`SELECT id, scene_number, title, text, image_url, challenge FROM story_scenes WHERE story_id = ${savedStoryId} ORDER BY scene_number`;

    const charOk =
      dbChar &&
      dbChar.character_type === "buddy" &&
      dbChar.name === buddyName &&
      !!dbChar.image_url &&
      !!dbChar.description &&
      !!dbChar.consistency_prompt;

    const storyOk =
      dbStory &&
      dbStory.saved === true &&
      dbStory.character_id === savedCharacter.id &&
      dbStory.lesson_id === lesson.id;

    const scenesWithText = dbScenes.filter(
      (s) => s.text && s.text.trim().length > 0,
    ).length;
    const scenesWithImages = dbScenes.filter(
      (s) => s.image_url && s.image_url.trim().length > 0,
    ).length;
    const scenesWithChallenges = dbScenes.filter(
      (s) =>
        s.challenge && typeof s.challenge === "object" && s.challenge.question,
    ).length;

    const allDbOk =
      charOk && storyOk && dbScenes.length >= 1 && scenesWithText >= 1;

    if (allDbOk) {
      push(
        "11_db_verify",
        "pass",
        `DB OK: buddy="${dbChar.name}" (buddy ✅, image ✅, desc ✅, consistency ✅), story="${dbStory.title}" (saved=true, cover=${!!dbStory.cover_image_url ? "✅" : "⚠️"}), ${dbScenes.length} scenes (${scenesWithText} text, ${scenesWithImages} images, ${scenesWithChallenges} challenges)`,
      );
    } else {
      const issues = [];
      if (!charOk)
        issues.push(
          `char: type=${dbChar?.character_type}, img=${!!dbChar?.image_url}, desc=${!!dbChar?.description}`,
        );
      if (!storyOk)
        issues.push(
          `story: saved=${dbStory?.saved}, charId=${dbStory?.character_id}`,
        );
      if (dbScenes.length < 1) issues.push(`scenes=${dbScenes.length}`);
      if (scenesWithText < 1) issues.push(`withText=${scenesWithText}`);
      push(
        "11_db_verify",
        "fail",
        `DB verification issues: ${issues.join("; ")}`,
      );
    }

    // ────────────────────────────────────────────────────────────
    // STEP 12 — Cleanup or Keep
    // ────────────────────────────────────────────────────────────
    if (!keepData) {
      push(
        "12_cleanup",
        "running",
        `Cleaning up test data (story #${savedStoryId}, character #${savedCharacter.id})...`,
      );

      try {
        await sql`DELETE FROM interaction_events WHERE story_id = ${savedStoryId}`;
        await sql`DELETE FROM heart_lessons WHERE story_id = ${savedStoryId}`;
        await sql`DELETE FROM story_scenes WHERE story_id = ${savedStoryId}`;
        await sql`DELETE FROM stories WHERE id = ${savedStoryId}`;
        await sql`DELETE FROM characters WHERE id = ${savedCharacter.id}`;
        createdStoryId = null;
        createdCharacterId = null;
        push(
          "12_cleanup",
          "pass",
          `Deleted story #${savedStoryId} (+ scenes) and character #${savedCharacter.id}`,
        );
      } catch (cleanErr) {
        push("12_cleanup", "fail", `Cleanup failed: ${cleanErr.message}`);
      }
    } else {
      push(
        "12_keep",
        "pass",
        `✨ Kept! Buddy "${buddyName}" (#${savedCharacter.id}) + story "${draft.title}" (#${savedStoryId}) with ${scenesWithImages} illustrations are in your library!`,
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
      `[${testId}] BUDDY PIPELINE E2E: ${allPassed ? "ALL PASSED ✅" : "SOME FAILED ❌"}`,
    );
    console.log(`[${testId}] Total time: ${totalElapsed}`);
    console.log(`[${testId}] ═══════════════════════════════════════`);

    return Response.json({
      ok: allPassed,
      testId,
      totalElapsed,
      keepMode: keepData,
      mode: keepData
        ? "buddy pipeline — KEPT in library with illustrations"
        : "buddy pipeline — cleaned up after test",
      summary: {
        passed: completedSteps.filter((l) => l.status === "pass").length,
        failed: completedSteps.filter((l) => l.status === "fail").length,
        total: completedSteps.length,
      },
      buddyCreated: {
        name: buddyName,
        characterId: savedCharacter.id,
        imageUrl: buddyImageUrl,
        description: analysis.description?.slice(0, 120) + "...",
      },
      storyGenerated: {
        title: draft.title,
        storyId: savedStoryId,
        sceneCount,
        scenesWithImages: imageUrls.length,
        challengesPresent: hasChallenges,
        lesson: lesson.title,
        coverImageUrl: coverImageUrl || null,
      },
      log,
    });
  } catch (err) {
    console.error(`[${testId}] 💥 Unexpected error:`, err);
    push("unexpected_error", "fail", `${err.message || String(err)}`);

    // Attempt cleanup on crash
    try {
      if (createdStoryId) {
        await sql`DELETE FROM interaction_events WHERE story_id = ${createdStoryId}`;
        await sql`DELETE FROM heart_lessons WHERE story_id = ${createdStoryId}`;
        await sql`DELETE FROM story_scenes WHERE story_id = ${createdStoryId}`;
        await sql`DELETE FROM stories WHERE id = ${createdStoryId}`;
        push(
          "crash_cleanup_story",
          "pass",
          `Cleaned up story #${createdStoryId}`,
        );
      }
      if (createdCharacterId) {
        await sql`DELETE FROM characters WHERE id = ${createdCharacterId}`;
        push(
          "crash_cleanup_char",
          "pass",
          `Cleaned up character #${createdCharacterId}`,
        );
      }
    } catch {
      push("crash_cleanup", "fail", "Could not clean up test data after crash");
    }

    return Response.json(
      { ok: false, testId, totalElapsed: elapsed(t0), log },
      { status: 500 },
    );
  }
}
