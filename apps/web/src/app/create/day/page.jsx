"use client";

import { useCallback, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/context/ThemeContext";
import ThemeDecoration from "@/components/ThemeDecoration";
import {
  ArrowLeft,
  Home,
  Smile,
  Laugh,
  Zap,
  Cloud,
  Frown,
  Ghost,
  AlertTriangle,
  Angry,
  ArrowRight,
} from "lucide-react";

function labelToEmotion(label) {
  return String(label || "").toLowerCase();
}

export default function HowDidTodayGoFeelingPage() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [uiError, setUiError] = useState(null);

  const feelings = useMemo(
    () => [
      // Match Dashboard emotion set + colors
      {
        id: "happy",
        label: "Happy",
        icon: Smile,
        color: "#7C3AED",
        bg: "#EAF2FF",
      },
      {
        id: "silly",
        label: "Silly",
        icon: Laugh,
        color: "#EC4899",
        bg: "#FCE7F3",
      },
      {
        id: "excited",
        label: "Excited",
        icon: Zap,
        color: "#10B981",
        bg: "#ECFDF5",
      },
      {
        id: "calm",
        label: "Calm",
        icon: Cloud,
        color: "#2563EB",
        bg: "#EAF1FF",
      },
      {
        id: "sad",
        label: "Sad",
        icon: Frown,
        color: "#F59E0B",
        bg: "#FFF9D6",
      },
      {
        id: "scared",
        label: "Scared",
        icon: Ghost,
        color: "#DC2626",
        bg: "#FFE5E5",
      },
      {
        id: "worried",
        label: "Worried",
        icon: AlertTriangle,
        color: "#F97316",
        bg: "#FFF1E0",
      },
      {
        id: "angry",
        label: "Angry",
        icon: Angry,
        color: "#111827",
        bg: "#F3F4F6",
      },
    ],
    [],
  );

  const logEmotionMutation = useMutation({
    mutationFn: async ({ emotion }) => {
      const response = await fetch("/api/interaction-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "emotion_selected",
          emotion,
          meta: {
            source: "how_did_today_go",
            step: "feeling",
          },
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

  const onPickFeeling = useCallback(
    async (label) => {
      const emotion = labelToEmotion(label);
      setUiError(null);

      // Log, but don’t block navigation if logging fails.
      try {
        await logEmotionMutation.mutateAsync({ emotion });
      } catch (e) {
        console.error(e);
      }

      const nextUrl = `/create/day/tell?feeling=${encodeURIComponent(label)}`;
      window.location.href = nextUrl;
    },
    [logEmotionMutation],
  );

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
            href="/create"
            className="neu-btn px-6 py-3 hover:opacity-80 gap-2 inline-flex items-center"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Menu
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

        {/* Header prompt (no external image) */}
        <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="order-2 md:order-1">
              <h1
                className="text-3xl sm:text-4xl font-bold mb-2 font-fredoka"
                style={{ color: theme.primaryText }}
              >
                How did today go?
              </h1>
              <p className="text-lg" style={{ color: theme.secondaryText }}>
                Pick a feeling to start.
              </p>
            </div>

            <div className="order-1 md:order-2">
              <div className="neu-pressed p-6 bg-white/40 rounded-3xl">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-3xl flex items-center justify-center"
                    style={{ backgroundColor: "#FFF1E0" }}
                  >
                    <Smile
                      className="w-8 h-8"
                      style={{ color: theme.accent }}
                    />
                  </div>
                  <div>
                    <div
                      className="text-sm font-bold uppercase tracking-wider"
                      style={{ color: theme.secondaryText }}
                    >
                      Quick check-in
                    </div>
                    <div
                      className="text-lg font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      Tap the feeling that fits best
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

        {/* Feelings grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {feelings.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onPickFeeling(f.label)}
                className="neu-flat p-4 sm:p-5 bg-white/75 backdrop-blur-sm hover:scale-[1.02] transition-transform text-left"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: f.bg }}
                  >
                    <Icon className="w-6 h-6" style={{ color: f.color }} />
                  </div>
                  <ArrowRight className="w-5 h-5 opacity-60" />
                </div>
                <div
                  className="text-lg font-bold"
                  style={{ color: theme.primaryText }}
                >
                  {f.label}
                </div>
                <div className="text-sm" style={{ color: theme.secondaryText }}>
                  Tap to tell us more
                </div>
              </button>
            );
          })}
        </div>

        {/* Always-visible footer hint */}
        <div
          className="mt-8 text-center text-sm font-medium"
          style={{ color: theme.secondaryText }}
        >
          You can change the feeling anytime.
        </div>
      </div>
    </div>
  );
}
