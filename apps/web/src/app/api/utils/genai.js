/**
 * Google Gemini REST API — Central Client for LittleStoryLab
 *
 * All Gemini API calls in this app go through direct REST API fetch calls.
 * This provides a unified interface for all agents without requiring
 * the @google/genai SDK package.
 *
 * Architecture:
 *   - generateText() — text, vision, structured JSON, function calling
 *   - generateImageWithText() — interleaved IMAGE+TEXT output
 *   - generateInterleavedStoryPage() — interleaved story pages
 *   - generateAudio() — TTS
 *   - getLiveApiConfig() — Live API bidirectional streaming config
 *
 * All agents are powered by Google Gemini models via the REST API.
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

// ─── Model Constants ───────────────────────────────────────────────

/** Text generation, structured JSON, function calling */
export const MODEL_FLASH = "gemini-3-flash-preview";

/** Fast text generation (story architect, vision analysis, heart lessons) */
export const MODEL_FLASH_PREVIEW = "gemini-3-flash-preview";

/** Image generation — supports interleaved TEXT+IMAGE output */
export const MODEL_IMAGE = "gemini-3-pro-image-preview";

/** Text-to-speech via generateContent with AUDIO modality */
export const MODEL_TTS = "gemini-2.5-flash-preview-tts";

/** Live API native audio model for real-time voice sessions */
export const MODEL_LIVE_AUDIO =
  "models/gemini-2.5-flash-native-audio-preview-12-2025";

/** Mirror effect image editing */
export const MODEL_MIRROR = "gemini-3-pro-image-preview";

// ─── Internal: Raw REST API call ────────────────────────────────────

function getApiKey() {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add it to your environment variables.",
    );
  }
  return GEMINI_API_KEY;
}

/**
 * Make a raw generateContent call to the Gemini REST API.
 */
async function callGenerateContent({ model, requestBody }) {
  const apiKey = getApiKey();
  const url = `${BASE_URL}/models/${model}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Gemini API error [${res.status}] ${res.statusText}: ${errText}`,
    );
  }

  return res.json();
}

// ─── Compatibility: getGenAIClient ──────────────────────────────────

/**
 * Returns an object with a compatible .models.generateContent() interface
 * that uses fetch under the hood, so existing code that calls
 * `ai.models.generateContent(...)` continues to work.
 */
export function getGenAIClient() {
  getApiKey(); // validate key exists

  return {
    models: {
      generateContent: async ({ model, contents, config }) => {
        const requestBody = {};

        // Handle contents — can be a string or structured array
        if (typeof contents === "string") {
          requestBody.contents = [
            { role: "user", parts: [{ text: contents }] },
          ];
        } else if (Array.isArray(contents)) {
          requestBody.contents = contents;
        } else if (contents && typeof contents === "object") {
          requestBody.contents = [contents];
        }

        // Map config to REST API format
        if (config) {
          const generationConfig = {};

          if (config.responseModalities) {
            generationConfig.responseModalities = config.responseModalities;
          }
          if (config.responseMimeType) {
            generationConfig.responseMimeType = config.responseMimeType;
          }
          if (config.responseSchema) {
            generationConfig.responseSchema = config.responseSchema;
          }
          if (config.temperature !== undefined) {
            generationConfig.temperature = config.temperature;
          }
          if (config.topK !== undefined) {
            generationConfig.topK = config.topK;
          }
          if (config.topP !== undefined) {
            generationConfig.topP = config.topP;
          }
          if (config.maxOutputTokens !== undefined) {
            generationConfig.maxOutputTokens = config.maxOutputTokens;
          }
          if (config.imageConfig) {
            generationConfig.imageConfig = config.imageConfig;
          }
          if (config.speechConfig) {
            generationConfig.speechConfig = config.speechConfig;
          }

          if (Object.keys(generationConfig).length > 0) {
            requestBody.generationConfig = generationConfig;
          }

          if (config.systemInstruction) {
            if (typeof config.systemInstruction === "string") {
              requestBody.systemInstruction = {
                parts: [{ text: config.systemInstruction }],
              };
            } else {
              requestBody.systemInstruction = config.systemInstruction;
            }
          }

          if (config.tools) {
            requestBody.tools = config.tools;
          }

          if (config.toolConfig) {
            requestBody.toolConfig = config.toolConfig;
          }
        }

        const response = await callGenerateContent({ model, requestBody });

        // Add a convenience .text property to match SDK behavior
        let textContent = null;
        const candidates = response?.candidates || [];
        const parts = candidates[0]?.content?.parts || [];
        for (const part of parts) {
          if (part?.text) {
            textContent = (textContent || "") + part.text;
          }
        }
        response.text = textContent;

        return response;
      },
    },
  };
}

/**
 * Get the raw API key for Live API WebSocket connections.
 */
export function getGeminiApiKey() {
  return getApiKey();
}

// ─── Helper: Generate Text Content ─────────────────────────────────

/**
 * Generate text content using the Gemini REST API.
 */
