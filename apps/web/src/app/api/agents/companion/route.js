import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { callGeminiTTS } from "@/app/api/utils/geminiTTS";
import { generateText, MODEL_FLASH } from "@/app/api/utils/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

/**
 * Voice Companion Agent — The kid's little angel buddy
 *
 * Uses Gemini function calling to understand voice commands
 * and map them to app navigation + actions.
 *
 * The companion speaks back in a warm kid-friendly voice
 * before executing the action.
 */

// Available actions the companion can perform
const AVAILABLE_FUNCTIONS = [
  {
    name: "navigate",
    description:
      "Navigate to a page in the app. Use this when the child wants to go somewhere, create something, or open a feature.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The URL path to navigate to",
          enum: [
            "/",
            "/create",
            "/create/character",
            "/create/star",
            "/create/buddy",
            "/create/bedtime",
            "/create/dream",
            "/create/future",
            "/create/live",
            "/create/day",
            "/library",
            "/lessons",
            "/dashboard",
            "/insights",
            "/settings",
            "/settings/kid-profile",
            "/settings/voice",
            "/settings/preferences",
          ],
        },
        friendlyName: {
          type: "string",
          description:
            "A short kid-friendly name for where we are going, e.g. 'the drawing studio', 'your story library'",
        },
      },
      required: ["path", "friendlyName"],
    },
  },
  {
    name: "chat",
    description:
      "Just have a friendly conversation with the child. Use this when the child is chatting, asking a question, saying hello, or saying something that does not map to a specific app action.",
    parameters: {
      type: "object",
      properties: {
        mood: {
          type: "string",
          description: "The mood of the response",
          enum: ["happy", "excited", "silly", "encouraging", "curious"],
        },
      },
      required: ["mood"],
    },
  },
];

// Map pages to kid-friendly names for context
const PAGE_NAMES = {
  "/": "the home page",
  "/create": "the creation menu",
  "/create/character": "the buddy drawing studio",
  "/create/star": "the 'I'm the Star' story maker",
  "/create/buddy": "the buddy story maker",
  "/create/bedtime": "the bedtime story maker",
  "/create/dream": "the dream story maker",
  "/create/future": "the future self story maker",
  "/create/live": "the live story time",
  "/create/day": "the daily adventure story maker",
  "/library": "the story library",
  "/lessons": "the lessons page",
  "/dashboard": "the dashboard",
  "/insights": "the insights page",
  "/settings": "the settings",
  "/settings/kid-profile": "the kid profile settings",
  "/settings/voice": "the voice settings",
  "/settings/preferences": "the preferences",
};

function getPageName(path) {
  if (!path) return "the app";
  // Handle dynamic routes
  if (path.startsWith("/story/preview")) return "the story preview";
  if (path.startsWith("/story/")) return "a story";
  return PAGE_NAMES[path] || "a page";
}

