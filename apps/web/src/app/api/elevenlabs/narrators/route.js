import { auth } from "@/auth";
import {
  getGeminiNarrators,
  getSupportedLanguages,
} from "@/app/api/utils/geminiVoices";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const narrators = getGeminiNarrators();
    const languages = getSupportedLanguages();

    return Response.json({ narrators, languages });
  } catch (e) {
    console.error("/api/elevenlabs/narrators error", e);
    return Response.json(
      { error: e?.message || "Could not load narrator voices" },
      { status: 500 },
    );
  }
}
