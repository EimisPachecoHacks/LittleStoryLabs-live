import { Loader } from "lucide-react";
import ToggleSwitch from "@/components/ToggleSwitch";

export function VoiceOptionsPanel({
  theme,
  includeNarration,
  setIncludeNarration,
  voiceMode,
  setVoiceMode,
  setSelectedVoiceProfileId,
  lovedVoicesQuery,
  lovedVoices,
  selectedVoiceProfileId,
}) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div
        className="text-sm font-bold uppercase tracking-wider"
        style={{ color: theme.secondaryText }}
      >
        Step 3 (optional)
      </div>
      <div
        className="text-2xl font-bold mb-3"
        style={{ color: theme.primaryText }}
      >
        Add narration
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div
            className="text-sm font-bold"
            style={{ color: theme.primaryText }}
          >
            Include narration and voices
          </div>
          <div
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            If on, we'll prepare audio for every page before the story starts.
          </div>
        </div>

        <div className="inline-flex items-center gap-2">
          <ToggleSwitch
            checked={!!includeNarration}
            onChange={(next) => {
              setIncludeNarration(next);
              if (!next) {
                setVoiceMode("default");
                setSelectedVoiceProfileId(null);
              }
            }}
            theme={theme}
            ariaLabel="Include narration and voices"
          />
          <span
            className="text-sm font-semibold"
            style={{ color: theme.primaryText }}
          >
            {includeNarration ? "On" : "Off"}
          </span>
        </div>
      </div>

      {includeNarration ? (
        <div className="mt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setVoiceMode("default");
                setSelectedVoiceProfileId(null);
              }}
              className="neu-flat rounded-2xl p-4 text-left border"
              style={{
                borderColor:
                  voiceMode === "default" ? theme.accent : "rgba(0,0,0,0.08)",
                backgroundColor:
                  voiceMode === "default"
                    ? theme.accent + "12"
                    : "rgba(255,255,255,0.75)",
              }}
            >
              <div
                className="text-sm font-bold"
                style={{ color: theme.primaryText }}
              >
                Use default voices
              </div>
              <div
                className="text-xs opacity-70"
                style={{ color: theme.secondaryText }}
              >
                Built-in narrator voice.
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVoiceMode("loved")}
              className="neu-flat rounded-2xl p-4 text-left border"
              style={{
                borderColor:
                  voiceMode === "loved" ? theme.accent : "rgba(0,0,0,0.08)",
                backgroundColor:
                  voiceMode === "loved"
                    ? theme.accent + "12"
                    : "rgba(255,255,255,0.75)",
              }}
            >
              <div
                className="text-sm font-bold"
                style={{ color: theme.primaryText }}
              >
                Use loved one voices
              </div>
              <div
                className="text-xs opacity-70"
                style={{ color: theme.secondaryText }}
              >
                Uses your saved voice profiles.
              </div>
            </button>
          </div>

          {voiceMode === "loved" ? (
            <div className="mt-4">
              {lovedVoicesQuery.isLoading ? (
                <div
                  className="flex items-center gap-2 text-sm"
                  style={{ color: theme.secondaryText }}
                >
                  <Loader className="w-4 h-4 animate-spin" />
                  Loading voices…
                </div>
              ) : lovedVoices.length === 0 ? (
                <div className="text-sm" style={{ color: theme.secondaryText }}>
                  No family voices yet. Add one in{" "}
                  <a
                    href="/settings/voice"
                    className="underline font-semibold"
                    style={{ color: theme.accent }}
                  >
                    Settings → Voice
                  </a>
                  .
                </div>
              ) : (
                <>
                  <div
                    className="text-xs font-bold mb-2"
                    style={{ color: theme.secondaryText }}
                  >
                    Pick a narrator voice
                  </div>
                  <select
                    value={selectedVoiceProfileId || ""}
                    onChange={(e) =>
                      setSelectedVoiceProfileId(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                    className="w-full px-4 py-3 rounded-xl border-2 focus:outline-none bg-white/80"
                    style={{
                      borderColor: theme.accent,
                      color: theme.primaryText,
                    }}
                  >
                    <option value="">Select…</option>
                    {lovedVoices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <div
                    className="text-xs opacity-70 mt-2"
                    style={{ color: theme.secondaryText }}
                  >
                    This voice will be used for narration.
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
