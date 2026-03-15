import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { upload } from "@/app/api/utils/upload";
import { callGeminiTTS } from "@/app/api/utils/geminiTTS";
import { getGeminiNarrators } from "@/app/api/utils/geminiVoices";
import {
  getUserLanguage,
  buildDialogueLanguageInstruction,
} from "@/app/api/utils/getUserLanguage";

function calculateAgeFromBirthday(personalityTraits) {
  try {
    const traits =
      typeof personalityTraits === "string" ? personalityTraits : "";
    const birthdayMatch = traits.match(/^Birthday:\s*(.*)$/im);
    if (!birthdayMatch) return null;

    const birthdayStr = (birthdayMatch[1] || "").trim();
    if (!birthdayStr) return null;

    const birthDate = new Date(birthdayStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age >= 0 && age <= 18 ? age : null;
  } catch {
    return null;
  }
}

function extractJsonFromModelText(text) {
  const fence = String.fromCharCode(96).repeat(3);
  const fenceJson = fence + "json";

  let cleaned = String(text || "").trim();

  if (cleaned.includes(fenceJson)) {
    cleaned = cleaned.split(fenceJson)[1].split(fence)[0].trim();
  } else if (cleaned.includes(fence)) {
    cleaned = cleaned.split(fence)[1].split(fence)[0].trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

function sanitizeJsonLikeString(text) {
  let out = String(text || "");
  out = out.replace(/[\u201C\u201D]/g, '"');
  out = out.replace(/,\s*([}\]])/g, "$1");
  return out;
}

const narrationsSchema = {
  type: "object",
  properties: {
    narrations: {
      type: "array",
      minItems: 1,
      items: { type: "string" },
    },
  },
  required: ["narrations"],
};

const dialogueSchema = {
  type: "object",
  properties: {
    scenes: {
      type: "array",
      minItems: 8,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          segments: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: {
              type: "object",
              properties: {
                speaker: { type: "string" },
                text: { type: "string" },
              },
              required: ["speaker", "text"],
            },
          },
        },
        required: ["segments"],
      },
    },
  },
  required: ["scenes"],
};

function normalizeSpeakerName(name) {
  const raw = String(name || "").trim();
  if (!raw) return "Narrator";

  // Prevent weird prefixes like "Speaker:" or numbering
  const cleaned = raw
    .replace(/^speaker\s*[:\-]\s*/i, "")
    .replace(/^scene\s*\d+\s*[:\-]\s*/i, "")
    .replace(/^[\d\-_.:]+\s*/, "")
    .trim();

  return cleaned || "Narrator";
}

function normalizeSegmentText(text) {
  const t = String(text || "").trim();
  if (!t) return null;

  // Avoid labels
  if (/^(emotion|setting)\s*:/i.test(t)) return null;

  return t;
}

