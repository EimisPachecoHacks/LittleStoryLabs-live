import { Loader2, CheckCircle2 } from "lucide-react";
import { FamilyPresetPicker } from "./FamilyPresetPicker";
import { RecordingControls } from "./RecordingControls";

export function AddVoiceForm({
  theme,
  familyPresets,
  voiceName,
  onVoiceNameChange,
  nameInputRef,
  onPickPreset,
  canRecord,
  recordHelp,
  recordingState,
  onStartRecording,
  onStopRecording,
  onDiscardRecording,
  isBusy,
  onCancel,
  onCreate,
}) {
  const isRecording = recordingState.status === "recording";
  const hasRecording = recordingState.status === "ready";

  return (
    <div className="neu-flat p-6 rounded-3xl animate-in fade-in slide-in-from-top-4">
      <h3 className="font-bold text-lg" style={{ color: theme.primaryText }}>
        New family voice
      </h3>
      <p
        className="text-sm opacity-70 mt-1"
        style={{ color: theme.secondaryText }}
      >
        {recordHelp}
      </p>

      <FamilyPresetPicker
        theme={theme}
        presets={familyPresets}
        selectedPreset={voiceName.trim()}
        onSelect={onPickPreset}
      />

      <div className="mt-4">
        <label
          className="block text-sm font-bold mb-2 ml-1"
          style={{ color: theme.secondaryText }}
        >
          Voice name
        </label>
        <input
          ref={nameInputRef}
          type="text"
          value={voiceName}
          onChange={(e) => onVoiceNameChange(e.target.value)}
          placeholder="e.g. Mommy, Grandpa"
          className="w-full bg-white/70 border-2 border-gray-100 rounded-xl p-3 outline-none focus:border-black/20 transition-colors"
        />

        <div
          className="mt-3 text-xs opacity-75"
          style={{ color: theme.secondaryText }}
        >
          Tips: quiet room • speak normally • avoid music in the background
        </div>
      </div>

      {recordingState.error ? (
        <div className="mt-3 text-sm text-red-600">{recordingState.error}</div>
      ) : null}

      <RecordingControls
        theme={theme}
        canRecord={canRecord}
        isRecording={isRecording}
        hasRecording={hasRecording}
        recordingSeconds={recordingState.seconds}
        audioUrl={recordingState.audioUrl}
        isBusy={isBusy}
        onStartRecording={onStartRecording}
        onStopRecording={onStopRecording}
        onDiscardRecording={onDiscardRecording}
      />

      <div className="flex gap-3 mt-5">
        <button
          onClick={onCancel}
          className="flex-1 py-3 font-bold rounded-xl hover:bg-black/5 transition-colors"
          style={{ color: theme.secondaryText }}
          disabled={isRecording || isBusy}
        >
          Cancel
        </button>

        <button
          onClick={onCreate}
          disabled={!voiceName.trim() || !hasRecording || isBusy}
          className="flex-1 neu-btn py-3 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          style={{ color: theme.secondaryText }}
        >
          {isBusy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Create voice
            </>
          )}
        </button>
      </div>
    </div>
  );
}
