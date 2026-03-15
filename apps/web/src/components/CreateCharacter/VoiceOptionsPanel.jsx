export function VoiceOptionsPanel({
  includeNarration,
  onIncludeNarrationChange,
  voiceMode,
  onVoiceModeChange,
  voiceProfiles,
  selectedVoiceProfileId,
  onVoiceProfileChange,
  theme,
}) {
  const toggleOn = !!includeNarration;
  const toggleTrackColor = toggleOn ? theme.accent : "rgba(0,0,0,0.18)";
  const toggleKnobStyle = toggleOn
    ? { transform: "translateX(22px)" }
    : { transform: "translateX(0px)" };

  const isDefault = voiceMode === "default";
  const isLoved = voiceMode === "loved";

  const segmentBorder = "rgba(0,0,0,0.10)";
  const segmentBg = "rgba(255,255,255,0.55)";

  const defaultBtnStyle = isDefault
    ? { backgroundColor: theme.accent, color: "white" }
    : { backgroundColor: "transparent", color: theme.primaryText };

  const lovedBtnStyle = isLoved
    ? { backgroundColor: theme.accent, color: "white" }
    : { backgroundColor: "transparent", color: theme.primaryText };

  return (
    <div className="w-full">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div
            className="text-base md:text-lg font-bold"
            style={{ color: theme.primaryText }}
          >
            Include narration and voices
          </div>
          <div
            className="text-sm opacity-80 mt-0.5"
            style={{ color: theme.secondaryText }}
          >
            Optional. If on, we’ll create audio for each story page.
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={toggleOn}
          onClick={() => onIncludeNarrationChange(!toggleOn)}
          className="relative w-[52px] h-[30px] rounded-full shadow-[inset_2px_2px_6px_rgba(0,0,0,0.18)] transition-colors focus:outline-none"
          style={{ backgroundColor: toggleTrackColor }}
        >
          <span
            className="absolute top-[3px] left-[3px] w-[24px] h-[24px] rounded-full bg-white shadow-[2px_2px_6px_rgba(0,0,0,0.25)] transition-transform"
            style={toggleKnobStyle}
          />
        </button>
      </div>

      {toggleOn ? (
        <div className="mt-4">
          <div
            className="flex rounded-2xl overflow-hidden border"
            style={{ borderColor: segmentBorder, backgroundColor: segmentBg }}
          >
            <button
              type="button"
              onClick={() => onVoiceModeChange("default")}
              className="flex-1 px-4 py-3 text-sm md:text-base font-bold transition-colors"
              style={defaultBtnStyle}
            >
              Use default voices
            </button>
            <button
              type="button"
              onClick={() => onVoiceModeChange("loved")}
              className="flex-1 px-4 py-3 text-sm md:text-base font-bold transition-colors"
              style={lovedBtnStyle}
            >
              Use loved one voices
            </button>
          </div>

          <div className="mt-2 text-sm" style={{ color: theme.secondaryText }}>
            {isDefault
              ? "We’ll automatically give each speaker a different voice when possible."
              : "Pick the narrator voice. Other characters will be auto-assigned."}
          </div>

          {isLoved ? (
            <div className="mt-4">
              {Array.isArray(voiceProfiles) && voiceProfiles.length > 0 ? (
                <select
                  value={selectedVoiceProfileId || ""}
                  onChange={(e) =>
                    onVoiceProfileChange(
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border-2 focus:outline-none bg-white/80 text-base"
                  style={{
                    borderColor: theme.accent,
                    color: theme.primaryText,
                  }}
                >
                  <option value="">Select narrator voice…</option>
                  {voiceProfiles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-sm" style={{ color: theme.secondaryText }}>
                  No voice profiles yet. Add one in{" "}
                  <a
                    href="/settings/voice"
                    className="underline font-semibold"
                    style={{ color: theme.accent }}
                  >
                    Settings → Voice
                  </a>
                  .
                </div>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
