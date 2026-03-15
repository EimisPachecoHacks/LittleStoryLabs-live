import {
  Camera,
  CameraOff,
  RefreshCw,
  Download,
  Save,
  Loader2,
  Wand2,
  X,
  Check,
} from "lucide-react";

export function MirrorControls({
  cameraActive,
  selectedEffect,
  generatedImage,
  generating,
  saving,
  saveSuccess,
  onStartCamera,
  onStopCamera,
  onApplyMagic,
  onSaveSnapshot,
  onDownloadImage,
  onDismiss,
  onReset,
  theme,
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
      <button
        onClick={cameraActive ? onStopCamera : onStartCamera}
        className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
        style={{ color: theme.primaryText }}
      >
        {cameraActive ? (
          <CameraOff className="w-3.5 h-3.5" />
        ) : (
          <Camera className="w-3.5 h-3.5" />
        )}
        {cameraActive ? "Stop" : "Start"}
      </button>

      {selectedEffect && cameraActive && !generatedImage && (
        <button
          onClick={onApplyMagic}
          disabled={generating}
          className="px-5 py-2.5 rounded-full font-bold text-sm flex items-center gap-2 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          style={{
            backgroundColor: theme.accent,
            color: "white",
            boxShadow: `0 3px 12px ${theme.accent}55`,
          }}
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Wand2 className="w-4 h-4" />
          )}
          {generating ? "Applying..." : `✨ Apply ${selectedEffect.label}`}
        </button>
      )}

      {generatedImage && (
        <>
          <button
            onClick={onSaveSnapshot}
            disabled={saving || saveSuccess}
            className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
            style={{ color: saveSuccess ? "#22C55E" : theme.primaryText }}
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : saveSuccess ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saving
              ? "Saving..."
              : saveSuccess
                ? "Saved!"
                : "Save to Collection"}
          </button>
          <button
            onClick={onDownloadImage}
            className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
            style={{ color: theme.primaryText }}
          >
            <Download className="w-3.5 h-3.5" /> Download
          </button>
          <button
            onClick={onDismiss}
            className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
            style={{ color: theme.primaryText }}
          >
            <X className="w-3.5 h-3.5" /> Dismiss
          </button>
        </>
      )}

      <button
        onClick={onReset}
        className="neu-btn px-4 py-2.5 text-xs font-bold flex items-center gap-1.5"
        style={{ color: theme.primaryText }}
      >
        <RefreshCw className="w-3.5 h-3.5" /> Reset
      </button>
    </div>
  );
}