function hashStringToInt(str) {
  // small deterministic hash (not crypto)
  let h = 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

async function callGeminiForDialogue({
  scenes,
  characterName,
  characterPersonalityTraits,
  requestId,
  lang,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY");
  }

  const cleanedScenes = Array.isArray(scenes)
    ? scenes.map((s) => String(s?.text || "").trim()).filter((t) => !!t)
    : [];

  if (cleanedScenes.length !== 8) {
    throw new Error("Expected exactly 8 scenes.");
  }

  const numbered = cleanedScenes
    .map((t, idx) => `Scene ${idx + 1}:\n${t}`)
    .join("\n\n");

  // Calculate age from birthday
  const kidAge = calculateAgeFromBirthday(characterPersonalityTraits);
  const ageText = kidAge ? `age ${kidAge}` : "ages 3-8";

  const languageInstruction = buildDialogueLanguageInstruction(lang);

  const prompt = `You are creating a children's audiobook script for ${ageText}.

For EACH scene, return a short "dialogue script" broken into segments.

Rules:
- Output MUST be JSON only.
- Exactly 8 scenes.
- CRITICAL: The scenes array MUST be in the SAME order as the input scenes.
  - scenes[0] is Scene 1, scenes[1] is Scene 2, ... scenes[7] is Scene 8.
  - Do NOT reorder scenes.
- Each scene has "segments": an array.
- Each segment has:
  - speaker: a name like "Narrator", "${characterName || "Main Character"}", "Mom", "Dad", "Friend", etc.
  - text: 1-2 short sentences (simple language for ${ageText}).
- Keep the meaning the same as the scene.
- Keep it short: Prefer 2-4 segments per scene. Never more than 4.
- Always include a Narrator segment in every scene (at least one).
- If a character speaks, make that a segment with that character as speaker.
- Do NOT include labels like "Emotion:" or "Setting:".

Main character name: ${characterName || "Main Character"}

Scenes:\n\n${numbered}${languageInstruction}`;

  const model = "gemini-3-flash-preview";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const controller = new AbortController();
  const timeoutMs = 120000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: dialogueSchema,
          temperature: 0.35,
          topK: 40,
          topP: 0.95,
        },
      }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") {
      throw new Error(
        `Dialogue writing took too long (>${timeoutMs / 1000}s). (requestId: ${requestId})`,
      );
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error("Gemini dialogue error", {
      requestId,
      status: response.status,
      statusText: response.statusText,
      body: errorText,
    });
    throw new Error(
      `Dialogue generation failed (${response.status}). (requestId: ${requestId})`,
    );
  }

  const result = await response.json();

  let outText = "";
  const parts = result?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (typeof part?.text === "string") {
      outText += part.text;
    }
  }

  if (!outText.trim()) {
    throw new Error(`Dialogue returned no text. (requestId: ${requestId})`);
  }

  try {
    const extracted = extractJsonFromModelText(outText);
    const cleaned = sanitizeJsonLikeString(extracted);
    const parsed = JSON.parse(cleaned);

    const scenesOut = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
    if (scenesOut.length !== 8) {
      throw new Error("Expected exactly 8 scenes in dialogue output.");
    }

    const normalized = scenesOut.map((sceneObj, idx) => {
      const segmentsRaw = Array.isArray(sceneObj?.segments)
        ? sceneObj.segments
        : [];
      const segments = segmentsRaw
        .map((seg) => ({
          speaker: normalizeSpeakerName(seg?.speaker),
          text: normalizeSegmentText(seg?.text),
        }))
        .filter((seg) => !!seg.text);

      const hasNarrator = segments.some(
        (s) => String(s.speaker || "").toLowerCase() === "narrator",
      );

      // Ensure at least one narrator line
      if (!hasNarrator && segments.length > 0) {
        segments.unshift({ speaker: "Narrator", text: segments[0].text });
      }

      // Hard limit for safety
      return { segments: segments.slice(0, 4) };
    });

    return normalized;
  } catch (e) {
    console.error("Failed to parse dialogue JSON", {
      requestId,
      sample: String(outText || "").slice(0, 400),
    });
    throw new Error(
      `Dialogue returned invalid JSON. (requestId: ${requestId})`,
    );
  }
}

async function callTTS({ text, voiceName, language, requestId }) {
  return callGeminiTTS({
    text,
    voiceName: voiceName || "Kore",
    language,
    requestId,
  });
}

function chooseVoicesForSpeakers({ speakers, voiceNames, narratorVoiceName }) {
  const pool = Array.isArray(voiceNames) ? voiceNames.filter(Boolean) : [];
  if (pool.length === 0) {
    return {};
  }

  const chosenNarrator = narratorVoiceName || pool[0];
  const remaining = pool.filter((v) => v !== chosenNarrator);

  const mapping = {};
  for (const speaker of speakers) {
    const name = normalizeSpeakerName(speaker);
    const isNarrator = name.toLowerCase() === "narrator";
    if (isNarrator) {
      mapping[name] = chosenNarrator;
      continue;
    }

    if (remaining.length === 0) {
      mapping[name] = chosenNarrator;
      continue;
    }

    const idx = hashStringToInt(name) % remaining.length;
    mapping[name] = remaining[idx];
  }

  mapping["Narrator"] = chosenNarrator;
  return mapping;
}

