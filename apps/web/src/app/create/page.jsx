"use client";

import { useTheme } from "@/context/ThemeContext";
import ThemeDecoration from "@/components/ThemeDecoration";
import {
  Palette,
  Smile,
  Star,
  CloudMoon,
  Moon,
  Rocket,
  Users,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ScanFace,
} from "lucide-react";

export default function CreateMenuPage() {
  const { theme } = useTheme();

  const menuItems = [
    {
      id: "character",
      title: "Paint a Little Buddy",
      description: "Draw your own character and bring them to life!",
      icon: Palette,
      color: "#FF6B6B",
      bgColor: "#FFE5E5",
      href: "/create/character",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-orange-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-orange-400 to-transparent" />
          <Palette className="w-10 h-10 text-orange-500" />
          <div className="absolute top-2 right-2 w-3 h-3 bg-yellow-400 rounded-full opacity-50" />
          <div className="absolute bottom-2 left-2 w-4 h-4 bg-red-400 rounded-full opacity-50" />
        </div>
      ),
    },
    {
      id: "live",
      title: "Live Story Time",
      description:
        "Have a real-time conversation with a magical AI storyteller!",
      icon: Sparkles,
      color: "#4285F4",
      bgColor: "#E8F0FE",
      href: "/create/live",
      status: "active",
      badge: "✨ NEW",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-blue-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-400 to-transparent" />
          <Sparkles className="w-10 h-10 text-blue-500" />
          <div className="absolute top-2 right-2 w-3 h-3 bg-yellow-400 rounded-full opacity-60" />
          <div className="absolute bottom-3 left-3 w-2 h-2 bg-purple-400 rounded-full opacity-50" />
        </div>
      ),
    },
    {
      id: "day",
      title: "How did today go?",
      description: "Turn your daily adventures into a magical story.",
      icon: Smile,
      color: "#FF8B94",
      bgColor: "#FFE5E9",
      href: "/create/day",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-pink-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-pink-400 to-transparent" />
          <Smile className="w-10 h-10 text-pink-500" />
          <div className="absolute top-2 left-4 w-2 h-2 bg-pink-300 rounded-full" />
        </div>
      ),
    },
    {
      id: "star",
      title: "I'm the Star",
      description: "Be the hero of your very own adventure.",
      icon: Star,
      color: "#FFE66D",
      bgColor: "#FFF9D6",
      href: "/create/star",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-yellow-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-yellow-400 to-transparent" />
          <Star className="w-10 h-10 text-yellow-500 fill-yellow-500" />
        </div>
      ),
    },
    {
      id: "buddy",
      title: "Make a story with your Story Buddy",
      description:
        "Invite a Buddy to play — like a story friend sitting next to you.",
      icon: Users,
      color: "#7C3AED",
      bgColor: "#F3E8FF",
      href: "/create/buddy",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-purple-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-500 to-transparent" />
          <Users className="w-10 h-10 text-purple-600" />
          <div className="absolute bottom-2 right-2 w-4 h-4 bg-pink-300 rounded-full opacity-60" />
        </div>
      ),
    },
    {
      id: "dream",
      title: "Dream-Inspired",
      description: "Turn your wildest dreams into reality.",
      icon: CloudMoon,
      color: "#A8E6CF",
      bgColor: "#E5F9F0",
      href: "/create/dream",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-teal-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-teal-400 to-transparent" />
          <CloudMoon className="w-10 h-10 text-teal-500" />
        </div>
      ),
    },
    {
      id: "bedtime",
      title: "BedTime Magic Tale",
      description: "Peaceful, sleepy stories for a good night's rest.",
      icon: Moon,
      color: "#C7CEEA",
      bgColor: "#EBEFF9",
      href: "/create/bedtime",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-indigo-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-400 to-transparent" />
          <Moon className="w-10 h-10 text-indigo-500" />
          <div className="absolute top-3 right-5 text-indigo-300 text-xs">
            zzZ
          </div>
        </div>
      ),
    },
    {
      id: "future",
      title: "My Future Self",
      description: "Explore who you might become when you grow up!",
      icon: Rocket,
      color: "#4ECDC4",
      bgColor: "#E0F7FA",
      href: "/create/future",
      status: "active",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-cyan-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-400 to-transparent" />
          <Rocket className="w-10 h-10 text-cyan-600" />
        </div>
      ),
    },
    {
      id: "mirror",
      title: "Wonder Mirror On the Wall",
      description:
        "See yourself through a magic mirror — touch up, transform, scare, or entertain!",
      icon: ScanFace,
      color: "#D946EF",
      bgColor: "#FAE8FF",
      href: "/create/mirror",
      status: "active",
      badge: "🪞 NEW",
      thumbnailIcon: (
        <div className="relative w-full h-full flex items-center justify-center bg-fuchsia-100 rounded-lg overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-fuchsia-400 to-transparent" />
          <ScanFace className="w-10 h-10 text-fuchsia-500" />
          <div className="absolute top-2 right-2 w-3 h-3 bg-yellow-300 rounded-full opacity-60" />
          <div className="absolute bottom-3 left-3 w-2 h-2 bg-purple-400 rounded-full opacity-50" />
        </div>
      ),
    },
  ];

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      {/* Background elements consistent with other pages */}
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

      {/* Decorative Illustration */}
      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0 transition-opacity duration-1000">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-4xl mx-auto relative z-10 px-4 py-8">
        {/* Navigation */}
        <div className="mb-8">
          <a
            href="/"
            className="neu-btn px-6 py-3 hover:opacity-80 gap-2 inline-flex items-center"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-5 h-5" />
            Back Home
          </a>
        </div>

        {/* Header */}
        <div className="mb-10 text-center sm:text-left">
          <h1
            className="text-4xl md:text-5xl font-bold mb-3 drop-shadow-sm font-fredoka"
            style={{ color: theme.primaryText }}
          >
            Make something magical
          </h1>
          <p
            className="text-xl md:text-2xl font-medium"
            style={{ color: theme.secondaryText }}
          >
            Pick how you want to create...
          </p>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 gap-6 pb-20">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isComingSoon = item.status === "coming_soon";

            return (
              <a
                key={item.id}
                href={isComingSoon ? "#" : item.href}
                className={`group relative neu-flat p-3 sm:p-4 md:p-6 flex items-center gap-3 sm:gap-4 md:gap-6 transition-all duration-300 ${
                  isComingSoon
                    ? "opacity-80 cursor-not-allowed"
                    : "hover:scale-[1.02] cursor-pointer"
                }`}
                onClick={(e) => isComingSoon && e.preventDefault()}
              >
                {/* Left Icon */}
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shrink-0 shadow-sm"
                  style={{ backgroundColor: item.bgColor }}
                >
                  <Icon
                    className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8"
                    style={{ color: item.color }}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 sm:gap-3 mb-1">
                    <h3
                      className="text-lg sm:text-xl md:text-2xl font-bold truncate"
                      style={{ color: theme.primaryText }}
                    >
                      {item.title}
                    </h3>
                  </div>
                  <p
                    className="text-sm sm:text-base md:text-lg leading-snug line-clamp-2 sm:line-clamp-none"
                    style={{ color: theme.secondaryText }}
                  >
                    {item.description}
                  </p>
                </div>

                {/* Right side */}
                <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                  {/* Thumbnail (desktop only) */}
                  <div className="hidden sm:block w-20 h-20 rounded-xl shadow-inner border-2 border-white overflow-hidden">
                    {item.thumbnailIcon}
                  </div>

                  {/* Arrow (always visible, including mobile) */}
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${
                      isComingSoon ? "opacity-60" : "group-hover:translate-x-1"
                    }`}
                    style={{
                      backgroundColor: theme.accent,
                      color: "white",
                    }}
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-6 h-6" />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
