"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Play,
  Square,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useLiveStoryteller } from "@/hooks/useLiveStoryteller";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import useUser from "@/utils/useUser";

const GEMINI_VOICES = [
  { voiceId: "Kore", name: "Kore", emoji: "🌸", blurb: "Warm & friendly" },
  { voiceId: "Aoede", name: "Aoede", emoji: "📖", blurb: "Gentle storybook" },
  { voiceId: "Puck", name: "Puck", emoji: "✨", blurb: "Playful & bright" },
  { voiceId: "Charon", name: "Charon", emoji: "🌊", blurb: "Calm & deep" },
  { voiceId: "Leda", name: "Leda", emoji: "🌙", blurb: "Soft & soothing" },
  { voiceId: "Fenrir", name: "Fenrir", emoji: "🐺", blurb: "Bold & brave" },
  { voiceId: "Orus", name: "Orus", emoji: "🦉", blurb: "Wise storyteller" },
  { voiceId: "Zephyr", name: "Zephyr", emoji: "🍃", blurb: "Light & cheerful" },
];

const QUICK_PROMPTS = [
  "And then what happened? 🤔",
  "Add a dragon! 🐉",
  "Make it funny! 😄",
  "They found a treasure! 💎",
  "A new friend appeared! 🐰",
  "Oh no, trouble! ⚡",
];

