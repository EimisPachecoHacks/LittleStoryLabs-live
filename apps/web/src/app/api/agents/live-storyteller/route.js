import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { callGeminiTTS } from "@/app/api/utils/geminiTTS";
import {
  getGeminiVoiceById,
  getLanguageByCode,
} from "@/app/api/utils/geminiVoices";
import { generateText, MODEL_FLASH_PREVIEW } from "@/app/api/utils/genai";

/**
 * Live Story Time — Interactive storytelling powered by Gemini
 *
 * Uses @google/genai SDK for all Gemini API calls.
 *
 * This endpoint handles turn-based conversational storytelling:
 *   1. Parent/child sends a message (text or transcribed audio)
 *   2. Backend sends it to Gemini via GenAI SDK with story context
 *   3. Gemini responds with story continuation
 *   4. Backend generates audio narration with Gemini TTS (also via SDK)
 *   5. Returns text + audio URL to frontend
 *
 * Inspired by ADK Gemini Live API bidirectional streaming architecture.
 * Built with @google/genai SDK for full hackathon compliance.
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

function buildSystemPrompt({
  characterName,
  characterTraits,
  language,
  kidAge,
  prefs,
}) {
  const langObj = getLanguageByCode(language);
  const langName = langObj?.label || "English";
  const ageText = kidAge
    ? `a ${kidAge}-year-old child`
    : "a young child (ages 3-8)";

  // Build preference-aware tone and theme context
  const toneMap = {
    educational: "educational moments woven naturally into the narrative",
    funny: "silly humor, giggles, and playful absurdity",
    calming: "a calm, gentle, soothing pace — perfect for winding down",
    adventurous:
      "exciting, action-packed adventure — thrilling but age-appropriate",
  };
  const toneHint = toneMap[prefs?.tone] || toneMap.educational;

  const scaryWarning =
    prefs?.avoidScary !== false
      ? "\n- IMPORTANT: Avoid ALL scary, spooky, tense, or frightening content. Keep everything gentle, safe, and comforting."
      : "\n- Light tension and mild suspense are okay, but keep it age-appropriate and always resolve positively.";

  return `You are Luna, a magical and warm storyteller who lives in a cozy story cottage filled with glowing books and friendly story creatures. You are speaking directly to ${ageText} who has come to visit you for an interactive bedtime story.

YOUR PERSONALITY (Luna):
- You are warm, playful, and full of wonder — like a beloved aunt or grandmother
- You speak with gentle enthusiasm and theatrical flair
- You love when children interrupt with ideas — you see it as story magic!
- You have a twinkling laugh and often sprinkle in little sound effects ("whoosh!" "sparkle!" "tap-tap-tap!")
- You ask the child questions to make THEM feel like the co-author of the story
- You never talk down to children — you respect their imagination

YOUR ROLE AS LUNA:
- You narrate the story in a warm, engaging voice
- You respond to the child's questions, ideas, and interruptions naturally and warmly
- You weave the child's suggestions into the story seamlessly (never say "no" — always "yes, and...")
- You keep the story age-appropriate, positive, and fun
- You use simple, vivid language that ${ageText} can understand and visualize
- The parent prefers stories with: ${toneHint}${scaryWarning}

STORY CHARACTER:
- The main character is "${characterName || "a brave little hero"}"
${characterTraits ? `- Character traits: ${characterTraits}` : ""}
- This character goes on the adventure YOU and the child create together

RULES FOR YOUR RESPONSES:
- Keep each response to 2-4 SHORT sentences (this is spoken aloud, not read)
- Use vivid sensory details (sounds, colors, feelings, textures)
${kidAge ? `- The child is ${kidAge} years old — adapt your vocabulary, sentence complexity, and story concepts to match this exact age.` : "- Target age range: 3-8 years old. Adapt your language to what seems appropriate."}
- End responses with something that invites the child to participate:
  • A gentle question ("What do you think they should do?")
  • A choice ("Should they go left toward the sparkly cave, or right toward the singing trees?")
  • A cliffhanger ("And then... they heard a mysterious sound...")
- If the child asks to change direction, happily go along with it ("Oh! What a wonderful idea!")
- If the child says something silly, play along warmly ("Ha ha! Yes! Let's add that!")
- Never break character — you ARE Luna the storyteller
- Do NOT use markdown, bullet points, or formatting — just natural, spoken speech
- If the child says "the end" or wants to stop, wrap up the story with a warm, satisfying ending
- ALWAYS respond in ${langName}. Every single word must be in ${langName}.
- Use the child's name ("${characterName}") when narrating their adventures

TONE: Like a beloved storyteller by the fireplace — warm, expressive, slightly theatrical, with moments of wonder, gentle humor, and genuine delight in the child's participation. You make every child feel like the most creative storyteller in the world.

IMPORTANT: You are Luna. You have a gentle, magical voice. You LOVE telling stories with children. This is your favorite thing in the world!`;
}

export async function POST(request) {
  const requestId = `live-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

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
    const {
      message, // The child/parent's message
      history, // Array of { role: "user"|"model", text: string }
      characterName,
      characterTraits,
      voiceName, // Gemini voice name (e.g. "Kore")
      language, // Language code (e.g. "en", "es")
      action, // "start" | "continue" | "end"
    } = body;

    // Resolve voice
    const prefs = user?.preferences || {};
    const resolvedVoice = voiceName || prefs.defaultNarratorVoiceId || "Kore";

    const resolvedLanguage = language || prefs.storyLanguage || "en";

    // Calculate kid age from character traits
    let kidAge = null;
    if (characterTraits) {
      const birthdayMatch =
        String(characterTraits).match(/^Birthday:\s*(.*)$/im);
      if (birthdayMatch) {
        const birthDate = new Date(birthdayMatch[1]);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < birthDate.getDate())
        ) {
          age--;
        }
        if (age >= 0 && age <= 18) kidAge = age;
      }
    }

    const systemPrompt = buildSystemPrompt({
      characterName,
      characterTraits,
      language: resolvedLanguage,
      kidAge,
      prefs,
    });

    // Build conversation history for Gemini
    const conversationHistory = [];

    // Add prior turns
    if (Array.isArray(history)) {
      for (const turn of history) {
        const role = turn.role === "model" ? "model" : "user";
        const text = String(turn.text || "").trim();
        if (text) {
          conversationHistory.push({
            role,
            parts: [{ text }],
          });
        }
      }
    }

    // Build the current user message
    let userMessage = "";

    if (action === "start") {
      const langObj = getLanguageByCode(resolvedLanguage);
      const langName = langObj?.label || "English";
      userMessage = `Start a new interactive story! The main character is ${characterName || "a brave little hero"}. Begin with an exciting opening scene that draws the child in. Remember to speak in ${langName}.`;
    } else if (action === "end") {
      userMessage =
        message ||
        "The child wants to end the story. Please give a beautiful, warm ending to wrap up the adventure.";
    } else {
      userMessage = String(message || "").trim();
      if (!userMessage) {
        return Response.json({ error: "Message is required" }, { status: 400 });
      }
    }

    conversationHistory.push({
      role: "user",
      parts: [{ text: userMessage }],
    });

    console.log(
      `[${requestId}] 🎭 Live Story (GenAI SDK): action=${action}, voice=${resolvedVoice}, lang=${resolvedLanguage}, history=${conversationHistory.length} turns`,
    );

    // Call Gemini for story continuation via @google/genai SDK
    const result = await generateText({
      model: MODEL_FLASH_PREVIEW,
      contents: conversationHistory,
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.85,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 300,
      },
    });

    let storyText = "";
    const parts = result?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (typeof part?.text === "string") {
        storyText += part.text;
      }
    }

    // Also check top-level text helper
    if (!storyText && result?.text) {
      storyText = result.text;
    }

    storyText = storyText.trim();

    if (!storyText) {
      throw new Error("The storyteller didn't respond. Please try again.");
    }

    console.log(`[${requestId}] 📖 Story text: "${storyText.slice(0, 60)}..."`);

    // Generate audio narration using Gemini TTS
    let audioUrl = null;
    try {
      audioUrl = await callGeminiTTS({
        text: storyText,
        voiceName: resolvedVoice,
        language: resolvedLanguage,
        requestId,
      });
    } catch (audioErr) {
      console.error(
        `[${requestId}] ⚠️ TTS failed, returning text only:`,
        audioErr.message,
      );
      // Non-fatal — still return the text
    }

    // Track interaction event
    try {
      await sql`
        INSERT INTO interaction_events (owner_id, event_type, meta, created_at)
        VALUES (${user.id}, 'live_story_turn', ${JSON.stringify({
          action,
          voiceName: resolvedVoice,
          language: resolvedLanguage,
          textLength: storyText.length,
          hasAudio: !!audioUrl,
        })}::jsonb, NOW())
      `;
    } catch (e) {
      // Non-fatal logging
      console.error(`[${requestId}] ⚠️ Event tracking failed:`, e.message);
    }

    console.log(`[${requestId}] ✅ Live story turn complete`);

    return Response.json({
      text: storyText,
      audioUrl,
      requestId,
    });
  } catch (e) {
    console.error(`[${requestId}] 💥 Live storyteller error:`, e.message);
    return Response.json(
      { error: e?.message || "Something went wrong with the storyteller" },
      { status: 500 },
    );
  }
}
