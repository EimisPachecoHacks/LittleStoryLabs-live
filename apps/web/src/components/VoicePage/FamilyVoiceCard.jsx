import { Mic, CheckCircle2, Play, Pause, Loader2 } from "lucide-react";

export function FamilyVoiceCard({
  voice,
  theme,
  isPlaying,
  isPreviewing,
  hasPreview,
  onTogglePlay,
}) {
  return (
    <div className="neu-flat p-5 rounded-3xl flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center"
        style={{
          backgroundColor: theme.accent + "22",
          color: theme.accent,
        }}
      >
        <Mic className="w-6 h-6" />
      </div>

      <div className="flex-1">
        <h4 className="font-bold text-lg" style={{ color: theme.primaryText }}>
          {voice.name}
        </h4>

        <div className="mt-1 flex items-center gap-2">
          <span
            className="text-xs font-bold px-2 py-1 rounded-full"
            style={{
              color: theme.secondaryText,
              backgroundColor: "rgba(0,0,0,0.05)",
            }}
          >
            Family voice
          </span>

          {hasPreview ? (
            <span
              className="text-xs font-bold px-2 py-1 rounded-full inline-flex items-center gap-1"
              style={{
                color: theme.secondaryText,
                backgroundColor: "rgba(0,0,0,0.05)",
              }}
            >
              <CheckCircle2 className="w-3 h-3" />
              preview ready
            </span>
          ) : null}
        </div>
      </div>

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
    </div>
  );
}