export default function LiveStoryTimePage() {
  const { theme } = useTheme();
  const { data: user } = useUser();

  // Setup state — language removed, now comes from global preferences
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [inputText, setInputText] = useState("");

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load user preferences
  const prefsQuery = useQuery({
    queryKey: ["user-preferences"],
    queryFn: async () => {
      const res = await fetch("/api/user/preferences");
      if (!res.ok) throw new Error("Failed to load preferences");
      return res.json();
    },
  });

  // Language comes from global preferences (Settings > Preferences)
  const selectedLanguage = prefsQuery.data?.preferences?.storyLanguage || "en";

  // Load kid profiles
  const charactersQuery = useQuery({
    queryKey: ["kid-profiles"],
    queryFn: async () => {
      const res = await fetch("/api/characters?type=kid_profile");
      if (!res.ok) throw new Error("Failed to load characters");
      const data = await res.json();
      return data?.characters || [];
    },
  });

  const kidProfiles = charactersQuery.data || [];

  // Apply voice preference on load (language is now derived above)
  useEffect(() => {
    const prefs = prefsQuery.data?.preferences;
    if (prefs) {
      if (prefs.defaultNarratorVoiceId) {
        setSelectedVoice(prefs.defaultNarratorVoiceId);
      }
    }
  }, [prefsQuery.data]);

  // Auto-select first kid profile
  useEffect(() => {
    if (kidProfiles.length > 0 && !selectedCharacter) {
      setSelectedCharacter(kidProfiles[0]);
    }
  }, [kidProfiles, selectedCharacter]);

  const storyteller = useLiveStoryteller({
    characterName: selectedCharacter?.name || "Little Hero",
    characterTraits: selectedCharacter?.personality_traits || "",
    voiceName: selectedVoice,
    language: selectedLanguage,
  });

  // Voice input — auto-sends transcribed speech to the storyteller
  const handleVoiceResult = useCallback(
    (transcript) => {
      console.log("[LiveStory] Voice result received:", transcript);
      console.log("[LiveStory] Session state:", storyteller.sessionState);

      if (transcript && storyteller.sessionState === "active") {
        console.log("[LiveStory] Sending message to storyteller:", transcript);
        storyteller.sendMessage(transcript);
      } else if (!transcript) {
        console.log("[LiveStory] Empty transcript, not sending");
      } else {
        console.log("[LiveStory] Session not active, not sending");
      }
    },
    [storyteller],
  );

  const voiceInput = useVoiceInput({
    language: selectedLanguage,
    onResult: handleVoiceResult,
  });

  // When mic starts listening, stop narrator audio so voices don't overlap
  useEffect(() => {
    if (voiceInput.isListening) {
      storyteller.stopAudio();
    }
  }, [voiceInput.isListening, storyteller]);

  // Auto-scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [storyteller.history]);

  const handleSend = useCallback(() => {
    const msg = inputText.trim();
    if (!msg) return;
    setInputText("");
    storyteller.sendMessage(msg);
  }, [inputText, storyteller]);

  const handleQuickPrompt = useCallback(
    (prompt) => {
      storyteller.sendMessage(prompt);
    },
    [storyteller],
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const selectedVoiceObj =
    GEMINI_VOICES.find((v) => v.voiceId === selectedVoice) || GEMINI_VOICES[0];

  const isIdle = storyteller.sessionState === "idle";
  const isActive = storyteller.sessionState === "active";
  const isEnded = storyteller.sessionState === "ended";

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      {/* Background */}
      <div
        className="absolute inset-0 z-0 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

      {/* Header */}
      <div className="relative z-10 px-4 sm:px-6 py-4 flex items-center gap-3 border-b border-black/5">
        <a
          href="/create"
          className="p-2 rounded-full hover:bg-black/5 transition-colors"
          style={{ color: theme.primaryText }}
        >
          <ArrowLeft className="w-5 h-5" />
        </a>

        <div className="flex-1">
          <h1
            className="text-lg font-bold flex items-center gap-2"
            style={{ color: theme.primaryText }}
          >
            <Sparkles className="w-5 h-5" style={{ color: "#4285F4" }} />
            Live Story Time
          </h1>
          <p
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            Interactive storytelling powered by Gemini
          </p>
        </div>

        {/* Voice badge */}
        <div
          className="hidden sm:flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full"
          style={{ backgroundColor: theme.accent + "22", color: theme.accent }}
        >
          <span>{selectedVoiceObj.emoji}</span>
          <span>{selectedVoiceObj.name}</span>
        </div>
      </div>

      {/* Voice input live transcript overlay */}
      {voiceInput.isListening && (
        <div className="fixed inset-x-0 top-0 z-50 flex justify-center pointer-events-none pt-20">
          <div
            className="pointer-events-auto px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 max-w-sm"
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.95)",
              color: "white",
            }}
          >
            <div className="w-3 h-3 rounded-full bg-white mic-pulse" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold opacity-80 mb-0.5">
                Listening...
              </div>
              <div className="text-sm font-medium truncate">
                {voiceInput.liveTranscript || "Say something..."}
              </div>
            </div>
            <button
              onClick={voiceInput.stopListening}
              className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <MicOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Voice input error toast */}
      {voiceInput.error && !voiceInput.isListening && (
        <div className="fixed inset-x-0 top-0 z-50 flex justify-center pt-20 pointer-events-none">
          <div className="pointer-events-auto px-4 py-2.5 rounded-2xl shadow-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium max-w-xs text-center">
            {voiceInput.error}
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="relative z-10 flex-1 flex flex-col overflow-hidden">
        {/* IDLE STATE — Setup */}
        {isIdle && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
            <div className="max-w-lg mx-auto space-y-6">
              {/* Hero */}
              <div className="text-center mb-8">
                <div className="text-6xl mb-4">🎭</div>
                <h2
                  className="text-2xl font-bold mb-2"
                  style={{ color: theme.primaryText }}
                >
                  Live Story Time
                </h2>
                <p
                  className="text-sm opacity-80"
                  style={{ color: theme.secondaryText }}
                >
                  Have a real conversation with a magical storyteller.
                  {voiceInput.isSupported
                    ? " Tap the 🎙️ mic button to talk — or type!"
                    : " Say anything and the story will follow!"}
                </p>
              </div>

              {/* Kid profile picker */}
              {kidProfiles.length > 0 && (
                <div className="neu-flat p-5 rounded-3xl">
                  <h3
                    className="text-sm font-bold mb-3"
                    style={{ color: theme.primaryText }}
                  >
                    Who's the star? ⭐
                  </h3>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {kidProfiles.map((kid) => {
                      const isSelected = selectedCharacter?.id === kid.id;
                      return (
                        <button
                          key={kid.id}
                          onClick={() => setSelectedCharacter(kid)}
                          className="flex flex-col items-center gap-1 p-2 rounded-2xl border-2 transition-all shrink-0"
                          style={{
                            borderColor: isSelected
                              ? theme.accent
                              : "rgba(0,0,0,0.06)",
                            backgroundColor: isSelected
                              ? theme.accent + "15"
                              : "white",
                          }}
                        >
                          <img
                            src={kid.image_url}
                            alt={kid.name}
                            className="w-14 h-14 rounded-full object-cover"
                          />
                          <span
                            className="text-xs font-bold"
                            style={{ color: theme.primaryText }}
                          >
                            {kid.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Voice picker */}
              <div className="neu-flat p-5 rounded-3xl">
                <h3
                  className="text-sm font-bold mb-3"
                  style={{ color: theme.primaryText }}
                >
                  Pick a narrator voice 🎤
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {GEMINI_VOICES.map((voice) => {
                    const isSelected = selectedVoice === voice.voiceId;
                    return (
                      <button
                        key={voice.voiceId}
                        onClick={() => setSelectedVoice(voice.voiceId)}
                        className="p-3 rounded-2xl border-2 flex items-center gap-2 transition-all text-left"
                        style={{
                          borderColor: isSelected
                            ? theme.accent
                            : "rgba(0,0,0,0.06)",
                          backgroundColor: isSelected
                            ? theme.accent + "15"
                            : "white",
                        }}
                      >
                        <span className="text-xl">{voice.emoji}</span>
                        <div>
                          <div
                            className="text-sm font-bold"
                            style={{ color: theme.primaryText }}
                          >
                            {voice.name}
                          </div>
                          <div
                            className="text-xs opacity-70"
                            style={{ color: theme.secondaryText }}
                          >
                            {voice.blurb}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Start button */}
              <button
                onClick={storyteller.startStory}
                disabled={storyteller.isLoading}
                className="w-full py-5 rounded-2xl neu-btn font-bold text-xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-60"
                style={{ color: theme.primaryText }}
              >
                {storyteller.isLoading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Starting the magic...
                  </>
                ) : (
                  <>
                    <Play className="w-6 h-6" />
                    Begin the Adventure!
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE / ENDED STATE — Chat */}
        {(isActive || isEnded) && (
          <>
            {/* Chat messages */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
              {storyteller.history.map((msg, idx) => {
                const isModel = msg.role === "model";
                const isUser = msg.role === "user";

                return (
                  <div
                    key={idx}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] p-4 rounded-3xl ${
                        isUser ? "rounded-br-lg" : "rounded-bl-lg"
                      }`}
                      style={{
                        backgroundColor: isUser ? theme.accent + "22" : "white",
                        border: isModel ? "1px solid rgba(0,0,0,0.06)" : "none",
                      }}
                    >
                      {isModel && (
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">🌙</span>
                          <span
                            className="text-xs font-bold opacity-70"
                            style={{ color: theme.secondaryText }}
                          >
                            Luna ({selectedVoiceObj.name})
                          </span>
                          {msg.audioUrl && (
                            <button
                              onClick={() =>
                                storyteller.playAudio(msg.audioUrl)
                              }
                              className="p-1 rounded-full hover:bg-black/5 transition-colors"
                              title="Replay audio"
                            >
                              <Volume2
                                className="w-4 h-4"
                                style={{ color: theme.accent }}
                              />
                            </button>
                          )}
                        </div>
                      )}

                      <p
                        className="text-sm sm:text-base leading-relaxed"
                        style={{ color: theme.primaryText }}
                      >
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Loading indicator */}
              {storyteller.isLoading && (
                <div className="flex justify-start">
                  <div
                    className="p-4 rounded-3xl rounded-bl-lg border"
                    style={{
                      backgroundColor: "white",
                      borderColor: "rgba(0,0,0,0.06)",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{selectedVoiceObj.emoji}</span>
                      <div className="flex gap-1">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: theme.accent,
                            opacity: 0.4,
                          }}
                        />
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: theme.accent,
                            opacity: 0.6,
                          }}
                        />
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: theme.accent,
                            opacity: 0.8,
                          }}
                        />
                      </div>
                      <span
                        className="text-xs opacity-70"
                        style={{ color: theme.secondaryText }}
                      >
                        Weaving the story...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error display */}
              {storyteller.error && (
                <div className="flex justify-center">
                  <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm">
                    {storyteller.error}
                  </div>
                </div>
              )}

              {/* End state message */}
              {isEnded && (
                <div className="flex justify-center py-4">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🌟</div>
                    <p
                      className="font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      The End!
                    </p>
                    <button
                      onClick={storyteller.resetSession}
                      className="mt-3 px-4 py-2 rounded-xl neu-btn font-bold text-sm flex items-center gap-2 mx-auto hover:scale-[1.02] active:scale-[0.98] transition-all"
                      style={{ color: theme.secondaryText }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      Start a new story
                    </button>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Quick prompts (only when active) */}
            {isActive && !storyteller.isLoading && (
              <div className="relative z-10 px-4 sm:px-6 pb-2">
                <div
                  className="flex gap-2 overflow-x-auto pb-1"
                  style={{ scrollbarWidth: "none" }}
                >
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleQuickPrompt(prompt)}
                      className="px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0"
                      style={{
                        backgroundColor: "white",
                        borderColor: "rgba(0,0,0,0.08)",
                        color: theme.primaryText,
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input bar (only when active) */}
            {isActive && (
              <div className="relative z-10 px-4 sm:px-6 py-3 border-t border-black/5 bg-white/60 backdrop-blur-sm">
                <div className="max-w-lg mx-auto flex items-center gap-2">
                  {/* Mic button */}
                  {voiceInput.isSupported && (
                    <button
                      onClick={voiceInput.toggleListening}
                      disabled={storyteller.isLoading}
                      className="p-3 rounded-full transition-all hover:scale-[1.05] active:scale-[0.95] disabled:opacity-40 shrink-0"
                      style={{
                        backgroundColor: voiceInput.isListening
                          ? "#EF4444"
                          : "rgba(0,0,0,0.06)",
                        color: voiceInput.isListening
                          ? "white"
                          : theme.secondaryText,
                      }}
                      title={
                        voiceInput.isListening
                          ? "Stop listening"
                          : "Talk to the storyteller"
                      }
                    >
                      {voiceInput.isListening ? (
                        <MicOff className="w-5 h-5" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                    </button>
                  )}

                  <div className="flex-1 relative">
                    <input
                      ref={inputRef}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={
                        voiceInput.isSupported
                          ? "Type or tap 🎙️ to talk..."
                          : "Say something to the storyteller..."
                      }
                      disabled={storyteller.isLoading || voiceInput.isListening}
                      className="w-full px-4 py-3 pr-12 rounded-2xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50 text-sm"
                      style={{
                        color: theme.primaryText,
                        "--tw-ring-color": theme.accent,
                      }}
                    />
                  </div>

                  <button
                    onClick={handleSend}
                    disabled={
                      !inputText.trim() ||
                      storyteller.isLoading ||
                      voiceInput.isListening
                    }
                    className="p-3 rounded-full transition-all hover:scale-[1.05] active:scale-[0.95] disabled:opacity-40"
                    style={{
                      backgroundColor: theme.accent,
                      color: "white",
                    }}
                  >
                    <Send className="w-5 h-5" />
                  </button>

                  {/* End story button */}
                  <button
                    onClick={storyteller.endStory}
                    disabled={storyteller.isLoading}
                    className="p-3 rounded-full transition-all hover:scale-[1.05] active:scale-[0.95] disabled:opacity-40"
                    style={{
                      backgroundColor: "rgba(0,0,0,0.06)",
                      color: theme.secondaryText,
                    }}
                    title="End the story"
                  >
                    <Square className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <style jsx global>{`
        @keyframes pulse-dot {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.3); opacity: 1; }
        }
        @keyframes mic-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.4); opacity: 0.6; }
        }
        .mic-pulse {
          animation: mic-pulse 1s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
