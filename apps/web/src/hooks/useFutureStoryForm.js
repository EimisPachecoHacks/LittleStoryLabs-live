import { useState, useEffect, useMemo, useCallback } from "react";

const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

export function useFutureStoryForm() {
  const [selectedBuddyId, setSelectedBuddyId] = useState(null);
  const [role, setRole] = useState("scientist");
  const [superpower, setSuperpower] = useState("curiosity");
  const [setting, setSetting] = useState("future_city");
  const [loveThing, setLoveThing] = useState("");
  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);

  // Load voice options from sessionStorage
  useEffect(() => {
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
    } catch {
      // ignore
    }
  }, []);

  // Save voice options to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        VOICE_OPTIONS_KEY,
        JSON.stringify({
          includeNarration,
          voiceMode,
          selectedVoiceProfileId,
        }),
      );
    } catch {
      // ignore
    }
  }, [includeNarration, selectedVoiceProfileId, voiceMode]);

  const onPickBuddy = useCallback((id) => {
    setSelectedBuddyId(id);
  }, []);

  return {
    selectedBuddyId,
    role,
    superpower,
    setting,
    loveThing,
    includeNarration,
    voiceMode,
    selectedVoiceProfileId,
    setRole,
    setSuperpower,
    setSetting,
    setLoveThing,
    setIncludeNarration,
    setVoiceMode,
    setSelectedVoiceProfileId,
    onPickBuddy,
  };
}
