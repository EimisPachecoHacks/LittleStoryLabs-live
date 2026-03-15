import { useState, useMemo, useCallback } from "react";

const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

function safeTrim(v) {
  return String(v || "").trim();
}

export function useStarStoryForm({ kidName, selectedBuddy }) {
  const [mood, setMood] = useState("brave");
  const [adventure, setAdventure] = useState("playground");
  const [lessonFocus, setLessonFocus] = useState("bravery");
  const [momentDetail, setMomentDetail] = useState("");
  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);
  const [includeToyPhoto, setIncludeToyPhoto] = useState(false);
  const [includePetPhoto, setIncludePetPhoto] = useState(false);

  const moodOptions = useMemo(
    () => [
      {
        id: "brave",
        title: "Brave",
        subtitle: "Try something new",
        icon: "Shield",
        color: "#7C3AED",
        bg: "#EAF2FF",
      },
      {
        id: "happy",
        title: "Happy",
        subtitle: "Big smiles",
        icon: "Smile",
        color: "#10B981",
        bg: "#ECFDF5",
      },
      {
        id: "kind",
        title: "Kind",
        subtitle: "Helping others",
        icon: "Heart",
        color: "#EC4899",
        bg: "#FCE7F3",
      },
    ],
    [],
  );

  const adventureOptions = useMemo(
    () => [
      {
        id: "playground",
        title: "Playground Quest",
        subtitle: "Slides, swings, and surprises",
      },
      {
        id: "school",
        title: "School Hero Moment",
        subtitle: "A small win becomes a big story",
      },
      {
        id: "home",
        title: "Family Adventure",
        subtitle: "Cozy, funny, and full of love",
      },
    ],
    [],
  );

  const lessonOptions = useMemo(
    () => [
      { id: "bravery", label: "Being brave" },
      { id: "kindness", label: "Being kind" },
      { id: "patience", label: "Being patient" },
      { id: "trying", label: "Trying again" },
      { id: "listening", label: "Listening" },
    ],
    [],
  );

  const selectedMood = moodOptions.find((m) => m.id === mood) || moodOptions[0];
  const selectedAdventure =
    adventureOptions.find((a) => a.id === adventure) || adventureOptions[0];
  const selectedLesson =
    lessonOptions.find((l) => l.id === lessonFocus) || lessonOptions[0];

  const lessonTitle = useMemo(() => {
    const name = safeTrim(kidName);
    const hero = name ? name : "My Kid";
    return `I'm the Star — ${hero}`;
  }, [kidName]);

  const lessonDescription = useMemo(() => {
    const name = safeTrim(kidName);
    const heroLine = name
      ? `The hero is a child named ${name}.`
      : "The hero is a child (use a kid-friendly name if needed).";

    const detail = safeTrim(momentDetail);
    const detailLine = detail
      ? `Include this real detail: "${detail}".`
      : "Keep the story specific with one clear, simple challenge.";

    const buddyLine = selectedBuddy?.name
      ? `The hero has a friendly sidekick Buddy named ${selectedBuddy.name}. The Buddy should support the hero (not replace them).`
      : "";

    return [
      "Create an 8-scene children's story where the child is the main hero.",
      heroLine,
      buddyLine,
      `Adventure theme: ${selectedAdventure.title}.`,
      `Story vibe: ${selectedMood.title}.`,
      detailLine,
      `Lesson to teach: ${selectedLesson.label}.`,
      "Make the kid succeed in a gentle, encouraging way.",
    ]
      .filter(Boolean)
      .join("\n");
  }, [
    kidName,
    momentDetail,
    selectedAdventure.title,
    selectedLesson.label,
    selectedMood.title,
    selectedBuddy?.name,
  ]);

  const loadVoiceOptions = useCallback(() => {
    try {
      const raw = sessionStorage.getItem(VOICE_OPTIONS_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      setIncludeNarration(!!parsed?.includeNarration);
      setVoiceMode(parsed?.voiceMode === "loved" ? "loved" : "default");
      setSelectedVoiceProfileId(
        parsed?.selectedVoiceProfileId
          ? Number(parsed.selectedVoiceProfileId)
          : null,
      );
      setIncludeToyPhoto(!!parsed?.includeToyPhoto);
      setIncludePetPhoto(!!parsed?.includePetPhoto);
    } catch {
      // ignore
    }
  }, []);

  const saveVoiceOptions = useCallback(() => {
    try {
      sessionStorage.setItem(
        VOICE_OPTIONS_KEY,
        JSON.stringify({
          includeNarration,
          voiceMode,
          selectedVoiceProfileId,
          includeToyPhoto,
          includePetPhoto,
        }),
      );
    } catch {
      // ignore
    }
  }, [
    includeNarration,
    selectedVoiceProfileId,
    voiceMode,
    includeToyPhoto,
    includePetPhoto,
  ]);

  return {
    mood,
    setMood,
    adventure,
    setAdventure,
    lessonFocus,
    setLessonFocus,
    momentDetail,
    setMomentDetail,
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    includeToyPhoto,
    setIncludeToyPhoto,
    includePetPhoto,
    setIncludePetPhoto,
    moodOptions,
    adventureOptions,
    lessonOptions,
    selectedMood,
    selectedAdventure,
    selectedLesson,
    lessonTitle,
    lessonDescription,
    loadVoiceOptions,
    saveVoiceOptions,
  };
}
