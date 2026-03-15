import { useState } from "react";

const TEST_ENDPOINTS = [
  {
    id: "health",
    label: "🏥 Gemini Health Check",
    description:
      "Verifies API key + tests text generation with gemini-3-flash-preview",
    url: "/api/testing/gemini-health",
    method: "GET",
  },
  {
    id: "e2e-fast",
    label: "⚡ Fast Pipeline (no Gemini)",
    description: "Tests DB + Library save/read flow (skips AI generation)",
    url: "/api/testing/e2e-story-pipeline-fast",
    method: "GET",
  },
  {
    id: "e2e-full",
    label: "🚀 Full E2E Pipeline",
    description:
      "Generates a real story with gemini-3-flash-preview, saves, verifies, cleans up (~30s)",
    url: "/api/testing/e2e-story-pipeline",
    method: "GET",
  },
  {
    id: "e2e-buddy",
    label: "🎨 Paint a Buddy → Story → Library (keep)",
    description:
      "Full flow: Cartoonist → VisioMaker → save character → fast story text → batch scene images → save to library. Story STAYS in your library! (~45s)",
    url: "/api/testing/e2e-buddy-pipeline?keep=true",
    method: "GET",
  },
  {
    id: "e2e-buddy-cleanup",
    label: "🧹 Paint a Buddy → Story (cleanup)",
    description:
      "Same full flow but cleans up all test data afterward. Uses fast story text + AI images.",
    url: "/api/testing/e2e-buddy-pipeline?keep=false",
    method: "GET",
  },
];

function StatusBadge({ status }) {
  const styles = {
    idle: { bg: "#374151", text: "#9CA3AF", label: "Ready" },
    running: { bg: "#92400E", text: "#FCD34D", label: "Running…" },
    pass: { bg: "#065F46", text: "#6EE7B7", label: "Passed ✅" },
    fail: { bg: "#991B1B", text: "#FCA5A5", label: "Failed ❌" },
  };
  const s = styles[status] || styles.idle;
  return (
    <span
      style={{
        padding: "4px 12px",
        borderRadius: 9999,
        fontSize: 13,
        fontWeight: 600,
        backgroundColor: s.bg,
        color: s.text,
      }}
    >
      {s.label}
    </span>
  );
}

function LogEntry({ entry }) {
  const color =
    entry.status === "pass"
      ? "#6EE7B7"
      : entry.status === "fail"
        ? "#FCA5A5"
        : "#9CA3AF";
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        padding: "6px 0",
        borderBottom: "1px solid #1F2937",
        fontSize: 13,
        fontFamily: "monospace",
      }}
    >
      <span style={{ color, minWidth: 60, fontWeight: 600 }}>
        [{entry.status}]
      </span>
      <span style={{ color: "#D1D5DB", minWidth: 160 }}>{entry.step}</span>
      <span style={{ color: "#9CA3AF", flex: 1 }}>{entry.detail}</span>
      <span style={{ color: "#6B7280", minWidth: 50, textAlign: "right" }}>
        {entry.elapsed}
      </span>
    </div>
  );
}

