"use client";

import { useState } from "react";
import useAuth from "@/utils/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { ArrowLeft, Mail, Lock, LogIn, Loader2, Sparkles } from "lucide-react";

export default function SigninPage() {
  const { theme } = useTheme();
  const { signInWithCredentials } = useAuth();
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState(null);

  const DEMO_EMAIL = "demo@littlestorylab.test";
  const DEMO_PASSWORD = "DemoPassword123!";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.target);
    const email = formData.get("email");
    const password = formData.get("password");

    try {
      await signInWithCredentials({
        email,
        password,
        callbackUrl: "/",
        redirect: true,
      });
    } catch (err) {
      console.error(err);
      setError("Invalid email or password.");
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setError(null);

    try {
      const seedRes = await fetch("/api/dev/seed-demo-user", {
        method: "POST",
      });
      if (!seedRes.ok) {
        throw new Error(
          `When calling /api/dev/seed-demo-user, the response was [${seedRes.status}] ${seedRes.statusText}`,
        );
      }

      await signInWithCredentials({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        callbackUrl: "/",
        redirect: true,
      });
    } catch (err) {
      console.error(err);
      setError(
        "Could not sign in with the demo account. Please refresh and try again.",
      );
      setDemoLoading(false);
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
            <LogIn className="w-8 h-8" />
          </div>
          <h1
            className="text-3xl font-bold mb-2 font-fredoka"
            style={{ color: theme.primaryText }}
          >
            Welcome Back
          </h1>
          <p className="text-lg" style={{ color: theme.secondaryText }}>
            Sign in to continue your adventure
          </p>
        </div>

        {/* Form Card */}
        <div className="neu-flat p-8 rounded-[2rem] bg-white/50 backdrop-blur-md">
          {/* Demo login */}
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading || loading}
            className="w-full py-4 rounded-xl neu-btn font-bold text-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:pointer-events-none"
            style={{ color: theme.primaryText }}
          >
            {demoLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Sparkles className="w-6 h-6" />
            )}
            Use Demo Account
          </button>

          <div
            className="mt-3 text-center text-xs font-medium"
            style={{ color: theme.secondaryText }}
          >
            Demo: <span className="font-mono">{DEMO_EMAIL}</span> /{" "}
            <span className="font-mono">{DEMO_PASSWORD}</span>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-black/10" />
            <div
              className="text-xs font-bold"
              style={{ color: theme.secondaryText }}
            >
              or
            </div>
            <div className="h-px flex-1 bg-black/10" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 rounded-xl bg-red-100 text-red-600 text-sm text-center font-medium">
                {error}
              </div>
            )}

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

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="w-full py-4 rounded-xl neu-btn font-bold text-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:pointer-events-none"
              style={{ color: theme.primaryText }}
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p
              className="text-sm font-medium"
              style={{ color: theme.secondaryText }}
            >
              Don't have an account?{" "}
              <a
                href="/account/signup"
                className="font-bold hover:underline"
                style={{ color: theme.accent }}
              >
                Sign Up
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
