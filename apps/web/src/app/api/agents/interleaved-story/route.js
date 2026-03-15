import { upload } from "@/app/api/utils/upload";
import { auth } from "@/auth";
import { getArtStylePrompt } from "@/app/api/utils/artStylePrompts";
import {
  generateInterleavedStoryPage,
  getGenAIClient,
  MODEL_IMAGE,
} from "@/app/api/utils/genai";

/**
 * Interleaved Story Generator — Creative Storyteller Track
 *
 * This agent demonstrates Gemini's NATIVE INTERLEAVED/MIXED OUTPUT capability:
 * A single API call generates BOTH story text AND its matching illustration
 * in the same creative context.
 *
 * Unlike the traditional pipeline (text generation → separate image generation),
 * interleaved output means the model creates the narrative and visuals together,
 * ensuring deep visual-narrative coherence. The illustration is literally born
 * from the same creative thread as the story text.
 *
 * SDK: @google/genai (GoogleGenAI)
 * Model: gemini-3-pro-image-preview with responseModalities: ["TEXT", "IMAGE"]
 *
 * This is the core feature for the #GeminiLiveAgentChallenge Creative Storyteller track.
 */

export async function POST(request) {
  const requestId = `interleaved-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== INTERLEAVED STORY GENERATOR START (GenAI SDK) ===");

    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      sceneDescription,
      consistencyPrompt,
      artStyle,
      characterName,
      previousContext,
      sceneNumber,
      totalScenes,
    } = body;

    if (!sceneDescription) {
      return Response.json(
        { error: "Scene description is required", requestId },
        { status: 400 },
      );
    }

    const artStylePrompt = getArtStylePrompt(artStyle);

    console.log(
      `[${requestId}] 📖🎨 Generating interleaved story page ${sceneNumber || "?"}/${totalScenes || "?"}`,
    );
    console.log(
      `[${requestId}] Character: ${characterName || "unknown"}, Style: ${artStyle || "watercolor"}`,
    );

    // ═══════════════════════════════════════════════════════════════
    // CORE INTERLEAVED GENERATION — ONE CALL, TEXT + IMAGE TOGETHER
    // ═══════════════════════════════════════════════════════════════
    //
    // This is the key hackathon compliance feature:
    // We use Gemini's native interleaved output (responseModalities: ["TEXT", "IMAGE"])
    // to generate story narration AND its matching illustration in a SINGLE API call.
    //
    // The model holds the full creative context — the text it generates directly
    // informs the image it creates, and vice versa. This produces stories where
    // the words and pictures are deeply coherent, like a real children's book
    // author-illustrator creating both simultaneously.

    const result = await generateInterleavedStoryPage({
      sceneDescription,
      consistencyPrompt,
      artStylePrompt,
      characterName,
      previousContext,
      imageSize: "1K",
    });

    // Extract the interleaved outputs
    const storyText = result.text;
    const imageData = result.imageData;
    const imageMimeType = result.imageMimeType;

    if (!storyText && !imageData) {
      console.error(
        `[${requestId}] Neither text nor image returned from interleaved generation`,
      );
      return Response.json(
        {
          error:
            "Interleaved generation returned no content. Please try again.",
          requestId,
        },
        { status: 502 },
      );
    }

    // Upload the generated illustration (if present)
    let imageUrl = null;
    if (imageData) {
      const dataUrl = `data:${imageMimeType};base64,${imageData}`;
      const uploadResult = await upload({ base64: dataUrl });
      if (uploadResult?.url) {
        imageUrl = uploadResult.url;
      } else {
        console.warn(
          `[${requestId}] Image upload failed, continuing with text only`,
        );
      }
    }

    console.log(`[${requestId}] ✅ Interleaved generation complete:`);
    console.log(`  Text: "${(storyText || "").slice(0, 60)}..."`);
    console.log(`  Image: ${imageUrl ? "✅ generated" : "❌ not generated"}`);
    console.log("=== INTERLEAVED STORY GENERATOR SUCCESS ===");

    return Response.json({
      text: storyText,
      imageUrl,
      sceneNumber: sceneNumber || null,
      interleaved: true, // Flag confirming this was a single interleaved API call
      requestId,
    });
  } catch (error) {
    console.error(`[${requestId}] 💥 Interleaved story error:`, error.message);
    return Response.json(
      {
        error: `Failed to generate interleaved story page: ${error.message}`,
        requestId,
      },
      { status: 500 },
    );
  }
}
