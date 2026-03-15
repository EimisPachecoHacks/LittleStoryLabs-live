"use client";

import {
  ArrowLeft,
  Smile,
  BookOpen,
  AudioWaveform,
  LayoutDashboard,
  TrendingUp,
  ChevronRight,
  LogOut,
  Activity,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";

export default function SettingsPage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();

  const sections = [
    {
      title: "Your family",
      items: [
        {
          icon: <Smile className="w-6 h-6" />,
          title: "Kid profile",
          description: "Name, age, favorites, and photos",
          href: "/settings/kid-profile",
        },
      ],
    },
    {
      title: "Stories",
      items: [
        {
          icon: <BookOpen className="w-6 h-6" />,
          title: "Stories preferences",
          description: "Themes, tone, length, illustrations style",
          href: "/settings/preferences",
        },
      ],
    },
    {
      title: "Voice",
      items: [
        {
          icon: <AudioWaveform className="w-6 h-6" />,
          title: "Voice settings",
          description: "Narrate in a parent's voice",
          href: "/settings/voice",
        },
      ],
    },
    {
      title: "Insights & Admin",
      items: [
        {
          icon: <LayoutDashboard className="w-6 h-6" />,
          title: "Dashboard",
          description: "Overview and quick actions",
          href: "/dashboard",
        },
        {
          icon: <TrendingUp className="w-6 h-6" />,
          title: "Insights",
          description: "Mood trends and reading stats",
          href: "/insights",
        },
        {
          icon: <Activity className="w-6 h-6" />,
          title: "Agent status",
          description: "Check VisioMaker + Cartoonist endpoints",
          href: "/settings/agents",
        },
      ],
    },
  ];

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

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center mb-10">
          <button
            onClick={() => window.history.back() || "/"}
            className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
            style={{ color: theme.primaryText }}
            aria-label="Go back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <h1
            className="text-2xl font-bold flex-1 text-center"
            style={{ color: theme.primaryText }}
          >
            Settings
          </h1>

          {/* NEW: always-visible logout shortcut (when signed in) */}
          <div className="w-[48px] flex justify-end">
            {user && (
              <a
                href="/account/logout"
                className="p-3 rounded-full hover:bg-black/5 transition-colors"
                style={{ color: theme.primaryText }}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="w-6 h-6" />
              </a>
            )}
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-10">
          {sections.map((section, idx) => (
            <div key={idx}>
              <h2
                className="text-lg font-bold mb-4 ml-1"
                style={{ color: theme.primaryText }}
              >
                {section.title}
              </h2>
              <div className="space-y-4">
                {section.items.map((item, itemIdx) => (
                  <a
                    key={itemIdx}
                    href={item.href}
                    className="neu-flat p-5 rounded-3xl flex items-center gap-5 cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 block"
                  >
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center neu-pressed"
                      style={{ color: theme.accent }}
                    >
                      {item.icon}
                    </div>
                    <div className="flex-1">
                      <h3
                        className="font-bold text-lg mb-1"
                        style={{ color: theme.primaryText }}
                      >
                        {item.title}
                      </h3>
                      <p
                        className="text-sm font-medium opacity-70"
                        style={{ color: theme.secondaryText }}
                      >
                        {item.description}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-5 h-5 opacity-40"
                      style={{ color: theme.secondaryText }}
                    />
                  </a>
                ))}
              </div>
            </div>
          ))}

          {/* Log Out Button */}
          {user && (
            <div className="pt-8">
              <a
                href="/account/logout"
                className="w-full neu-flat p-5 rounded-3xl flex items-center gap-5 cursor-pointer hover:bg-red-50/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 group"
              >
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center neu-pressed group-hover:bg-red-100/50"
                  style={{ color: "#ef4444" }}
                >
                  <LogOut className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3
                    className="font-bold text-lg mb-1 group-hover:text-red-600 transition-colors"
                    style={{ color: theme.primaryText }}
                  >
                    Log Out
                  </h3>
                  <p
                    className="text-sm font-medium opacity-70"
                    style={{ color: theme.secondaryText }}
                  >
                    Sign out of your account
                  </p>
                </div>
                <ChevronRight
                  className="w-5 h-5 opacity-40 group-hover:text-red-600"
                  style={{ color: theme.secondaryText }}
                />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
