"use client";

import { useMemo } from "react";
import {
  ArrowLeft,
  AlertTriangle,
  HeartHandshake,
  Lightbulb,
  ShieldAlert,
  Loader2,
  Sparkles,
  MessageCircle,
  TrendingUp,
  Activity,
  Sun,
  CloudRain,
  Compass,
  BookOpen,
  Search,
  Clock,
  Rabbit,
  Coffee,
  Stethoscope,
  Timer,
  Hand,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";

function titleCase(text) {
  const safe = String(text || "");
  if (!safe) return "";
  return safe.charAt(0).toUpperCase() + safe.slice(1);
}

function formatMinutes(mins) {
  const n = Number(mins || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 min";
  return `${n} min`;
}

function shortDate(dateValue) {
  try {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function formatDurationMs(ms) {
  const n = Number(ms || 0);
  if (!Number.isFinite(n) || n <= 0) return "";
  const secs = Math.round(n / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.round(secs / 60);
  return `${mins}m`;
}

function shortDateTime(dateValue) {
  try {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function safeMeta(meta) {
  if (!meta) return {};
  if (typeof meta === "object") return meta;
  if (typeof meta === "string") {
    try {
      const parsed = JSON.parse(meta);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function eventLabel(eventType) {
  switch (eventType) {
    case "story_open":
      return "Opened a story";
    case "story_close":
      return "Stopped reading";
    case "story_complete":
      return "Finished story";
    case "scene_view":
      return "Viewed a scene";
    case "scene_time":
      return "Time on a scene";
    case "heart_lesson_view":
      return "Heart lesson";
    case "emotion_selected":
      return "Emotion check-in";
    default:
      return String(eventType || "Activity");
  }
}

function eventIcon(eventType) {
  switch (eventType) {
    case "emotion_selected":
      return Hand;
    case "scene_time":
      return Timer;
    case "story_open":
    case "story_complete":
      return BookOpen;
    default:
      return BookOpen;
  }
}

function hexToRgb(hex) {
  const safe = String(hex || "").trim();
  const normalized = safe.startsWith("#") ? safe.slice(1) : safe;
  if (normalized.length !== 6) return null;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return { r, g, b };
}

function rgbaFromHex(hex, alpha) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const a = Number(alpha);
  const safeAlpha = Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 1;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${safeAlpha})`;
}

export default function InsightsPage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();

  const headerColor = theme.primaryText;
  const subTextColor = theme.secondaryText;

  // Theme-friendly accents (avoid hard-coded purple/indigo)
  const accent = theme.accent;
  const accentSoftBg = rgbaFromHex(accent, 0.12) || "rgba(0,0,0,0.06)";
  const accentSoftBorder = rgbaFromHex(accent, 0.18) || "rgba(0,0,0,0.10)";
  const accentStrong = rgbaFromHex(accent, 0.95) || accent;

  const isAuthed = !!user;
  const showAuthGate = !userLoading && !isAuthed;

  const insightsQuery = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await fetch("/api/insights");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/insights, the response was [${res.status}] ${res.statusText}`,
        );
      }
      return res.json();
    },
    enabled: !showAuthGate,
  });

  const isLoading = insightsQuery.isLoading;
  const isError = insightsQuery.isError;
  const data = insightsQuery.data;

  const overview = data?.overview || {};
  const behavior = data?.behavior || {};
  const kid = data?.kid;

  const kidName = kid?.name ? String(kid.name) : "your child";
  const kidAge = kid?.age;
  const ageText = Number.isFinite(kidAge) ? `${kidAge} yrs` : "";

  const storiesCreated = overview?.storiesCreated || 0;
  const readingMinutes = overview?.readingMinutes || 0;
  const activeDays14 = overview?.activeDaysLast14 || 0;
  const favoriteLesson = overview?.favoriteLesson || "";

  const storyOpens14 = behavior?.storyOpensLast14 || 0;
  const storyCompletes14 = behavior?.storyCompletesLast14 || 0;
  const completionRate14 =
    behavior?.completionRateLast14 === null ||
    behavior?.completionRateLast14 === undefined
      ? null
      : Number(behavior.completionRateLast14);
  const readingMinutes14 = behavior?.readingMinutesLast14 || 0;
  const emotionCheckins14 = behavior?.emotionCheckinsLast14 || 0;
  const topPickedEmotions14 = Array.isArray(behavior?.topPickedEmotionsLast14)
    ? behavior.topPickedEmotionsLast14
    : [];

  const emotions = data?.emotions || {};
  const emotionKeys = Array.isArray(emotions.keys) ? emotions.keys : [];
  const counts14 = emotions.last14Days || {};
  const total14 = emotions.totalLast14Days || 0;
  const emotionSource = emotions.source || "story_scenes";

  const emotionColors = useMemo(() => {
    return {
      happy: "#7C3AED",
      silly: "#EC4899",
      excited: "#10B981",
      calm: "#2563EB",
      sad: "#F59E0B",
      scared: "#DC2626",
      worried: "#F97316",
      angry: "#111827",
    };
  }, []);

  const emotionBarData = useMemo(() => {
    const rows = [];
    for (const key of emotionKeys) {
      const count = Number(counts14?.[key] || 0);
      rows.push({
        key,
        label: titleCase(key),
        count,
        color: emotionColors[key] || theme.accent,
      });
    }
    rows.sort((a, b) => b.count - a.count);
    return rows;
  }, [emotionKeys, counts14, emotionColors, theme.accent]);

  const suggestions =
    Array.isArray(data?.suggestions) && data.suggestions.length > 0
      ? data.suggestions
      : [
          {
            title: "Welcome to Insights",
            body: "As your child interacts with more stories, we'll provide personalized parenting tips and conversation starters here.",
            conversationStarter:
              "What kind of character would you like to create today?",
            cta: { href: "/create", label: "Start a New Story" },
          },
        ];

  const alerts =
    Array.isArray(data?.alerts) && data.alerts.length > 0
      ? data.alerts
      : [
          {
            title: "Well-being Monitor",
            level: "info",
            body: "We monitor story themes and emotional check-ins for patterns that might need attention. No concerns detected yet.",
            signals: ["Anxiety", "Sadness", "Conflict"],
          },
        ];

  const patterns =
    Array.isArray(data?.patterns) && data.patterns.length > 0
      ? data.patterns
      : [
          {
            icon: "BookOpen",
            title: "Reading Habits",
            status: "Learning",
            description:
              "We're analyzing reading frequency and duration to find patterns.",
          },
          {
            icon: "Sun",
            title: "Emotional Baseline",
            status: "Learning",
            description:
              "Tracking emotional choices to understand typical responses.",
          },
          {
            icon: "Compass",
            title: "Interest Mapping",
            status: "Learning",
            description: "Discovering which themes and lessons resonate most.",
          },
        ];

  const disclaimer = data?.disclaimer || "";

  const recentActivity = Array.isArray(data?.recentActivity)
    ? data.recentActivity
    : [];

  const storyReflections = Array.isArray(data?.storyReflections)
    ? data.storyReflections
    : [];

  // Restore proper empty state check
  const hasAnyData = storiesCreated > 0 || total14 > 0 || storyOpens14 > 0;

  // Icon map for patterns
  const PatternIcon = ({ name, className }) => {
    const icons = {
      Sun,
      CloudRain,
      Compass,
      BookOpen,
      Search,
      Clock,
      Rabbit,
      Coffee,
    };
    const Icon = icons[name] || Activity;
    return <Icon className={className} />;
  };

  let body = null;

  if (showAuthGate) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <h2 className="text-lg font-bold mb-2" style={{ color: headerColor }}>
          Sign in to view insights
        </h2>
        <p className="opacity-80" style={{ color: subTextColor }}>
          We’ll show gentle guidance and patterns based on story activity.
        </p>
        <div className="mt-6 flex gap-3">
          <a
            href="/account/signin"
            className="neu-btn px-5 py-3 rounded-xl font-bold"
            style={{ color: subTextColor }}
          >
            Sign In
          </a>
          <a
            href="/account/signup"
            className="neu-flat px-5 py-3 rounded-xl font-bold"
            style={{ color: subTextColor }}
          >
            Create Account
          </a>
        </div>
      </div>
    );
  } else if (isLoading) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <div className="flex items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin opacity-70" />
          <div style={{ color: subTextColor }}>Loading insights…</div>
        </div>
      </div>
    );
  } else if (isError) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <h2 className="text-lg font-bold mb-2" style={{ color: headerColor }}>
          Could not load insights
        </h2>
        <p className="opacity-80" style={{ color: subTextColor }}>
          Please refresh and try again.
        </p>
      </div>
    );
  } else if (!hasAnyData) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <h2 className="text-lg font-bold mb-2" style={{ color: headerColor }}>
          No insights yet
        </h2>
        <p className="opacity-80" style={{ color: subTextColor }}>
          Create a few stories first, and we’ll start showing patterns and
          parent guidance here.
        </p>
        <div className="mt-6">
          <a
            href="/create"
            className="neu-btn px-6 py-3 rounded-xl font-bold"
            style={{ color: subTextColor }}
          >
            Create a story
          </a>
        </div>
      </div>
    );
  } else if (!showAuthGate && !isLoading && !isError && hasAnyData) {
    const recentActivityNode =
      recentActivity.length === 0 ? (
        <div className="text-sm opacity-70" style={{ color: subTextColor }}>
          No recent activity events yet.
        </div>
      ) : (
        <div className="space-y-3">
          {recentActivity.slice(0, 10).map((e) => {
            const label = eventLabel(e.eventType);
            const when = shortDateTime(e.createdAt);
            const duration = formatDurationMs(e.durationMs);

            const meta = safeMeta(e.meta);
            const endedOnHeartLesson = !!meta.endedOnHeartLesson;
            const stopTitle =
              !endedOnHeartLesson && meta.lastSceneTitle
                ? String(meta.lastSceneTitle)
                : "";

            const storyTitle = e.storyTitle ? String(e.storyTitle) : "";
            const sceneTitle = e.sceneTitle ? String(e.sceneTitle) : "";
            const emotionText = e.emotion ? titleCase(e.emotion) : "";

            const parts = [];
            if (storyTitle) parts.push(storyTitle);
            if (sceneTitle) parts.push(sceneTitle);
            if (emotionText) parts.push(emotionText);
            const subtitle = parts.join(" • ");

            const Icon = eventIcon(e.eventType);

            return (
              <div
                key={String(e.id)}
                className="neu-pressed p-4 rounded-2xl flex items-start gap-4"
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.7)",
                    color: theme.accent,
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1">
                  <div className="font-bold" style={{ color: headerColor }}>
                    {label}
                  </div>
                  {subtitle ? (
                    <div
                      className="text-sm opacity-70 mt-1"
                      style={{ color: subTextColor }}
                    >
                      {subtitle}
                    </div>
                  ) : null}
                  {stopTitle ? (
                    <div
                      className="text-xs font-bold mt-2"
                      style={{ color: subTextColor }}
                    >
                      Stopped at: {stopTitle}
                    </div>
                  ) : null}
                </div>

                <div className="text-right">
                  <div
                    className="text-xs font-bold opacity-70 whitespace-nowrap"
                    style={{ color: subTextColor }}
                  >
                    {when}
                  </div>
                  {duration ? (
                    <div
                      className="text-xs font-bold opacity-70 mt-1"
                      style={{ color: subTextColor }}
                    >
                      {duration}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      );

    const storyReflectionsNode =
      storyReflections.length === 0 ? (
        <div className="text-sm opacity-70" style={{ color: subTextColor }}>
          No end-of-story reflections yet.
        </div>
      ) : (
        <div className="space-y-3">
          {storyReflections.slice(0, 6).map((r) => {
            const when = shortDateTime(r.createdAt);
            const storyTitle = r.storyTitle ? String(r.storyTitle) : "";
            const emotionText = r.emotion ? titleCase(r.emotion) : "";
            const learnedText = r.learned ? String(r.learned).trim() : "";

            const subtitleParts = [];
            if (storyTitle) subtitleParts.push(storyTitle);
            if (emotionText) subtitleParts.push(`Felt: ${emotionText}`);
            const subtitle = subtitleParts.join(" • ");

            return (
              <div key={String(r.id)} className="neu-pressed p-4 rounded-2xl">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-bold" style={{ color: headerColor }}>
                      End-of-story reflection
                    </div>
                    {subtitle ? (
                      <div
                        className="text-sm opacity-70 mt-1"
                        style={{ color: subTextColor }}
                      >
                        {subtitle}
                      </div>
                    ) : null}
                  </div>

                  <div
                    className="text-xs font-bold opacity-70 whitespace-nowrap"
                    style={{ color: subTextColor }}
                  >
                    {when}
                  </div>
                </div>

                {learnedText ? (
                  <div
                    className="mt-3 text-sm leading-relaxed"
                    style={{ color: subTextColor }}
                  >
                    <span className="font-bold" style={{ color: headerColor }}>
                      What they learned:
                    </span>{" "}
                    “{learnedText}”
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      );

    const tipGradient = `linear-gradient(135deg, ${accentStrong} 0%, rgba(0,0,0,0.22) 100%)`;
    const tipIconBg = "rgba(255,255,255,0.90)";
    const tipIconColor = accent;

    body = (
      <div className="space-y-8">
        {/* Top intro */}
        <div>
          <h1
            className="text-3xl font-bold mb-2"
            style={{ color: headerColor }}
          >
            Insights for {kidName}
          </h1>
          <p className="opacity-70 text-lg" style={{ color: subTextColor }}>
            Personalized guidance based on their reading journey.
          </p>
        </div>

        {/* 1. Today's Tip (Highlight) */}
        {suggestions.length > 0 && (
          <div className="rounded-3xl p-8 relative overflow-hidden text-white shadow-xl">
            {/* was purple gradient */}
            <div
              className="absolute inset-0 z-0"
              style={{ backgroundImage: tipGradient }}
            />
            <div className="absolute top-0 right-0 p-8 opacity-20">
              <Sparkles className="w-32 h-32 text-white" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-2 text-white/80 font-bold mb-4 uppercase tracking-wider text-sm">
                <Sparkles className="w-4 h-4" />
                Today's Tip
              </div>

              <h2 className="text-3xl font-bold mb-3">
                {suggestions[0].title}
              </h2>
              <p className="text-white/90 text-lg leading-relaxed max-w-2xl">
                {suggestions[0].body}
              </p>

              {suggestions[0].conversationStarter && (
                <div className="mt-8 bg-white/20 backdrop-blur-md rounded-2xl p-5 border border-white/30 max-w-2xl">
                  <div className="flex gap-3 items-start">
                    <div
                      className="p-2 rounded-xl mt-1"
                      style={{
                        backgroundColor: tipIconBg,
                        color: tipIconColor,
                      }}
                    >
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-white/70 mb-1">
                        Conversation Starter
                      </div>
                      <div className="font-medium text-lg text-white">
                        "{suggestions[0].conversationStarter}"
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {suggestions[0].cta && (
                <div className="mt-6">
                  <a
                    href={suggestions[0].cta.href}
                    className="bg-white px-6 py-3 rounded-xl font-bold inline-block hover:scale-105 transition-transform shadow-lg"
                    style={{ color: tipIconColor }}
                  >
                    {suggestions[0].cta.label}
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. Behavioral Patterns */}
        {patterns.length > 0 && (
          <div>
            <h3
              className="text-xl font-bold mb-4 flex items-center gap-2"
              style={{ color: headerColor }}
            >
              <TrendingUp className="w-5 h-5" />
              Behavioral Patterns
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {patterns.map((p, idx) => (
                <div
                  key={idx}
                  className="neu-flat p-6 rounded-3xl group hover:scale-[1.02] transition-transform"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div
                      className="p-3 rounded-2xl neu-pressed"
                      style={{ backgroundColor: accentSoftBg, color: accent }}
                    >
                      <PatternIcon name={p.icon} className="w-6 h-6" />
                    </div>
                    <div className="px-3 py-1 rounded-full text-xs font-bold border bg-gray-50 text-gray-600">
                      {p.status}
                    </div>
                  </div>
                  <div
                    className="font-bold text-lg mb-2"
                    style={{ color: headerColor }}
                  >
                    {p.title}
                  </div>
                  <p
                    className="text-sm opacity-80 leading-relaxed"
                    style={{ color: subTextColor }}
                  >
                    {p.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Well-being Alerts */}
        {alerts.length > 0 && (
          <div>
            <h3
              className="text-xl font-bold mb-4 flex items-center gap-2"
              style={{ color: headerColor }}
            >
              <ShieldAlert className="w-5 h-5" style={{ color: accent }} />
              Well-being Monitor
            </h3>

            <div className="space-y-4">
              {alerts.map((a, idx) => {
                const level = String(a.level || "info");
                const isInfo = level === "info";
                const isWatch = level === "watch";

                const iconColor = isWatch ? "#DC2626" : accent;
                const iconBg = isWatch ? "rgba(220,38,38,0.10)" : accentSoftBg;

                const titleText = a.title || "Well-being Monitor";
                const bodyText = a.body || "";

                const badgeNode = isWatch ? (
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full border"
                    style={{
                      color: "#B91C1C",
                      borderColor: "rgba(220,38,38,0.25)",
                      backgroundColor: "rgba(220,38,38,0.10)",
                    }}
                  >
                    Attention
                  </span>
                ) : isInfo ? (
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full border"
                    style={{
                      color: subTextColor,
                      borderColor: "rgba(0,0,0,0.08)",
                      backgroundColor: "rgba(255,255,255,0.65)",
                    }}
                  >
                    Monitoring
                  </span>
                ) : null;

                const signals = Array.isArray(a.signals) ? a.signals : [];

                return (
                  <div key={idx} className="neu-flat p-6 rounded-3xl">
                    <div className="flex items-start gap-4">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: iconBg,
                          color: iconColor,
                        }}
                      >
                        {isWatch ? (
                          <AlertTriangle className="w-6 h-6" />
                        ) : (
                          <ShieldAlert className="w-6 h-6" />
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className="font-bold text-lg"
                            style={{ color: headerColor }}
                          >
                            {titleText}
                          </div>
                          {badgeNode}
                        </div>

                        <p
                          className="text-sm opacity-80 leading-relaxed mt-2"
                          style={{ color: subTextColor }}
                        >
                          {bodyText}
                        </p>

                        {signals.length > 0 ? (
                          <div className="flex gap-2 flex-wrap mt-4">
                            {signals.map((s) => {
                              const chipText = String(s);
                              return (
                                <span
                                  key={chipText}
                                  className="text-xs font-bold px-3 py-1.5 rounded-full border"
                                  style={{
                                    color: subTextColor,
                                    borderColor: "rgba(0,0,0,0.08)",
                                    backgroundColor: "rgba(255,255,255,0.65)",
                                  }}
                                >
                                  {chipText}
                                </span>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Professional Support & Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Professional Support */}
          <div
            className="neu-flat p-6 rounded-3xl border-l-4"
            style={{ borderLeftColor: accentSoftBorder }}
          >
            <div className="flex items-start gap-4">
              <div
                className="p-3 rounded-2xl"
                style={{ backgroundColor: accentSoftBg, color: accent }}
              >
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <h4
                  className="font-bold text-lg mb-2"
                  style={{ color: headerColor }}
                >
                  Professional Support
                </h4>
                <p
                  className="text-sm opacity-80 mb-4"
                  style={{ color: subTextColor }}
                >
                  Noticed a persistent change in behavior? It might be helpful
                  to consult with a specialist.
                </p>
                <a
                  href="/lessons"
                  className="font-bold text-sm hover:underline"
                  style={{ color: accent }}
                >
                  Explore developmental lessons →
                </a>
              </div>
            </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="neu-flat p-6 rounded-3xl">
            <h4
              className="font-bold text-lg mb-4"
              style={{ color: headerColor }}
            >
              Last 14 Days
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-2xl bg-gray-50">
                <div className="text-2xl font-bold text-gray-900">
                  {overview.storiesCreated}
                </div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Stories
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-gray-50">
                <div className="text-2xl font-bold text-gray-900">
                  {overview.readingMinutes}m
                </div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Reading
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-gray-50">
                <div className="text-2xl font-bold text-gray-900">
                  {overview.activeDaysLast14}
                </div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Days Active
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-gray-50">
                <div className="text-2xl font-bold text-gray-900">
                  {behavior.emotionCheckinsLast14}
                </div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Check-ins
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* NEW: End-of-story reflections */}
        <div className="neu-flat p-6 rounded-3xl">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Hand className="w-5 h-5" style={{ color: accent }} />
              <div className="text-lg font-bold" style={{ color: headerColor }}>
                Story reflections
              </div>
            </div>
            <div
              className="text-xs font-bold opacity-70"
              style={{ color: subTextColor }}
            >
              From the last few stories
            </div>
          </div>

          {storyReflectionsNode}
        </div>

        {/* 5. Recent Activity (Lower priority but available) */}
        {recentActivity.length > 0 && (
          <div className="neu-flat p-6 rounded-3xl opacity-80 hover:opacity-100 transition-opacity">
            <div
              className="text-lg font-bold mb-4"
              style={{ color: headerColor }}
            >
              Recent Activity Log
            </div>
            {recentActivityNode}
          </div>
        )}

        {/* Disclaimer */}
        <div
          className="text-xs text-center opacity-50 max-w-2xl mx-auto mt-8"
          style={{ color: subTextColor }}
        >
          {disclaimer}
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center mb-6">
          <button
            onClick={() => window.history.back()}
            className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
            style={{ color: headerColor }}
            aria-label="Go back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1
            className="text-2xl font-bold flex-1 text-center mr-9"
            style={{ color: headerColor }}
          >
            Insights
          </h1>
        </div>

        {body}
      </div>
    </div>
  );
}
