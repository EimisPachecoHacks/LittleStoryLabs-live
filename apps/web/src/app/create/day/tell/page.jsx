"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/context/ThemeContext";
import ThemeDecoration from "@/components/ThemeDecoration";
import useUpload from "@/utils/useUpload";
import { useDayStoryCreation } from "@/hooks/useDayStoryCreation";
import {
  ArrowLeft,
  Home,
  Mic,
  Square,
  Type,
  Send,
  Loader,
  MessageCircle,
  Users,
  Volume2,
  Sparkles,
} from "lucide-react";

function formatSeconds(totalSeconds) {
  const s = Math.max(0, totalSeconds || 0);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function TellMeAboutYourDayPage() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [upload, { loading: uploadLoading }] = useUpload();

  const [feeling, setFeeling] = useState(null);
  const [mode, setMode] = useState("voice"); // 'voice' | 'type'
  const [textValue, setTextValue] = useState("");
  const [uiError, setUiError] = useState(null);
  const [uiSuccess, setUiSuccess] = useState(null);

  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // NEW: Story creation options
  const [selectedBuddy, setSelectedBuddy] = useState(null);
  const [includeNarration, setIncludeNarration] = useState(false);
  const [voiceMode, setVoiceMode] = useState("default");
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState(null);

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const canRecord = useMemo(() => {
    if (typeof window === "undefined") return false;
    return Boolean(
      window.MediaRecorder && navigator?.mediaDevices?.getUserMedia,
    );
  }, []);

  const logEventMutation = useMutation({
    mutationFn: async ({ eventType, emotion, meta }) => {
      const response = await fetch("/api/interaction-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          emotion: emotion || null,
          meta: meta || {},
        }),
      });
      if (!response.ok) {
        throw new Error(
          `When posting /api/interaction-events, the response was [${response.status}] ${response.statusText}`,
        );
      }
      return response.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["insights"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
  });

  // NEW: Load kid profile
  const kidProfileQuery = useQuery({
    queryKey: ["kid-profile"],
    queryFn: async () => {
      const res = await fetch("/api/characters?type=kid_profile");
      if (!res.ok) throw new Error("Failed to load kid profile");
      const data = await res.json();
      return data?.characters?.[0] || null;
    },
  });

  const kidProfile = kidProfileQuery.data;

  // NEW: Load buddies
  const buddiesQuery = useQuery({
    queryKey: ["buddies"],
    queryFn: async () => {
      const res = await fetch("/api/characters?type=buddy");
      if (!res.ok) throw new Error("Failed to load buddies");
      const data = await res.json();
      return data?.characters || [];
    },
  });

  const buddies = buddiesQuery.data || [];

  // NEW: Load voice profiles
  const voiceProfilesQuery = useQuery({
    queryKey: ["voice-profiles"],
    queryFn: async () => {
      const res = await fetch("/api/voice-profiles");
      if (!res.ok) throw new Error("Failed to load voice profiles");
      const data = await res.json();
      return data?.voiceProfiles || [];
    },
  });

  const lovedVoices = voiceProfilesQuery.data || [];

  // NEW: Story creation hook
  const {
    handleCreateStory,
    isGenerating,
    uiError: creationError,
    setUiError: setCreationError,
  } = useDayStoryCreation({
    feeling,
    kidProfile,
    selectedBuddy,
    includeNarration,
    voiceMode,
    selectedVoiceProfileId,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const f = params.get("feeling");
    setFeeling(f || "");

    // log entry (don’t block UI)
    logEventMutation.mutate({
      eventType: "day_reflection_start",
      emotion: f || null,
      meta: { source: "how_did_today_go" },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return undefined;
  }, [isRecording]);

  const stopRecorderIfNeeded = useCallback(() => {
    try {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRecorderIfNeeded();
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [stopRecorderIfNeeded]);

  const startRecording = useCallback(async () => {
    setUiError(null);
    setUiSuccess(null);

    if (!canRecord) {
      setUiError("Voice recording isn’t supported on this device/browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          chunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = async () => {
        try {
          // Stop mic stream
          stream.getTracks().forEach((t) => t.stop());

          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const file = new File([blob], "day-reflection.webm", {
            type: "audio/webm",
          });

          await logEventMutation.mutateAsync({
            eventType: "day_reflection_audio_record",
            emotion: feeling || null,
            meta: {
              source: "how_did_today_go",
              seconds,
              mimeType: "audio/webm",
            },
          });

          const uploadResult = await upload({ file });
          if (uploadResult?.error) {
            setUiError(uploadResult.error);
            return;
          }

          await logEventMutation.mutateAsync({
            eventType: "day_reflection_audio_upload",
            emotion: feeling || null,
            meta: {
              source: "how_did_today_go",
              seconds,
              audioUrl: uploadResult.url,
              mimeType: uploadResult.mimeType,
            },
          });

          setUiSuccess(
            "Saved! You can now create a story from this (next step).",
          );
        } catch (e) {
          console.error(e);
          setUiError("Could not save your recording. Please try again.");
        }
      };

      setSeconds(0);
      setIsRecording(true);
      recorder.start();
    } catch (e) {
      console.error(e);
      setUiError("Could not access the microphone.");
    }
  }, [canRecord, feeling, logEventMutation, seconds, upload]);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    stopRecorderIfNeeded();
  }, [stopRecorderIfNeeded]);

  const submitText = useCallback(async () => {
    setUiError(null);
    setUiSuccess(null);

    const trimmed = String(textValue || "").trim();
    if (!trimmed) {
      setUiError("Type a little bit about your day first.");
      return;
    }

    try {
      await logEventMutation.mutateAsync({
        eventType: "day_reflection_text_submit",
        emotion: feeling || null,
        meta: {
          source: "how_did_today_go",
          text: trimmed.slice(0, 1200),
        },
      });
      setUiSuccess("Saved! You can now create a story from this (next step).");
    } catch (e) {
      console.error(e);
      setUiError("Could not save. Please try again.");
    }
  }, [feeling, logEventMutation, textValue]);

  // NEW: Show creation error if it exists
  useEffect(() => {
    if (creationError) {
      setUiError(creationError);
    }
  }, [creationError]);

  const headerFeeling = feeling
    ? `Feeling: ${feeling}`
    : "Feeling: (not picked)";
  const timerText = formatSeconds(seconds);

  const primaryActionLabel = isRecording ? "Stop" : "Record";

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      {/* Background */}
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      {/* Decoration */}
      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0 transition-opacity duration-1000">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-4xl mx-auto relative z-10 p-4 py-8">
        {/* Top nav */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <a
            href="/create/day"
            className="neu-btn px-6 py-3 hover:opacity-80 gap-2 inline-flex items-center"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </a>

          <a
            href="/"
            className="neu-flat p-3 rounded-full hover:scale-105 transition-transform bg-white/60 backdrop-blur-sm"
            style={{ color: theme.secondaryText }}
            aria-label="Home"
          >
            <Home className="w-5 h-5" />
          </a>
        </div>

        {/* Header (no external image) */}
        <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="order-2 md:order-1">
              <h1
                className="text-3xl sm:text-4xl font-bold mb-2 font-fredoka"
                style={{ color: theme.primaryText }}
              >
                Tell me about your day
              </h1>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span
                  className="px-3 py-2 rounded-full neu-pressed text-sm font-bold"
                  style={{ color: theme.primaryText }}
                >
                  {headerFeeling}
                </span>
                <span
                  className="px-3 py-2 rounded-full bg-white/60 border border-white text-sm font-bold"
                  style={{ color: theme.secondaryText }}
                >
                  {mode === "voice" ? "Voice" : "Typing"}
                </span>
              </div>

              <p className="text-lg" style={{ color: theme.secondaryText }}>
                You can talk or type. We’ll use this to make a story.
              </p>

              <div className="mt-5 flex gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMode("voice")}
                  className={`neu-btn px-5 py-3 gap-2 ${
                    mode === "voice" ? "opacity-100" : "opacity-70"
                  }`}
                  style={{ color: theme.secondaryText }}
                >
                  <Mic className="w-5 h-5" />
                  Talk
                </button>
                <button
                  type="button"
                  onClick={() => setMode("type")}
                  className={`neu-btn px-5 py-3 gap-2 ${
                    mode === "type" ? "opacity-100" : "opacity-70"
                  }`}
                  style={{ color: theme.secondaryText }}
                >
                  <Type className="w-5 h-5" />
                  Type instead
                </button>
              </div>
            </div>

            <div className="order-1 md:order-2">
              <div className="neu-pressed p-6 bg-white/40 rounded-3xl">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-3xl flex items-center justify-center"
                    style={{ backgroundColor: "#EAF1FF" }}
                  >
                    <MessageCircle
                      className="w-8 h-8"
                      style={{ color: theme.accent }}
                    />
                  </div>
                  <div>
                    <div
                      className="text-sm font-bold uppercase tracking-wider"
                      style={{ color: theme.secondaryText }}
                    >
                      One small moment
                    </div>
                    <div
                      className="text-lg font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      What happened today?
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {uiError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
            {uiError}
          </div>
        )}
        {uiSuccess && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
            {uiSuccess}
          </div>
        )}

        {/* Main panel (always visible, even empty) */}
        <div className="neu-flat p-6 sm:p-8 bg-white/80 backdrop-blur-sm">
          {mode === "voice" ? (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div
                    className="text-sm font-bold uppercase tracking-wider"
                    style={{ color: theme.secondaryText }}
                  >
                    Recording
                  </div>
                  <div
                    className="text-3xl font-bold tabular-nums"
                    style={{ color: theme.primaryText }}
                  >
                    {timerText}
                  </div>
                </div>

                <div
                  className="px-4 py-2 rounded-full neu-pressed text-sm font-bold"
                  style={{ color: theme.primaryText }}
                >
                  {canRecord ? "Mic ready" : "Mic not available"}
                </div>
              </div>

              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={
                    !canRecord || uploadLoading || logEventMutation.isPending
                  }
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-28 h-28 rounded-full flex items-center justify-center transition-transform ${
                    !canRecord || uploadLoading || logEventMutation.isPending
                      ? "opacity-50 cursor-not-allowed neu-flat"
                      : "neu-btn hover:scale-105"
                  }`}
                  style={{
                    color: theme.secondaryText,
                    background: "var(--bg-color)",
                  }}
                  aria-label={primaryActionLabel}
                >
                  {uploadLoading || logEventMutation.isPending ? (
                    <Loader className="w-10 h-10 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-10 h-10" />
                  ) : (
                    <Mic className="w-10 h-10" />
                  )}
                </button>

                <div
                  className="mt-4 text-center text-sm"
                  style={{ color: theme.secondaryText }}
                >
                  {canRecord
                    ? isRecording
                      ? "Tap to stop"
                      : "Tap to start recording"
                    : "Try Chrome/Safari and allow microphone access."}
                </div>

                <div
                  className="mt-6 text-xs text-center max-w-md"
                  style={{ color: theme.secondaryText }}
                >
                  Tip: Keep it short and simple. One or two sentences is
                  perfect.
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label
                className="block text-sm font-bold uppercase tracking-wider mb-2"
                style={{ color: theme.secondaryText }}
              >
                Type your day
              </label>
              <textarea
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Today I felt... because..."
                className="neu-input min-h-[140px]"
              />

              <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-sm" style={{ color: theme.secondaryText }}>
                  {textValue.length}/1200
                </div>

                <button
                  type="button"
                  onClick={submitText}
                  disabled={logEventMutation.isPending}
                  className={`neu-btn px-6 py-3 gap-2 ${
                    logEventMutation.isPending
                      ? "opacity-60 cursor-not-allowed"
                      : ""
                  }`}
                  style={{ color: theme.secondaryText }}
                >
                  <Send className="w-5 h-5" />
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Next step - now fully functional */}
        <div className="mt-6 space-y-6">
          {/* Buddy selector (optional) */}
          {buddies.length > 0 && (
            <div className="neu-flat p-5 bg-white/70 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5" style={{ color: theme.accent }} />
                <div
                  className="text-lg font-bold"
                  style={{ color: theme.primaryText }}
                >
                  Add a Story Buddy? (Optional)
                </div>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                <button
                  onClick={() => setSelectedBuddy(null)}
                  className={`shrink-0 p-3 rounded-2xl border-2 transition-all ${!selectedBuddy ? "scale-105" : ""}`}
                  style={{
                    borderColor: !selectedBuddy
                      ? theme.accent
                      : "rgba(0,0,0,0.06)",
                    backgroundColor: !selectedBuddy
                      ? theme.accent + "15"
                      : "white",
                  }}
                >
                  <div
                    className="text-sm font-bold"
                    style={{ color: theme.primaryText }}
                  >
                    No Buddy
                  </div>
                </button>
                {buddies.map((buddy) => (
                  <button
                    key={buddy.id}
                    onClick={() => setSelectedBuddy(buddy)}
                    className={`shrink-0 flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${selectedBuddy?.id === buddy.id ? "scale-105" : ""}`}
                    style={{
                      borderColor:
                        selectedBuddy?.id === buddy.id
                          ? theme.accent
                          : "rgba(0,0,0,0.06)",
                      backgroundColor:
                        selectedBuddy?.id === buddy.id
                          ? theme.accent + "15"
                          : "white",
                    }}
                  >
                    <img
                      src={buddy.image_url}
                      alt={buddy.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div
                      className="text-sm font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      {buddy.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Voice options */}
          <div className="neu-flat p-5 bg-white/70 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-4">
              <Volume2 className="w-5 h-5" style={{ color: theme.accent }} />
              <div
                className="text-lg font-bold"
                style={{ color: theme.primaryText }}
              >
                Voice Narration
              </div>
            </div>

            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeNarration}
                  onChange={(e) => setIncludeNarration(e.target.checked)}
                  className="w-5 h-5 rounded accent-current"
                  style={{ color: theme.accent }}
                />
                <span
                  className="text-sm font-bold"
                  style={{ color: theme.primaryText }}
                >
                  Include voice narration
                </span>
              </label>

              {includeNarration && (
                <div className="pl-8 space-y-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setVoiceMode("default")}
                      className={`px-4 py-2 rounded-xl border-2 transition-all text-sm font-bold ${voiceMode === "default" ? "scale-105" : ""}`}
                      style={{
                        borderColor:
                          voiceMode === "default"
                            ? theme.accent
                            : "rgba(0,0,0,0.06)",
                        backgroundColor:
                          voiceMode === "default"
                            ? theme.accent + "15"
                            : "white",
                        color: theme.primaryText,
                      }}
                    >
                      Default voices
                    </button>
                    <button
                      onClick={() => setVoiceMode("loved")}
                      disabled={lovedVoices.length === 0}
                      className={`px-4 py-2 rounded-xl border-2 transition-all text-sm font-bold ${voiceMode === "loved" ? "scale-105" : ""} ${lovedVoices.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
                      style={{
                        borderColor:
                          voiceMode === "loved"
                            ? theme.accent
                            : "rgba(0,0,0,0.06)",
                        backgroundColor:
                          voiceMode === "loved" ? theme.accent + "15" : "white",
                        color: theme.primaryText,
                      }}
                    >
                      Loved ones
                    </button>
                  </div>

                  {voiceMode === "loved" && lovedVoices.length > 0 && (
                    <div className="space-y-2">
                      {lovedVoices.map((voice) => (
                        <label
                          key={voice.id}
                          className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:bg-black/5"
                          style={{
                            borderColor:
                              selectedVoiceProfileId === voice.id
                                ? theme.accent
                                : "rgba(0,0,0,0.06)",
                            backgroundColor:
                              selectedVoiceProfileId === voice.id
                                ? theme.accent + "10"
                                : "transparent",
                          }}
                        >
                          <input
                            type="radio"
                            name="voiceProfile"
                            checked={selectedVoiceProfileId === voice.id}
                            onChange={() => setSelectedVoiceProfileId(voice.id)}
                            className="w-4 h-4"
                            style={{ accentColor: theme.accent }}
                          />
                          <span
                            className="text-sm font-bold"
                            style={{ color: theme.primaryText }}
                          >
                            {voice.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Create story button - now functional */}
          <div className="neu-flat p-5 bg-white/70 backdrop-blur-sm">
            <div
              className="text-lg font-bold mb-1"
              style={{ color: theme.primaryText }}
            >
              Create Your Story
            </div>
            <div
              className="text-sm mb-4"
              style={{ color: theme.secondaryText }}
            >
              Turn today's feelings into a magical story that explores what
              happened and why.
            </div>
            <button
              type="button"
              onClick={handleCreateStory}
              disabled={isGenerating || !feeling}
              className={`w-full neu-btn px-6 py-4 gap-3 text-lg font-bold transition-all ${
                isGenerating || !feeling
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:scale-[1.02] active:scale-[0.98]"
              }`}
              style={{ color: theme.secondaryText }}
            >
              {isGenerating ? (
                <>
                  <Loader className="w-6 h-6 animate-spin" />
                  Creating your story...
                </>
              ) : (
                <>
                  <Sparkles className="w-6 h-6" />
                  Create Story
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
