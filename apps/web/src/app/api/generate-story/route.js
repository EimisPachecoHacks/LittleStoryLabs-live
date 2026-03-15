import sql from "@/app/api/utils/sql";
import {
  getUserLanguage,
  buildLanguageInstruction,
} from "@/app/api/utils/getUserLanguage";
import { getUserPreferences } from "@/app/api/utils/getUserPreferences";
import { getArtStyleLabel } from "@/app/api/utils/artStylePrompts";
import { generateText, MODEL_FLASH_PREVIEW } from "@/app/api/utils/genai";

function getGeminiKeyDebugInfo() {
  const hasKey =
    !!process.env.GEMINI_API_KEY &&
    String(process.env.GEMINI_API_KEY).trim().length > 0;
  const length = hasKey ? String(process.env.GEMINI_API_KEY).trim().length : 0;
  return { hasKey, length };
}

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

const storySchema = {
  type: "object",
  properties: {
    storyTitle: { type: "string" },
    scenes: {
      type: "array",
      minItems: 8,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          text: { type: "string" },
          emotion: { type: "string" },
          setting: { type: "string" },
          imagePrompt: { type: "string" },
          challenge: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: {
                type: "array",
                minItems: 2,
                maxItems: 2,
                items: { type: "string" },
              },
              correctIndex: { type: "integer" },
            },
            required: ["question", "options", "correctIndex"],
          },
        },
        required: [
          "title",
          "text",
          "emotion",
          "setting",
          "imagePrompt",
          "challenge",
        ],
      },
    },
  },
  required: ["storyTitle", "scenes"],
};

function isSentenceLike(optionText) {
  const t = String(optionText || "").trim();
  if (!t) return false;

  // Disallow trivial answers
  const lower = t.toLowerCase();
  if (lower === "yes" || lower === "no") return false;

  // Disallow letter/option prefixes
  if (/^(option\s+[a-b])\b/i.test(t)) return false;
  if (/^[a-b][).:\-]/i.test(t)) return false;

  const words = t.split(/\s+/).filter(Boolean);
  // Relaxed: sentence-like means it's not just 1-3 words (was 7)
  if (words.length < 5) return false;

  return true;
}

function isCriticalThinkingQuestion(q) {
  const t = String(q || "").trim();
  if (!t) return false;

  // More lenient: accept questions that encourage thinking
  // (not just yes/no or one-word answers)
  const hasCriticalWords =
    /(\bwhy\b|\bhow\b|what would|what should|what could|which|where|when)/i.test(
      t,
    );
  const isQuestion = t.includes("?");

  return hasCriticalWords && isQuestion;
}

function validateStoryQuality(story) {
  const errors = [];

  const storyTitleOk =
    typeof story?.storyTitle === "string" && !!String(story.storyTitle).trim();
  const scenesOk = Array.isArray(story?.scenes) && story.scenes.length === 8;

  if (!storyTitleOk || !scenesOk) {
    errors.push("Story must contain storyTitle and exactly 8 scenes.");
    return errors;
  }

  for (let i = 0; i < story.scenes.length; i++) {
    const scene = story.scenes[i];

    const titleOk = typeof scene?.title === "string" && !!scene.title;
    const textOk = typeof scene?.text === "string" && !!scene.text;

    const challenge = scene?.challenge || null;
    const challengeOk =
      !!challenge &&
      typeof challenge?.question === "string" &&
      !!String(challenge.question).trim() &&
      Array.isArray(challenge?.options) &&
      challenge.options.length === 2 &&
      (challenge.correctIndex === 0 || challenge.correctIndex === 1);

    if (!titleOk || !textOk) {
      errors.push(`Scene ${i + 1} is missing title/text.`);
      continue;
    }

    if (!challengeOk) {
      errors.push(`Scene ${i + 1} has a missing/invalid challenge.`);
      continue;
    }

    // Quality checks
    if (!isCriticalThinkingQuestion(challenge.question)) {
      errors.push(
        `Scene ${i + 1} challenge question is too simple. It should ask why/how/what would you do.`,
      );
    }

    const optA = challenge.options[0];
    const optB = challenge.options[1];

    if (!isSentenceLike(optA) || !isSentenceLike(optB)) {
      errors.push(
        `Scene ${i + 1} answer options must be full sentences (not one-word answers).`,
      );
    }
  }

  return errors;
}

