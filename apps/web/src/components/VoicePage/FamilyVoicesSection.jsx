import { Plus } from "lucide-react";
import { AddVoiceForm } from "./AddVoiceForm";
import { FamilyVoicesList } from "./FamilyVoicesList";

export function FamilyVoicesSection({
  theme,
  familyPresets,
  isAdding,
  onStartAdding,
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
  voicesQuery,
  familyVoices,
  playing,
  previewCache,
  previewMutation,
  onTogglePlay,
}) {
  return (
    <div className="mb-10 neu-flat p-6 rounded-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3
            className="font-bold text-lg"
            style={{ color: theme.primaryText }}
          >
            Family Voices
          </h3>
          <p
            className="text-sm opacity-70 mt-1"
            style={{ color: theme.secondaryText }}
          >
            Record a short sample to clone a loved one's voice.
          </p>
        </div>

        <span
          className="text-xs font-bold px-3 py-1 rounded-full"
          style={{
            backgroundColor: "rgba(0,0,0,0.06)",
            color: theme.secondaryText,
          }}
        >
          microphone
        </span>
      </div>

      <div className="mt-5">
        {!isAdding ? (
          <button
            onClick={onStartAdding}
            className="w-full neu-flat p-6 rounded-3xl flex items-center justify-center gap-3 hover:scale-[1.02] transition-all group border-2 border-dashed border-gray-300 hover:border-black/20"
          >
            <div className="w-12 h-12 rounded-full bg-black/5 flex items-center justify-center group-hover:bg-black/10 transition-colors">
              <Plus className="w-6 h-6 text-black/60" />
            </div>
            <div className="text-left">
              <h3
                className="font-bold text-lg"
                style={{ color: theme.primaryText }}
              >
                Add a Family Voice
              </h3>
              <p
                className="text-sm opacity-60"
                style={{ color: theme.secondaryText }}
              >
                Record 30–60 seconds (no uploading needed)
              </p>
            </div>
          </button>
        ) : (
          <AddVoiceForm
            theme={theme}
            familyPresets={familyPresets}
            voiceName={voiceName}
            onVoiceNameChange={onVoiceNameChange}
            nameInputRef={nameInputRef}
            onPickPreset={onPickPreset}
            canRecord={canRecord}
            recordHelp={recordHelp}
            recordingState={recordingState}
            onStartRecording={onStartRecording}
            onStopRecording={onStopRecording}
            onDiscardRecording={onDiscardRecording}
            isBusy={isBusy}
            onCancel={onCancel}
            onCreate={onCreate}
          />
        )}
      </div>

      <FamilyVoicesList
        theme={theme}
        voicesQuery={voicesQuery}
        familyVoices={familyVoices}
        playing={playing}
        previewCache={previewCache}
        previewMutation={previewMutation}
        onTogglePlay={onTogglePlay}
      />
    </div>
  );
}