// Helper for concurrency
async function mapConcurrency(items, fn, concurrency = 5) {
  const results = new Array(items.length);
  const queue = items.map((item, index) => ({ item, index }));

  const worker = async () => {
    while (queue.length > 0) {
      const { item, index } = queue.shift();
      try {
        const result = await fn(item);
        results[index] = result;
      } catch (e) {
        console.error(`Task failed for index ${index}`, e);
        throw e;
      }
    }
  };

  const workers = Array(Math.min(concurrency, items.length))
    .fill(null)
    .map(() => worker());

  await Promise.all(workers);
  return results;
}

export async function POST(request) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    const session = await auth();
    if (!session?.user?.email) {
      console.warn(`[${requestId}] ❌ Unauthorized: No session email`);
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id, preferences
      FROM auth_users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Read user's preferred language
    const langCode = user?.preferences?.storyLanguage || "en";
    const lang = { code: langCode, name: langCode };
    // Use the full language helper for name resolution
    const fullLang = await getUserLanguage();

    const body = await request.json().catch(() => ({}));
    const task = body?.task || "full_process"; // 'generate_script', 'generate_audio', or 'full_process' (legacy fallback)

    console.log(
      `[${requestId}] 🚀 Handling narration task: ${task}, language: ${fullLang.code}`,
    );

    // --- TASK: GENERATE SCRIPT ---
    if (task === "generate_script") {
      const scenes = Array.isArray(body?.scenes) ? body.scenes : [];
      const characterName = body?.characterName
        ? String(body.characterName)
        : null;
      const characterPersonalityTraits = body?.characterPersonalityTraits || "";
      const voiceMode = String(body?.voiceMode || "default");
      const narratorVoiceProfileIdRaw = body?.voiceProfileId;
      const narratorVoiceProfileId = narratorVoiceProfileIdRaw
        ? Number(narratorVoiceProfileIdRaw)
        : null;

      if (!Array.isArray(scenes) || scenes.length !== 8) {
        return Response.json(
          { error: "Expected exactly 8 scenes for script generation" },
          { status: 400 },
        );
      }

      // 1. Generate Dialogue
      const dialogueByScene = await callGeminiForDialogue({
        scenes,
        characterName,
        characterPersonalityTraits,
        requestId,
        lang: fullLang,
      });

      // 2. Determine Voices
      let voicePool = [];
      let narratorVoiceName = null;

      if (voiceMode === "loved") {
        const voices = await sql`
                SELECT id, voice_id FROM voice_profiles
                WHERE owner_id = ${user.id} AND voice_id IS NOT NULL
                ORDER BY id ASC
            `;
        voicePool = voices.map((v) => v.voice_id).filter(Boolean);

        if (narratorVoiceProfileId) {
          const match = voices.find((v) => v.id === narratorVoiceProfileId);
          narratorVoiceName = match?.voice_id || null;
        }

        if (voicePool.length === 0) {
          const geminiNarrators = getGeminiNarrators();
          voicePool = geminiNarrators.map((n) => n.voiceId);
          narratorVoiceName = voicePool[0] || "Kore";
        }
      } else {
        const geminiNarrators = getGeminiNarrators();
        voicePool = geminiNarrators.map((n) => n.voiceId);

        const preferredNarrator = user?.preferences?.defaultNarratorVoiceId
          ? String(user.preferences.defaultNarratorVoiceId)
          : null;

        narratorVoiceName = preferredNarrator || voicePool[0] || "Kore";
      }

      // 3. Assign Voices
      const speakerSet = new Set(["Narrator"]);
      for (const sceneObj of dialogueByScene) {
        for (const seg of sceneObj.segments || []) {
          speakerSet.add(normalizeSpeakerName(seg.speaker));
        }
      }

      const speakerToVoiceId = chooseVoicesForSpeakers({
        speakers: Array.from(speakerSet),
        voiceNames: voicePool,
        narratorVoiceName,
      });

      return Response.json({
        ok: true,
        dialogueByScene,
        speakerToVoiceId,
        requestId,
      });
    }

    // --- TASK: GENERATE AUDIO (Single Scene) ---
    if (task === "generate_audio") {
      const segments = Array.isArray(body?.segments) ? body.segments : [];
      const speakerToVoiceId = body?.speakerToVoiceId || {};

      if (segments.length === 0) {
        return Response.json({ ok: true, audioSegments: [] });
      }

      // Generate audio for this scene's segments
      const tasks = segments
        .map((seg) => {
          const speaker = normalizeSpeakerName(seg.speaker);
          const text = normalizeSegmentText(seg.text);
          const voiceName =
            speakerToVoiceId[speaker] || speakerToVoiceId["Narrator"] || "Kore";
          return { speaker, text, voiceName };
        })
        .filter((t) => !!t.text);

      const results = await mapConcurrency(
        tasks,
        async (task) => {
          const audioUrl = await callTTS({
            text: task.text,
            voiceName: task.voiceName,
            language: fullLang.code,
            requestId,
          });
          return {
            speaker: task.speaker,
            text: task.text,
            audio_url: audioUrl,
          };
        },
        4, // Lower concurrency per request since we are parallelizing requests potentially
      );

      return Response.json({
        ok: true,
        audioSegments: results,
        requestId,
      });
    }

    // --- LEGACY / FULL PROCESS FALLBACK ---
    // (This code remains to support older cached frontend logic if any, or just as a fallback)
    const voiceMode = String(body?.voiceMode || "default");
    const narratorVoiceProfileIdRaw = body?.voiceProfileId;
    const narratorVoiceProfileId =
      narratorVoiceProfileIdRaw === null ||
      narratorVoiceProfileIdRaw === undefined
        ? null
        : Number.parseInt(String(narratorVoiceProfileIdRaw), 10);

    const scenes = Array.isArray(body?.scenes) ? body.scenes : [];
    const characterName = body?.characterName
      ? String(body.characterName)
      : null;
    const characterPersonalityTraits = body?.characterPersonalityTraits || "";

    if (!Array.isArray(scenes) || scenes.length !== 8) {
      console.error(`[${requestId}] ❌ Invalid scene count: ${scenes.length}`);
      return Response.json(
        { error: "Expected exactly 8 scenes for narration" },
        { status: 400 },
      );
    }

    console.log(`[${requestId}] 🤖 Generating dialogue script with Gemini...`);

    // 1) Get dialogue
    let dialogueByScene;
    try {
      dialogueByScene = await callGeminiForDialogue({
        scenes,
        characterName,
        characterPersonalityTraits,
        requestId,
        lang: fullLang,
      });
      console.log(`[${requestId}] ✅ Dialogue generated successfully`);
    } catch (err) {
      console.error(`[${requestId}] ❌ Gemini generation failed:`, err);
      throw err;
    }

    console.log(`[${requestId}] 🎙️ Preparing voice assignments...`);

    // 2) Build voice pool
    let voicePool = [];
    let narratorVoiceName = null;

    if (voiceMode === "loved") {
      console.log(`[${requestId}] Voice Mode: LOVED`);
      const voices = await sql`
        SELECT id, voice_id
        FROM voice_profiles
        WHERE owner_id = ${user.id} AND voice_id IS NOT NULL
        ORDER BY id ASC
      `;

      voicePool = voices.map((v) => v.voice_id).filter(Boolean);

      if (narratorVoiceProfileId) {
        const match = voices.find((v) => v.id === narratorVoiceProfileId);
        narratorVoiceName = match?.voice_id || null;
        console.log(
          `[${requestId}] Selected loved voice ID: ${narratorVoiceName} (Profile ID: ${narratorVoiceProfileId})`,
        );
      } else {
        console.warn(`[${requestId}] ⚠️ Loved mode but no profile ID provided`);
      }

      if (voicePool.length === 0) {
        console.error(`[${requestId}] ❌ No loved voices found for user`);
        return Response.json(
          {
            error:
              "No loved one voice profiles with a voice_id found. Add one in Settings → Voice.",
          },
          { status: 400 },
        );
      }
    } else {
      console.log(`[${requestId}] Voice Mode: DEFAULT`);

      // Determine preferred narrator first
      const preferredNarrator = user?.preferences?.defaultNarratorVoiceId
        ? String(user.preferences.defaultNarratorVoiceId)
        : null;
      console.log(
        `[${requestId}] User preferred narrator: ${preferredNarrator}`,
      );

      const geminiNarrators = getGeminiNarrators();
      voicePool = geminiNarrators.map((n) => n.voiceId);

      // 3. Select narrator logic (Unified)
      narratorVoiceName = preferredNarrator || voicePool[0] || "Kore";

      if (narratorVoiceName && !voicePool.includes(narratorVoiceName)) {
        console.log(
          `[${requestId}] Preferred narrator is likely a custom clone (not in system pool). Using it.`,
        );
      }

      if (voicePool.length === 0 && !narratorVoiceName) {
        voicePool = [null];
        narratorVoiceName = null;
        console.warn(
          `[${requestId}] ⚠️ No voices available at all. Will use fallback.`,
        );
      }

      console.log(
        `[${requestId}] Selected default narrator ID: ${narratorVoiceName}`,
      );
    }

    // Collect all speakers used
    const speakerSet = new Set(["Narrator"]);
    for (const sceneObj of dialogueByScene) {
      for (const seg of sceneObj.segments || []) {
        speakerSet.add(normalizeSpeakerName(seg.speaker));
      }
    }

    const speakerNames = Array.from(speakerSet);
    console.log(`[${requestId}] Speakers found: ${speakerNames.join(", ")}`);

    const speakerToVoiceId = chooseVoicesForSpeakers({
      speakers: speakerNames,
      voiceNames: voicePool,
      narratorVoiceName,
    });

    console.log(
      `[${requestId}] Voices assigned. Generating audio for segments...`,
    );

    // 3) Generate audio per segment in PARALLEL
    // Flatten tasks
    const tasks = [];
    dialogueByScene.forEach((sceneObj, sceneIdx) => {
      (sceneObj.segments || []).forEach((seg) => {
        const speaker = normalizeSpeakerName(seg.speaker);
        const text = normalizeSegmentText(seg.text);
        if (text) {
          const voiceName =
            speakerToVoiceId[speaker] || speakerToVoiceId["Narrator"] || "Kore";
          tasks.push({ sceneIdx, speaker, text, voiceName });
        }
      });
    });

    console.log(
      `[${requestId}] Total audio segments to generate: ${tasks.length}`,
    );

    // Run with concurrency limit (e.g. 8)
    const results = await mapConcurrency(
      tasks,
      async (task) => {
        console.log(
          `[${requestId}] 🔈 Generating segment: "${task.text.slice(0, 20)}..." (Voice: ${task.voiceName})`,
        );
        const audioUrl = await callTTS({
          text: task.text,
          voiceName: task.voiceName,
          requestId,
        });
        return { ...task, audio_url: audioUrl };
      },
      8,
    );

    console.log(`[${requestId}] ✅ Audio generation complete. Reassembling...`);

    // Reassemble structure
    // Since mapConcurrency returns results in the same order as tasks,
    // and tasks were pushed in sequential order of scenes/segments,
    // we can iterate through the results and populate our final structure.

    const audioSegmentsByScene = new Array(dialogueByScene.length)
      .fill(null)
      .map(() => []);

    let resultIndex = 0;

    // We iterate the original structure again to match logic
    for (let i = 0; i < dialogueByScene.length; i++) {
      const sceneObj = dialogueByScene[i];
      for (const seg of sceneObj.segments || []) {
        const text = normalizeSegmentText(seg.text);
        if (text) {
          // This segment corresponded to a task
          const res = results[resultIndex++];
          // Safety check: ensure we are matching the right thing
          // (though logic guarantees order)

          audioSegmentsByScene[i].push({
            speaker: res.speaker,
            text: res.text,
            audio_url: res.audio_url,
          });
        }
      }
    }

    console.log(`[${requestId}] 🎉 Done. Returning response.`);

    return Response.json({
      ok: true,
      audioSegments: audioSegmentsByScene,
      requestId,
    });
  } catch (e) {
    console.error(`[${requestId}] 💥 CRITICAL ERROR in generate-narration:`, {
      message: e?.message,
      stack: e?.stack,
    });
    return Response.json(
      { error: e?.message || "Failed to generate narration", requestId },
      { status: 500 },
    );
  }
}