function buildFastStory({ character, lesson }) {
  const characterName = character?.name || "Your Character";
  const lessonTitle = lesson?.title || "a good lesson";

  const storyTitle = `${characterName} and the Lesson of ${lessonTitle}`;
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

  const scenes = Array.from({ length: 8 }).map((_, idx) => {
    const n = idx + 1;
    const emotion = emotions[idx] || "happy";

    const title = `Page ${n}`;
    const text =
      n === 1
        ? `${characterName} began a new adventure and thought about ${lessonTitle.toLowerCase()}. It felt like a good day to learn something important.`
        : n === 8
          ? `${characterName} smiled, because the lesson of ${lessonTitle.toLowerCase()} made everything feel better. The day ended with a warm, happy heart.`
          : `${characterName} took one small step and practiced ${lessonTitle.toLowerCase()}. Each try made things a little easier and a little brighter.`;

    const question =
      n % 2 === 0
        ? `How could ${characterName} use ${lessonTitle.toLowerCase()} to help a friend in this moment?`
        : `Why do you think ${characterName} chose to practice ${lessonTitle.toLowerCase()} right now?`;

    const optionA =
      "They did it because helping and learning together can make everyone feel safe and proud.";
    const optionB =
      "They did it because it is fun to be the boss, even if it makes someone else feel sad.";

    return {
      title,
      text,
      emotion,
      setting: "a cozy place where a kid-friendly adventure happens",
      imagePrompt: `A warm children's book watercolor illustration of ${characterName} on page ${n}.`,
      challenge: {
        question,
        options: [optionA, optionB],
        correctIndex: 0,
      },
    };
  });

  return { storyTitle, scenes };
}

async function callGeminiForStory({ prompt, requestId, temperature }) {
  // Use @google/genai SDK instead of raw fetch
  const result = await generateText({
    model: MODEL_FLASH_PREVIEW,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: storySchema,
      temperature,
      topK: 40,
      topP: 0.95,
    },
  });

  let storyText = "";
  const parts = result?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (typeof part?.text === "string") {
      storyText += part.text;
    }
  }

  if (!storyText && result?.text) {
    storyText = result.text;
  }

  if (!storyText.trim()) {
    throw new Error(
      `Story writing returned no text. Please try again. (requestId: ${requestId})`,
    );
  }

  try {
    const extracted = extractJsonFromModelText(storyText);
    const cleaned = sanitizeJsonLikeString(extracted);
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse story JSON", {
      requestId,
      sample: String(storyText || "").slice(0, 400),
    });
    throw new Error(
      `Story writing returned an invalid format (could not read JSON). Please try again. (requestId: ${requestId})`,
    );
  }
}