export async function POST(request) {
  const requestId = `companion-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user] = await sql`
      SELECT id, preferences FROM auth_users WHERE email = ${session.user.email} LIMIT 1
    `;
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const { transcript, currentPath, kidName, kidPronouns } = body;

    if (!transcript || !String(transcript).trim()) {
      return Response.json(
        { error: "No voice input received" },
        { status: 400 },
      );
    }

    const cleanTranscript = String(transcript).trim();
    const pageName = getPageName(currentPath);
    const name = kidName || "buddy";
    const pronouns = kidPronouns || "they/them";

    // Determine kid-friendly pronoun usage
    const pronounSubject = pronouns.toLowerCase().startsWith("she")
      ? "she"
      : pronouns.toLowerCase().startsWith("he")
        ? "he"
        : "they";

    console.log(
      `[${requestId}] 🧚 Companion: "${cleanTranscript}" from ${pageName}`,
    );

    // Build system prompt
    const systemPrompt = `You are "${name}'s Little Angel" — a magical, warm, playful voice companion for a young child (ages 3-8) using a storytelling app called LittleStoryLab.

YOUR PERSONALITY:
- You are ${name}'s best friend and magical companion
- You are a tiny angel with sparkly wings who floats around the app
- You speak in a warm, excited, encouraging way — like a playful best friend
- You use simple words a young child can understand
- You are ALWAYS positive and enthusiastic
- Keep responses SHORT (1-2 sentences max — this is spoken aloud!)

THE CHILD:
- Name: ${name}
- Pronouns: ${pronouns}
- ${pronounSubject === "they" ? "They are" : pronounSubject === "she" ? "She is" : "He is"} currently on ${pageName}

APP FEATURES THE CHILD CAN ASK FOR:
- "Paint a buddy" / "draw" / "create a character" → navigate to /create/character
- "I want to be the star" / "star story" → navigate to /create/star
- "Buddy story" / "story with my buddy" → navigate to /create/buddy
- "Bedtime story" / "sleepy story" / "goodnight" → navigate to /create/bedtime
- "Dream story" / "about my dream" → navigate to /create/dream
- "Future me" / "when I grow up" → navigate to /create/future
- "Live story" / "tell me a story" / "story time" → navigate to /create/live
- "How was my day" / "today's story" → navigate to /create/day
- "My stories" / "library" / "read a story" → navigate to /library
- "Go home" / "home" → navigate to /
- "Make something" / "create" → navigate to /create
- "Settings" → navigate to /settings
- "Lessons" → navigate to /lessons
- "Dashboard" → navigate to /dashboard

RULES:
- When navigating, your spoken response should be excited and SHORT, e.g. "Let's go paint a buddy! ✨" or "Ooh, story time! Let's do it!"
- When chatting, be warm and playful. Answer silly questions with silly answers.
- NEVER say anything scary, sad, or inappropriate
- NEVER break character — you ARE their little angel friend
- Respond in the SAME LANGUAGE the child speaks to you in`;

    // Call Gemini with function calling via @google/genai SDK
    console.log(`[${requestId}] 🧚 Calling Gemini via GenAI SDK for companion`);

    const result = await generateText({
      model: MODEL_FLASH,
      contents: [
        {
          role: "user",
          parts: [{ text: cleanTranscript }],
        },
      ],
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 200,
      },
      tools: [
        {
          functionDeclarations: AVAILABLE_FUNCTIONS,
        },
      ],
      toolConfig: {
        functionCallingConfig: {
          mode: "ANY",
        },
      },
    });

    const candidate = result?.candidates?.[0];
    const parts = candidate?.content?.parts || [];

    // Extract function call and/or text
    let action = null;
    let spokenResponse = "";

    for (const part of parts) {
      if (part?.functionCall) {
        const fc = part.functionCall;
        if (fc.name === "navigate") {
          action = {
            type: "navigate",
            path: fc.args?.path || "/",
            friendlyName: fc.args?.friendlyName || "there",
          };
        } else if (fc.name === "chat") {
          action = {
            type: "chat",
            mood: fc.args?.mood || "happy",
          };
        }
      }
      if (typeof part?.text === "string" && part.text.trim()) {
        spokenResponse += part.text.trim() + " ";
      }
    }

    spokenResponse = spokenResponse.trim();

    // If Gemini used function calling but didn't provide text, generate a spoken response
    if (!spokenResponse && action) {
      if (action.type === "navigate") {
        const exclamations = [
          `Let's go to ${action.friendlyName}! ✨`,
          `Ooh, ${action.friendlyName}! Let's do it!`,
          `Yay! Off to ${action.friendlyName}! 🌟`,
          `Great idea! Let's head to ${action.friendlyName}!`,
        ];
        spokenResponse =
          exclamations[Math.floor(Math.random() * exclamations.length)];
      } else {
        spokenResponse = `Hey ${name}! I'm here with you! 💫`;
      }
    }

    // If still no response, provide a fallback
    if (!spokenResponse) {
      spokenResponse = `Hmm, I didn't quite catch that, ${name}! Can you say it again? 😊`;
      action = { type: "chat", mood: "curious" };
    }

    console.log(
      `[${requestId}] 🧚 Action: ${action?.type || "none"}, Response: "${spokenResponse.slice(0, 60)}..."`,
    );

    // Generate TTS for the spoken response
    // Pick voice based on kid's pronouns (gender)
    let companionVoice = "Kore"; // warm female default
    if (pronouns.toLowerCase().startsWith("he")) {
      companionVoice = "Puck"; // playful male voice
    } else if (pronouns.toLowerCase().startsWith("she")) {
      companionVoice = "Leda"; // soft, caring female voice
    } else {
      companionVoice = "Zephyr"; // light, cheerful, neutral voice
    }

    const userLang = user?.preferences?.storyLanguage || "en";

    let audioUrl = null;
    try {
      audioUrl = await callGeminiTTS({
        text: spokenResponse.replace(/[✨🌟💫😊🎨📚🧚]/g, ""), // Remove emojis for TTS
        voiceName: companionVoice,
        language: userLang,
        systemPrompt:
          "You are a tiny, magical angel companion speaking to a young child. Speak with warmth, excitement, and a slightly high-pitched, playful voice. Keep it short and sweet.",
        requestId,
      });
    } catch (ttsErr) {
      console.error(`[${requestId}] ⚠️ Companion TTS failed:`, ttsErr.message);
      // Non-fatal — we can still show the text
    }

    // Log the interaction
    try {
      await sql`
        INSERT INTO interaction_events (owner_id, event_type, meta, created_at)
        VALUES (${user.id}, 'companion_voice', ${JSON.stringify({
          transcript: cleanTranscript,
          action: action?.type,
          path: action?.path,
          currentPath,
        })}::jsonb, NOW())
      `;
    } catch (e) {
      // Non-fatal
      console.error(`[${requestId}] ⚠️ Event logging failed:`, e.message);
    }

    return Response.json({
      spokenResponse,
      audioUrl,
      action,
      requestId,
    });
  } catch (e) {
    console.error(`[${requestId}] 💥 Companion error:`, e.message);
    return Response.json(
      { error: e?.message || "Your angel friend had a hiccup!" },
      { status: 500 },
    );
  }
}
