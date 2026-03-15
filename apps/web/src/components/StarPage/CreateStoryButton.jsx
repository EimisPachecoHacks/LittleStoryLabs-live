import { Loader, Mic, Sparkles } from "lucide-react";

export function CreateStoryButton({
  theme,
  includeNarration,
  isGenerating,
  onCreateStory,
  disabled,
  disabledHint,
}) {
  const isDisabled = !!disabled || !!isGenerating;

  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/85 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div
            className="text-sm font-bold"
            style={{ color: theme.primaryText }}
          >
            Ready?
          </div>
          <div
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            We'll create the storybook pages first, then start reading.
          </div>
        </div>

        <button
          type="button"
          onClick={onCreateStory}
          disabled={isDisabled}
          className={`neu-btn px-7 py-4 gap-3 font-bold ${isDisabled ? "opacity-70 cursor-not-allowed" : ""}`}
          style={{ backgroundColor: theme.accent, color: "white" }}
        >
          {isGenerating ? (
            <Loader className="w-5 h-5 animate-spin" />
          ) : includeNarration ? (
            <Mic className="w-5 h-5" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
          Create story
        </button>
      </div>

      {disabledHint ? (
        <div className="mt-3 text-xs" style={{ color: theme.secondaryText }}>
          {disabledHint}
        </div>
      ) : null}
    </div>
  );
}
