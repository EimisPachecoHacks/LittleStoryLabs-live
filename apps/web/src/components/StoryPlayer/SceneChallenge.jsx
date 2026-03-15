export function SceneChallenge({
  challenge,
  sceneId,
  answerState,
  theme,
  onAnswer,
}) {
  if (!challenge || !sceneId) return null;

  const challengeOptions = Array.isArray(challenge.options)
    ? challenge.options
    : [];
  const challengeCorrectIndex =
    challenge.correctIndex === 0 || challenge.correctIndex === 1
      ? challenge.correctIndex
      : null;

  if (challengeCorrectIndex === null || challengeOptions.length !== 2) {
    return null;
  }

  const selectedIndex =
    typeof answerState?.selectedIndex === "number"
      ? answerState.selectedIndex
      : null;
  const status = answerState?.status || null;
  const isWrong = status === "wrong";
  const isCorrect = status === "correct";

  const cleanOptionTextForLabel = (optText, optionLabel) => {
    let cleanOptionText = String(optText || "")
      .replace(/^[A-B][).:\-]\s*/i, "") // Matches "A)", "A.", "A:", "A-"
      .replace(/^Option\s+[A-B][:.]?\s*/i, "") // Matches "Option A", "Option A:"
      .trim();

    // If the text still starts with the label letter followed by a space (e.g. "A shiny seed"), remove it
    if (cleanOptionText.toUpperCase().startsWith(optionLabel + " ")) {
      cleanOptionText = cleanOptionText.substring(2).trim();
    }

    // IMPORTANT: do NOT expand short answers into long sentences.
    // That made the scene card huge and looked bad.

    return cleanOptionText;
  };

  const correctAnswerRaw = challengeOptions[challengeCorrectIndex]
    ? String(challengeOptions[challengeCorrectIndex])
    : "";
  const correctAnswerText = cleanOptionTextForLabel(
    correctAnswerRaw,
    challengeCorrectIndex === 0 ? "A" : "B",
  );

  const wrongFeedbackText = isWrong ? "Not quite — try again!" : null;

  return (
    // Reduce padding to make more compact
    <div className="neu-flat rounded-3xl p-3 sm:p-4 overflow-hidden">
      <div
        className="text-xs sm:text-sm font-bold mb-1"
        style={{ color: theme.secondaryText }}
      >
        Little challenge
      </div>

      <div
        className="text-base sm:text-lg font-semibold mb-3 line-clamp-2"
        style={{ color: theme.primaryText }}
      >
        {challenge.question}
      </div>

      {wrongFeedbackText ? (
        <div
          className="mb-3 flex items-center justify-center gap-2 text-sm font-semibold"
          style={{ color: theme.secondaryText }}
        >
          <span aria-hidden="true">😢</span>
          <span>{wrongFeedbackText}</span>
          <span aria-hidden="true">😢</span>
        </div>
      ) : null}

      {/* Reduce gap between options */}
      <div className="grid grid-cols-1 gap-2 sm:gap-3">
        {challengeOptions.map((optText, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrectSelected = isSelected && isCorrect;
          const isWrongSelected = isSelected && isWrong;
          const showSadFace = isWrongSelected;

          let bg = "rgba(255,255,255,0.85)";
          let border = "rgba(0,0,0,0.06)";
          let color = theme.primaryText;

          if (isCorrectSelected) {
            bg = "rgba(34,197,94,0.18)";
            border = "rgba(34,197,94,0.55)";
          }
          if (isWrongSelected) {
            bg = "rgba(239,68,68,0.16)";
            border = "rgba(239,68,68,0.55)";
          }

          const optionLabel = idx === 0 ? "A" : "B";
          const cleanOptionText = cleanOptionTextForLabel(optText, optionLabel);

          return (
            <button
              key={`${optionLabel}-${idx}`}
              type="button"
              onClick={() =>
                onAnswer({
                  sceneId,
                  selectedIndex: idx,
                  challenge,
                })
              }
              className="relative text-left neu-btn rounded-2xl py-3 pr-10 pl-[68px] hover:opacity-90 transition-opacity w-full"
              style={{
                backgroundColor: bg,
                border: `2px solid ${border}`,
                color,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
              }}
            >
              <div
                className="absolute left-3 top-1/2 -translate-y-1/2 flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full text-base font-black shadow-sm border-2"
                style={{
                  backgroundColor: "white",
                  borderColor: "rgba(0,0,0,0.1)",
                  color: theme.primaryText,
                }}
                aria-hidden="true"
              >
                {optionLabel}
              </div>

              <div className="font-semibold text-sm sm:text-base leading-snug flex-1 line-clamp-2">
                {cleanOptionText}
              </div>

              {showSadFace ? (
                <div
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xl"
                  aria-label="Incorrect"
                >
                  😢
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      {isWrong && correctAnswerText ? (
        <div
          className="mt-3 text-xs sm:text-sm"
          style={{ color: theme.secondaryText }}
        >
          Correct answer: <span className="font-bold">{correctAnswerText}</span>
        </div>
      ) : null}
    </div>
  );
}
