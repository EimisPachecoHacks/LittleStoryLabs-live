import { upload } from "@/app/api/utils/upload";
import { getArtStylePrompt } from "@/app/api/utils/artStylePrompts";
import { getGenAIClient, MODEL_IMAGE } from "@/app/api/utils/genai";

function getGeminiKeyDebugInfo() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const hasKey = !!GEMINI_API_KEY && String(GEMINI_API_KEY).trim().length > 0;
  const length = hasKey ? String(GEMINI_API_KEY).trim().length : 0;
  return { hasKey, length };
}

// --- NEW: robust image dimension parsing (png/jpeg/webp) ---
function readPngSize(buf) {
  if (buf.length < 24) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47
  ) {
    return null;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (!width || !height) return null;
  return { width, height };
}

function readJpegSize(buf) {
  // Basic JPEG SOF parser
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;

  let offset = 2;
  while (offset < buf.length) {
    // Find marker 0xFF
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    // Skip fill bytes
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;

    const marker = buf[offset];
    offset += 1;

    // Markers without a length
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }

    if (offset + 1 >= buf.length) break;
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2) break;

    // SOF markers
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof) {
      // segment layout: [len(2)] [precision(1)] [height(2)] [width(2)] ...
      if (offset + 7 >= buf.length) break;
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      if (!width || !height) return null;
      return { width, height };
    }

    offset += segmentLength;
  }

  return null;
}

function readWebpSize(buf) {
  if (buf.length < 30) return null;
  // RIFF....WEBP
  const riff = buf.toString("ascii", 0, 4);
  const webp = buf.toString("ascii", 8, 12);
  if (riff !== "RIFF" || webp !== "WEBP") return null;

  const chunkType = buf.toString("ascii", 12, 16);

  if (chunkType === "VP8X") {
    // width-1 at bytes 24-26 (little endian 3 bytes)
    const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    if (!w || !h) return null;
    return { width: w, height: h };
  }

  if (chunkType === "VP8L") {
    // lossless: https://developers.google.com/speed/webp/docs/riff_container
    // width  = 1 + ((b1 | ((b2 & 0x3F) << 8)))
    // height = 1 + (((b2 >> 6) | (b3 << 2) | ((b4 & 0x0F) << 10)))
    const b0 = buf[20];
    if (b0 !== 0x2f) return null; // signature for VP8L
    const b1 = buf[21];
    const b2 = buf[22];
    const b3 = buf[23];
    const b4 = buf[24];
    const width = 1 + (b1 | ((b2 & 0x3f) << 8));
    const height = 1 + ((b2 >> 6) | (b3 << 2) | ((b4 & 0x0f) << 10));
    if (!width || !height) return null;
    return { width, height };
  }

  if (chunkType === "VP8 ") {
    // lossy bitstream: keyframe header contains 0x9d 0x01 0x2a then w/h
    const start = 20;
    if (buf.length < start + 10) return null;
    if (
      buf[start + 3] !== 0x9d ||
      buf[start + 4] !== 0x01 ||
      buf[start + 5] !== 0x2a
    ) {
      return null;
    }
    const width = buf.readUInt16LE(start + 6) & 0x3fff;
    const height = buf.readUInt16LE(start + 8) & 0x3fff;
    if (!width || !height) return null;
    return { width, height };
  }

  return null;
}

function getImageSizeFromBuffer(buf) {
  return readPngSize(buf) || readWebpSize(buf) || readJpegSize(buf);
}

// Split a base64 image grid (4x2) into up to 8 individual scene images
async function splitGridIntoScenes(base64Data, mimeType, count) {
  const buf = Buffer.from(base64Data, "base64");

  const size = getImageSizeFromBuffer(buf);
  const width = size?.width || 1024;
  const height = size?.height || 512;

  // Upload the full grid first to get a URL
  const dataUrl = `data:${mimeType};base64,${base64Data}`;
  const gridUpload = await upload({ base64: dataUrl });
  const gridUrl = gridUpload?.url;
  if (!gridUrl) {
    throw new Error("Failed to upload grid image");
  }

  // IMPORTANT: Uploadcare transformations must be inserted BEFORE any existing transformations.
  // Our upload helper often returns urls like:
  //   https://ucarecdn.com/<uuid>/-/format/auto/
  // If we append crop after that, it becomes:
  //   .../-/format/auto/-/crop/...
  // which leads to bad crops.
  const parts = String(gridUrl).split("/-/");
  const baseUrl = parts[0].replace(/\/$/, "");
  const existingTransforms = parts
    .slice(1)
    .map((t) => String(t).replace(/\/+$/, ""))
    .filter(Boolean);

  const ensureFormat = (list) => {
    const hasFormat = list.some((t) => t.startsWith("format/"));
    return hasFormat ? list : [...list, "format/auto"];
  };

  // We expect a 4x2 grid (8). We'll still return only `count` images.
  const cols = 4;
  const rows = 2;

  // Small inset to avoid capturing divider lines.
  const insetPx = Math.max(
    0,
    Math.floor(Math.min(width / cols, height / rows) * 0.02),
  );

  const out = [];
  for (let i = 0; i < Math.min(count, cols * rows); i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;

    const x0 = Math.round((width * col) / cols);
    const x1 = Math.round((width * (col + 1)) / cols);
    const y0 = Math.round((height * row) / rows);
    const y1 = Math.round((height * (row + 1)) / rows);

    const cropW = Math.max(8, x1 - x0 - insetPx * 2);
    const cropH = Math.max(8, y1 - y0 - insetPx * 2);
    const cropX = x0 + insetPx;
    const cropY = y0 + insetPx;

    const cropTransform = `crop/${cropW}x${cropH}/${cropX},${cropY}`;
    const finalTransforms = ensureFormat([
      cropTransform,
      ...existingTransforms,
    ]);

    const transformedUrl = `${baseUrl}/-/${finalTransforms.join("/-/")}/`;
    out.push(transformedUrl);
  }

  return out;
}

