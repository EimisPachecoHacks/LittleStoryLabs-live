"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useStoryPlayer } from "@/hooks/useStoryPlayer";
import { useSceneChallenge } from "@/hooks/useSceneChallenge";
import { useStoryReflection } from "@/hooks/useStoryReflection";
import { useImageGeneration } from "@/hooks/useImageGeneration";
import { usePageTurn } from "@/hooks/usePageTurn";
import { ConfettiAnimation } from "@/components/StoryPlayer/ConfettiAnimation";
import { SceneContent } from "@/components/StoryPlayer/SceneContent";
import { HeartLessonContent } from "@/components/StoryPlayer/HeartLessonContent";
import { NavigationControls } from "@/components/StoryPlayer/NavigationControls";
import { StoryHeader } from "@/components/StoryPlayer/StoryHeader";
import { StoryInfo } from "@/components/StoryPlayer/StoryInfo";
import { ProgressSteps } from "@/components/ProgressSteps";
import { PageTurnStyles } from "@/components/StoryPreview/PageTurnStyles";
import { StoryPageContent } from "@/components/StoryPreview/StoryPageContent";

export default function StoryPlayerPage(props) {
  const { theme } = useTheme();
  const storyId = props.params.id;

  // Page turn effect
  const {
    pageTurnDirection,
    pageTurnToken,
    pageTurnClass,
    pageTurnShadowClass,
    pageTurnShimmerClass,
    triggerPageTurn,
  } = usePageTurn();

  const [turnFrom, setTurnFrom] = useState(null);

  // Ensure NO scrollbars while reading a story.
  // Some browsers show a scrollbar due to body default margin / overflow.
  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const prevOverflow = document.body.style.overflow;
    const prevMargin = document.body.style.margin;

    document.body.style.overflow = "hidden";
    document.body.style.margin = "0";

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.margin = prevMargin;
    };
  }, []);

  const {
    story,
    scenes,
    heartLesson,
    currentScene,
    showHeartLesson,
    loading,
    error,
    setCurrentScene,
    setShowHeartLesson,
    setScenes,
    handleNext: originalHandleNext,
    handlePrevious: originalHandlePrevious,
    logEvent,
  } = useStoryPlayer(storyId);

  const {
    challengeAnswers,
    confettiSceneId,
    setConfettiSceneId,
    parseChallenge,
    handleChallengeAnswer,
  } = useSceneChallenge(logEvent);

  const {
    storyEmotion,
    setStoryEmotion,
    storyLearned,
    setStoryLearned,
    reflectionStatus,
    setReflectionStatus,
    emotionChoices,
    submitStoryReflection,
    resetReflection,
  } = useStoryReflection(logEvent);

  const {
    isGeneratingImage,
    imageError,
    autoImageState,
    handleGenerateSceneImage,
  } = useImageGeneration(story, scenes, setScenes);

  // Capture snapshot before page turn
  const captureTurnFrom = useCallback(() => {
    const scene = scenes[currentScene];
    const rawChallenge = !showHeartLesson ? scene?.challenge : null;
    const sceneChallenge = !showHeartLesson
      ? parseChallenge(rawChallenge)
      : null;
    const sceneIdForChallenge = !showHeartLesson ? scene?.id : null;
    const sceneAnswerState = sceneIdForChallenge
      ? challengeAnswers?.[sceneIdForChallenge] || null
      : null;

    return {
      showHeartLesson,
      scene: showHeartLesson ? null : scene,
      heartLesson: showHeartLesson ? heartLesson : null,
      sceneIndex: currentScene,
      sceneChallenge,
      sceneAnswerState,
    };
  }, [
    scenes,
    currentScene,
    showHeartLesson,
    heartLesson,
    challengeAnswers,
    parseChallenge,
  ]);

  // Wrapped navigation with page-turn animation
  const handleNext = useCallback(() => {
    const snapshot = captureTurnFrom();
    setTurnFrom(snapshot);
    triggerPageTurn("next");
    originalHandleNext();
  }, [captureTurnFrom, triggerPageTurn, originalHandleNext]);

  const handlePrevious = useCallback(() => {
    const snapshot = captureTurnFrom();
    setTurnFrom(snapshot);
    triggerPageTurn("prev");
    originalHandlePrevious();
  }, [captureTurnFrom, triggerPageTurn, originalHandlePrevious]);

  useEffect(() => {
    resetReflection();
  }, [storyId]);

  useEffect(() => {
    if (!confettiSceneId) {
      return;
    }
    const t = setTimeout(() => {
      setConfettiSceneId(null);
    }, 12000);
    return () => clearTimeout(t);
  }, [confettiSceneId, setConfettiSceneId]);

  const scene = scenes[currentScene];

  const rawChallenge = !showHeartLesson ? scene?.challenge : null;
  const sceneChallenge = !showHeartLesson ? parseChallenge(rawChallenge) : null;

  const sceneIdForChallenge = !showHeartLesson ? scene?.id : null;
  const sceneAnswerState = sceneIdForChallenge
    ? challengeAnswers?.[sceneIdForChallenge] || null
    : null;

  const handleEmotionSelect = (key, label) => {
    setStoryEmotion(key);
    setReflectionStatus((prev) => ({
      ...prev,
      error: null,
    }));
    logEvent({
      eventType: "emotion_selected",
      sceneId: null,
      emotion: key,
      meta: { label, scope: "story_end" },
    });
  };

  const handleLearnedChange = (value) => {
    setStoryLearned(value);
    setReflectionStatus((prev) => ({
      ...prev,
      error: null,
    }));
  };

  const handleSceneSelect = (index) => {
    const snapshot = captureTurnFrom();
    setTurnFrom(snapshot);
    const direction = index > currentScene ? "next" : "prev";
    triggerPageTurn(direction);
    setCurrentScene(index);
    setShowHeartLesson(false);
  };

  const handleHeartLessonSelect = () => {
    const snapshot = captureTurnFrom();
    setTurnFrom(snapshot);
    triggerPageTurn("next");
    setShowHeartLesson(true);
  };

  // ---- Block reading until ALL pictures are generated ----
  const totalPictures = Array.isArray(scenes) ? scenes.length : 0;
  const donePictures = Array.isArray(scenes)
    ? scenes.filter((s) => !!s?.image_url).length
    : 0;
  const allPicturesReady = totalPictures > 0 && donePictures === totalPictures;

  if (totalPictures > 0 && !allPicturesReady) {
    const progressLine = `Creating your storybook pictures… ${donePictures}/${totalPictures}`;

    return (
      <div
        className="min-h-screen flex items-center justify-center relative overflow-hidden px-4"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.6,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

        <div className="neu-flat rounded-3xl p-8 shadow-xl text-center max-w-md bg-white/90 relative z-10">
          <Loader
            className="w-12 h-12 animate-spin mx-auto mb-4"
            style={{ color: theme.accent }}
          />
          <div
            className="text-2xl font-extrabold mb-2"
            style={{ color: theme.primaryText }}
          >
            Making your storybook…
          </div>
          <div
            className="text-base font-semibold"
            style={{ color: theme.secondaryText }}
          >
            {progressLine}
          </div>
          {autoImageState?.lastError ? (
            <div className="text-xs text-red-600 mt-4">
              {autoImageState.lastError}
            </div>
          ) : null}
          <div className="text-xs mt-3" style={{ color: theme.secondaryText }}>
            Please wait — we'll start the story when all pictures are ready.
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center relative overflow-hidden"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.6,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

        <Loader
          className="w-12 h-12 animate-spin relative z-10"
          style={{ color: theme.accent }}
        />
      </div>
    );
  }

  if (error || !story) {
    const message = error || "Story not found";

    return (
      <div
        className="min-h-screen flex items-center justify-center relative overflow-hidden"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `url('${theme.bg}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.6,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

        <div className="neu-flat rounded-3xl p-8 shadow-xl text-center max-w-md bg-white/80 relative z-10">
          <p className="text-red-600 mb-4">{message}</p>
          <a
            href="/create"
            className="inline-block px-6 py-3 rounded-xl font-semibold hover:opacity-80 transition-all neu-btn"
            style={{ backgroundColor: theme.accent, color: "white" }}
          >
            Create a Story
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-[100dvh] overflow-hidden px-3 sm:px-4 py-3 sm:py-5 relative"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <PageTurnStyles />

      {/* Watercolor Background */}
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      {/* Soft Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      {/* Decorative Illustration (Changes with Theme) */}
      <div className="absolute top-10 right-6 sm:right-10 w-24 sm:w-32 md:w-48 opacity-80 pointer-events-none z-0 mix-blend-multiply">
        <img
          key={theme.decoration}
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-3xl mx-auto relative z-10 h-full flex flex-col">
        <div className="flex-none">
          <div className="mb-1 sm:mb-2">
            <ProgressSteps currentStep={2} />
          </div>

          <StoryHeader
            currentScene={currentScene}
            showHeartLesson={showHeartLesson}
            scenes={scenes}
            theme={theme}
            autoImageState={autoImageState}
          />
        </div>

        {/* Story Display with page-turn effect */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <ConfettiAnimation
            sceneId={sceneIdForChallenge}
            confettiSceneId={confettiSceneId}
          />

          <StoryPageContent
            pageKey={pageTurnToken}
            pageTurnClass={pageTurnClass}
            pageTurnShadowClass={pageTurnShadowClass}
            pageTurnShimmerClass={pageTurnShimmerClass}
            showHeartLesson={showHeartLesson}
            scene={scene}
            theme={theme}
            currentScene={currentScene}
            sceneChallenge={sceneChallenge}
            sceneAnswerState={sceneAnswerState}
            isGeneratingImage={isGeneratingImage}
            autoImageState={autoImageState}
            imageError={imageError}
            onGenerateImage={() => handleGenerateSceneImage(currentScene)}
            onChallengeAnswer={handleChallengeAnswer}
            heartLesson={heartLesson}
            emotionChoices={emotionChoices}
            storyEmotion={storyEmotion}
            storyLearned={storyLearned}
            reflectionStatus={reflectionStatus}
            onEmotionSelect={handleEmotionSelect}
            onLearnedChange={handleLearnedChange}
            onSubmitReflection={submitStoryReflection}
            SceneContent={SceneContent}
            HeartLessonContent={HeartLessonContent}
            pageTurnDirection={pageTurnDirection}
            turnFrom={turnFrom}
          />
        </div>

        <div className="flex-none">
          <div className="pt-1">
            <NavigationControls
              currentScene={currentScene}
              showHeartLesson={showHeartLesson}
              scenes={scenes}
              theme={theme}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSceneSelect={handleSceneSelect}
              onHeartLessonSelect={handleHeartLessonSelect}
            />
          </div>

          <StoryInfo story={story} theme={theme} />
        </div>
      </div>
    </div>
  );
}
