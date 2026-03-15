import { Loader2 } from "lucide-react";
import { NarratorCard } from "./NarratorCard";

export function NarratorsSection({
  theme,
  narratorsQuery,
  preferencesQuery,
  narrators,
  selectedNarratorVoiceId,
  playing,
  previewMutation,
  onTogglePlay,
  onSelectNarrator,
  savePreferencesMutation,
}) {
  return (
    <div className="mb-10 neu-flat p-6 rounded-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <h3
              className="font-bold text-lg"
              style={{ color: theme.primaryText }}
            >
              Gemini AI Narrators
            </h3>
            <span
              className="text-xs font-bold px-2 py-1 rounded-full"
              style={{
                backgroundColor: "#4285F4" + "22",
                color: "#4285F4",
              }}
            >
              ✨ Powered by Gemini
            </span>
          </div>
          <p
            className="text-sm opacity-70 mt-1"
            style={{ color: theme.secondaryText }}
          >
            Natural-sounding AI voices with emotion-aware narration. Pick one as
            your default narrator.
          </p>
        </div>
      </div>

      {narratorsQuery.isLoading || preferencesQuery.isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : narratorsQuery.isError ? (
        <div className="text-sm text-red-600 mt-4">
          {narratorsQuery.error?.message || "Could not load narrators."}
        </div>
      ) : (
        <div className="space-y-3 mt-5">
          {narrators.map((n) => {
            const voiceId = n?.voiceId ? String(n.voiceId) : "";
            const selected =
              !!voiceId &&
              !!selectedNarratorVoiceId &&
              voiceId === selectedNarratorVoiceId;

            const narratorVoiceObj = {
              id: `narrator-${voiceId}`,
              name: n?.name,
              voice_id: voiceId,
              owner_id: null,
            };

            const key = voiceId;
            const isPlaying = playing.key === key && playing.isPlaying;
            const isPreviewing =
              previewMutation.isPending && playing.key === key;

            return (
              <NarratorCard
                key={voiceId || n?.name}
                narrator={n}
                theme={theme}
                selected={selected}
                isPlaying={isPlaying}
                isPreviewing={isPreviewing}
                onTogglePlay={() => onTogglePlay(narratorVoiceObj)}
                onSelect={onSelectNarrator}
                isSaving={savePreferencesMutation.isPending}
              />
            );
          })}
        </div>
      )}

      <div
        className="text-xs opacity-70 mt-4"
        style={{ color: theme.secondaryText }}
      >
        Note: Your stories will still use multiple voices for different
        characters when possible.
      </div>
    </div>
  );
}
