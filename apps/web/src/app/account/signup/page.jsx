"use client";

import { useState } from "react";
import useAuth from "@/utils/useAuth";
import { useTheme } from "@/context/ThemeContext";
import {
  ArrowLeft,
  Mail,
  Lock,
  Loader2,
  Sparkles,
  KeyRound,
  User,
} from "lucide-react";

export default function SignupPage() {
  const { theme } = useTheme();
  const { signUpWithCredentials } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.target);

    const name = String(formData.get("name") || "").trim();
    const email = formData.get("email");
    const password = formData.get("password");
    const settingsCode = String(formData.get("settingsCode") || "").trim();
    const settingsCodeConfirm = String(
      formData.get("settingsCodeConfirm") || "",
    ).trim();

    if (!name) {
      setError("Please enter the parent name.");
      setLoading(false);
      return;
    }

    const pinOk = /^[0-9]{4,8}$/.test(settingsCode);
    if (!pinOk) {
      setError("Parent settings code must be 4–8 digits.");
      setLoading(false);
      return;
    }

    if (settingsCode !== settingsCodeConfirm) {
      setError("Parent settings codes do not match.");
      setLoading(false);
      return;
    }

    try {
      // IMPORTANT: use redirect:false so we can set the settings code right after signup
      const result = await signUpWithCredentials({
        name,
        email,
        password,
        callbackUrl: "/",
        redirect: false,
      });

      if (result?.error) {
        setError("Could not create account. Please try again.");
        setLoading(false);
        return;
      }

      // Save the parent-only Settings code (hashed server-side)
      const codeRes = await fetch("/api/settings-code/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: settingsCode }),
      });

      if (!codeRes.ok) {
        const data = await codeRes.json().catch(() => ({}));
        const msg = data?.error || "Could not save parent code.";
        throw new Error(msg);
      }

      const nextUrl = result?.url || "/";
      window.location.href = nextUrl;
    } catch (err) {
      console.error(err);
      setError(err?.message || "Could not create account. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center p-6 transition-colors duration-1000"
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
      <div className="absolute inset-0 bg-white/40 z-0 pointer-events-none backdrop-blur-sm" />

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-full neu-flat mb-4"
            style={{ color: theme.accent }}
          >
            <Sparkles className="w-8 h-8" />
          </div>
          <h1
            className="text-3xl font-bold mb-2 font-fredoka"
            style={{ color: theme.primaryText }}
          >
            Join the Magic
          </h1>
          <p className="text-lg" style={{ color: theme.secondaryText }}>
            Create an account to save your stories
          </p>
        </div>

        {/* Form Card */}
        <div className="neu-flat p-8 rounded-[2rem] bg-white/50 backdrop-blur-md">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 rounded-xl bg-red-100 text-red-600 text-sm text-center font-medium">
                {error}
              </div>
            )}

            {/* Parent name */}
            <div>
              <label
                className="block text-sm font-bold mb-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                Parent name
              </label>
              <div className="relative">
                <div
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: theme.secondaryText }}
                >
                  <User className="w-5 h-5 opacity-60" />
                </div>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Alex"
                  className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                  style={{
                    color: theme.primaryText,
                    "--tw-ring-color": theme.accent,
                  }}
                />
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-bold mb-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                Email Address
              </label>
              <div className="relative">
                <div
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: theme.secondaryText }}
                >
                  <Mail className="w-5 h-5 opacity-60" />
                </div>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="parent@example.com"
                  className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                  style={{
                    color: theme.primaryText,
                    "--tw-ring-color": theme.accent,
                  }}
                />
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-bold mb-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                Password
              </label>
              <div className="relative">
                <div
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: theme.secondaryText }}
                >
                  <Lock className="w-5 h-5 opacity-60" />
                </div>
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="••••••••"
                  className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                  style={{
                    color: theme.primaryText,
                    "--tw-ring-color": theme.accent,
                  }}
                />
              </div>
            </div>

            {/* Parent-only Settings Code */}
            <div>
              <label
                className="block text-sm font-bold mb-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                Parent settings code (4–8 digits)
              </label>
              <div className="relative">
                <div
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: theme.secondaryText }}
                >
                  <KeyRound className="w-5 h-5 opacity-60" />
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  name="settingsCode"
                  required
                  placeholder="1234"
                  className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                  style={{
                    color: theme.primaryText,
                    "--tw-ring-color": theme.accent,
                  }}
                />
              </div>
              <div
                className="text-xs opacity-70 mt-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                This unlocks Settings (parents only). Keep it private.
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-bold mb-2 ml-1"
                style={{ color: theme.secondaryText }}
              >
                Confirm parent code
              </label>
              <div className="relative">
                <div
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: theme.secondaryText }}
                >
                  <KeyRound className="w-5 h-5 opacity-60" />
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  name="settingsCodeConfirm"
                  required
                  placeholder="1234"
                  className="w-full pl-12 pr-4 py-4 rounded-xl neu-pressed outline-none transition-all focus:ring-2 ring-opacity-50"
                  style={{
                    color: theme.primaryText,
                    "--tw-ring-color": theme.accent,
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl neu-btn font-bold text-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:pointer-events-none"
              style={{ color: theme.primaryText }}
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p
              className="text-sm font-medium"
              style={{ color: theme.secondaryText }}
            >
              Already have an account?{" "}
              <a
                href="/account/signin"
                className="font-bold hover:underline"
                style={{ color: theme.accent }}
              >
                Sign In
              </a>
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <a
            href="/"
            className="inline-flex items-center gap-2 font-medium hover:opacity-80 transition-opacity"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}
