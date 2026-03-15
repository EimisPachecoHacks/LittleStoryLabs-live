import {
  generateText,
  MODEL_FLASH_PREVIEW,
  MODEL_IMAGE,
} from "@/app/api/utils/genai";

export async function GET() {
  const results = {
    timestamp: new Date().toISOString(),
    geminiKeyPresent: !!process.env.GEMINI_API_KEY,
    geminiKeyLength: process.env.GEMINI_API_KEY
      ? process.env.GEMINI_API_KEY.trim().length
      : 0,
    textModel: MODEL_FLASH_PREVIEW,
    imageModel: MODEL_IMAGE,
    textTest: null,
    textError: null,
  };

  // Test 1: Text generation (story architect model)
  try {
    const startMs = Date.now();
    const response = await generateText({
      model: MODEL_FLASH_PREVIEW,
      contents: "Reply with exactly: GEMINI_OK",
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 20,
      },
    });

    const elapsed = Date.now() - startMs;
    const text = (response?.text || "").trim();

    results.textTest = {
      success: true,
      response: text,
      elapsedMs: elapsed,
    };
  } catch (e) {
    results.textTest = { success: false };
    results.textError = e?.message || String(e);
  }

  const allOk = results.geminiKeyPresent && results.textTest?.success;

  return Response.json(
    { ok: allOk, ...results },
    { status: allOk ? 200 : 503 },
  );
}
