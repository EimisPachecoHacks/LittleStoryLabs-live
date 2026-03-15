import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAudioPlayer } from "./useAudioPlayer";

const PREVIEW_TEXT =
  "Hi! I'm reading a LittleStoryLab story. Let's go on an adventure together!";

export function useVoicePreview() {
  const { playing, play, pause } = useAudioPlayer();
  const [previewCache, setPreviewCache] = useState({});

  const previewMutation = useMutation({
    mutationFn: async ({ voiceId }) => {
      const safeVoiceId = voiceId ? String(voiceId).trim() : "";

      const payload = {
        text: PREVIEW_TEXT,
        ...(safeVoiceId ? { voiceId: safeVoiceId } : {}),
      };

      const res = await fetch("/api/agents/narrator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not generate voice preview");
      }

      return res.json();
    },
  });

  const togglePlay = useCallback(
    async (voice) => {
      const rawVoiceId = voice?.voice_id ? String(voice.voice_id) : "";
      const key = rawVoiceId || `system-${voice?.id}`;

      if (playing.key === key && playing.isPlaying) {
        pause();
        return;
      }

      try {
        let previewUrl = previewCache[key];

        if (!previewUrl) {
          const toastId = toast.loading("Making a quick preview…");
          const json = await previewMutation.mutateAsync({
            voiceId: rawVoiceId || null,
          });
          previewUrl = json?.audioUrl;
          if (!previewUrl) {
            throw new Error("Preview did not return an audio URL.");
          }

          setPreviewCache((prev) => ({ ...prev, [key]: previewUrl }));
          toast.dismiss(toastId);
        }

        await play(key, previewUrl);
      } catch (err) {
        console.error(err);
        toast.error(err?.message || "Could not play preview");
      }
    },
    [
      pause,
      play,
      playing.isPlaying,
      playing.key,
      previewCache,
      previewMutation,
    ],
  );

  return {
    playing,
    previewCache,
    previewMutation,
    togglePlay,
  };
}
