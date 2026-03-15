import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";
import { callGeminiTTS } from "@/app/api/utils/geminiTTS";

export async function POST(request) {
  try {
    const body = await request.json();
    const { text, voiceId } = body;

    if (!text || !String(text).trim()) {
      return Response.json({ error: "Text is required" }, { status: 400 });
    }

    // Resolve voice and language from user preferences
    let resolvedVoiceName = voiceId ? String(voiceId) : "";
    let resolvedLanguage = "en";

    try {
      const session = await auth();
      if (session?.user?.email) {
        const [row] = await sql`
            SELECT preferences
            FROM auth_users
            WHERE email = ${session.user.email}
            LIMIT 1
          `;
        const pref = row?.preferences?.defaultNarratorVoiceId;
        if (!resolvedVoiceName && pref) {
          resolvedVoiceName = String(pref);
        }
        if (row?.preferences?.storyLanguage) {
          resolvedLanguage = row.preferences.storyLanguage;
        }
      }
    } catch (e) {
      // Non-fatal: fall back to defaults.
      console.error("Narrator preference lookup failed", e);
    }

    const voiceName = resolvedVoiceName || "Kore"; // Default warm voice

    const audioUrl = await callGeminiTTS({
      text: String(text),
      voiceName,
      language: resolvedLanguage,
      requestId: `narrator-${Date.now()}`,
    });

    return Response.json({ audioUrl, mimeType: "audio/wav" });
  } catch (error) {
    console.error("Narrator error:", error);
    return Response.json(
      { error: error?.message || "Failed to generate narration" },
      { status: 500 },
    );
  }
}
