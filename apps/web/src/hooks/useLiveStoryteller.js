import { useState, useCallback, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";

/**
 * Hook for the Live Story Time interactive mode.
 *
 * Manages:
 *   - Conversation history (user & model turns)
 *   - Sending messages to the live-storyteller API
 *   - Audio playback queue
 *   - Session state (idle → active → ended)
 */
export function useLiveStoryteller({
  characterName,
  characterTraits,
  voiceName,
  language,
} = {}) {
  const [history, setHistory] = useState([]); // { role, text, audioUrl? }
  const [sessionState, setSessionState] = useState("idle"); // idle | active | ended
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  // Create audio element once
  useEffect(() => {
    if (typeof window !== "undefined") {
      audioRef.current = new Audio();

      const audio = audioRef.current;
      const onEnded = () => setIsPlaying(false);
      const onPause = () => setIsPlaying(false);
      const onPlay = () => setIsPlaying(true);

      audio.addEventListener("ended", onEnded);
      audio.addEventListener("pause", onPause);
      audio.addEventListener("play", onPlay);

      return () => {
        audio.removeEventListener("ended", onEnded);
        audio.removeEventListener("pause", onPause);
        audio.removeEventListener("play", onPlay);
        audio.pause();
      };
    }
  }, []);

  const playAudio = useCallback(async (url) => {
    if (!audioRef.current || !url) return;
    try {
      audioRef.current.pause();
      audioRef.current.src = url;
      await audioRef.current.play();
    } catch (e) {
      console.error("Audio playback failed:", e);
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  const sendMutation = useMutation({
    mutationFn: async ({ message, action }) => {
      const res = await fetch("/api/agents/live-storyteller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: history.map((h) => ({ role: h.role, text: h.text })),
          characterName,
          characterTraits,
          voiceName,
          language,
          action,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to get story response");
      }

      return res.json();
    },
    onSuccess: (data, variables) => {
      const { text, audioUrl } = data;
      const { message, action } = variables;

      // Add user message to history (except for "start" which is system-initiated)
      if (action !== "start" && message) {
        setHistory((prev) => [
          ...prev,
          { role: "user", text: message, audioUrl: null },
        ]);
      }

      // Add model response to history
      setHistory((prev) => [...prev, { role: "model", text, audioUrl }]);

      // Update session state
      if (action === "start") {
        setSessionState("active");
      } else if (action === "end") {
        setSessionState("ended");
      }

      // Auto-play audio
      if (audioUrl) {
        playAudio(audioUrl);
      }
    },
  });

  const startStory = useCallback(() => {
    setHistory([]);
    setSessionState("active");
    sendMutation.mutate({ message: null, action: "start" });
  }, [sendMutation]);

  const sendMessage = useCallback(
    (message) => {
      if (!message?.trim() || sessionState !== "active") return;
      stopAudio();
      sendMutation.mutate({ message: message.trim(), action: "continue" });
    },
    [sendMutation, sessionState, stopAudio],
  );

  const endStory = useCallback(() => {
    stopAudio();
    sendMutation.mutate({
      message:
        "The child wants to end the story now. Give a warm, beautiful ending.",
      action: "end",
    });
  }, [sendMutation, stopAudio]);

  const resetSession = useCallback(() => {
    stopAudio();
    setHistory([]);
    setSessionState("idle");
  }, [stopAudio]);

  return {
    history,
    sessionState,
    isLoading: sendMutation.isPending,
    error: sendMutation.error?.message || null,
    isPlaying,
    startStory,
    sendMessage,
    endStory,
    resetSession,
    playAudio,
    stopAudio,
  };
}
