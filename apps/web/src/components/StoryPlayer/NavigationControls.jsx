import { ChevronLeft, ChevronRight } from "lucide-react";

export function NavigationControls({
  currentScene,
  showHeartLesson,
  scenes,
  theme,
  onPrevious,
  onNext,
  onSceneSelect,
  onHeartLessonSelect,
  isTurning = false,
}) {
  const prevDisabled = isTurning || (currentScene === 0 && !showHeartLesson);
  const nextDisabled = isTurning || showHeartLesson;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mt-1">
      <button
        onClick={onPrevious}
        disabled={prevDisabled}
        className={`flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl font-semibold transition-all neu-btn w-full sm:w-auto ${
          prevDisabled ? "opacity-50 cursor-not-allowed" : "hover:opacity-80"
        }`}
        style={{ color: theme.primaryText }}
      >
        <ChevronLeft className="w-5 h-5" />
        Previous
      </button>

      {/*
        IMPORTANT:
        - On desktop we want the dots in a single row (like before).
        - On small screens we allow wrapping to avoid overflow.
      */}
      <div className="flex-1 flex justify-center">
        <div className="flex flex-wrap sm:flex-nowrap justify-center gap-2 sm:gap-3 max-w-full">
          {scenes.map((_, index) => (
            <button
              key={index}
              onClick={() => onSceneSelect(index)}
              disabled={isTurning}
              className={`h-3 rounded-full transition-all ${
                isTurning ? "opacity-70 cursor-not-allowed" : ""
              }`}
              style={{
                backgroundColor:
                  index === currentScene && !showHeartLesson
                    ? theme.accent
                    : `${theme.accent}40`,
                width:
                  index === currentScene && !showHeartLesson
                    ? "2rem"
                    : "0.75rem",
              }}
              aria-label={`Go to scene ${index + 1}`}
            />
          ))}
          <button
            onClick={onHeartLessonSelect}
            disabled={isTurning}
            className={`h-3 rounded-full transition-all ${
              isTurning ? "opacity-70 cursor-not-allowed" : ""
            }`}
            style={{
              backgroundColor: showHeartLesson ? "#ec4899" : "#fbcfe8",
              width: showHeartLesson ? "2rem" : "0.75rem",
            }}
            aria-label="Go to Heart Lesson"
          />
        </div>
      </div>

      <button
        onClick={onNext}
        disabled={nextDisabled}
        className={`flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl font-semibold transition-all neu-btn w-full sm:w-auto ${
          nextDisabled ? "opacity-50 cursor-not-allowed" : "hover:opacity-80"
        }`}
        style={{ backgroundColor: theme.accent, color: "white" }}
      >
        Next
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
