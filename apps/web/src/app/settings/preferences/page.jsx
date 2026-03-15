"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Check, Loader2, Save, Globe, Sparkles } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";
import { toast } from "sonner";

export default function PreferencesPage() {
  const { theme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [prefs, setPrefs] = useState({
    storyTheme: "adventure",
    tone: "educational",
    artStyle: "watercolor",
    storyLanguage: "en",

    // Language & content
    languageLevel: "normal",
    avoidScary: true,
    useChildName: true,
    includeHeartLesson: true,

    // Generation mode
    interleavedMode: false,
  });

  const storyLanguages = [
    { code: "en", label: "English", flag: "🇺🇸" },
    { code: "es", label: "Español", flag: "🇪🇸" },
    { code: "fr", label: "Français", flag: "🇫🇷" },
    { code: "de", label: "Deutsch", flag: "🇩🇪" },
    { code: "pt", label: "Português", flag: "🇧🇷" },
    { code: "it", label: "Italiano", flag: "🇮🇹" },
    { code: "nl", label: "Nederlands", flag: "🇳🇱" },
    { code: "pl", label: "Polski", flag: "🇵🇱" },
    { code: "ru", label: "Русский", flag: "🇷🇺" },
    { code: "ja", label: "日本語", flag: "🇯🇵" },
    { code: "ko", label: "한국어", flag: "🇰🇷" },
    { code: "zh", label: "中文", flag: "🇨🇳" },
    { code: "ar", label: "العربية", flag: "🇸🇦" },
    { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
    { code: "tr", label: "Türkçe", flag: "🇹🇷" },
    { code: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
    { code: "th", label: "ไทย", flag: "🇹🇭" },
    { code: "sv", label: "Svenska", flag: "🇸🇪" },
    { code: "da", label: "Dansk", flag: "🇩🇰" },
    { code: "fi", label: "Suomi", flag: "🇫🇮" },
    { code: "uk", label: "Українська", flag: "🇺🇦" },
    { code: "he", label: "עברית", flag: "🇮🇱" },
    { code: "id", label: "Bahasa Indonesia", flag: "🇮🇩" },
    { code: "ro", label: "Română", flag: "🇷🇴" },
  ];

  const options = {
    storyTheme: [
      { id: "adventure", label: "Adventure", emoji: "🗺️" },
      { id: "fantasy", label: "Fairy Tales", emoji: "🧚" },
      { id: "scifi", label: "Space & Sci-Fi", emoji: "🚀" },
      { id: "animals", label: "Animals", emoji: "🦁" },
      { id: "daily", label: "Daily Life", emoji: "🏡" },
    ],
    tone: [
      { id: "educational", label: "Educational", emoji: "🎓" },
      { id: "funny", label: "Funny & Silly", emoji: "🤪" },
      { id: "calming", label: "Calming (Bedtime)", emoji: "🌙" },
      { id: "adventurous", label: "Exciting", emoji: "⚡" },
    ],
    artStyle: [
      { id: "watercolor", label: "Watercolor", emoji: "🎨" },
      { id: "cartoon", label: "Cartoon", emoji: "🖍️" },
      { id: "realistic", label: "Realistic", emoji: "🖼️" },
      { id: "pixel", label: "Pixel Art", emoji: "👾" },
      { id: "crayon", label: "Crayon Drawing", emoji: "🖊️" },
      { id: "paper_cutout", label: "Paper Cutout", emoji: "✂️" },
      { id: "storybook_classic", label: "Classic Storybook", emoji: "📖" },
      { id: "anime", label: "Anime / Manga", emoji: "🌸" },
      { id: "oil_painting", label: "Oil Painting", emoji: "🎭" },
      { id: "pencil_sketch", label: "Pencil Sketch", emoji: "✏️" },
      { id: "clay_3d", label: "3D Clay / Claymation", emoji: "🧸" },
      { id: "pop_art", label: "Pop Art", emoji: "💥" },
      { id: "flat_vector", label: "Flat / Vector", emoji: "📐" },
      { id: "collage", label: "Collage / Mixed Media", emoji: "🗞️" },
      { id: "gouache", label: "Gouache", emoji: "🪷" },
      { id: "pastel_chalk", label: "Pastel / Chalk", emoji: "🌈" },
      { id: "woodblock", label: "Woodblock Print", emoji: "🪵" },
      { id: "retro_vintage", label: "Retro / Vintage", emoji: "📺" },
      { id: "fantasy_painterly", label: "Fantasy Painterly", emoji: "🐉" },
      { id: "line_art", label: "Line Art / Ink", emoji: "🖋️" },
    ],
  };

  const languageLevels = [
    { id: "simple", label: "Simple" },
    { id: "normal", label: "Normal" },
    { id: "rich", label: "Rich" },
  ];

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const res = await fetch("/api/user/preferences");
      if (res.ok) {
        const data = await res.json();
        if (data.preferences && Object.keys(data.preferences).length > 0) {
          setPrefs((prev) => ({ ...prev, ...data.preferences }));
        }
      }
    } catch (error) {
      console.error("Error fetching preferences:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });

      if (!res.ok) throw new Error("Failed to save preferences");
      toast.success("Preferences saved!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save preferences");
    } finally {
      setIsSaving(false);
    }
  };

  const Section = ({ title, field, items }) => (
    <div className="neu-flat p-6 rounded-3xl">
      <h3
        className="font-bold text-lg mb-4"
        style={{ color: theme.primaryText }}
      >
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const isSelected = prefs[field] === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPrefs({ ...prefs, [field]: item.id })}
              className={`relative p-5 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border-2 ${
                isSelected ? "scale-[1.02]" : "hover:scale-[1.01]"
              }`}
              style={{
                color: theme.primaryText,
                backgroundColor: isSelected ? theme.accent + "15" : "white",
                borderColor: isSelected ? theme.accent : "rgba(0,0,0,0.08)",
              }}
            >
              <span className="text-3xl">{item.emoji}</span>
              <span className="font-bold text-sm">{item.label}</span>
              {isSelected && (
                <div
                  className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const ToggleRow = ({ title, description, checked, onChange }) => {
    const trackBg = checked ? theme.accent : "rgba(0,0,0,0.12)";
    const knobLeft = checked ? "22px" : "2px";

    return (
      <div className="flex items-center justify-between gap-4 py-4 border-b border-black/5 last:border-b-0">
        <div>
          <div
            className="text-sm font-bold"
            style={{ color: theme.primaryText }}
          >
            {title}
          </div>
          <div
            className="text-xs opacity-70 mt-1"
            style={{ color: theme.secondaryText }}
          >
            {description}
          </div>
        </div>

        <button
          type="button"
          onClick={onChange}
          className="relative w-[44px] h-[26px] rounded-full border border-black/10 shrink-0"
          style={{ backgroundColor: trackBg }}
          aria-pressed={checked}
          aria-label={title}
        >
          <div
            className="absolute top-[2px] w-[22px] h-[22px] rounded-full bg-white shadow"
            style={{ left: knobLeft }}
          />
        </button>
      </div>
    );
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
        <div className="flex items-center mb-10">
          <button
            onClick={() => window.history.back()}
            className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
            style={{ color: theme.primaryText }}
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1
            className="text-2xl font-bold flex-1 text-center mr-9"
            style={{ color: theme.primaryText }}
          >
            Story Preferences
          </h1>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="pb-24 space-y-6">
            <Section
              title="Preferred Theme"
              field="storyTheme"
              items={options.storyTheme}
            />
            <Section title="Story Tone" field="tone" items={options.tone} />
            <Section
              title="Illustration Style"
              field="artStyle"
              items={options.artStyle}
            />

            {/* NEW: Story Language section */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="flex items-center gap-2 mb-4">
                <Globe className="w-5 h-5" style={{ color: theme.accent }} />
                <h3
                  className="font-bold text-lg"
                  style={{ color: theme.primaryText }}
                >
                  Story Language
                </h3>
                <span
                  className="text-xs font-bold px-2 py-1 rounded-full"
                  style={{
                    backgroundColor: "#4285F4" + "22",
                    color: "#4285F4",
                  }}
                >
                  ✨ 24 languages
                </span>
              </div>
              <p
                className="text-sm opacity-70 mb-4"
                style={{ color: theme.secondaryText }}
              >
                Choose the language for your stories and narration. Powered by
                Gemini native audio.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-1">
                {storyLanguages.map((lang) => {
                  const isSelected = prefs.storyLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() =>
                        setPrefs({ ...prefs, storyLanguage: lang.code })
                      }
                      className="relative p-3 rounded-2xl flex items-center gap-2 transition-all border-2"
                      style={{
                        color: theme.primaryText,
                        backgroundColor: isSelected
                          ? theme.accent + "15"
                          : "white",
                        borderColor: isSelected
                          ? theme.accent
                          : "rgba(0,0,0,0.08)",
                      }}
                    >
                      <span className="text-xl">{lang.flag}</span>
                      <span className="font-bold text-sm truncate">
                        {lang.label}
                      </span>
                      {isSelected && (
                        <div
                          className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: theme.accent }}
                        >
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language & content (new) */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="mb-4">
                <div
                  className="text-lg font-bold"
                  style={{ color: theme.primaryText }}
                >
                  Language & content
                </div>
                <div
                  className="text-sm opacity-75 mt-1"
                  style={{ color: theme.secondaryText }}
                >
                  Fine-tune how the story is written and what it includes.
                </div>
              </div>

              <div className="mb-5">
                <div
                  className="text-sm font-bold mb-2"
                  style={{ color: theme.primaryText }}
                >
                  Language level
                </div>

                <div
                  className="p-1 rounded-2xl border border-black/10"
                  style={{ backgroundColor: "rgba(255,255,255,0.7)" }}
                >
                  <div className="grid grid-cols-3 gap-1">
                    {languageLevels.map((lvl) => {
                      const selected = prefs.languageLevel === lvl.id;
                      const bg = selected ? theme.accent + "22" : "transparent";
                      const border = selected
                        ? theme.accent
                        : "rgba(0,0,0,0.06)";

                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() =>
                            setPrefs((p) => ({ ...p, languageLevel: lvl.id }))
                          }
                          className="py-3 rounded-2xl text-sm font-bold border transition-colors"
                          style={{
                            color: theme.primaryText,
                            backgroundColor: bg,
                            borderColor: border,
                          }}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <ToggleRow
                  title="Avoid scary scenes"
                  description="Skip spooky, tense, or scary moments."
                  checked={!!prefs.avoidScary}
                  onChange={() =>
                    setPrefs((p) => ({ ...p, avoidScary: !p.avoidScary }))
                  }
                />
                <ToggleRow
                  title="Use child’s name in the story"
                  description="Sprinkle their name in key moments."
                  checked={!!prefs.useChildName}
                  onChange={() =>
                    setPrefs((p) => ({ ...p, useChildName: !p.useChildName }))
                  }
                />
                <ToggleRow
                  title="Include a heart lesson"
                  description="Add a simple recap at the end."
                  checked={!!prefs.includeHeartLesson}
                  onChange={() =>
                    setPrefs((p) => ({
                      ...p,
                      includeHeartLesson: !p.includeHeartLesson,
                    }))
                  }
                />
              </div>
            </div>

            {/* Generation Mode */}
            <div className="neu-flat p-6 rounded-3xl">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5" style={{ color: theme.accent }} />
                <h3
                  className="font-bold text-lg"
                  style={{ color: theme.primaryText }}
                >
                  Generation Mode
                </h3>
                <span
                  className="text-xs font-bold px-2 py-1 rounded-full"
                  style={{
                    backgroundColor: "#10B981" + "22",
                    color: "#10B981",
                  }}
                >
                  ✨ Experimental
                </span>
              </div>
              <p
                className="text-sm opacity-70 mb-4"
                style={{ color: theme.secondaryText }}
              >
                Choose how pictures are created for each story page.
              </p>

              <div className="grid grid-cols-1 gap-3">
                {/* Standard (Batch) option */}
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, interleavedMode: false }))
                  }
                  className="relative p-5 rounded-2xl text-left transition-all border-2"
                  style={{
                    color: theme.primaryText,
                    backgroundColor: !prefs.interleavedMode
                      ? theme.accent + "15"
                      : "white",
                    borderColor: !prefs.interleavedMode
                      ? theme.accent
                      : "rgba(0,0,0,0.08)",
                  }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">🖍️</span>
                    <span className="font-bold text-base">
                      Standard (Faster)
                    </span>
                  </div>
                  <p className="text-sm opacity-70 pl-9">
                    Story text is written first, then pictures are drawn
                    separately in one big batch. Faster, but text and pictures
                    are made independently.
                  </p>
                  {!prefs.interleavedMode && (
                    <div
                      className="absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: theme.accent }}
                    >
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>

                {/* Interleaved option */}
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, interleavedMode: true }))
                  }
                  className="relative p-5 rounded-2xl text-left transition-all border-2"
                  style={{
                    color: theme.primaryText,
                    backgroundColor: prefs.interleavedMode
                      ? theme.accent + "15"
                      : "white",
                    borderColor: prefs.interleavedMode
                      ? theme.accent
                      : "rgba(0,0,0,0.08)",
                  }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">✨</span>
                    <span className="font-bold text-base">
                      Interleaved (Higher Quality)
                    </span>
                  </div>
                  <p className="text-sm opacity-70 pl-9">
                    Each page's text and picture are created together by the
                    same AI, in one creative thought. Slower, but text and
                    pictures match beautifully.
                  </p>
                  {prefs.interleavedMode && (
                    <div
                      className="absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: theme.accent }}
                    >
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Save Button */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white/90 to-transparent z-20">
          <div className="max-w-2xl mx-auto">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving || isLoading}
              className="w-full neu-btn py-4 rounded-2xl flex items-center justify-center gap-2 font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
              style={{ color: theme.secondaryText }}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Save Preferences
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
