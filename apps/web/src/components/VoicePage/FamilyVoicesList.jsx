import { Mic, Loader2 } from "lucide-react";
import { FamilyVoiceCard } from "./FamilyVoiceCard";

export function FamilyVoicesList({
  theme,
  voicesQuery,
  familyVoices,
  playing,
  previewCache,
  previewMutation,
  onTogglePlay,
}) {
  return (
    <div className="mt-8">
      <h3
        className="font-bold text-lg mb-4 ml-1"
        style={{ color: theme.primaryText }}
      >
        Your Family Voices
      </h3>

      {voicesQuery.isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : voicesQuery.isError ? (
        <div className="neu-flat p-6 rounded-3xl text-sm text-red-600">
          {voicesQuery.error?.message || "Could not load voices."}
        </div>
      ) : (
        <div className="space-y-4">
          {familyVoices.length === 0 ? (
            <div className="text-center py-10 opacity-50">
              <Mic className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No family voices created yet.</p>
            </div>
          ) : (
            familyVoices.map((voice) => {
              const rawVoiceId = voice?.voice_id ? String(voice.voice_id) : "";
              const key = rawVoiceId || `family-${voice?.id}`;
              const isPlaying = playing.key === key && playing.isPlaying;
              const hasPreview = !!previewCache[key];
              const isPreviewing =
                previewMutation.isPending && playing.key === key;

              return (
                <FamilyVoiceCard
                  key={voice.id}
                  voice={voice}
                  theme={theme}
                  isPlaying={isPlaying}
                  isPreviewing={isPreviewing}
                  hasPreview={hasPreview}
                  onTogglePlay={() => onTogglePlay(voice)}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