export async function POST(request) {
  const requestId = `batch-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try {
    console.log("=== CARTOONIST BATCH START (GenAI SDK) ===");
    console.log("requestId:", requestId);
    console.log("Gemini key debug:", getGeminiKeyDebugInfo());

    const body = await request.json();
    const { scenes: sceneDescriptions, consistencyPrompt, artStyle } = body;

    if (!Array.isArray(sceneDescriptions) || sceneDescriptions.length === 0) {
      return Response.json(
        { error: "scenes array is required", requestId },
        { status: 400 },
      );
    }

    const scenesToGenerate = sceneDescriptions.slice(0, 8);

    // Build the batch prompt
    const consistencyLine = consistencyPrompt
      ? `Character consistency (must follow exactly in ALL scenes): ${consistencyPrompt}\n\n`
      : "";

    const stylePrompt = getArtStylePrompt(artStyle);

    const scenePrompts = scenesToGenerate
      .map((desc, idx) => `Scene ${idx + 1}: ${desc}`)
      .join("\n\n");

    const fullPrompt = `Create ONE image that is a clean 4x2 grid (4 columns, 2 rows) of storybook illustrations.\n\nStyle: ${stylePrompt} Suitable for ages 4-8.\n\n${consistencyLine}${scenePrompts}\n\nIMPORTANT LAYOUT RULES:\n- The image MUST be a 4x2 grid (even if fewer than 8 scenes, leave empty slots at the end)\n- Each cell must be the exact same size\n- Use clear dividers (thin lines) between cells\n- No outer margin/padding around the grid (grid touches the edges)\n- Maintain the SAME character appearance across all scenes\n\nCRITICAL ORDERING RULES (do not mix scenes):\n- Scene 1 must be the TOP-LEFT cell\n- Scene 2 next to it (top row, second cell), then Scene 3, then Scene 4\n- Scene 5 begins the BOTTOM-LEFT cell, then Scene 6, Scene 7, Scene 8\n\nCRITICAL DIALOGUE BUBBLE RULES (these are used for later voice scripts):\n- Every scene cell MUST contain readable speech bubbles for character dialogue.\n- Use speech bubbles for character lines (with tails pointing to the speaker).\n- Keep text SHORT: 1–2 short speech bubbles per scene.\n- Use simple, high-contrast hand-lettering (large, NOT cursive).\n- Do NOT add labels, watermarks, titles, or extra decorative words. Only dialogue text inside bubbles.`;

    console.log(
      `Calling model: ${MODEL_IMAGE} for BATCH image generation via GenAI SDK (${scenesToGenerate.length} scenes)`,
    );

    // Use @google/genai SDK instead of raw fetch
    const ai = getGenAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_IMAGE,
      contents: fullPrompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: {
          imageSize: "1K",
        },
      },
    });

    let base64Data = null;
    let mimeType = "image/png";

    const candidate = response?.candidates?.[0];
    const part = candidate?.content?.parts?.[0];

    if (part?.inlineData) {
      base64Data = part.inlineData.data;
      mimeType = part.inlineData.mimeType || "image/png";
    }

    if (!base64Data) {
      console.log(
        "GenAI SDK text output (no image found):",
        response?.text || "none",
      );
      return Response.json(
        {
          error:
            "Batch image generation did not return an image. Please try again.",
          requestId,
        },
        { status: 502 },
      );
    }

    console.log("Grid image received, splitting into individual scenes...");

    const sceneImageUrls = await splitGridIntoScenes(
      base64Data,
      mimeType,
      scenesToGenerate.length,
    );

    console.log(
      `=== CARTOONIST BATCH SUCCESS - Generated ${sceneImageUrls.length} scenes ===`,
    );

    return Response.json({
      imageUrls: sceneImageUrls,
      count: sceneImageUrls.length,
    });
  } catch (error) {
    console.error("Error in Cartoonist batch agent:", { requestId, error });
    return Response.json(
      {
        error:
          `Failed to generate batch illustrations. ${error?.message || ""}`.trim(),
        requestId,
      },
      { status: 500 },
    );
  }
}
