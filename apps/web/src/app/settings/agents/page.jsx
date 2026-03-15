"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Loader,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

function StatusPill({ status, message }) {
  if (status === "checking") {
    return (
      <span
        className="inline-flex items-center gap-2 text-sm font-semibold"
        style={{ color: "#6b7280" }}
      >
        <Loader className="w-4 h-4 animate-spin" /> Checking…
      </span>
    );
  }

  if (status === "ok") {
    return (
      <span
        className="inline-flex items-center gap-2 text-sm font-semibold"
        style={{ color: "#16a34a" }}
      >
        <CheckCircle2 className="w-4 h-4" /> OK
        {message ? (
          <span className="font-normal" style={{ color: "#6b7280" }}>
            ({message})
          </span>
        ) : null}
      </span>
    );
  }

  if (status === "fail") {
    return (
      <span
        className="inline-flex items-center gap-2 text-sm font-semibold"
        style={{ color: "#dc2626" }}
      >
        <XCircle className="w-4 h-4" /> Failing
        {message ? (
          <span className="font-normal" style={{ color: "#6b7280" }}>
            ({message})
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <span className="text-sm font-semibold" style={{ color: "#6b7280" }}>
      Not checked
    </span>
  );
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export default function AgentHealthPage() {
  const { theme } = useTheme();

  const agents = useMemo(
    () => [
      {
        key: "VisioMaker",
        title: "VisioMaker",
        description:
          "Analyzes a kid's drawing and returns a consistent character description.",
        endpoint: "/api/agents/VisioMaker",
        expected400: "Either imageUrl or base64 is required",
        howToTest:
          "This check does not call Gemini. It just confirms the route is alive and validating inputs.",
      },
      {
        key: "Cartoonist",
        title: "Cartoonist",
        description: "Turns the description into storybook art.",
        endpoint: "/api/agents/Cartoonist",
        expected400: "Scene description is required",
        howToTest:
          "This check does not call Gemini. It just confirms the route is alive and validating inputs.",
      },
    ],
    [],
  );

  const [state, setState] = useState(() => {
    const init = {};
    for (const a of agents) {
      init[a.key] = { status: "idle", message: "" };
    }
    return init;
  });

  const [lastCheckedAt, setLastCheckedAt] = useState(null);

  const checkOne = useCallback(async (agent) => {
    setState((prev) => ({
      ...prev,
      [agent.key]: { status: "checking", message: "" },
    }));

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      let res;
      try {
        // Intentionally send an empty body: we WANT a 400 with a friendly validation message.
        res = await fetch(agent.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const json = await safeJson(res);

      // Expected behavior for this health check is 400 with a specific validation message.
      if (res.status === 400) {
        const errMsg = json?.error ? String(json.error) : "Validation error";
        const isExpected = errMsg
          .toLowerCase()
          .includes(agent.expected400.toLowerCase());

        setState((prev) => ({
          ...prev,
          [agent.key]: {
            status: isExpected ? "ok" : "fail",
            message: isExpected ? "Route is alive" : errMsg,
          },
        }));

        return;
      }

      if (res.ok) {
        setState((prev) => ({
          ...prev,
          [agent.key]: { status: "ok", message: "Route responded" },
        }));
        return;
      }

      const errMsg = json?.error
        ? String(json.error)
        : `HTTP ${res.status} ${res.statusText}`;

      setState((prev) => ({
        ...prev,
        [agent.key]: { status: "fail", message: errMsg },
      }));
    } catch (e) {
      const msg =
        e?.name === "AbortError" ? "Timed out" : e?.message || "Unknown error";
      setState((prev) => ({
        ...prev,
        [agent.key]: { status: "fail", message: msg },
      }));
    }
  }, []);

  const checkAll = useCallback(async () => {
    for (const a of agents) {
      // eslint-disable-next-line no-await-in-loop
      await checkOne(a);
    }
    setLastCheckedAt(new Date().toLocaleString());
  }, [agents, checkOne]);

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

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center mb-8">
          <button
            onClick={() => window.history.back()}
            className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
            style={{ color: theme.primaryText }}
            aria-label="Go back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1
            className="text-2xl font-bold flex-1 text-center mr-9"
            style={{ color: theme.primaryText }}
          >
            Agent status
          </h1>
        </div>

        <div className="neu-flat rounded-3xl p-6 bg-white/90">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div
                className="font-bold text-lg"
                style={{ color: theme.primaryText }}
              >
                Quick health check
              </div>
              <div className="text-sm" style={{ color: theme.secondaryText }}>
                This page helps you confirm the endpoints exist and are wired.
                It does not burn credits because it doesn’t call Gemini.
              </div>
              {lastCheckedAt ? (
                <div
                  className="text-xs mt-2"
                  style={{ color: theme.secondaryText }}
                >
                  Last checked: {lastCheckedAt}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={checkAll}
              className="neu-btn px-5 py-3 rounded-xl font-semibold inline-flex items-center gap-2"
              style={{ backgroundColor: theme.accent, color: "white" }}
            >
              <RefreshCw className="w-4 h-4" /> Check now
            </button>
          </div>

          <div className="mt-6 space-y-4">
            {agents.map((agent) => {
              const s = state[agent.key] || { status: "idle", message: "" };
              return (
                <div
                  key={agent.key}
                  className="neu-pressed rounded-2xl p-5 bg-white/60"
                >
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    <div>
                      <div
                        className="font-bold"
                        style={{ color: theme.primaryText }}
                      >
                        {agent.title}
                      </div>
                      <div
                        className="text-sm"
                        style={{ color: theme.secondaryText }}
                      >
                        {agent.description}
                      </div>
                      <div
                        className="text-xs mt-1"
                        style={{ color: theme.secondaryText }}
                      >
                        Endpoint:{" "}
                        <span className="font-mono">{agent.endpoint}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <StatusPill status={s.status} message={s.message} />
                      <button
                        type="button"
                        onClick={() => checkOne(agent)}
                        className="neu-btn px-4 py-2 rounded-xl font-semibold"
                        style={{ color: theme.primaryText }}
                      >
                        Check
                      </button>
                    </div>
                  </div>

                  <div
                    className="mt-3 text-xs"
                    style={{ color: theme.secondaryText }}
                  >
                    {agent.howToTest}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 text-xs" style={{ color: theme.secondaryText }}>
            Tip: if “Generate Buddy” still fails, the real issue will show up as
            a 500 from
            <span className="font-mono"> /api/agents/Cartoonist</span> with a
            Gemini message.
          </div>
        </div>
      </div>
    </div>
  );
}
