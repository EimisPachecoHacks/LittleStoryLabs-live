"use client";

import { useState, useEffect } from "react";
import { Plus, Loader } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { ProgressSteps } from "@/components/ProgressSteps";
import ThemeDecoration from "@/components/ThemeDecoration";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";
const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

export default function LessonsPage() {
  const { theme } = useTheme();
  const [characterId, setCharacterId] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customLesson, setCustomLesson] = useState({
    title: "",
    description: "",
  });
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get characterId from URL params
    const params = new URLSearchParams(window.location.search);
    const id = params.get("characterId");
    setCharacterId(id);

    fetchLessons();
  }, []);

  const fetchLessons = async () => {
    try {
      setLoading(true);
      console.log("Fetching lessons from /api/lessons...");
      const response = await fetch("/api/lessons");

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error response:", errorText);
        throw new Error(
          `Failed to fetch lessons: ${response.status} ${response.statusText}`,
        );
      }

      const data = await response.json();
      console.log(
        "Lessons fetched successfully:",
        data.lessons?.length,
        "lessons",
      );
      setLessons(data.lessons);
    } catch (err) {
      console.error("Error fetching lessons:", err);
      console.error("Error name:", err.name);
      console.error("Error message:", err.message);
      console.error("Error stack:", err.stack);
      setError(`Failed to load lessons: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomLesson = async () => {
    if (!customLesson.title || !customLesson.description) return;

    try {
      const response = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customLesson),
      });

      if (!response.ok) {
        throw new Error("Failed to create lesson");
      }

      const { lesson } = await response.json();
      setLessons([...lessons, lesson]);
      setCustomLesson({ title: "", description: "" });
      setShowCustomForm(false);
    } catch (err) {
      console.error("Error creating lesson:", err);
      setError("Failed to create custom lesson");
    }
  };

  const handleSelectLesson = async (lessonId) => {
    if (!characterId) {
      setError("No character selected");
      return;
    }

    try {
      setIsGenerating(true);
      setError(null);

      const response = await fetch("/api/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: parseInt(characterId),
          lessonId,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(
          `We couldn't create your story right now. (server returned ${response.status}) ${errText}`,
        );
      }

      const json = await response.json();
      const draft = json?.draft || null;
      if (!draft?.story?.title || !Array.isArray(draft?.scenes)) {
        throw new Error(
          "The story was created, but the server did not return a draft payload. Please try again.",
        );
      }

      // FIX: Voice options live in sessionStorage (set on the create pages).
      // The /api/generate-story response doesn't include them, so we merge them in here.
      let voiceOptions = {};
      try {
        const rawVoice = sessionStorage.getItem(VOICE_OPTIONS_KEY);
        if (rawVoice) {
          const parsedVoice = JSON.parse(rawVoice);
          voiceOptions = {
            includeNarration: !!parsedVoice?.includeNarration,
            voiceMode: parsedVoice?.voiceMode === "loved" ? "loved" : "default",
            selectedVoiceProfileId: parsedVoice?.selectedVoiceProfileId
              ? Number(parsedVoice.selectedVoiceProfileId)
              : null,
          };
        }
      } catch {
        voiceOptions = {};
      }

      // Backwards compatible: if the API already provided something, prefer it.
      if (draft?.voiceOptions && typeof draft.voiceOptions === "object") {
        voiceOptions = { ...voiceOptions, ...draft.voiceOptions };
      }

      const draftWithOptions = {
        ...draft,
        voiceOptions,
        meta: {
          ...(draft?.meta || {}),
        },
      };

      try {
        sessionStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify(draftWithOptions),
        );
      } catch (e) {
        console.error(e);
        throw new Error(
          "Your browser could not store the draft story. Please try again (or disable private mode).",
        );
      }

      window.location.href = "/story/preview";
    } catch (err) {
      console.error("Error generating story:", err);
      setError(err?.message || "Failed to generate story");
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        {/* Watercolor Background */}
        <div
          className="absolute inset-0 z-0 transition-opacity duration-1000"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.6,
          }}
        />
        <Loader
          className="w-12 h-12 animate-spin relative z-10"
          style={{ color: theme.accent }}
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen py-8 px-4 relative overflow-hidden"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      {/* Watercolor Background */}
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      {/* Soft Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      {/* Decorative Illustration (Changes with Theme) */}
      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="text-center mb-12">
          <h1
            className="text-4xl font-bold mb-3"
            style={{ color: theme.primaryText }}
          >
            Choose a Lesson 📚
          </h1>
          <p className="text-xl" style={{ color: theme.secondaryText }}>
            What should your character learn today?
          </p>
        </div>

        <ProgressSteps currentStep={1} />

        {/* REMOVE: narration/voice toggle section (handled in first page now) */}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-xl text-red-600 max-w-2xl mx-auto">
            {error}
          </div>
        )}

        {isGenerating ? (
          <div className="max-w-2xl mx-auto neu-flat rounded-3xl p-12 shadow-xl text-center">
            <Loader
              className="w-16 h-16 animate-spin mx-auto mb-6"
              style={{ color: theme.accent }}
            />
            <h2
              className="text-2xl font-bold mb-4"
              style={{ color: theme.primaryText }}
            >
              Creating Your Story...
            </h2>
            <div className="space-y-3" style={{ color: theme.secondaryText }}>
              <p className="flex items-center justify-center gap-2">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: theme.accent }}
                ></span>
                Understanding your character
              </p>
              <p className="flex items-center justify-center gap-2">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: theme.accent }}
                ></span>
                Writing your story
              </p>
              <p className="flex items-center justify-center gap-2">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: theme.accent }}
                ></span>
                Preparing your storybook
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Preset Lessons */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {lessons
                .filter((l) => !l.is_custom)
                .map((lesson) => (
                  <button
                    key={lesson.id}
                    onClick={() => handleSelectLesson(lesson.id)}
                    className="neu-flat rounded-2xl p-6 shadow-md hover:shadow-xl transition-all transform hover:scale-105 text-left bg-white/80 backdrop-blur-sm"
                  >
                    <div className="text-4xl mb-3">{lesson.icon}</div>
                    <h3
                      className="text-xl font-bold mb-2"
                      style={{ color: theme.primaryText }}
                    >
                      {lesson.title}
                    </h3>
                    <p
                      className="leading-relaxed"
                      style={{ color: theme.secondaryText }}
                    >
                      {lesson.description}
                    </p>
                  </button>
                ))}
            </div>

            {/* Create Custom Lesson */}
            <div className="max-w-2xl mx-auto">
              {!showCustomForm ? (
                <button
                  onClick={() => setShowCustomForm(true)}
                  className="w-full neu-btn text-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3 font-semibold text-lg"
                  style={{ backgroundColor: theme.accent, color: "white" }}
                >
                  <Plus className="w-6 h-6" />
                  Create Your Own Lesson
                </button>
              ) : (
                <div className="neu-flat rounded-2xl p-6 shadow-xl bg-white/90">
                  <h3
                    className="text-xl font-bold mb-4"
                    style={{ color: theme.primaryText }}
                  >
                    Create Custom Lesson
                  </h3>
                  <input
                    type="text"
                    value={customLesson.title}
                    onChange={(e) =>
                      setCustomLesson({
                        ...customLesson,
                        title: e.target.value,
                      })
                    }
                    placeholder="Lesson title (e.g., Being brave when trying new things)"
                    className="w-full px-4 py-3 rounded-xl border-2 focus:outline-none mb-3 neu-input"
                    style={{ borderColor: theme.accent }}
                  />
                  <textarea
                    value={customLesson.description}
                    onChange={(e) =>
                      setCustomLesson({
                        ...customLesson,
                        description: e.target.value,
                      })
                    }
                    placeholder="Describe what this lesson teaches..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border-2 focus:outline-none mb-4 neu-input"
                    style={{ borderColor: theme.accent }}
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={handleCreateCustomLesson}
                      disabled={
                        !customLesson.title || !customLesson.description
                      }
                      className="flex-1 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed neu-btn"
                      style={{ backgroundColor: theme.accent, color: "white" }}
                    >
                      Create & Use Lesson
                    </button>
                    <button
                      onClick={() => {
                        setShowCustomForm(false);
                        setCustomLesson({ title: "", description: "" });
                      }}
                      className="px-6 py-3 bg-gray-100 rounded-xl font-semibold hover:bg-gray-200 transition-all neu-btn"
                      style={{ color: theme.secondaryText }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
