import { upload } from "@/app/api/utils/upload";
import { generateImageWithText, MODEL_IMAGE } from "@/app/api/utils/genai";

export async function POST(request) {
  const requestId = `avatar-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== KID AVATAR GENERATOR START (GenAI SDK) ===");

    const body = await request.json();
    const { imageUrl, childName } = body;

    if (!imageUrl) {
      return Response.json(
        { error: "imageUrl is required", requestId },
        { status: 400 },
      );
    }

    // 1. Fetch the child's photo and convert to base64 for Gemini
    console.log("Fetching child image:", imageUrl);
    const imageResp = await fetch(imageUrl);
    if (!imageResp.ok) {
      throw new Error(`Failed to fetch image: ${imageResp.statusText}`);
    }
    const arrayBuffer = await imageResp.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = imageResp.headers.get("content-type") || "image/png";

    // 2. Generate avatar
    const safeName = childName || "the child";

    const prompt = `Look at this photo of a real child. Create a cute, adorable chibi-style cartoon avatar based on this child's appearance.

CRITICAL REQUIREMENTS:
- The avatar must have small, cute fairy/angel wings on their back (translucent, sparkly, pastel-colored butterfly or fairy wings)
- Match the child's key features: hair color, hair style, skin tone, and eye color from the photo
- Chibi proportions: big round head, small body, oversized expressive eyes
- Warm, friendly expression with a big smile
- Simple, clean outfit in soft pastel colors
- The avatar should be in a flying/floating pose with wings spread out
- Watercolor children's storybook illustration style
- Full body visible including the wings, centered in the frame
- The style should be magical, dreamy, and child-friendly (ages 3-8)

BACKGROUND REQUIREMENTS (EXTREMELY IMPORTANT — DO NOT IGNORE):
- The background MUST be PURE SOLID WHITE (#FFFFFF) with ABSOLUTELY NOTHING else
- NO clouds, NO stars, NO sparkles, NO confetti, NO dots, NO gradients, NO shadows on the background
- NO cream color, NO off-white, NO beige, NO pale blue — ONLY pure white #FFFFFF
- NO floor, NO ground shadow, NO border, NO frame, NO vignette
- The character must be completely isolated as if cut out on a white canvas
- Think of it like a PNG sticker on a white background — NOTHING but the character
- NO text, NO labels, NO watermarks
- Character name: ${safeName}`;

    console.log(
      `Calling model: ${MODEL_IMAGE} for avatar generation via GenAI SDK`,
    );

    // Use @google/genai SDK for interleaved TEXT+IMAGE generation
    const result = await generateImageWithText({
      model: MODEL_IMAGE,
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
      imageSize: "1K",
    });

    const imageData = result.images[0];

    if (!imageData?.data) {
      console.log("GenAI SDK output (no image):", result.text);
      return Response.json(
        {
          error: "Avatar generation did not return an image. Please try again.",
          requestId,
        },
        { status: 502 },
      );
    }

    // 3. Upload the generated avatar
    const dataUrl = `data:${imageData.mimeType};base64,${imageData.data}`;
    const uploadResult = await upload({ base64: dataUrl });

    if (!uploadResult?.url) {
      return Response.json(
        { error: "Failed to upload generated avatar.", requestId },
        { status: 500 },
      );
    }

    console.log("=== KID AVATAR GENERATOR SUCCESS ===");
    return Response.json({ avatarUrl: uploadResult.url });
  } catch (error) {
    console.error("Error in kid-avatar agent:", { requestId, error });
    return Response.json(
      {
        error: `Failed to generate avatar. ${error?.message || ""}`.trim(),
        requestId,
      },
      { status: 500 },
    );
  }
}
