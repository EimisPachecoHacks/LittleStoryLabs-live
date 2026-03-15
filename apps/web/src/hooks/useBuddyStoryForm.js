import { useCallback, useMemo, useState } from "react";

const OPTIONS_KEY = "littlestorylab:storyBuddyOptions:v1";

function safeTrim(v) {
  return String(v || "").trim();
}

function vibeToGuidance(vibe) {
  if (vibe === "brave") return "Brave and encouraging, with a small challenge.";
  if (vibe === "cozy") return "Cozy, gentle, calm, and safe.";
  return "Funny, playful, and full of silly moments.";
}

function roleToGuidance(role) {
  if (role === "helper") return "The Buddy helps solve problems with ideas.";
  if (role === "jokester")
    return "The Buddy makes jokes and keeps things light.";
  return "The Buddy cheers the kid on with kind, supportive words.";
}

export function useBuddyStoryForm({ kidName, kidReady, selectedBuddy }) {
  const [storyIdea, setStoryIdea] = useState("");
  const [setting, setSetting] = useState("");
  const [vibe, setVibe] = useState("funny");
  const [buddyRole, setBuddyRole] = useState("cheerleader");

  const [includeKidFace, setIncludeKidFace] = useState(false);
  const [kidFaceTouched, setKidFaceTouched] = useState(false);

  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);

  const buddyName = safeTrim(selectedBuddy?.name) || "Buddy";
  const kid = safeTrim(kidName);

  const lessonTitle = useMemo(() => {
    const kidPart = kid ? `with ${kid}` : "";
    const title = `Story Buddy Playtime — ${buddyName}`;
    const full = kidPart ? `${title} ${kidPart}` : title;
    return full;
  }, [buddyName, kid]);

  const lessonDescription = useMemo(() => {
    const idea = safeTrim(storyIdea);
    const place = safeTrim(setting);

    const ideaLine = idea
      ? `Use this kid idea: "${idea}"`
      : "Ask the kid a simple question in scene 1 and invent a fun answer.";

    const settingLine = place
      ? `Setting: ${place}`
      : "Pick one clear, magical setting.";

    const kidLine =
      includeKidFace && kidReady && kid
        ? `The hero is a child named ${kid}.`
        : "The story is told in a kid-friendly way, using " +
          '"you" as the main kid (second person).';

    const buddyLine = `The story buddy is named ${buddyName}. The Buddy is a FRIEND sitting next to the kid while they imagine the story together.`;

    const vibeLine = `Vibe: ${vibeToGuidance(vibe)}`;
    const roleLine = `Buddy role: ${roleToGuidance(buddyRole)}`;

    return [
      "Create an 8-scene children's story.",
      kidLine,
      buddyLine,
      vibeLine,
      roleLine,
      settingLine,
      ideaLine,
      "Include a tiny bit of friendly dialogue from the Buddy in most scenes.",
      "Keep it safe, warm, and age-appropriate.",
    ]
      .filter(Boolean)
      .join("\n");
  }, [
    buddyName,
    buddyRole,
    includeKidFace,
    kid,
    kidReady,
    setting,
    storyIdea,
    vibe,
  ]);

  const loadOptions = useCallback(() => {
    try {
      const raw = sessionStorage.getItem(OPTIONS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);

      setStoryIdea(String(parsed?.storyIdea || ""));
      setSetting(String(parsed?.setting || ""));
      setVibe(parsed?.vibe || "funny");
      setBuddyRole(parsed?.buddyRole || "cheerleader");

      setIncludeKidFace(!!parsed?.includeKidFace);
      setKidFaceTouched(!!parsed?.kidFaceTouched);

      setIncludeNarration(!!parsed?.includeNarration);
      setVoiceMode(parsed?.voiceMode === "loved" ? "loved" : "default");
      setSelectedVoiceProfileId(
        parsed?.selectedVoiceProfileId
          ? Number(parsed.selectedVoiceProfileId)
          : null,
      );
    } catch {
      // ignore
    }
  }, []);

  const saveOptions = useCallback(() => {
    try {
      sessionStorage.setItem(
        OPTIONS_KEY,
        JSON.stringify({
          storyIdea,
          setting,
          vibe,
          buddyRole,
          includeKidFace,
          kidFaceTouched,
          includeNarration,
          voiceMode,
          selectedVoiceProfileId,
        }),
      );
    } catch {
      // ignore
    }
  }, [
    buddyRole,
    includeKidFace,
    includeNarration,
    kidFaceTouched,
    selectedVoiceProfileId,
    setting,
    storyIdea,
    vibe,
    voiceMode,
  ]);

  const markKidFaceTouched = useCallback(
    (touched) => {
      setKidFaceTouched(!!touched);
      // If user hasn't touched it, and kid profile exists, default ON.
      if (!touched && !kidFaceTouched && kidReady) {
        setIncludeKidFace(true);
      }
    },
    [kidFaceTouched, kidReady],
  );

  return {
    storyIdea,
    setStoryIdea,
    setting,
    setSetting,
    vibe,
    setVibe,
    buddyRole,
    setBuddyRole,
    includeKidFace,
    setIncludeKidFace,
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    lessonTitle,
    lessonDescription,
    loadOptions,
    saveOptions,
    markKidFaceTouched,
  };
}
