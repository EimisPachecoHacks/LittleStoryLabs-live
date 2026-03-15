import { upload } from "@/app/api/utils/upload";
import { getArtStylePrompt } from "@/app/api/utils/artStylePrompts";
import { generateImageWithText, MODEL_IMAGE } from "@/app/api/utils/genai";

/**
 * Cartoonist Agent — Generates single scene illustrations using @google/genai SDK.
 *
 * Uses Gemini's native interleaved TEXT+IMAGE output capability.
 */

export async function POST(request) {
  const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== CARTOONIST START (GenAI SDK) ===");
    console.log("requestId:", requestId);

    const body = await request.json();
    const { sceneDescription, consistencyPrompt, textPolicy, artStyle } = body;

    if (!sceneDescription) {
      return Response.json(
        { error: "Scene description is required", requestId },
        { status: 400 },
      );
    }

    const normalizedTextPolicy = textPolicy === "none" ? "none" : "bubbles";

    const consistencyLine = consistencyPrompt
      ? `Character consistency (must follow exactly): ${consistencyPrompt}`
      : "";

    const stylePrompt = getArtStylePrompt(artStyle);

    const textRules =
      normalizedTextPolicy === "none"
        ? `CRITICAL TEXT RULES:\n- DO NOT include ANY text, letters, numbers, speech bubbles, captions, labels, watermarks, or symbols that look like writing anywhere in the image.\n- Pure illustration only.`
        : `CRITICAL DIALOGUE BUBBLE RULES:\n- The image MUST include clear speech bubbles for any characters speaking in this scene.\n- Keep bubble text SHORT (1 short sentence each).\n- Use simple, readable hand-lettering (large, high-contrast, NOT cursive).\n- Do NOT add extra decorative words, labels, watermarks, or random text. Only the character dialogue in bubbles.\n- Bubbles should have tails pointing to the speaking character.`;

    const fullPrompt = `${stylePrompt}\n\n${consistencyLine}\n\nScene: ${sceneDescription}\n\nSuitable for ages 4-8.\n\n${textRules}`;

    console.log(
      `Calling model: ${MODEL_IMAGE} for image generation via GenAI SDK`,
    );

    // Use @google/genai SDK for interleaved TEXT+IMAGE generation
    const result = await generateImageWithText({
      model: MODEL_IMAGE,
      prompt: fullPrompt,
      imageSize: "1K",
    });

    const imageData = result.images[0];

    if (!imageData?.data) {
      console.log("GenAI SDK text output (no image found):", result.text);
      return Response.json(
        {
          error: "Image generation did not return an image. Please try again.",
          requestId,
        },
        { status: 502 },
      );
    }

    const dataUrl = `data:${imageData.mimeType};base64,${imageData.data}`;
    const uploadResult = await upload({ base64: dataUrl });

    if (!uploadResult?.url) {
      return Response.json(
        { error: "Failed to upload generated image.", requestId },
        { status: 500 },
      );
    }

    console.log("=== CARTOONIST SUCCESS (GenAI SDK) ===");
    return Response.json({ imageUrl: uploadResult.url });
  } catch (error) {
    console.error("Error in Cartoonist agent:", { requestId, error });
    return Response.json(
      {
        error:
          `Failed to generate illustration. ${error?.message || ""}`.trim(),
        requestId,
      },
      { status: 500 },
    );
  }
}
