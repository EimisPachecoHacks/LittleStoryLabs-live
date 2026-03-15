import {
  getUserLanguage,
  buildHeartLessonLanguageInstruction,
} from "@/app/api/utils/getUserLanguage";
import { generateText, MODEL_FLASH_PREVIEW } from "@/app/api/utils/genai";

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

export async function POST(request) {
  try {
    console.log("=== HEART LESSON START (GenAI SDK) ===");

    const body = await request.json();
    const {
      storyTitle,
      lessonTitle,
      lessonDescription,
      characterName,
      characterPersonalityTraits,
    } = body;

    console.log("Heart lesson input:", {
      storyTitle,
      lessonTitle,
      characterName,
    });

    if (!storyTitle || !lessonTitle) {
      return Response.json(
        { error: "Story title and lesson are required" },
        { status: 400 },
      );
    }

    // Read user's preferred language from settings
    const lang = await getUserLanguage();
    console.log("Heart lesson language:", lang.code, lang.name);

    // Calculate age from birthday
    const kidAge = calculateAgeFromBirthday(characterPersonalityTraits);
    const ageText = kidAge ? `age ${kidAge}` : "ages 3-8";

    const languageInstruction = buildHeartLessonLanguageInstruction(lang);

    const prompt = `You are creating a gentle "Heart Lesson" recap for a children's story.

Story: "${storyTitle}"
Main character: ${characterName}
Lesson taught: ${lessonTitle} - ${lessonDescription}

Create a short, warm recap (30-60 seconds when read aloud) that:
- Uses very simple language for ${ageText}
- Reminds the child what ${characterName} learned
- Explains why this lesson matters in their own life
- Ends with an encouraging message
- Feels loving and supportive (like a parent talking)

Also provide 2-3 simple takeaway points (one sentence each).

IMPORTANT OUTPUT RULES:
- Respond with ONLY valid JSON.
- Do NOT wrap it in markdown.
- Do NOT include any extra text.

Format as JSON with:
- script: The full narration text
- takeawayPoints: Array of 2-3 simple takeaway sentences${languageInstruction}`;

    console.log("Calling Gemini API via GenAI SDK...");

    // Use @google/genai SDK instead of raw fetch
    const result = await generateText({
      model: MODEL_FLASH_PREVIEW,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
      },
    });

    console.log("Gemini SDK response received");

    let contentText = "";
    const parts = result?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (typeof part?.text === "string") {
        contentText += part.text;
      }
    }

    if (!contentText && result?.text) {
      contentText = result.text;
    }

    if (!contentText.trim()) {
      console.error("No content in Gemini response");
      throw new Error("No content received from model");
    }

    console.log("Parsing heart lesson JSON...");

    let heartLesson;
    try {
      const cleaned = extractJsonFromModelText(contentText);
      heartLesson = JSON.parse(cleaned);
    } catch (e) {
      console.error("Failed to parse heart lesson JSON");
      throw new Error(
        "Heart lesson returned an invalid format. Please try again.",
      );
    }

    console.log("✓ Heart lesson parsed successfully");
    console.log("=== HEART LESSON SUCCESS ===");

    return Response.json({ heartLesson });
  } catch (error) {
    console.error("=== HEART LESSON ERROR ===");
    console.error("Error type:", error.constructor.name);
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);
    return Response.json(
      { error: `Failed to generate heart lesson: ${error.message}` },
      { status: 500 },
    );
  }
}
