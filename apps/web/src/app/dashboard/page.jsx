"use client";

import { useMemo } from "react";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Smile,
  Star,
  Sparkles,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";

function titleCase(text) {
  const safe = String(text || "");
  if (!safe) return "";
  return safe.charAt(0).toUpperCase() + safe.slice(1);
}

function formatToday() {
  const d = new Date();
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function shortWeekday(isoDate) {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

export default function DashboardPage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();

  const isAuthed = !!user;
  const showAuthGate = !userLoading && !isAuthed;

  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/dashboard, the response was [${res.status}] ${res.statusText}`,
        );
      }
      return res.json();
    },
    enabled: !showAuthGate,
  });

  const isLoading = dashboardQuery.isLoading;
  const data = dashboardQuery.data;

  const headerColor = theme.primaryText;
  const subTextColor = theme.secondaryText;

  const name = data?.user?.name || "";
  const namePart = name ? `, ${name}` : "";
  const welcomeText = `Welcome back${namePart}!`;
  const subtitleText = "Here’s what’s been happening lately.";

  const stats = data?.stats || {};

  const storiesRead = stats.storiesRead || 0;
  const lessonsLearned = stats.lessonsLearned || 0;
  const readingMinutes = stats.readingMinutes || 0;
  const topMood = titleCase(stats.topMood || "happy");

  const statCards = useMemo(() => {
    return [
      {
        title: "Stories",
        value: String(storiesRead),
        icon: <BookOpen className="w-6 h-6" />,
        tint: "#EAF2FF",
      },
      {
        title: "Lessons",
        value: String(lessonsLearned),
        icon: <Star className="w-6 h-6" />,
        tint: "#F3F0FF",
      },
      {
        title: "Reading time",
        value: `${readingMinutes} min`,
        icon: <Clock className="w-6 h-6" />,
        tint: "#EFFFF6",
      },
      {
        title: "Top mood",
        value: topMood,
        icon: <Smile className="w-6 h-6" />,
        tint: "#FFF3F3",
      },
    ];
  }, [storiesRead, lessonsLearned, readingMinutes, topMood]);

  const emotions = data?.emotions || {};
  const last7DaysRaw = Array.isArray(emotions.last7Days)
    ? emotions.last7Days
    : [];

  const last7Days = useMemo(() => {
    return last7DaysRaw.map((row) => {
      const label = shortWeekday(row.date);
      return { ...row, label };
    });
  }, [last7DaysRaw]);

  const trendRaw = Array.isArray(emotions.trend) ? emotions.trend : [];

  const emotionColors = useMemo(() => {
    return {
      happy: "#7C3AED", // purple
      silly: "#EC4899", // pink
      excited: "#10B981", // green
      calm: "#2563EB", // blue
      sad: "#F59E0B", // amber
      worried: "#F97316", // orange
      scared: "#DC2626", // red
      angry: "#111827", // dark
    };
  }, []);

  const favoriteThemes = Array.isArray(data?.favoriteThemes)
    ? data.favoriteThemes
    : [];

  const milestones = Array.isArray(data?.milestones) ? data.milestones : [];

  const todayText = formatToday();

  const tooltipStyle = {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 12,
    border: "1px solid rgba(0,0,0,0.08)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
  };

  const favoriteThemesEmpty = favoriteThemes.length === 0;
  const milestonesEmpty = milestones.length === 0;
  const dashboardError = dashboardQuery.isError;

  const favoriteThemesNode = favoriteThemesEmpty ? (
    <div className="text-sm opacity-70" style={{ color: subTextColor }}>
      Create a few stories and we’ll show your top themes here.
    </div>
  ) : (
    favoriteThemes.map((t) => {
      const label = String(t.label || "Theme");
      const count = t.count || 0;
      const chipText = `${label} (${count})`;
      return (
        <div
          key={chipText}
          className="px-4 py-2 rounded-full font-bold text-sm border"
          style={{
            color: headerColor,
            borderColor: "rgba(0,0,0,0.08)",
            backgroundColor: "rgba(255,255,255,0.7)",
          }}
        >
          {chipText}
        </div>
      );
    })
  );

  const milestonesNode = milestonesEmpty ? (
    <div className="text-sm opacity-70" style={{ color: subTextColor }}>
      Once you create a kid profile, add a voice, and make stories, you’ll see
      milestones here.
    </div>
  ) : (
    milestones.map((m) => {
      const when = m.when || "";
      const hasWhen = !!when;
      const title = m.title || "Milestone";
      const subtitle = m.subtitle || "";
      const rowKey = `${title}-${subtitle}`;
      return (
        <div
          key={rowKey}
          className="neu-pressed p-4 rounded-2xl flex items-start gap-4"
        >
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: "rgba(255,255,255,0.7)",
              color: theme.accent,
            }}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="font-bold" style={{ color: headerColor }}>
              {title}
            </div>
            <div
              className="text-sm opacity-70 mt-1"
              style={{ color: subTextColor }}
            >
              {subtitle}
            </div>
          </div>
          {hasWhen ? (
            <div
              className="text-xs font-bold opacity-70 whitespace-nowrap"
              style={{ color: subTextColor }}
            >
              {when}
            </div>
          ) : null}
        </div>
      );
    })
  );

  let body = null;
  if (showAuthGate) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <h2 className="text-lg font-bold mb-2" style={{ color: headerColor }}>
          Sign in to view your dashboard
        </h2>
        <p className="opacity-80" style={{ color: subTextColor }}>
          We’ll show stats and trends for your family.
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
          <div className="w-6 h-6 rounded-full border-2 border-black/20 border-t-transparent animate-spin" />
          <div style={{ color: subTextColor }}>Loading dashboard…</div>
        </div>
      </div>
    );
  } else if (dashboardError) {
    body = (
      <div className="neu-flat p-8 rounded-3xl">
        <h2 className="text-lg font-bold mb-2" style={{ color: headerColor }}>
          Could not load dashboard
        </h2>
        <p className="opacity-80" style={{ color: subTextColor }}>
          Please refresh and try again.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="space-y-6">
        {/* Welcome */}
        <div className="neu-flat p-7 rounded-3xl">
          <div className="flex items-start justify-between gap-6 flex-col md:flex-row">
            <div>
              <div
                className="text-2xl font-bold"
                style={{ color: headerColor }}
              >
                {welcomeText}
              </div>
              <div className="mt-2" style={{ color: subTextColor }}>
                {subtitleText}
              </div>
            </div>

            <div className="neu-pressed px-5 py-4 rounded-2xl w-full md:w-auto">
              <div
                className="text-xs font-bold opacity-70"
                style={{ color: subTextColor }}
              >
                Today
              </div>
              <div
                className="text-sm font-bold mt-1"
                style={{ color: headerColor }}
              >
                {todayText}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => {
            return (
              <div
                key={card.title}
                className="neu-flat p-5 rounded-3xl"
                style={{ backgroundColor: card.tint }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{
                      backgroundColor: "rgba(255,255,255,0.7)",
                      color: theme.accent,
                    }}
                  >
                    {card.icon}
                  </div>
                  <Sparkles className="w-5 h-5 opacity-40" />
                </div>
                <div
                  className="text-3xl font-bold mt-4"
                  style={{ color: headerColor }}
                >
                  {card.value}
                </div>
                <div
                  className="text-sm font-bold opacity-70 mt-1"
                  style={{ color: subTextColor }}
                >
                  {card.title}
                </div>
              </div>
            );
          })}
        </div>

        {/* Emotional Journey - Single Column with Legend on Top */}
        <div className="neu-flat p-6 rounded-3xl">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="text-lg font-bold" style={{ color: headerColor }}>
                Emotional Journey
              </div>
              <div
                className="text-sm opacity-70 mt-1"
                style={{ color: subTextColor }}
              >
                Track feelings over time
              </div>
            </div>
          </div>

          {/* Emotions Legend - Moved to Top */}
          <div className="flex flex-wrap gap-2 mb-8">
            {Object.keys(emotionColors).map((key) => {
              const label = titleCase(key);
              const dotStyle = { backgroundColor: emotionColors[key] };
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 px-3 py-2 rounded-full border"
                  style={{
                    borderColor: "rgba(0,0,0,0.08)",
                    backgroundColor: "rgba(255,255,255,0.65)",
                  }}
                >
                  <div className="w-2.5 h-2.5 rounded-full" style={dotStyle} />
                  <div
                    className="text-xs font-bold"
                    style={{ color: subTextColor }}
                  >
                    {label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Last 7 Days Chart */}
          <div className="mb-8">
            <div
              className="text-base font-bold mb-4"
              style={{ color: headerColor }}
            >
              Last 7 days
            </div>
            <div className="overflow-x-auto">
              <div style={{ width: "100%", minWidth: "500px", height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7Days} barCategoryGap={20}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(0,0,0,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="rgba(0,0,0,0.3)"
                      tick={{ fontSize: 12, fill: subTextColor }}
                      axisLine={{ stroke: "rgba(0,0,0,0.1)" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="rgba(0,0,0,0.3)"
                      tick={{ fontSize: 12, fill: subTextColor }}
                      axisLine={{ stroke: "rgba(0,0,0,0.1)" }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="happy"
                      stackId="a"
                      fill={emotionColors.happy}
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      dataKey="silly"
                      stackId="a"
                      fill={emotionColors.silly}
                    />
                    <Bar
                      dataKey="excited"
                      stackId="a"
                      fill={emotionColors.excited}
                    />
                    <Bar dataKey="calm" stackId="a" fill={emotionColors.calm} />
                    <Bar dataKey="sad" stackId="a" fill={emotionColors.sad} />
                    <Bar
                      dataKey="worried"
                      stackId="a"
                      fill={emotionColors.worried}
                    />
                    <Bar
                      dataKey="scared"
                      stackId="a"
                      fill={emotionColors.scared}
                    />
                    <Bar
                      dataKey="angry"
                      stackId="a"
                      fill={emotionColors.angry}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Trend Chart */}
          <div>
            <div
              className="text-base font-bold mb-4"
              style={{ color: headerColor }}
            >
              Last 3 months
            </div>
            <div className="overflow-x-auto">
              <div style={{ width: "100%", minWidth: "500px", height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendRaw}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(0,0,0,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="rgba(0,0,0,0.3)"
                      tick={{ fontSize: 12, fill: subTextColor }}
                      axisLine={{ stroke: "rgba(0,0,0,0.1)" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="rgba(0,0,0,0.3)"
                      tick={{ fontSize: 12, fill: subTextColor }}
                      axisLine={{ stroke: "rgba(0,0,0,0.1)" }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="happy"
                      stroke={emotionColors.happy}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="silly"
                      stroke={emotionColors.silly}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="excited"
                      stroke={emotionColors.excited}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="calm"
                      stroke={emotionColors.calm}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="sad"
                      stroke={emotionColors.sad}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="worried"
                      stroke={emotionColors.worried}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="scared"
                      stroke={emotionColors.scared}
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="angry"
                      stroke={emotionColors.angry}
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Favorite Themes + Milestones */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="neu-flat p-6 rounded-3xl">
            <div className="text-lg font-bold" style={{ color: headerColor }}>
              Favorite Themes
            </div>
            <div
              className="text-sm opacity-70 mt-1"
              style={{ color: subTextColor }}
            >
              Based on the lessons used most often
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              {favoriteThemesNode}
            </div>
          </div>

          <div className="neu-flat p-6 rounded-3xl">
            <div className="text-lg font-bold" style={{ color: headerColor }}>
              Recent Milestones
            </div>
            <div
              className="text-sm opacity-70 mt-1"
              style={{ color: subTextColor }}
            >
              Small wins that add up
            </div>

            <div className="mt-5 space-y-3">{milestonesNode}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      {/* Background Overlay */}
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
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                window.history.back();
              } else {
                window.location.href = "/";
              }
            }}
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
            Dashboard
          </h1>
        </div>

        {body}
      </div>
    </div>
  );
}
