import { Check, RefreshCw } from "lucide-react";

export function CharacterPreview({
  aiPreviewUrl,
  characterName,
  analysis,
  onUseCharacter,
  onTryAgain,
  canUse,
  canGenerate,
  theme,
}) {
  const personalityText = analysis?.personalityTraits
    ? Array.isArray(analysis.personalityTraits)
      ? analysis.personalityTraits.join(", ")
      : String(analysis.personalityTraits)
    : null;

  return (
    <div className="flex flex-col h-full">
      <div className="mb-3">
        <h2 className="text-xl font-bold" style={{ color: theme.primaryText }}>
          Your new Buddy Preview
        </h2>
        <p className="text-sm" style={{ color: theme.secondaryText }}>
          This is the polished character art your stories will use.
        </p>
      </div>

      <div className="neu-pressed p-4 bg-white/50 min-h-[300px] flex items-center justify-center">
        {aiPreviewUrl ? (
          <img
            src={aiPreviewUrl}
            alt={`AI preview of ${characterName}`}
            className="w-full h-auto rounded-xl shadow-md"
          />
        ) : (
          <div
            className="w-full h-full rounded-xl border-2 border-dashed p-6 text-center flex flex-col items-center justify-center min-h-[300px]"
            style={{
              borderColor: theme.cardBorder,
              color: theme.secondaryText,
            }}
          >
            <p className="font-semibold text-lg">
              Space where your buddy will appear
            </p>
            <p className="text-base mt-2">
              Draw your Buddy, then tap "Generate Buddy".
            </p>
          </div>
        )}
      </div>

      {personalityText ? (
        <div className="mt-6">
          <div
            className="text-xs font-bold uppercase tracking-wider mb-2"
            style={{ color: theme.primaryText }}
          >
            Personality Ideas
          </div>
          <div
            className="neu-flat p-4 rounded-xl bg-white/60 text-lg leading-relaxed"
            style={{ color: theme.secondaryText }}
          >
            {personalityText}
          </div>
        </div>
      ) : null}

      {/* Bottom-aligned actions so they line up with the Generate Buddy button */}
      <div className="flex flex-col sm:flex-row gap-3 mt-auto pt-6">
        <button
          onClick={onUseCharacter}
          disabled={!canUse}
          className={`flex-1 py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
            canUse
              ? "neu-btn hover:opacity-80"
              : "opacity-50 cursor-not-allowed neu-flat"
          }`}
          style={{
            color: canUse ? "white" : theme.secondaryText,
            backgroundColor: canUse ? theme.accent : undefined,
          }}
          type="button"
        >
          <Check className="w-6 h-6" />
          Use this Buddy
        </button>

        <button
          onClick={onTryAgain}
          disabled={!canGenerate}
          className={`flex-1 py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
            canGenerate
              ? "neu-btn hover:opacity-80"
              : "opacity-50 cursor-not-allowed neu-flat"
          }`}
          style={{ color: theme.secondaryText }}
          type="button"
        >
          <RefreshCw className="w-6 h-6" />
          Try Again
        </button>
      </div>
    </div>
  );
}
