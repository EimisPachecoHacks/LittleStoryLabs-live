import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { upload } from "@/app/api/utils/upload";
import { callGeminiTTS } from "@/app/api/utils/geminiTTS";
import { getGeminiNarrators } from "@/app/api/utils/geminiVoices";
import {
  getUserLanguage,
  buildDialogueLanguageInstruction,
} from "@/app/api/utils/getUserLanguage";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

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

const narrationSchema = {
  type: "object",
  properties: {
    narrationText: { type: "string" },
  },
  required: ["narrationText"],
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
  if (/^(emotion|setting)\s*:/i.test(t)) return null;
  return t;
}

function hashStringToInt(str) {
  let h = 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

async function callGeminiForDialogue({
  scenesText,
  characterName,
  characterPersonalityTraits,
  requestId,
  lang,
}) {
  if (!GEMINI_API_KEY) {
    console.error(`[${requestId}] ❌ Missing GEMINI_API_KEY`);
    throw new Error("Missing GEMINI_API_KEY");
  }

  if (!Array.isArray(scenesText) || scenesText.length !== 8) {
    console.error(
      `[${requestId}] ❌ Invalid scene count: ${scenesText.length}`,
    );
    throw new Error("Expected exactly 8 scenes.");
  }

  const numbered = scenesText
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
  console.log(`[${requestId}] 🤖 Calling Gemini model: ${model}`);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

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
    console.error(`[${requestId}] ❌ Gemini dialogue error`, {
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

      if (!hasNarrator && segments.length > 0) {
        segments.unshift({ speaker: "Narrator", text: segments[0].text });
      }

      return { segments: segments.slice(0, 4) };
    });

    return normalized;
  } catch (e) {
    console.error(`[${requestId}] ❌ Failed to parse dialogue JSON`, {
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

export async function POST(request, { params }) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  console.log(
    `[${requestId}] 🚀 Starting saved story narration generation (Gemini TTS)`,
  );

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
      console.warn(`[${requestId}] ❌ User not found`);
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const storyId = Number.parseInt(String(params?.id), 10);
    if (!Number.isFinite(storyId)) {
      return Response.json({ error: "Invalid story id" }, { status: 400 });
    }

    const [story] = await sql`
      SELECT s.id, s.voice_profile_id, c.name as character_name, c.personality_traits as character_personality_traits
      FROM stories s
      JOIN characters c ON c.id = s.character_id
      WHERE s.id = ${storyId} AND s.saved = true AND c.owner_id = ${user.id}
      LIMIT 1
    `;

    if (!story) {
      console.warn(`[${requestId}] ❌ Story not found or not owned by user`);
      return Response.json({ error: "Story not found" }, { status: 404 });
    }

    // Read user's preferred language
    const fullLang = await getUserLanguage();
    console.log(`[${requestId}] Story language: ${fullLang.code}`);

    const body = await request.json().catch(() => ({}));
    const voiceMode = String(body?.voiceMode || "default");
    console.log(`[${requestId}] Voice Mode: ${voiceMode}`);

    const narratorVoiceProfileIdRaw = body?.voiceProfileId;
    const narratorVoiceProfileId =
      narratorVoiceProfileIdRaw === null ||
      narratorVoiceProfileIdRaw === undefined
        ? null
        : Number.parseInt(String(narratorVoiceProfileIdRaw), 10);

    const scenes = await sql`
      SELECT id, scene_number, text, audio_url, audio_segments
      FROM story_scenes
      WHERE story_id = ${storyId}
      ORDER BY scene_number ASC
    `;

    if (!Array.isArray(scenes) || scenes.length !== 8) {
      console.error(
        `[${requestId}] ❌ Invalid scene count in DB: ${scenes.length}`,
      );
      return Response.json(
        { error: "Expected exactly 8 scenes for this story." },
        { status: 400 },
      );
    }

    console.log(`[${requestId}] 📜 Scenes fetched. generating dialogue...`);

    const scenesText = scenes.map((s) => String(s?.text || "").trim());

    // 1) Get speaker-tagged script from Gemini
    const dialogueByScene = await callGeminiForDialogue({
      scenesText,
      characterName: story.character_name || "Main Character",
      characterPersonalityTraits: story.character_personality_traits || "",
      requestId,
      lang: fullLang,
    });

    console.log(`[${requestId}] ✅ Dialogue generated.`);

    // 2) Voice pool — NOW USING GEMINI VOICES
    let voicePool = [];
    let narratorVoiceName = null;

    if (voiceMode === "loved") {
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
      }

      if (voicePool.length === 0) {
        const geminiNarrators = getGeminiNarrators();
        voicePool = geminiNarrators.map((n) => n.voiceId);
        narratorVoiceName = voicePool[0] || "Kore";
      }
    } else {
      console.log(`[${requestId}] Configuring Gemini default voices...`);

      const geminiNarrators = getGeminiNarrators();
      voicePool = geminiNarrators.map((n) => n.voiceId);

      const preferredNarrator = user?.preferences?.defaultNarratorVoiceId
        ? String(user.preferences.defaultNarratorVoiceId)
        : null;

      narratorVoiceName = preferredNarrator || voicePool[0] || "Kore";
    }

    // Collect speakers
    const speakerSet = new Set(["Narrator"]);
    for (const sceneObj of dialogueByScene) {
      for (const seg of sceneObj.segments || []) {
        speakerSet.add(normalizeSpeakerName(seg.speaker));
      }
    }

    const speakerNames = Array.from(speakerSet);
    const speakerToVoiceName = chooseVoicesForSpeakers({
      speakers: speakerNames,
      voiceNames: voicePool,
      narratorVoiceName,
    });

    // 3) Generate audio per segment and save to DB
    let updated = 0;

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const alreadyHasSegments = Array.isArray(scene?.audio_segments)
        ? scene.audio_segments.length > 0
        : false;

      if (alreadyHasSegments || scene?.audio_url) {
        continue;
      }

      const outSegments = [];
      const sceneDialogue = dialogueByScene[i]?.segments || [];

      for (const seg of sceneDialogue) {
        const speaker = normalizeSpeakerName(seg.speaker);
        const text = normalizeSegmentText(seg.text);
        if (!text) continue;

        const voiceName =
          speakerToVoiceName[speaker] ||
          speakerToVoiceName["Narrator"] ||
          "Kore";

        const audioUrl = await callTTS({
          text,
          voiceName,
          language: fullLang.code,
          requestId,
        });

        outSegments.push({ speaker, text, audio_url: audioUrl });
      }

      await sql`
        UPDATE story_scenes
        SET audio_segments = ${JSON.stringify(outSegments)}::jsonb
        WHERE id = ${scene.id}
      `;

      updated += 1;
    }

    console.log(
      `[${requestId}] 🎉 Saved story narration complete. Updated ${updated} scenes.`,
    );
    return Response.json({ ok: true, updated, requestId });
  } catch (e) {
    console.error(`[${requestId}] 💥 generate-narration error`, {
      message: e?.message,
      stack: e?.stack,
    });
    return Response.json(
      { error: e?.message || "Failed to generate narration", requestId },
      { status: 500 },
    );
  }
}