async function generateStoryWithGemini({
  character,
  lesson,
  requestId,
  disableTimeout,
  lang,
  prefs,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Story generator is not configured yet (missing GEMINI_API_KEY).",
    );
  }

  const characterName = character?.name;
  const characterDescription =
    character?.description || `A character named ${characterName}`;
  const characterConsistencyPrompt = character?.consistency_prompt || null;

  const lessonTitle = lesson?.title;
  const lessonDescription = lesson?.description || "";

  // Calculate age from birthday
  const kidAge = calculateAgeFromBirthday(character?.personality_traits);
  const ageText = kidAge ? `age ${kidAge}` : "ages 3-8";

  // Build preference-aware instructions
  const artStyleLabel = getArtStyleLabel(prefs.artStyle);
  const toneMap = {
    educational:
      "educational and informative, weaving learning moments naturally into the narrative",
    funny:
      "funny, silly, and humorous — full of giggles, surprises, and playful absurdity",
    calming:
      "calming, gentle, and soothing — perfect for bedtime, with a slow peaceful pace",
    adventurous:
      "exciting, adventurous, and action-packed — thrilling but age-appropriate",
  };
  const toneText = toneMap[prefs.tone] || toneMap.educational;

  const themeMap = {
    adventure: "adventure and exploration",
    fantasy: "fairy tales and magical worlds",
    scifi: "space, science fiction, and futuristic themes",
    animals: "animals and nature",
    daily: "daily life and relatable everyday experiences",
  };
  const themeText = themeMap[prefs.storyTheme] || themeMap.adventure;

  const languageLevelMap = {
    simple:
      "Use very simple vocabulary with short sentences (1-2 clauses). Suitable for early readers (ages 3-5).",
    normal:
      "Use age-appropriate vocabulary with moderate sentence complexity. Suitable for developing readers (ages 5-7).",
    rich: "Use richer vocabulary and more complex sentence structures. Suitable for confident readers (ages 7-9).",
  };
  const languageLevelText =
    languageLevelMap[prefs.languageLevel] || languageLevelMap.normal;

  const scaryRule = prefs.avoidScary
    ? "- IMPORTANT: Avoid ALL scary, spooky, tense, or frightening content. Keep everything gentle and safe."
    : "- Light tension and mild suspense are okay, but keep it age-appropriate and always resolve positively.";

  const nameRule = prefs.useChildName
    ? `- Use the character's name "${characterName}" frequently throughout the story to make the child feel special.`
    : `- Refer to the character naturally without overusing their name.`;

  const consistencySection = characterConsistencyPrompt
    ? `\n\nIMPORTANT character consistency rules for EVERY scene image prompt:\n${characterConsistencyPrompt}\n\nRepeat the same character details in each scene's imagePrompt so the character looks identical across all pages.`
    : "";

  const languageInstruction = buildLanguageInstruction(lang);

  const promptBase = `You are a master storyteller who creates beautiful, meaningful stories for children ${ageText}.

Create an 8-scene storybook adventure featuring this character:
Name: ${characterName}
Description: ${characterDescription}

The story should teach this lesson:
${lessonTitle}: ${lessonDescription}

STORY PREFERENCES (from the parent's settings):
- Theme preference: ${themeText}
- Tone: The story should be ${toneText}
- Illustration style: ${artStyleLabel} (use this style reference in all imagePrompt fields)
${kidAge ? `- The child is ${kidAge} years old — adapt vocabulary, sentence complexity, and story concepts to this exact age.` : "- Target age range: 3-8 years old."}
${scaryRule}
${nameRule}
- ${languageLevelText}

Guidelines:
- Age-appropriate for ${ageText}
- Warm, encouraging tone
- Each scene should be 2-3 short sentences
- Build to a gentle climax and heartwarming resolution
- Make the lesson clear but not preachy
- CRITICAL: The "text" field MUST contain ONLY the story narration. Do NOT include "Setting:" or "Emotion:" or "Scene 1" inside the text field.

For each of the 8 scenes, provide:
- title: A short scene title
- text: The story text for this scene (2-3 simple sentences)
- emotion: The main emotion (happy, curious, worried, brave, kind, proud, thankful, loving)
- setting: Where the scene takes place (brief description)
- imagePrompt: 1-2 short sentences describing a children's book ${artStyleLabel} illustration for this scene (keep it short, always in English)
- challenge: A meaningful critical thinking question, as JSON:
  - question: MUST be a why/how/what-would-you-do question that helps the kid learn the lesson.
  - options: EXACTLY 2 answer choices.
    - MUST be full explanatory sentences (at least 7 words each).
    - MUST include a reason (often using "because").
    - MUST NOT be "Yes" or "No".
    - MUST NOT start with "A", "B", "Option A", "Option B", "1", or "2".
  - correctIndex: 0 or 1

Also provide:
- storyTitle: An engaging title for the complete story

IMPORTANT OUTPUT RULES:
- Respond with ONLY valid JSON (RFC 8259).
- Use DOUBLE QUOTES for all keys and string values.
- Do NOT include trailing commas.
- Do NOT wrap it in markdown.
- Do NOT include any extra text before or after the JSON.

Format as JSON.${consistencySection}${languageInstruction}`;

  // OPTIMIZATION: Removed retry loop to prevent 524 timeouts.
  // We use a single, strong attempt with explicit instructions.
  const attempt = {
    temperature: 0.5,
    extra:
      "\n\nIMPORTANT: The challenge answers MUST be explanatory sentences (5+ words) and the question should encourage thinking (ask why/how/what/which). Make the questions engaging for kids.",
  };

  const prompt = `${promptBase}${attempt.extra}`;

  const story = await callGeminiForStory({
    prompt,
    requestId,
    temperature: attempt.temperature,
    disableTimeout,
  });

  // Log quality warnings but don't fail or retry (speed is priority)
  const qualityErrors = validateStoryQuality(story);
  if (qualityErrors.length > 0) {
    console.warn(
      "Story quality warning (proceeding anyway to avoid timeout):",
      {
        requestId,
        errors: qualityErrors.slice(0, 3),
      },
    );
  }

  return story;
}

