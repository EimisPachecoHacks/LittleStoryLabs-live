import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

export function useBedtimeVoiceOptions() {
  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);

  const lovedVoicesQuery = useQuery({
    queryKey: ["voice-profiles"],
    enabled: includeNarration && voiceMode === "loved",
    queryFn: async () => {
      const res = await fetch("/api/voice-profiles");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/voice-profiles, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      const all = Array.isArray(data?.voices) ? data.voices : [];
      return all.filter((v) => v?.owner_id != null);
    },
  });

  // Load from sessionStorage on mount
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

  // Save to sessionStorage whenever values change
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

  const lovedVoices = lovedVoicesQuery.data || [];

  return {
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    lovedVoicesQuery,
    lovedVoices,
  };
}