export async function generateText({
  model = MODEL_FLASH_PREVIEW,
  contents,
  systemInstruction,
  generationConfig = {},
  tools,
  toolConfig,
}) {
  const requestBody = {};

  // Handle contents
  if (Array.isArray(contents)) {
    requestBody.contents = contents;
  } else if (typeof contents === "string") {
    requestBody.contents = [{ role: "user", parts: [{ text: contents }] }];
  }

  // Generation config
  const genConfig = { ...generationConfig };
  if (Object.keys(genConfig).length > 0) {
    requestBody.generationConfig = genConfig;
  }

  // System instruction
  if (systemInstruction) {
    if (typeof systemInstruction === "string") {
      requestBody.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    } else {
      requestBody.systemInstruction = systemInstruction;
    }
  }

  // Tools (function calling)
  if (tools) {
    requestBody.tools = tools;
  }
  if (toolConfig) {
    requestBody.toolConfig = toolConfig;
  }

  const response = await callGenerateContent({ model, requestBody });

  // Add convenience .text property
  let textContent = null;
  const candidates = response?.candidates || [];
  const parts = candidates[0]?.content?.parts || [];
  for (const part of parts) {
    if (part?.text) {
      textContent = (textContent || "") + part.text;
    }
  }
  response.text = textContent;

  return response;
}

// ─── Helper: Generate Image (Interleaved TEXT+IMAGE) ────────────────

/**
 * Generate an image using Gemini's native interleaved output.
 * Returns both text and image parts from a single API call.
 */
export async function generateImageWithText({
  model = MODEL_IMAGE,
  prompt,
  contents,
  imageSize = "1K",
}) {
  let finalContents;
  if (typeof prompt === "string") {
    finalContents = [{ role: "user", parts: [{ text: prompt }] }];
  } else if (Array.isArray(contents)) {
    finalContents = contents;
  } else if (contents) {
    finalContents = [contents];
  } else if (typeof prompt === "object" && prompt) {
    finalContents = Array.isArray(prompt) ? prompt : [prompt];
  }

  const requestBody = {
    contents: finalContents,
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
    },
  };

  const response = await callGenerateContent({ model, requestBody });

  // Parse the interleaved response into structured parts
  const result = {
    text: null,
    images: [],
    rawParts: [],
  };

  const candidates = response?.candidates || [];
  const parts = candidates[0]?.content?.parts || [];

  for (const part of parts) {
    result.rawParts.push(part);

    if (part?.text) {
      result.text = (result.text || "") + part.text;
    }

    if (part?.inlineData) {
      result.images.push({
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType || "image/png",
      });
    }
  }

  return result;
}

// ─── Helper: Generate Interleaved Story Page ────────────────────────

/**
 * Generate a complete story page with text AND illustration in ONE call.
 */
export async function generateInterleavedStoryPage({
  sceneDescription,
  consistencyPrompt,
  artStylePrompt,
  characterName,
  previousContext,
  imageSize = "1K",
}) {
  const contextLine = previousContext
    ? `Previous story context: ${previousContext}\n\n`
    : "";

  const consistencyLine = consistencyPrompt
    ? `Character consistency rules: ${consistencyPrompt}\n\n`
    : "";

  const prompt = `You are creating a children's storybook page. Generate BOTH the story text AND its matching illustration together.

${contextLine}${consistencyLine}Art style: ${artStylePrompt || "Warm watercolor children's book illustration"}

Scene: ${sceneDescription}
Character: ${characterName || "the main character"}

INSTRUCTIONS:
1. First, write 2-3 sentences of warm, engaging story narration for this scene (suitable for ages 4-8)
2. Then, generate a beautiful illustration that perfectly matches the text you just wrote

The text and image should feel like they belong on the same page of a children's book — visually and narratively coherent because YOU created both together.

CRITICAL: Generate BOTH text AND an image. The text comes first, then the illustration.`;

  const requestBody = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  };

  let response;
  try {
    response = await callGenerateContent({
      model: MODEL_IMAGE,
      requestBody,
    });
  } catch (err) {
    const msg = err?.message || String(err);
    console.error("[generateInterleavedStoryPage] Gemini API error:", msg);
    throw new Error(`Gemini interleaved generation failed: ${msg}`);
  }

  const result = {
    text: null,
    imageData: null,
    imageMimeType: null,
  };

  const candidates = response?.candidates || [];
  const parts = candidates[0]?.content?.parts || [];

  for (const part of parts) {
    if (part?.text) {
      result.text = (result.text || "") + part.text;
    }
    if (part?.inlineData && !result.imageData) {
      result.imageData = part.inlineData.data;
      result.imageMimeType = part.inlineData.mimeType || "image/png";
    }
  }

  return result;
}

// ─── Helper: Generate Audio (TTS) ──────────────────────────────────

/**
 * Generate TTS audio using the Gemini REST API.
 */
export async function generateAudio({
  text,
  voiceName = "Kore",
  systemPrompt,
}) {
  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${text}` : text;

  const requestBody = {
    contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  };

  const response = await callGenerateContent({
    model: MODEL_TTS,
    requestBody,
  });

  // Extract audio data from response
  const candidates = response?.candidates || [];
  const parts = candidates[0]?.content?.parts || [];

  for (const part of parts) {
    if (part?.inlineData?.mimeType?.startsWith("audio/")) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType,
      };
    }
  }

  return null;
}

// ─── Live API Config ────────────────────────────────────────────────

/**
 * Get the WebSocket URL and config for a Gemini Live API session.
 */
export function getLiveApiConfig() {
  const apiKey = getApiKey();

  return {
    wsUrl: `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`,
    model: MODEL_LIVE_AUDIO,
  };
}

export default getGenAIClient;