export async function POST(request) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== GENERATE STORY START ===");
    console.log("requestId:", requestId);
    console.log("Gemini key debug:", getGeminiKeyDebugInfo());

    const body = await request.json();
    const { characterId, lessonId, fast, disableTimeout } = body || {};

    // Read user's preferred language from settings
    const lang = await getUserLanguage();
    console.log("Story language:", lang.code, lang.name);

    // Read full user preferences (artStyle, tone, theme, etc.)
    const prefs = await getUserPreferences();
    console.log("User preferences:", {
      artStyle: prefs.artStyle,
      tone: prefs.tone,
      storyTheme: prefs.storyTheme,
    });

    if (!characterId || !lessonId) {
      return Response.json(
        { error: "Character and lesson are required.", requestId },
        { status: 400 },
      );
    }

    // Fetch character and lesson details
    const [character] =
      await sql`SELECT * FROM characters WHERE id = ${characterId}`;
    const [lesson] = await sql`SELECT * FROM lessons WHERE id = ${lessonId}`;

    if (!character || !lesson) {
      return Response.json(
        { error: "Character or lesson not found.", requestId },
        { status: 404 },
      );
    }

    const [defaultVoiceProfile] = await sql`
      SELECT id
      FROM voice_profiles
      WHERE is_default = true
      ORDER BY id ASC
      LIMIT 1
    `;
    const voiceProfileId = defaultVoiceProfile?.id || null;

    const isFastMode = fast === true;

    // IMPORTANT: A 524 timeout is usually a gateway/platform timeout.
    // We cannot truly "turn off" that kind of timeout, so fast mode exists
    // to bypass Gemini entirely and return an instant draft for testing UI.
    if (isFastMode) {
      const story = buildFastStory({ character, lesson });

      const draftId = `draft-${requestId}`;
      const storyTitle = story.storyTitle;

      const draftStory = {
        id: draftId,
        title: storyTitle,
        characterId: Number(characterId),
        lessonId: Number(lessonId),
        voiceProfileId,
        interleavedMode: !!prefs.interleavedMode,
        character: {
          id: character.id,
          name: character.name,
          description: character.description,
          image_url: character.image_url,
          consistency_prompt: character.consistency_prompt,
        },
        lesson: {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
        },
        story: {
          id: draftId,
          title: storyTitle,
          character_id: character.id,
          lesson_id: lesson.id,
          voice_profile_id: voiceProfileId,
          character_name: character.name,
          character_image: character.image_url,
          character_consistency_prompt: character.consistency_prompt,
          character_personality_traits: character.personality_traits,
          lesson_title: lesson.title,
          lesson_description: lesson.description,
          voice_name: null,
        },
        scenes: story.scenes.map((s, idx) => ({
          id: `${draftId}-scene-${idx + 1}`,
          story_id: null,
          scene_number: idx + 1,
          title: s.title,
          text: s.text,
          image_url: null,
          audio_url: null,
          emotion: s.emotion || null,
          setting: s.setting || null,
          challenge: s.challenge || null,
        })),
      };

      console.log("=== GENERATE STORY SUCCESS (FAST DRAFT) ===");
      return Response.json({ draft: draftStory, requestId, fast: true });
    }

    if (!process.env.GEMINI_API_KEY) {
      return Response.json(
        {
          error:
            "Story generator is not configured yet (missing GEMINI_API_KEY). Please add the secret and try again.",
          requestId,
        },
        { status: 500 },
      );
    }

    // Step 1: Generate story (DO NOT SAVE YET)
    console.log("Generating story with Gemini...");
    const story = await generateStoryWithGemini({
      character,
      lesson,
      requestId,
      disableTimeout: disableTimeout === true,
      lang,
      prefs,
    });

    const storyTitleOk =
      typeof story?.storyTitle === "string" && !!story.storyTitle;
    const scenesOk = Array.isArray(story?.scenes) && story.scenes.length === 8;

    if (!storyTitleOk || !scenesOk) {
      return Response.json(
        {
          error:
            "Story writer returned an unexpected format (expected exactly 8 scenes). Please try again.",
          requestId,
        },
        { status: 502 },
      );
    }

    for (let i = 0; i < story.scenes.length; i++) {
      const scene = story.scenes[i];
      const titleOk = typeof scene?.title === "string" && !!scene.title;
      const textOk = typeof scene?.text === "string" && !!scene.text;

      const challenge = scene?.challenge || null;
      const challengeOk =
        !!challenge &&
        typeof challenge?.question === "string" &&
        !!String(challenge.question).trim() &&
        Array.isArray(challenge?.options) &&
        challenge.options.length === 2 &&
        (challenge.correctIndex === 0 || challenge.correctIndex === 1);

      if (!titleOk || !textOk) {
        return Response.json(
          {
            error:
              "Story writer returned a scene with missing title/text. Please try again.",
            requestId,
            meta: { sceneIndex: i },
          },
          { status: 502 },
        );
      }

      if (!challengeOk) {
        return Response.json(
          {
            error:
              "Story writer returned a scene with a missing/invalid challenge. Please try again.",
            requestId,
            meta: { sceneIndex: i },
          },
          { status: 502 },
        );
      }
    }

    const storyTitle = story.storyTitle;
    const draftId = `draft-${requestId}`;

    const draftStory = {
      id: draftId,
      title: storyTitle,
      characterId: Number(characterId),
      lessonId: Number(lessonId),
      voiceProfileId,
      artStyle: prefs.artStyle || "watercolor",
      interleavedMode: !!prefs.interleavedMode,
      character: {
        id: character.id,
        name: character.name,
        description: character.description,
        image_url: character.image_url,
        consistency_prompt: character.consistency_prompt,
      },
      lesson: {
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
      },
      // Shape the story + scenes to look like what the story player expects.
      story: {
        id: draftId,
        title: storyTitle,
        character_id: character.id,
        lesson_id: lesson.id,
        voice_profile_id: voiceProfileId,
        character_name: character.name,
        character_image: character.image_url,
        character_consistency_prompt: character.consistency_prompt,
        character_personality_traits: character.personality_traits,
        lesson_title: lesson.title,
        lesson_description: lesson.description,
        voice_name: null,
      },
      scenes: story.scenes.map((s, idx) => ({
        id: `${draftId}-scene-${idx + 1}`,
        story_id: null,
        scene_number: idx + 1,
        title: s.title,
        text: s.text,
        image_url: null,
        audio_url: null,
        emotion: s.emotion || null,
        setting: s.setting || null,
        // keep challenge as an object (not a string) for draft mode
        challenge: s.challenge || null,
      })),
    };

    console.log("=== GENERATE STORY SUCCESS (DRAFT) ===");
    return Response.json({ draft: draftStory, requestId });
  } catch (error) {
    console.error("=== GENERATE STORY ERROR ===");
    console.error("requestId:", requestId);
    console.error("Error type:", error?.constructor?.name);
    console.error("Error message:", error?.message);
    console.error("Error stack:", error?.stack);

    return Response.json(
      {
        error:
          error?.message ||
          `Something went wrong while creating your story. Please try again. (requestId: ${requestId})`,
        requestId,
      },
      { status: 500 },
    );
  }
}