export default function TestingDashboard() {
  const [results, setResults] = useState({});

  const runTest = async (test) => {
    setResults((prev) => ({
      ...prev,
      [test.id]: { status: "running", data: null, error: null },
    }));

    try {
      const startMs = Date.now();
      const res = await fetch(test.url, { method: test.method });
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);

      const data = await res.json();

      setResults((prev) => ({
        ...prev,
        [test.id]: {
          status: data.ok ? "pass" : "fail",
          data,
          error: null,
          elapsed: `${elapsed}s`,
          httpStatus: res.status,
        },
      }));
    } catch (err) {
      setResults((prev) => ({
        ...prev,
        [test.id]: {
          status: "fail",
          data: null,
          error: err.message,
          elapsed: null,
          httpStatus: null,
        },
      }));
    }
  };

  const runAll = async () => {
    for (const test of TEST_ENDPOINTS) {
      await runTest(test);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#0F1117",
        color: "#E5E7EB",
        padding: "40px 20px",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 32,
          }}
        >
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#F9FAFB",
                margin: 0,
              }}
            >
              🧪 Model Migration Test Dashboard
            </h1>
            <p style={{ color: "#9CA3AF", marginTop: 6, fontSize: 14 }}>
              Verify gemini-3-flash-preview (text) &amp;
              gemini-3-pro-image-preview (image) are working
            </p>
          </div>
          <button
            onClick={runAll}
            style={{
              padding: "10px 24px",
              borderRadius: 8,
              backgroundColor: "#7C3AED",
              color: "white",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            Run All Tests
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {TEST_ENDPOINTS.map((test) => {
            const r = results[test.id] || { status: "idle" };
            return (
              <div
                key={test.id}
                style={{
                  backgroundColor: "#1A1D27",
                  borderRadius: 12,
                  border: "1px solid #2D3141",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      {test.label}
                      <StatusBadge status={r.status} />
                    </div>
                    <p
                      style={{
                        color: "#9CA3AF",
                        fontSize: 13,
                        marginTop: 4,
                        marginBottom: 0,
                      }}
                    >
                      {test.description}
                    </p>
                  </div>
                  <button
                    onClick={() => runTest(test)}
                    disabled={r.status === "running"}
                    style={{
                      padding: "8px 18px",
                      borderRadius: 6,
                      backgroundColor:
                        r.status === "running" ? "#374151" : "#2563EB",
                      color: "white",
                      border: "none",
                      cursor:
                        r.status === "running" ? "not-allowed" : "pointer",
                      fontWeight: 500,
                      fontSize: 13,
                    }}
                  >
                    {r.status === "running" ? "Running…" : "Run"}
                  </button>
                </div>

                {/* Results section */}
                {r.data && (
                  <div
                    style={{
                      borderTop: "1px solid #2D3141",
                      padding: "14px 20px",
                      backgroundColor: "#12141C",
                    }}
                  >
                    {/* Health check specifics */}
                    {test.id === "health" && r.data && (
                      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                        <div>
                          <span style={{ color: "#6B7280" }}>API Key: </span>
                          <span
                            style={{
                              color: r.data.geminiKeyPresent
                                ? "#6EE7B7"
                                : "#FCA5A5",
                            }}
                          >
                            {r.data.geminiKeyPresent
                              ? `✅ Present (${r.data.geminiKeyLength} chars)`
                              : "❌ Missing"}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: "#6B7280" }}>Text Model: </span>
                          <span style={{ color: "#93C5FD" }}>
                            {r.data.textModel}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: "#6B7280" }}>
                            Image Model:{" "}
                          </span>
                          <span style={{ color: "#93C5FD" }}>
                            {r.data.imageModel}
                          </span>
                        </div>
                        {r.data.textTest && (
                          <div>
                            <span style={{ color: "#6B7280" }}>
                              Text Generation:{" "}
                            </span>
                            <span
                              style={{
                                color: r.data.textTest.success
                                  ? "#6EE7B7"
                                  : "#FCA5A5",
                              }}
                            >
                              {r.data.textTest.success
                                ? `✅ "${r.data.textTest.response}" (${r.data.textTest.elapsedMs}ms)`
                                : `❌ Failed`}
                            </span>
                          </div>
                        )}
                        {r.data.textError && (
                          <div
                            style={{
                              color: "#FCA5A5",
                              marginTop: 6,
                              padding: 10,
                              backgroundColor: "#1C1111",
                              borderRadius: 6,
                              fontSize: 12,
                              fontFamily: "monospace",
                              wordBreak: "break-all",
                            }}
                          >
                            {r.data.textError}
                          </div>
                        )}
                      </div>
                    )}

                    {/* E2E test logs */}
                    {r.data.log && (
                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#6B7280",
                            marginBottom: 8,
                          }}
                        >
                          {r.data.summary?.passed}/{r.data.summary?.total} steps
                          passed • Total: {r.data.totalElapsed}
                        </div>
                        {r.data.log
                          .filter((entry) => entry.status !== "running")
                          .map((entry, idx) => (
                            <LogEntry key={idx} entry={entry} />
                          ))}
                      </div>
                    )}

                    {/* Buddy creation preview */}
                    {r.data.buddyCreated && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 12,
                          backgroundColor: "#1A1D27",
                          borderRadius: 8,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ fontWeight: 600, color: "#F9A8D4" }}>
                          🎨 Buddy Created
                        </div>
                        <div style={{ marginTop: 6, lineHeight: 1.6 }}>
                          <div>
                            <span style={{ color: "#6B7280" }}>Name: </span>
                            <span style={{ color: "#F9FAFB" }}>
                              {r.data.buddyCreated.name}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: "#6B7280" }}>
                              Description:{" "}
                            </span>
                            {r.data.buddyCreated.description}
                          </div>
                          {r.data.buddyCreated.imageUrl && (
                            <div style={{ marginTop: 8 }}>
                              <img
                                src={r.data.buddyCreated.imageUrl}
                                alt="Generated buddy"
                                style={{
                                  width: 120,
                                  height: 120,
                                  borderRadius: 12,
                                  objectFit: "cover",
                                  border: "2px solid #2D3141",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Story preview for full e2e */}
                    {r.data.storyGenerated && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 12,
                          backgroundColor: "#1A1D27",
                          borderRadius: 8,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ fontWeight: 600, color: "#C4B5FD" }}>
                          📖 Generated Story Preview
                        </div>
                        <div style={{ marginTop: 6, lineHeight: 1.6 }}>
                          <div>
                            <span style={{ color: "#6B7280" }}>Title: </span>
                            <span style={{ color: "#F9FAFB" }}>
                              {r.data.storyGenerated.title}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: "#6B7280" }}>
                              Character:{" "}
                            </span>
                            {r.data.storyGenerated.character ||
                              r.data.buddyCreated?.name}
                          </div>
                          <div>
                            <span style={{ color: "#6B7280" }}>Lesson: </span>
                            {r.data.storyGenerated.lesson}
                          </div>
                          <div>
                            <span style={{ color: "#6B7280" }}>Scenes: </span>
                            {r.data.storyGenerated.sceneCount}
                          </div>
                          <div>
                            <span style={{ color: "#6B7280" }}>
                              Challenges:{" "}
                            </span>
                            {r.data.storyGenerated.challengesPresent
                              ? "✅ All present"
                              : "⚠️ Some missing"}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* "View in Library" link when story was kept */}
                    {r.data.keepMode && r.data.ok && (
                      <div style={{ marginTop: 12 }}>
                        <a
                          href="/library"
                          style={{
                            display: "inline-block",
                            padding: "10px 20px",
                            backgroundColor: "#7C3AED",
                            color: "white",
                            borderRadius: 8,
                            textDecoration: "none",
                            fontWeight: 600,
                            fontSize: 14,
                          }}
                        >
                          📚 View in Library →
                        </a>
                        <span
                          style={{
                            marginLeft: 12,
                            color: "#6B7280",
                            fontSize: 12,
                          }}
                        >
                          Story &amp; buddy are saved permanently
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Error display */}
                {r.error && (
                  <div
                    style={{
                      borderTop: "1px solid #2D3141",
                      padding: "14px 20px",
                      backgroundColor: "#1C1111",
                      color: "#FCA5A5",
                      fontSize: 13,
                      fontFamily: "monospace",
                    }}
                  >
                    Network error: {r.error}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 32,
            padding: 16,
            backgroundColor: "#1A1D27",
            borderRadius: 10,
            border: "1px solid #2D3141",
            fontSize: 13,
            color: "#6B7280",
          }}
        >
          <div style={{ fontWeight: 600, color: "#9CA3AF", marginBottom: 8 }}>
            📋 Model Configuration
          </div>
          <div style={{ fontFamily: "monospace", lineHeight: 2 }}>
            <div>
              MODEL_FLASH ={" "}
              <span style={{ color: "#93C5FD" }}>gemini-3-flash-preview</span>{" "}
              (companion)
            </div>
            <div>
              MODEL_FLASH_PREVIEW ={" "}
              <span style={{ color: "#93C5FD" }}>gemini-3-flash-preview</span>{" "}
              (story architect, heart lessons, generate-story)
            </div>
            <div>
              MODEL_IMAGE ={" "}
              <span style={{ color: "#C4B5FD" }}>
                gemini-3-pro-image-preview
              </span>{" "}
              (cartoonist, illustrator, interleaved)
            </div>
            <div>
              MODEL_MIRROR ={" "}
              <span style={{ color: "#C4B5FD" }}>
                gemini-3-pro-image-preview
              </span>{" "}
              (mirror effects)
            </div>
            <div>
              MODEL_TTS ={" "}
              <span style={{ color: "#6B7280" }}>
                gemini-2.5-flash-preview-tts
              </span>{" "}
              (unchanged)
            </div>
            <div>
              MODEL_LIVE_AUDIO ={" "}
              <span style={{ color: "#6B7280" }}>
                gemini-2.5-flash-native-audio-preview-12-2025
              </span>{" "}
              (unchanged)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
