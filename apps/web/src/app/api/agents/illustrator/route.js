import { upload } from "@/app/api/utils/upload";
import { getArtStylePrompt } from "@/app/api/utils/artStylePrompts";
import { generateImageWithText, MODEL_IMAGE } from "@/app/api/utils/genai";

/**
 * Illustrator Agent — Generates scene illustrations using @google/genai SDK.
 *
 * Uses Gemini's native interleaved TEXT+IMAGE output capability
 * to generate illustrations in the same creative context as the text.
 */

export async function POST(request) {
  try {
    console.log("=== ILLUSTRATOR START (GenAI SDK) ===");

    const body = await request.json();
    const { sceneDescription, consistencyPrompt, artStyle } = body;

    if (!sceneDescription) {
      return Response.json(
        { error: "Scene description is required" },
        { status: 400 },
      );
    }

    const consistencyLine = consistencyPrompt
      ? `Character consistency (must follow exactly): ${consistencyPrompt}`
      : "";

    const stylePrompt = getArtStylePrompt(artStyle);

    const fullPrompt = `${stylePrompt}\n\n${consistencyLine}\n\nScene: ${sceneDescription}\n\nSuitable for ages 4-8.\n\nCRITICAL DIALOGUE BUBBLE RULES:\n- Include clear speech bubbles for characters who are speaking.\n- Keep bubble text SHORT and readable (large, high-contrast, not cursive).\n- Do NOT add any other text/labels/watermarks. Only character dialogue in bubbles.`;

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
      throw new Error("Model did not return an image");
    }

    const dataUrl = `data:${imageData.mimeType};base64,${imageData.data}`;
    const uploadResult = await upload({ base64: dataUrl });

    if (!uploadResult?.url) {
      throw new Error("Failed to upload generated image");
    }

    console.log("=== ILLUSTRATOR SUCCESS (GenAI SDK) ===");
    return Response.json({ imageUrl: uploadResult.url });
  } catch (error) {
    console.error("Error in illustrator agent:", error);
    return Response.json(
      { error: `Failed to generate illustration: ${error.message}` },
      { status: 500 },
    );
  }
}
