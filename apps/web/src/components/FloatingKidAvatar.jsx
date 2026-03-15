"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mic, Phone, PhoneOff, Loader2, X } from "lucide-react";
import useUser from "@/utils/useUser";
import { useVoiceCompanion } from "@/hooks/useVoiceCompanion";

function parseTraitField(personalityTraits, key) {
  if (!personalityTraits) return null;
  const match = String(personalityTraits).match(
    new RegExp(`^${key}:\\s*(.*)$`, "mi"),
  );
  return match ? match[1].trim() : null;
}

export default function FloatingKidAvatar() {
  const { data: user } = useUser();

  const { data } = useQuery({
    queryKey: ["kid-profile-avatar"],
    queryFn: async () => {
      const res = await fetch("/api/characters?type=kid_profile");
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 10,
  });

  // Extract kid profile info
  const kidProfile = useMemo(() => {
    const chars = data?.characters || [];
    if (chars.length === 0) return null;
    const kid = chars[0];
    return {
      name: kid.name || null,
      avatarUrl: parseTraitField(kid.personality_traits, "AvatarUrl"),
      pronouns: parseTraitField(kid.personality_traits, "Pronouns"),
    };
  }, [data]);

  const avatarUrl = kidProfile?.avatarUrl || null;
  const kidName = kidProfile?.name || null;
  const kidPronouns = kidProfile?.pronouns || null;

  // Voice companion
  const companion = useVoiceCompanion({
    kidName,
    kidPronouns,
    enabled: !!user && !!kidProfile,
  });

  // Action feedback from function calls
  const actionFeedback = companion.actionFeedback;

  // Canvas-based white background removal
  const [processedUrl, setProcessedUrl] = useState(null);

  useEffect(() => {
    if (!avatarUrl) {
      setProcessedUrl(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imageData.data;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          if (r > 230 && g > 230 && b > 230) {
            d[i + 3] = 0;
          } else if (r > 210 && g > 210 && b > 210) {
            const lightness = (r + g + b) / 3;
            const fade = Math.max(0, 1 - (lightness - 210) / (255 - 210));
            d[i + 3] = Math.round(d[i + 3] * fade);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        setProcessedUrl(canvas.toDataURL("image/png"));
      } catch (e) {
        console.error("Avatar transparency processing failed:", e);
        setProcessedUrl(avatarUrl);
      }
    };
    img.onerror = () => setProcessedUrl(avatarUrl);
    img.src = avatarUrl;
  }, [avatarUrl]);

  // Position & floating animation
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [targetPosition, setTargetPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const animFrameRef = useRef(null);
  const containerRef = useRef(null);

  const pickNewTarget = useCallback(() => {
    if (typeof window === "undefined") return { x: 0, y: 0 };
    const padding = 120;
    const maxX = window.innerWidth - padding;
    const maxY = window.innerHeight - padding;
    return {
      x: padding + Math.random() * (maxX - padding),
      y: padding + Math.random() * (maxY - padding),
    };
  }, []);

  // When expanded (voice active), dock to bottom-right
  const dockedPosition = useMemo(() => {
    if (typeof window === "undefined") return { x: 100, y: 100 };
    return {
      x: window.innerWidth - 140,
      y: window.innerHeight - 200,
    };
  }, []);

  useEffect(() => {
    if (!processedUrl) return;
    const startPos = pickNewTarget();
    setPosition(startPos);
    setTargetPosition(pickNewTarget());
    const fadeTimer = setTimeout(() => setIsVisible(true), 300);
    return () => clearTimeout(fadeTimer);
  }, [processedUrl, pickNewTarget]);

  // Smooth floating animation — pause when expanded
  useEffect(() => {
    if (!processedUrl || !isVisible || isExpanded) return;

    const speed = 0.003;
    let lastTime = performance.now();

    const animate = (currentTime) => {
      const deltaTime = (currentTime - lastTime) / 16;
      lastTime = currentTime;

      setPosition((prev) => {
        const dx = targetPosition.x - prev.x;
        const dy = targetPosition.y - prev.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 10) {
          setTargetPosition(pickNewTarget());
          return prev;
        }

        return {
          x: prev.x + dx * speed * deltaTime,
          y: prev.y + dy * speed * deltaTime,
        };
      });

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [processedUrl, isVisible, isExpanded, targetPosition, pickNewTarget]);

  // Pick new target periodically
  useEffect(() => {
    if (!processedUrl || isExpanded) return;
    const interval = setInterval(
      () => {
        setTargetPosition(pickNewTarget());
      },
      8000 + Math.random() * 4000,
    );
    return () => clearInterval(interval);
  }, [processedUrl, isExpanded, pickNewTarget]);

  // Handle window resize
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      if (!isExpanded) setTargetPosition(pickNewTarget());
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [pickNewTarget, isExpanded]);

  // When voice state changes, manage expansion
  useEffect(() => {
    if (
      companion.isConnecting ||
      companion.isListening ||
      companion.isThinking ||
      companion.isSpeaking
    ) {
      setIsExpanded(true);
    }
  }, [
    companion.isConnecting,
    companion.isListening,
    companion.isThinking,
    companion.isSpeaking,
  ]);

  // Handle tap on the avatar
  const handleAvatarTap = useCallback(
    (e) => {
      e.stopPropagation();
      e.preventDefault();

      if (!isExpanded) {
        // Stop floating in place — don't fly to a docked position
        setIsExpanded(true);
        // Keep the avatar exactly where it is (position is already set)
        // Just stop the animation by setting isExpanded = true

        if (companion.isSupported) {
          companion.toggle();
        }
      } else {
        // Already expanded — toggle voice on/off
        if (companion.isSupported) {
          companion.toggle();
        }
      }
    },
    [companion, isExpanded],
  );

  const handleClose = useCallback(
    (e) => {
      e.stopPropagation();
      e.preventDefault();
      companion.cancel();
      setIsExpanded(false);
      // Resume floating by picking a new target
      setTargetPosition(pickNewTarget());
    },
    [companion, pickNewTarget],
  );

  if (!processedUrl || !user) return null;

  const dx = isExpanded ? 0 : targetPosition.x - position.x;
  const tiltAngle = isExpanded ? 0 : Math.max(-12, Math.min(12, dx * 0.015));

  // Determine the display position — always use current position (no fly-away)
  const displayPos = position;

  // Visual state indicators
  const isActive =
    companion.isConnecting ||
    companion.isListening ||
    companion.isThinking ||
    companion.isSpeaking;

  // Ring color based on state
  const ringColor = companion.isConnecting
    ? "#FF9800"
    : companion.isListening
      ? "#4CAF50"
      : companion.isThinking
        ? "#FF9800"
        : companion.isSpeaking
          ? "#2196F3"
          : "transparent";

  const stateLabel = companion.isConnecting
    ? "Connecting to Lumi..."
    : companion.isListening
      ? "Lumi is listening..."
      : companion.isThinking
        ? "Connecting to Lumi..."
        : companion.isSpeaking
          ? "Lumi is speaking..."
          : kidName
            ? `Talk to Lumi ✨`
            : "Tap to talk to Lumi";

  return (
    <div
      ref={containerRef}
      className="fixed z-50"
      style={{
        left: `${displayPos.x}px`,
        top: `${displayPos.y}px`,
        transform: `translate(-50%, -50%) rotate(${tiltAngle}deg)`,
        transition: "opacity 1s ease",
        opacity: isVisible ? 1 : 0,
        willChange: "left, top",
        pointerEvents: "auto",
      }}
    >
      {/* Expanded panel — speech bubble + controls */}
      {isExpanded && (
        <div
          className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2"
          style={{ width: "280px" }}
        >
          {/* Speech bubble */}
          <div
            className="relative rounded-2xl px-4 py-3 shadow-lg"
            style={{
              background: "rgba(255,255,255,0.95)",
              backdropFilter: "blur(12px)",
              border: `2px solid ${ringColor || "rgba(0,0,0,0.08)"}`,
            }}
          >
            {/* Close button */}
            <button
              onClick={handleClose}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center hover:bg-gray-100 transition-colors"
              style={{ border: "1px solid rgba(0,0,0,0.1)" }}
            >
              <X className="w-3 h-3 text-gray-500" />
            </button>

            {/* State indicator */}
            <div className="flex items-center gap-2 mb-1">
              {companion.isConnecting && (
                <div className="flex items-center gap-1">
                  <Loader2
                    className="w-3 h-3 animate-spin"
                    style={{ color: "#FF9800" }}
                  />
                  <span
                    className="text-xs font-bold"
                    style={{ color: "#FF9800" }}
                  >
                    Lumi is waking up...
                  </span>
                </div>
              )}
              {companion.isListening && (
                <div className="flex items-center gap-1">
                  <div
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ backgroundColor: "#4CAF50" }}
                  />
                  <span
                    className="text-xs font-bold"
                    style={{ color: "#4CAF50" }}
                  >
                    Lumi is listening...
                  </span>
                </div>
              )}
              {companion.isSpeaking && (
                <div className="flex items-center gap-1">
                  <div className="flex gap-[2px] items-end h-3">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="w-[3px] rounded-full"
                        style={{
                          backgroundColor: "#2196F3",
                          animation: `companionWave 0.6s ease-in-out infinite`,
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                  <span
                    className="text-xs font-bold"
                    style={{ color: "#2196F3" }}
                  >
                    Lumi is speaking...
                  </span>
                </div>
              )}
              {companion.isIdle && isExpanded && (
                <span className="text-xs font-bold text-gray-400">
                  Tap the angel to talk to Lumi 🎤
                </span>
              )}
            </div>

            {/* Action feedback */}
            {actionFeedback && (
              <div
                className="flex items-center gap-2 mb-1"
                style={{
                  animation: "companionActionPulse 1s ease-in-out infinite",
                }}
              >
                <span className="text-sm">🪄</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: "#9C27B0" }}
                >
                  {actionFeedback.label}
                </span>
              </div>
            )}

            {/* Live session info / Error */}
            <div
              className="text-sm leading-snug min-h-[20px]"
              style={{ color: "#333" }}
            >
              {(companion.isListening || companion.isSpeaking) && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-xs text-gray-500">
                    Live conversation — tap angel to end
                  </span>
                </div>
              )}
              {companion.isConnecting && (
                <span className="text-xs text-gray-400">
                  Setting up voice chat...
                </span>
              )}
              {companion.error && (
                <span className="text-red-500 text-xs">{companion.error}</span>
              )}
              {!companion.error && companion.isIdle && isExpanded && (
                <span className="text-gray-400 text-xs">
                  Say "Hi Lumi!", "Let's paint a buddy!", or "What can I do?" 🪄
                </span>
              )}
            </div>

            {/* Speech bubble arrow */}
            <div
              className="absolute top-full left-1/2 -translate-x-1/2"
              style={{
                width: 0,
                height: 0,
                borderLeft: "8px solid transparent",
                borderRight: "8px solid transparent",
                borderTop: `8px solid ${ringColor || "rgba(0,0,0,0.08)"}`,
              }}
            />
            <div
              className="absolute top-full left-1/2 -translate-x-1/2"
              style={{
                width: 0,
                height: 0,
                borderLeft: "6px solid transparent",
                borderRight: "6px solid transparent",
                borderTop: "6px solid rgba(255,255,255,0.95)",
                marginTop: "-1px",
              }}
            />
          </div>
        </div>
      )}

      {/* Soft warm glow — pulses when active */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: isActive ? "220px" : "200px",
          height: isActive ? "220px" : "200px",
          left: isActive ? "-65px" : "-50px",
          top: isActive ? "-65px" : "-50px",
          background: isActive
            ? `radial-gradient(circle, ${ringColor}33 0%, ${ringColor}11 40%, transparent 65%)`
            : "radial-gradient(circle, rgba(255,220,130,0.25) 0%, rgba(255,180,220,0.12) 40%, transparent 65%)",
          borderRadius: "50%",
          filter: "blur(12px)",
          animation: "avatarGlow 4s ease-in-out infinite",
          transition: "all 0.5s ease",
        }}
      />

      {/* Sparkle trail particles */}
      {!isExpanded && (
        <div
          className="absolute pointer-events-none"
          style={{
            width: "220px",
            height: "220px",
            left: "-55px",
            top: "-55px",
          }}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="absolute rounded-full"
              style={{
                width: `${3 + (i % 4)}px`,
                height: `${3 + (i % 4)}px`,
                backgroundColor: [
                  "#FFD700",
                  "#FFA0C0",
                  "#FF69B4",
                  "#87CEEB",
                  "#DDA0DD",
                  "#FFE4B5",
                  "#B0E0E6",
                  "#FFC0CB",
                  "#FFFACD",
                ][i],
                left: `${10 + i * 10}%`,
                top: `${5 + ((i * 12) % 85)}%`,
                animation: `avatarSparkle ${1.2 + i * 0.25}s ease-in-out infinite`,
                animationDelay: `${i * 0.3}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Active listening ring */}
      {isActive && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: "160px",
            height: "160px",
            left: "-17px",
            top: "-17px",
            border: `3px solid ${ringColor}`,
            animation: "companionRingPulse 1.5s ease-in-out infinite",
          }}
        />
      )}

      {/* The avatar — clickable! BIGGER SIZE */}
      <button
        onClick={handleAvatarTap}
        className="relative cursor-pointer focus:outline-none"
        style={{
          width: "140px",
          height: "140px",
          animation: isExpanded ? "none" : "avatarBob 3s ease-in-out infinite",
          filter: "drop-shadow(0 4px 14px rgba(255,180,100,0.4))",
          background: "none",
          border: "none",
          padding: 0,
        }}
        title={stateLabel}
        aria-label={stateLabel}
      >
        <img
          src={processedUrl}
          alt={kidName ? `${kidName}'s angel` : "Kid avatar"}
          className="w-full h-full object-contain"
          draggable={false}
        />

        {/* Icon overlay — shows mic when idle, phone when active */}
        {isExpanded && companion.isIdle && (
          <div
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md"
            style={{
              background: "linear-gradient(135deg, #4CAF50, #66BB6A)",
              border: "2px solid white",
            }}
          >
            <Mic className="w-3.5 h-3.5 text-white" />
          </div>
        )}

        {companion.isConnecting && (
          <div
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md"
            style={{
              background: "linear-gradient(135deg, #FF9800, #FFB74D)",
              border: "2px solid white",
            }}
          >
            <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
          </div>
        )}

        {(companion.isListening || companion.isSpeaking) && (
          <div
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md animate-pulse"
            style={{
              background: "linear-gradient(135deg, #f44336, #ef5350)",
              border: "2px solid white",
            }}
          >
            <PhoneOff className="w-3.5 h-3.5 text-white" />
          </div>
        )}
      </button>

      {/* Name tag */}
      {kidName && (
        <div
          className="absolute left-1/2 -translate-x-1/2 text-center pointer-events-none"
          style={{
            bottom: "-30px",
            whiteSpace: "nowrap",
          }}
        >
          <span
            className="text-xs font-bold px-3 py-1"
            style={{
              color: "#6b6560",
              textShadow:
                "0 1px 3px rgba(255,255,255,0.95), 0 0 10px rgba(255,255,255,0.8), 0 0 15px rgba(255,255,255,0.6)",
              filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.2))",
            }}
          >
            Lumi ✨
          </span>
        </div>
      )}

      {/* Tiny shadow below */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: "35px",
          height: "7px",
          background: "rgba(0,0,0,0.05)",
          bottom: "-10px",
          left: "50%",
          transform: "translateX(-50%)",
          borderRadius: "50%",
          filter: "blur(3px)",
          animation: isExpanded
            ? "none"
            : "avatarShadow 3s ease-in-out infinite",
        }}
      />
    </div>
  );
}
