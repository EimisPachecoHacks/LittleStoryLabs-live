import { Mic, StopCircle, Trash2 } from "lucide-react";

export function RecordingControls({
  theme,
  canRecord,
  isRecording,
  hasRecording,
  recordingSeconds,
  audioUrl,
  isBusy,
  onStartRecording,
  onStopRecording,
  onDiscardRecording,
}) {
  const recordButtonLabel = isRecording ? "Stop" : "Record";

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={isRecording ? onStopRecording : onStartRecording}
        disabled={!canRecord || isBusy}
        className="neu-btn px-4 py-3 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50"
        style={{ color: theme.secondaryText }}
      >
        {isRecording ? (
          <StopCircle className="w-4 h-4" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
        {recordButtonLabel}
        {isRecording ? (
          <span className="text-xs opacity-70">{recordingSeconds}s</span>
        ) : null}
      </button>

      {hasRecording ? (
        <audio controls src={audioUrl} className="h-[40px]" />
      ) : null}

      {hasRecording ? (
        <button
          type="button"
          onClick={onDiscardRecording}
          disabled={isBusy}
          className="px-3 py-3 rounded-xl hover:bg-black/5 transition-colors disabled:opacity-50"
          aria-label="Discard recording"
        >
          <Trash2 className="w-4 h-4 opacity-60" />
        </button>
      ) : null}
    </div>
  );
}
