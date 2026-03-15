export function StoryPageContent({
  pageKey,
  pageTurnClass,
  pageTurnShadowClass,
  pageTurnShimmerClass,
  showHeartLesson,
  scene,
  theme,
  currentScene,
  sceneChallenge,
  sceneAnswerState,
  isGeneratingImage,
  autoImageState,
  imageError,
  onGenerateImage,
  onChallengeAnswer,
  heartLesson,
  emotionChoices,
  storyEmotion,
  storyLearned,
  reflectionStatus,
  onEmotionSelect,
  onLearnedChange,
  onSubmitReflection,
  onSaveStory,
  saveStoryStatus,
  SceneContent,
  HeartLessonContent,
  pageTurnDirection,
  turnFrom,
}) {
  const isTurning = !!pageTurnDirection && !!turnFrom;

  const flipClass =
    pageTurnDirection === "next"
      ? "page-turn-flip page-turn-flip-next"
      : pageTurnDirection === "prev"
        ? "page-turn-flip page-turn-flip-prev"
        : "page-turn-flip";

  const turnFromIsHeart = !!turnFrom?.showHeartLesson;
  const turnFromScene = !turnFromIsHeart ? turnFrom?.scene || null : null;
  const turnFromHeartLesson = turnFromIsHeart
    ? turnFrom?.heartLesson || null
    : null;
  const turnFromChallenge = !turnFromIsHeart
    ? turnFrom?.sceneChallenge || null
    : null;
  const turnFromAnswerState = !turnFromIsHeart
    ? turnFrom?.sceneAnswerState || null
    : null;

  const underPage = !showHeartLesson ? (
    <SceneContent
      scene={scene}
      theme={theme}
      sceneNumber={currentScene + 1}
      challenge={sceneChallenge}
      answerState={sceneAnswerState}
      isGeneratingImage={isGeneratingImage}
      autoImageState={autoImageState}
      imageError={imageError}
      onGenerateImage={onGenerateImage}
      onChallengeAnswer={onChallengeAnswer}
    />
  ) : (
    <HeartLessonContent
      heartLesson={heartLesson}
      theme={theme}
      emotionChoices={emotionChoices}
      storyEmotion={storyEmotion}
      storyLearned={storyLearned}
      reflectionStatus={reflectionStatus}
      onEmotionSelect={onEmotionSelect}
      onLearnedChange={onLearnedChange}
      onSubmitReflection={onSubmitReflection}
      onSaveStory={onSaveStory}
      saveStoryStatus={saveStoryStatus}
    />
  );

  const flipFront = !turnFromIsHeart ? (
    <SceneContent
      scene={turnFromScene}
      theme={theme}
      sceneNumber={
        turnFrom?.sceneIndex != null ? turnFrom.sceneIndex + 1 : null
      }
      challenge={turnFromChallenge}
      answerState={turnFromAnswerState}
      isGeneratingImage={false}
      autoImageState={null}
      imageError={null}
      onGenerateImage={() => {}}
      onChallengeAnswer={() => {}}
    />
  ) : (
    <HeartLessonContent
      heartLesson={turnFromHeartLesson}
      theme={theme}
      emotionChoices={emotionChoices}
      storyEmotion={storyEmotion}
      storyLearned={storyLearned}
      reflectionStatus={reflectionStatus}
      onEmotionSelect={() => {}}
      onLearnedChange={() => {}}
      onSubmitReflection={() => {}}
      onSaveStory={() => {}}
      saveStoryStatus={saveStoryStatus}
    />
  );

  return (
    <div className="h-full flex items-start">
      <div
        className="neu-flat overflow-hidden bg-white/90 relative w-full max-h-full"
        style={{
          borderRadius: "28px",
          boxShadow:
            "6px 6px 12px var(--neu-shadow-dark), -6px -6px 12px var(--neu-shadow-light)",
        }}
      >
        <div className="page-turn-stage">
          {/* Under page (the content revealed under the flipped page) */}
          <div className="page-turn-under">
            <div className="page-turn-page">
              <div className="page-turn-paper-texture" />
              {underPage}
            </div>
          </div>

          {/* Flipping page (the previous page being turned) */}
          {isTurning ? (
            <div className={flipClass}>
              <div className="page-turn-face page-turn-front-face">
                <div key={pageKey} className="page-turn-page">
                  <div className="page-turn-paper-texture" />
                  <div className={pageTurnShadowClass} />
                  <div className={pageTurnShimmerClass} />
                  {flipFront}
                </div>
              </div>

              <div className="page-turn-face page-turn-back-face">
                <div className="page-turn-page">
                  <div className="page-turn-back-paper" />
                  <div className="page-turn-paper-texture" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
