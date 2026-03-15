import {
  getUserLanguage,
  buildLanguageInstruction,
} from "@/app/api/utils/getUserLanguage";
import { getUserPreferences } from "@/app/api/utils/getUserPreferences";
import { getArtStyleLabel } from "@/app/api/utils/artStylePrompts";
import { generateText, MODEL_FLASH_PREVIEW } from "@/app/api/utils/genai";

function getGeminiKeyDebugInfo() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const hasKey = !!GEMINI_API_KEY && String(GEMINI_API_KEY).trim().length > 0;
  const length = hasKey ? String(GEMINI_API_KEY).trim().length : 0;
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

  // Strip markdown fences if present
  if (cleaned.includes(fenceJson)) {
    cleaned = cleaned.split(fenceJson)[1].split(fence)[0].trim();
  } else if (cleaned.includes(fence)) {
    cleaned = cleaned.split(fence)[1].split(fence)[0].trim();
  }

  // If the model added extra text, grab the largest JSON object-like substring
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

function sanitizeJsonLikeString(text) {
  let out = String(text || "");

  // Normalize common “smart quotes” that break JSON
  out = out.replace(/[\u201C\u201D]/g, '"');

  // Remove trailing commas before } or ] (common model mistake)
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

export async function POST(request) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== STORY ARCHITECT START (GenAI SDK) ===");
    console.log("requestId:", requestId);
    console.log("Gemini key debug:", getGeminiKeyDebugInfo());

    const body = await request.json();
    const {
      characterName,
      characterDescription,
      characterConsistencyPrompt,
      characterPersonalityTraits,
      lessonTitle,
      lessonDescription,
    } = body;

    console.log("Story architect input:", {
      characterName,
      lessonTitle,
      hasConsistencyPrompt: !!characterConsistencyPrompt,
    });

    if (!characterName || !lessonTitle) {
      return Response.json(
        {
          error: "Please provide both a character name and a lesson title.",
          requestId,
        },
        { status: 400 },
      );
    }

    // Read user's preferred language from settings
    const lang = await getUserLanguage();
    console.log("Story language:", lang.code, lang.name);

    // Read full user preferences
    const prefs = await getUserPreferences();

    // Calculate age from birthday
    const kidAge = calculateAgeFromBirthday(characterPersonalityTraits);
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

    const prompt = `You are a master storyteller who creates beautiful, meaningful stories for children ${ageText}.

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
- Include emotional moments
- CRITICAL: The "text" field MUST contain ONLY the story narration. Do NOT include "Setting:" or "Emotion:" or "Scene 1" in the text field. Put those in their own fields.

For each of the 8 scenes, provide:
- title: A short scene title
- text: The story text for this scene (2-3 simple sentences). NO metadata labels here.
- emotion: The main emotion (happy, curious, worried, brave, kind, proud, thankful, loving)
- setting: Where the scene takes place (brief description)
- imagePrompt: 1-2 short sentences describing a children's book ${artStyleLabel} illustration for this scene (keep it short, always in English)
- challenge: A meaningful, educational question related to the scene that helps the child learn or think deeper.
  - question: A critical thinking question that asks WHY or HOW (e.g., "Why did the character make that choice?"). Avoid simple recall questions like "What color was the ball?".
  - options: EXACTLY 2 answer choices.
    - MUST be full explanatory sentences.
    - MUST NOT start with "A)", "B)", "1.", "2." or any letter prefixes.
    - MUST NOT be "Yes" or "No".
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

    console.log(
      "Calling Gemini API via GenAI SDK with model:",
      MODEL_FLASH_PREVIEW,
    );

    // Use @google/genai SDK instead of raw fetch
    const result = await generateText({
      model: MODEL_FLASH_PREVIEW,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: storySchema,
        temperature: 0.5,
        topK: 40,
        topP: 0.95,
      },
    });

    console.log("Gemini SDK response received");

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
      console.error("No content in Gemini response", { requestId });
      return Response.json(
        {
          error: `Story writing returned no text. Please try again. (requestId: ${requestId})`,
          requestId,
          meta: { model: MODEL_FLASH_PREVIEW },
        },
        { status: 502 },
      );
    }

    console.log("Parsing story JSON...");

    let story;
    try {
      const extracted = extractJsonFromModelText(storyText);
      const cleaned = sanitizeJsonLikeString(extracted);
      story = JSON.parse(cleaned);
    } catch (e) {
      console.error("Failed to parse story JSON", {
        requestId,
        sample: String(storyText || "").slice(0, 400),
      });
      return Response.json(
        {
          error: `Story writing returned an invalid format (could not read JSON). Please try again. (requestId: ${requestId})`,
          requestId,
          meta: { model: MODEL_FLASH_PREVIEW },
        },
        { status: 502 },
      );
    }

    console.log("✓ Story parsed successfully");
    console.log("=== STORY ARCHITECT SUCCESS ===");

    return Response.json({ story, requestId });
  } catch (error) {
    console.error("=== STORY ARCHITECT ERROR ===");
    console.error("requestId:", requestId);
    console.error("Error type:", error?.constructor?.name);
    console.error("Error message:", error?.message);
    console.error("Error stack:", error?.stack);
    return Response.json(
      {
        error: `Story generator ran into an unexpected error. Please try again. (requestId: ${requestId})`,
        requestId,
      },
      { status: 500 },
    );
  }
}
