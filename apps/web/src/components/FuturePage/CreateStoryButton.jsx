import { Loader, Mic, Sparkles, Stars } from "lucide-react";

export function CreateStoryButton({
  theme,
  createDisabled,
  disabledHint,
  isGenerating,
  includeNarration,
  handleCreateStory,
}) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/85 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center neu-pressed"
            style={{ color: theme.accent }}
          >
            <Stars className="w-5 h-5" />
          </div>
          <div>
            <div
              className="text-sm font-bold"
              style={{ color: theme.primaryText }}
            >
              Ready to time-travel?
            </div>
            <div
              className="text-xs opacity-70"
              style={{ color: theme.secondaryText }}
            >
              We'll create the storybook pages first, then start reading.
            </div>
            {disabledHint ? (
              <div
                className="text-xs mt-2"
                style={{ color: theme.secondaryText }}
              >
                {disabledHint}
              </div>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreateStory}
          disabled={createDisabled}
          className={`neu-btn px-7 py-4 gap-3 font-bold ${createDisabled ? "opacity-60 cursor-not-allowed" : ""}`}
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
    </div>
  );
}
