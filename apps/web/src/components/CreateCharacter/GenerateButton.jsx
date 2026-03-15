import { Loader, Sparkles } from "lucide-react";

export function GenerateButton({ onClick, disabled, isGenerating, theme }) {
  const buttonLabel = isGenerating
    ? "Creating Your Buddy..."
    : "Generate Buddy";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full py-4 rounded-xl text-xl font-bold transition-all flex items-center justify-center gap-3 ${
        !disabled
          ? "neu-btn hover:opacity-80 shadow-lg"
          : "opacity-50 cursor-not-allowed neu-flat"
      }`}
      style={{
        backgroundColor: !disabled ? theme.accent : undefined,
        color: !disabled ? "white" : theme.secondaryText,
      }}
      type="button"
    >
      {isGenerating ? (
        <>
          <Loader className="w-6 h-6 animate-spin" />
          {buttonLabel}
        </>
      ) : (
        <>
          <Sparkles
            className="w-6 h-6"
            style={{
              fill: !disabled ? "white" : theme.accent,
              color: !disabled ? "white" : theme.accent,
            }}
          />
          <span>{buttonLabel}</span>
        </>
      )}
    </button>
  );
}
