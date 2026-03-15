export function StoryReflection({
  emotionChoices,
  storyEmotion,
  storyLearned,
  reflectionStatus,
  theme,
  onEmotionSelect,
  onLearnedChange,
  onSubmit,
  hideSubmit,
}) {
  const showSubmit = !hideSubmit && typeof onSubmit === "function";

  return (
    <div className="neu-pressed rounded-2xl p-6 max-w-2xl mx-auto bg-white/60 mt-8 text-left">
      <div
        className="text-sm font-bold mb-3"
        style={{ color: theme.secondaryText }}
      >
        How did the story make you feel?
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {emotionChoices.map((e) => {
          const isSelected = storyEmotion === e.key;
          const btnBg = isSelected ? theme.accent : "rgba(255,255,255,0.85)";
          const btnColor = isSelected ? "white" : theme.primaryText;

          return (
            <button
              key={e.key}
              type="button"
              disabled={reflectionStatus?.submitted}
              onClick={() => onEmotionSelect(e.key, e.label)}
              className={`px-4 py-2 rounded-full text-sm font-semibold neu-btn transition-all ${
                reflectionStatus?.submitted
                  ? "opacity-60 cursor-not-allowed"
                  : "hover:opacity-80"
              }`}
              style={{ backgroundColor: btnBg, color: btnColor }}
            >
              {e.emoji} {e.label}
            </button>
          );
        })}
      </div>

      <div
        className="text-sm font-bold mb-2"
        style={{ color: theme.secondaryText }}
      >
        What did you learn from the story?
      </div>
      <textarea
        value={storyLearned}
        onChange={(e) => onLearnedChange(e.target.value)}
        placeholder="Type a short answer…"
        rows={3}
        disabled={reflectionStatus?.submitted}
        className="w-full px-4 py-3 rounded-xl border-2 focus:outline-none mb-3 neu-input"
        style={{ borderColor: theme.accent }}
      />

      {reflectionStatus?.error ? (
        <div className="text-sm text-red-600 mb-3">
          {reflectionStatus.error}
        </div>
      ) : null}

      {showSubmit ? (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSubmit}
            disabled={reflectionStatus.submitting || reflectionStatus.submitted}
            className={`px-6 py-3 rounded-xl font-semibold neu-btn ${
              reflectionStatus.submitting || reflectionStatus.submitted
                ? "opacity-60 cursor-not-allowed"
                : "hover:opacity-80"
            }`}
            style={{
              backgroundColor: theme.accent,
              color: "white",
            }}
          >
            {reflectionStatus.submitting
              ? "Saving..."
              : reflectionStatus.submitted
                ? "Saved"
                : "Save"}
          </button>

          <div
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            Optional. Helps parent insights.
          </div>
        </div>
      ) : (
        <div
          className="text-xs opacity-70"
          style={{ color: theme.secondaryText }}
        >
          Optional. We'll save this with the story when you tap "Save story".
        </div>
      )}
    </div>
  );
}
