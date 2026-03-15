import { Heart } from "lucide-react";
import { StoryReflection } from "./StoryReflection";

export function HeartLessonContent({
  heartLesson,
  theme,
  emotionChoices,
  storyEmotion,
  storyLearned,
  reflectionStatus,
  onEmotionSelect,
  onLearnedChange,
  onSubmitReflection,
  onSaveStory,
  saveStoryStatus,
}) {
  const saveLabel = saveStoryStatus?.submitting
    ? "Saving story..."
    : saveStoryStatus?.saved
      ? "Saved"
      : "Save story";

  const showSave = !!onSaveStory;
  const showSavedMessage = !!saveStoryStatus?.saved;

  return (
    <div className="p-4 sm:p-6 text-center h-full overflow-y-auto flex flex-col">
      <div className="flex-none">
        <div className="flex justify-center mb-3 sm:mb-4">
          <Heart className="w-14 h-14 sm:w-20 sm:h-20 text-pink-500 fill-pink-500" />
        </div>
        <h2
          className="text-xl sm:text-3xl font-bold mb-3 sm:mb-6"
          style={{ color: theme.primaryText }}
        >
          Heart Lesson ❤️
        </h2>

        {showSavedMessage ? (
          <div
            className="mb-4 sm:mb-6 rounded-2xl p-4 neu-flat bg-white/80"
            style={{ color: theme.primaryText }}
          >
            <div className="text-lg font-extrabold">Saved!</div>
            <div
              className="text-sm opacity-80"
              style={{ color: theme.secondaryText }}
            >
              Your story is saved. Opening it now…
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {heartLesson ? (
          <>
            <div className="max-w-2xl mx-auto mb-5 sm:mb-8">
              <p
                className="text-base sm:text-xl leading-relaxed whitespace-pre-line"
                style={{
                  color: theme.primaryText,
                  maxHeight: "28vh",
                  overflow: "hidden",
                }}
              >
                {heartLesson.script}
              </p>
            </div>

            {heartLesson.takeaway_points ? (
              <div className="neu-pressed rounded-2xl p-4 sm:p-6 max-w-2xl mx-auto bg-white/50 overflow-hidden">
                <h3
                  className="font-bold mb-3 sm:mb-4"
                  style={{ color: theme.primaryText }}
                >
                  Remember:
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  {JSON.parse(heartLesson.takeaway_points)
                    .slice(0, 3)
                    .map((point, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <span
                          className="text-xl sm:text-2xl"
                          style={{ color: theme.accent }}
                        >
                          ✨
                        </span>
                        <p
                          className="text-left text-sm sm:text-base"
                          style={{ color: theme.secondaryText }}
                        >
                          {point}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            <div className="mt-5 sm:mt-8">
              <StoryReflection
                emotionChoices={emotionChoices}
                storyEmotion={storyEmotion}
                storyLearned={storyLearned}
                reflectionStatus={reflectionStatus}
                theme={theme}
                onEmotionSelect={onEmotionSelect}
                onLearnedChange={onLearnedChange}
                onSubmit={onSubmitReflection}
              />
            </div>
          </>
        ) : (
          <div className="max-w-2xl mx-auto">
            <StoryReflection
              emotionChoices={emotionChoices}
              storyEmotion={storyEmotion}
              storyLearned={storyLearned}
              reflectionStatus={reflectionStatus}
              theme={theme}
              onEmotionSelect={onEmotionSelect}
              onLearnedChange={onLearnedChange}
              onSubmit={onSubmitReflection}
              hideSubmit={true}
            />
          </div>
        )}
      </div>

      {showSave ? (
        <div className="flex-none mt-4 sm:mt-6">
          <button
            type="button"
            onClick={onSaveStory}
            disabled={!!saveStoryStatus?.submitting || !!saveStoryStatus?.saved}
            className={`inline-block text-white px-7 sm:px-8 py-3.5 sm:py-4 rounded-full text-base sm:text-lg font-semibold shadow-lg hover:shadow-xl transition-all neu-btn ${
              saveStoryStatus?.submitting || saveStoryStatus?.saved
                ? "opacity-70 cursor-not-allowed"
                : "hover:opacity-80"
            }`}
            style={{ backgroundColor: theme.accent, color: "white" }}
          >
            {saveLabel}
          </button>

          {saveStoryStatus?.error ? (
            <div className="mt-2 text-sm text-red-600">
              {saveStoryStatus.error}
            </div>
          ) : null}

          <div
            className="mt-2 text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            Your story only saves when you tap this button.
          </div>
        </div>
      ) : null}
    </div>
  );
}
