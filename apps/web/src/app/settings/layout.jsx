"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Shield, Lock, KeyRound } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";

const STORAGE_KEY = "lsl_settings_unlocked_until";
const UNLOCK_MS = 12 * 60 * 60 * 1000; // 12 hours

function readUnlockUntil() {
  if (typeof window === "undefined") {
    return 0;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

function writeUnlockUntil(until) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(until));
  } catch {
    // ignore
  }
}

export default function SettingsLayout({ children }) {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();
  const queryClient = useQueryClient();

  const [hasCheckedStorage, setHasCheckedStorage] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  const [code, setCode] = useState("");
  const [newCode, setNewCode] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [error, setError] = useState(null);

  const isAuthed = !!user;
  const showAuthGate = !userLoading && !isAuthed;

  useEffect(() => {
    const unlockUntil = readUnlockUntil();
    const ok = unlockUntil > Date.now();
    setIsUnlocked(ok);
    setHasCheckedStorage(true);
  }, []);

  const statusQuery = useQuery({
    queryKey: ["settings-code-status"],
    queryFn: async () => {
      const res = await fetch("/api/settings-code/status");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/settings-code/status, the response was [${res.status}] ${res.statusText}`,
        );
      }
      return res.json();
    },
    enabled: isAuthed, // only check settings-code status after the user is signed in
  });

  const hasCode = !!statusQuery.data?.hasCode;

  const verifyMutation = useMutation({
    mutationFn: async () => {
      const safe = String(code || "").trim();
      if (!safe) {
        throw new Error("Please enter the parent code.");
      }

      const res = await fetch("/api/settings-code/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: safe }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message = data?.error || "Invalid code";
        const err = new Error(message);
        err.status = res.status;
        throw err;
      }

      return res.json();
    },
    onSuccess: () => {
      setError(null);
      const unlockUntil = Date.now() + UNLOCK_MS;
      writeUnlockUntil(unlockUntil);
      setIsUnlocked(true);
    },
    onError: (err) => {
      console.error(err);
      setError(err?.message || "Could not verify code");
    },
  });

  const setMutation = useMutation({
    mutationFn: async () => {
      const safeNew = String(newCode || "").trim();
      const safeConfirm = String(confirmCode || "").trim();

      if (!/^[0-9]{4,8}$/.test(safeNew)) {
        throw new Error("Settings code must be 4–8 digits.");
      }
      if (safeNew !== safeConfirm) {
        throw new Error("Codes do not match.");
      }

      const res = await fetch("/api/settings-code/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: safeNew }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not save code");
      }

      return res.json();
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({
        queryKey: ["settings-code-status"],
      });
      const unlockUntil = Date.now() + UNLOCK_MS;
      writeUnlockUntil(unlockUntil);
      setIsUnlocked(true);
    },
    onError: (err) => {
      console.error(err);
      setError(err?.message || "Could not save code");
    },
  });

  const headerColor = theme.primaryText;
  const subTextColor = theme.secondaryText;

  const isBusy =
    userLoading ||
    (!showAuthGate && !hasCheckedStorage) ||
    (isAuthed && statusQuery.isLoading);

  const showCreateCode =
    isAuthed && hasCheckedStorage && !isUnlocked && !hasCode;
  const showEnterCode = isAuthed && hasCheckedStorage && !isUnlocked && hasCode;

  const onGoBack = useCallback(() => {
    if (typeof window === "undefined") return;
    window.history.back();
  }, []);

  const titleText = useMemo(() => {
    if (showCreateCode) return "Create parent code";
    return "Parent check";
  }, [showCreateCode]);

  if (showAuthGate) {
    return (
      <div
        className="min-h-screen relative overflow-hidden"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0 opacity-60 pointer-events-none"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

        <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
          <div className="neu-flat p-8 rounded-3xl">
            <h2
              className="text-lg font-bold mb-2"
              style={{ color: headerColor }}
            >
              Sign in to access Settings
            </h2>
            <p className="opacity-80" style={{ color: subTextColor }}>
              Settings are for parents only.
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
        </div>
      </div>
    );
  }

  if (isBusy) {
    return (
      <div
        className="min-h-screen relative overflow-hidden"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0 opacity-60 pointer-events-none"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />
        <div className="relative z-10 max-w-2xl mx-auto px-6 py-20 flex items-center justify-center">
          <div className="neu-flat px-6 py-5 rounded-3xl flex items-center gap-3">
            <Loader2
              className="w-5 h-5 animate-spin"
              style={{ color: subTextColor }}
            />
            <div style={{ color: subTextColor }}>Loading…</div>
          </div>
        </div>
      </div>
    );
  }

  if (!isUnlocked) {
    const isSubmitting = verifyMutation.isPending || setMutation.isPending;

    return (
      <div
        className="min-h-screen relative overflow-hidden"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0 opacity-60 pointer-events-none"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

        <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
          <div className="flex items-center mb-10">
            <button
              onClick={onGoBack}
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
              Settings
            </h1>
          </div>

          <div className="neu-flat p-8 rounded-3xl">
            <div className="flex items-start gap-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center neu-pressed"
                style={{ color: theme.accent }}
              >
                <Shield className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div
                  className="text-lg font-bold"
                  style={{ color: headerColor }}
                >
                  {titleText}
                </div>
                <div
                  className="text-sm opacity-70 mt-1"
                  style={{ color: subTextColor }}
                >
                  Settings are for adults. This code is only used to open
                  Settings.
                </div>
              </div>
            </div>

            {error ? (
              <div className="mt-5 p-4 rounded-xl bg-red-100 text-red-600 text-sm text-center font-medium">
                {error}
              </div>
            ) : null}

            {showEnterCode ? (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setError(null);
                  verifyMutation.mutate();
                }}
              >
                <div>
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Parent code
                  </label>
                  <div className="relative">
                    <div
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: subTextColor }}
                    >
                      <Lock className="w-5 h-5 opacity-60" />
                    </div>
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      inputMode="numeric"
                      type="password"
                      placeholder="••••"
                      className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                      style={{
                        color: headerColor,
                        "--tw-ring-color": theme.accent,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-xl neu-btn font-bold text-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:pointer-events-none"
                  style={{ color: headerColor }}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <KeyRound className="w-5 h-5" />
                  )}
                  Unlock Settings
                </button>
              </form>
            ) : null}

            {showCreateCode ? (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setError(null);
                  setMutation.mutate();
                }}
              >
                <div>
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Create a parent code (4–8 digits)
                  </label>
                  <div className="relative">
                    <div
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: subTextColor }}
                    >
                      <Lock className="w-5 h-5 opacity-60" />
                    </div>
                    <input
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      inputMode="numeric"
                      type="password"
                      placeholder="1234"
                      className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                      style={{
                        color: headerColor,
                        "--tw-ring-color": theme.accent,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className="block text-sm font-bold mb-2 ml-1"
                    style={{ color: subTextColor }}
                  >
                    Confirm code
                  </label>
                  <div className="relative">
                    <div
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: subTextColor }}
                    >
                      <Lock className="w-5 h-5 opacity-60" />
                    </div>
                    <input
                      value={confirmCode}
                      onChange={(e) => setConfirmCode(e.target.value)}
                      inputMode="numeric"
                      type="password"
                      placeholder="1234"
                      className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                      style={{
                        color: headerColor,
                        "--tw-ring-color": theme.accent,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-xl neu-btn font-bold text-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:pointer-events-none"
                  style={{ color: headerColor }}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <KeyRound className="w-5 h-5" />
                  )}
                  Save & Unlock Settings
                </button>
              </form>
            ) : null}

            <div
              className="mt-6 text-xs opacity-70"
              style={{ color: subTextColor }}
            >
              Tip: use something kids won’t guess.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
