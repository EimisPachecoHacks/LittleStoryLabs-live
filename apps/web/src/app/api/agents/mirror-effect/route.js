import { auth } from "@/auth";
import upload from "@/app/api/utils/upload";
import { generateImageWithText, MODEL_MIRROR } from "@/app/api/utils/genai";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { imageBase64, effectPrompt, effectName, tabName } =
      await request.json();

    if (!imageBase64 || !effectPrompt) {
      return Response.json(
        { error: "Missing image or effect prompt" },
        { status: 400 },
      );
    }

    // Strip data URL prefix if present
    let cleanBase64 = imageBase64;
    let mimeType = "image/jpeg";
    if (imageBase64.startsWith("data:")) {
      const parts = imageBase64.split(",");
      const header = parts[0];
      cleanBase64 = parts[1];
      const mimeMatch = header.match(/data:([^;]+)/);
      if (mimeMatch) mimeType = mimeMatch[1];
    }

    // Call Gemini via @google/genai SDK for image editing
    const result = await generateImageWithText({
      model: MODEL_MIRROR,
      contents: [
        {
          role: "user",
          parts: [
            { text: effectPrompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
    });

    const generatedImage = result.images[0];

    if (!generatedImage?.data) {
      // Maybe the model returned text only
      console.error("[mirror-effect] No image in response. Text:", result.text);
      return Response.json(
        {
          error:
            "The magic mirror couldn't create that effect. Try a different one!",
        },
        { status: 422 },
      );
    }

    // Upload the generated image
    const dataUrl = `data:${generatedImage.mimeType};base64,${generatedImage.data}`;
    const uploadResult = await upload({ base64: dataUrl });

    if (uploadResult.error) {
      console.error("[mirror-effect] Upload error:", uploadResult.error);
      return Response.json({
        imageUrl: dataUrl,
        effectName: effectName || "Mirror Effect",
        tabName: tabName || "touchup",
      });
    }

    return Response.json({
      imageUrl: uploadResult.url,
      effectName: effectName || "Mirror Effect",
      tabName: tabName || "touchup",
    });
  } catch (err) {
    console.error("[mirror-effect] Server error:", err);
    return Response.json(
      { error: err.message || "Something went wrong" },
      { status: 500 },
    );
  }
}
