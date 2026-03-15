import { useState, useEffect } from "react";

const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

export function useVoiceOptions() {
  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [voiceProfiles, setVoiceProfiles] = useState([]);
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(VOICE_OPTIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setIncludeNarration(!!parsed?.includeNarration);
        setVoiceMode(parsed?.voiceMode === "loved" ? "loved" : "default");
        setSelectedVoiceProfileId(
          parsed?.selectedVoiceProfileId
            ? Number(parsed.selectedVoiceProfileId)
            : null,
        );
      }
    } catch {
      // ignore
    }
  }, []);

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
  }, [includeNarration, voiceMode, selectedVoiceProfileId]);

  useEffect(() => {
    let isActive = true;

    if (!includeNarration || voiceMode !== "loved") {
      return;
    }

    (async () => {
      try {
        const res = await fetch("/api/voice-profiles");
        if (!res.ok) return;
        const data = await res.json();
        if (!isActive) return;
        const voices = Array.isArray(data?.voices) ? data.voices : [];
        const lovedOnes = voices.filter((v) => v?.owner_id);
        setVoiceProfiles(lovedOnes);
      } catch (e) {
        console.error(e);
      }
    })();

    return () => {
      isActive = false;
    };
  }, [includeNarration, voiceMode]);

  return {
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    voiceProfiles,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
  };
}
