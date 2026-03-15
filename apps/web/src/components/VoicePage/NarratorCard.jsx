import { Star, Play, Pause, Loader2 } from "lucide-react";

export function NarratorCard({
  narrator,
  theme,
  selected,
  isPlaying,
  isPreviewing,
  onTogglePlay,
  onSelect,
  isSaving,
}) {
  const voiceId = narrator?.voiceId ? String(narrator.voiceId) : "";
  const name = narrator?.name ? String(narrator.name) : "Narrator";
  const blurb = narrator?.blurb ? String(narrator.blurb) : "";
  const emoji = narrator?.emoji || "🎤";

  const cardBorderColor = selected ? theme.accent : "rgba(0,0,0,0.06)";
  const defaultPillBg = selected ? theme.accent + "22" : "rgba(0,0,0,0.05)";

  return (
    <div
      className="neu-flat p-5 rounded-3xl flex items-center gap-4 border"
      style={{ borderColor: cardBorderColor }}
    >
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
        style={{
          backgroundColor: theme.accent + "22",
        }}
      >
        {emoji}
      </div>

      <div className="flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h4
            className="font-bold text-lg"
            style={{ color: theme.primaryText }}
          >
            {name}
          </h4>

          <span
            className="text-xs font-bold px-2 py-1 rounded-full inline-flex items-center gap-1"
            style={{
              color: theme.secondaryText,
              backgroundColor: defaultPillBg,
            }}
          >
            <Star className="w-3 h-3" />
            {selected ? "Default narrator" : "Set as default"}
          </span>
        </div>

        {blurb ? (
          <div
            className="text-sm opacity-70 mt-1"
            style={{ color: theme.secondaryText }}
          >
            {blurb}
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          className="p-2 hover:bg-black/5 rounded-full transition-colors disabled:opacity-60"
          disabled={isPreviewing && !isPlaying}
          aria-label={isPlaying ? "Pause preview" : "Play preview"}
        >
          {isPreviewing ? (
            <Loader2 className="w-5 h-5 animate-spin opacity-60" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5 opacity-60" />
          ) : (
            <Play className="w-5 h-5 opacity-60" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelect(voiceId)}
          className="neu-btn px-4 py-2 rounded-xl font-bold disabled:opacity-50"
          style={{ color: theme.secondaryText }}
          disabled={isSaving || !voiceId}
        >
          {selected ? "Selected" : "Use"}
        </button>
      </div>
    </div>
  );
}
