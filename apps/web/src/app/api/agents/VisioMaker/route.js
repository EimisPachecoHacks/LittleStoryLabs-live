import { generateText, MODEL_FLASH_PREVIEW } from "@/app/api/utils/genai";

function getGeminiKeyDebugInfo() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const hasKey = !!GEMINI_API_KEY && String(GEMINI_API_KEY).trim().length > 0;
  const length = hasKey ? String(GEMINI_API_KEY).trim().length : 0;
  return { hasKey, length };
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
    console.log("=== VISIOMAKER START (GenAI SDK) ===");
    console.log("Gemini key debug:", getGeminiKeyDebugInfo());

    const body = await request.json();
    const { imageUrl, base64, characterName } = body;

    console.log("Character Name:", characterName);

    if (!imageUrl && !base64) {
      return Response.json(
        { error: "Either imageUrl or base64 is required" },
        { status: 400 },
      );
    }

    // 1) Get image bytes
    // NOTE: We intentionally avoid calling /_create/api/upload here because it can fail intermittently.
    // If the client provides a base64 data URL, we keep it as-is (you can store it directly in DB).
    let finalImageUrl = imageUrl || null;
    let finalDataUrl = null;
    let mimeType = "image/png";
    let base64Image = null;

    if (typeof base64 === "string" && base64.trim()) {
      const trimmed = base64.trim();
      finalDataUrl = trimmed;

      // Parse data URL: data:image/png;base64,AAAA...
      const match = trimmed.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        mimeType = match[1] || mimeType;
        base64Image = match[2] || "";
      } else {
        // If caller passed raw base64 bytes, assume png
        base64Image = trimmed;
      }
    } else {
      // Fetch by URL
      console.log("Fetching image from:", imageUrl);
      const imageResp = await fetch(imageUrl);
      if (!imageResp.ok) {
        throw new Error(`Failed to fetch image: ${imageResp.statusText}`);
      }
      const arrayBuffer = await imageResp.arrayBuffer();
      base64Image = Buffer.from(arrayBuffer).toString("base64");
      mimeType = imageResp.headers.get("content-type") || "image/png";
      finalImageUrl = imageUrl;
    }

    // 2. Prompt
    const prompt = `Analyze this character image and provide a detailed description that will help create a consistent storybook character.

Character name: ${characterName}

Provide your analysis in a SINGLE JSON object with these fields:
- description: A vivid, detailed description of the character's appearance
- colors: Main colors used (array of color names)
- personalityTraits: Suggested personality traits based on the character's appearance (3-5 traits)
- consistencyPrompt: A detailed prompt to ensure this exact character appears consistently in all story illustrations (include specific visual details like clothing, colors, facial features, body shape, etc.)

Keep everything child-friendly, warm, and suitable for ages 3-8.

IMPORTANT OUTPUT RULES:
- Respond with ONLY valid JSON.
- Do NOT wrap it in markdown.
- Do NOT include any extra text.`;

    // 3. Gemini call via @google/genai SDK
    console.log(`Calling model: ${MODEL_FLASH_PREVIEW} via GenAI SDK`);

    const result = await generateText({
      model: MODEL_FLASH_PREVIEW,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        responseMimeType: "application/json",
      },
    });

    // 4. Build the final text from parts
    let analysisText = "";
    const parts = result?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (typeof part?.text === "string") {
        analysisText += part.text;
      }
    }

    if (!analysisText && result?.text) {
      analysisText = result.text;
    }

    if (!analysisText.trim()) {
      console.log("Gemini response keys:", result ? Object.keys(result) : null);
      throw new Error("No content received from model");
    }

    // 5. Parse JSON safely
    let analysis;
    try {
      const cleaned = extractJsonFromModelText(analysisText);
      analysis = JSON.parse(cleaned);
    } catch (e) {
      console.error("Raw model text:", analysisText);
      throw new Error("Failed to parse AI response as JSON");
    }

    console.log("=== VISIOMAKER END ===");
    return Response.json({
      analysis,
      image: {
        url: finalImageUrl,
        dataUrl: finalDataUrl,
        mimeType,
      },
    });
  } catch (error) {
    console.error("=== VISIOMAKER ERROR ===");
    console.error(error);
    return Response.json(
      { error: `Failed to analyze character: ${error.message}` },
      { status: 500 },
    );
  }
}
