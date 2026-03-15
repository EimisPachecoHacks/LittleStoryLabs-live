"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useDraftStoryPlayer } from "@/hooks/useDraftStoryPlayer";
import { useSceneChallenge } from "@/hooks/useSceneChallenge";
import { useStoryReflection } from "@/hooks/useStoryReflection";
import { useImageGeneration } from "@/hooks/useImageGeneration";
import { useDraftStory } from "@/hooks/useDraftStory";
import { usePageTurn } from "@/hooks/usePageTurn";
import { useNarrationPrep } from "@/hooks/useNarrationPrep";
import { useSceneNarration } from "@/hooks/useSceneNarration";
import { useSaveStory } from "@/hooks/useSaveStory";
import { ConfettiAnimation } from "@/components/StoryPlayer/ConfettiAnimation";
import { SceneContent } from "@/components/StoryPlayer/SceneContent";
import { HeartLessonContent } from "@/components/StoryPlayer/HeartLessonContent";
import { NavigationControls } from "@/components/StoryPlayer/NavigationControls";
import { StoryHeader } from "@/components/StoryPlayer/StoryHeader";
import { StoryInfo } from "@/components/StoryPlayer/StoryInfo";
import { ProgressSteps } from "@/components/ProgressSteps";
import { PageTurnStyles } from "@/components/StoryPreview/PageTurnStyles";
import { LoadingScreen } from "@/components/StoryPreview/LoadingScreen";
import { ErrorScreen } from "@/components/StoryPreview/ErrorScreen";
import { PictureGenerationScreen } from "@/components/StoryPreview/PictureGenerationScreen";
import { NarrationGenerationScreen } from "@/components/StoryPreview/NarrationGenerationScreen";
import { PageBackground } from "@/components/StoryPreview/PageBackground";
import { StoryPageContent } from "@/components/StoryPreview/StoryPageContent";

export default function StoryPreviewPage() {
  const { theme } = useTheme();
  const { draft, draftLoadError, updateDraft, clearDraft, imagesPopulated } =
    useDraftStory();

  const { saveStoryStatus, handleSaveStory } = useSaveStory();

  const {
    pageTurnDirection,
    pageTurnToken,
    pageTurnClass,
    pageTurnShadowClass,
    pageTurnShimmerClass,
    triggerPageTurn,
  } = usePageTurn();

  const isTurning = !!pageTurnDirection;

  const [turnFrom, setTurnFrom] = useState(null);

  // Clear turn snapshot when animation is done
  useEffect(() => {
    if (!pageTurnDirection && turnFrom) {
      setTurnFrom(null);
    }
  }, [pageTurnDirection, turnFrom]);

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
    handleNext,
    handlePrevious,
    logEvent,
  } = useDraftStoryPlayer(draft);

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

  const voiceOptions = useMemo(() => draft?.voiceOptions || {}, [draft]);
  const includeNarration = !!voiceOptions?.includeNarration;
  const voiceMode = voiceOptions?.voiceMode === "loved" ? "loved" : "default";
  const selectedVoiceProfileId =
    voiceMode === "loved" && voiceOptions?.selectedVoiceProfileId
      ? Number(voiceOptions.selectedVoiceProfileId)
      : null;

  const totalPictures = Array.isArray(scenes) ? scenes.length : 0;
  const donePictures = Array.isArray(scenes)
    ? scenes.filter((s) => !!s?.image_url).length
    : 0;
  // IMPORTANT: Only consider pictures ready when images have been populated
  const allPicturesReady =
    imagesPopulated && totalPictures > 0 && donePictures === totalPictures;

  // Phase 1: Generate scripts for all scenes
  const {
    scriptData,
    scriptsReady,
    isGeneratingScript,
    scriptError,
    retryScript,
  } = useNarrationPrep(
    story,
    scenes,
    includeNarration,
    allPicturesReady,
    voiceMode,
    selectedVoiceProfileId,
    setScenes,
    draft,
    updateDraft,
  );

  // Phase 2: Generate audio on-demand for current scene
  const { isGeneratingAudio, audioError, retryAudio } = useSceneNarration(
    currentScene,
    scriptData,
    includeNarration,
    scenes,
    setScenes,
  );

  useEffect(() => {
    resetReflection();
  }, [draft?.id, resetReflection]);

  useEffect(() => {
    if (!confettiSceneId) {
      return;
    }
    const t = setTimeout(() => {
      setConfettiSceneId(null);
    }, 12000);
    return () => clearTimeout(t);
  }, [confettiSceneId, setConfettiSceneId]);

  const coverImageUrl = useMemo(() => {
    const firstScene = Array.isArray(scenes) ? scenes[0] : null;
    return firstScene?.image_url || null;
  }, [scenes]);

  const mergedError = draftLoadError || error;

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

  const handlePreviousWithTurn = useCallback(() => {
    if (isTurning) {
      return;
    }

    const fromSnapshot = {
      showHeartLesson,
      sceneIndex: !showHeartLesson ? currentScene : null,
      scene: !showHeartLesson ? scene : null,
      heartLesson: showHeartLesson ? heartLesson : null,
      sceneChallenge: !showHeartLesson
        ? parseChallenge(scene?.challenge)
        : null,
      sceneAnswerState:
        !showHeartLesson && scene?.id
          ? challengeAnswers?.[scene.id] || null
          : null,
    };

    setTurnFrom(fromSnapshot);
    triggerPageTurn("prev");
    handlePrevious();
  }, [
    isTurning,
    challengeAnswers,
    currentScene,
    handlePrevious,
    heartLesson,
    parseChallenge,
    scene,
    showHeartLesson,
    triggerPageTurn,
  ]);

  const handleNextWithTurn = useCallback(() => {
    if (isTurning) {
      return;
    }

    const fromSnapshot = {
      showHeartLesson,
      sceneIndex: !showHeartLesson ? currentScene : null,
      scene: !showHeartLesson ? scene : null,
      heartLesson: showHeartLesson ? heartLesson : null,
      sceneChallenge: !showHeartLesson
        ? parseChallenge(scene?.challenge)
        : null,
      sceneAnswerState:
        !showHeartLesson && scene?.id
          ? challengeAnswers?.[scene.id] || null
          : null,
    };

    setTurnFrom(fromSnapshot);
    triggerPageTurn("next");
    handleNext();
  }, [
    isTurning,
    challengeAnswers,
    currentScene,
    handleNext,
    heartLesson,
    parseChallenge,
    scene,
    showHeartLesson,
    triggerPageTurn,
  ]);

  const handleSceneSelectWithTurn = useCallback(
    (index) => {
      if (isTurning) {
        return;
      }

      const direction = index > currentScene ? "next" : "prev";

      const fromSnapshot = {
        showHeartLesson,
        sceneIndex: !showHeartLesson ? currentScene : null,
        scene: !showHeartLesson ? scene : null,
        heartLesson: showHeartLesson ? heartLesson : null,
        sceneChallenge: !showHeartLesson
          ? parseChallenge(scene?.challenge)
          : null,
        sceneAnswerState:
          !showHeartLesson && scene?.id
            ? challengeAnswers?.[scene.id] || null
            : null,
      };

      setTurnFrom(fromSnapshot);
      triggerPageTurn(direction);
      setCurrentScene(index);
      setShowHeartLesson(false);
    },
    [
      isTurning,
      challengeAnswers,
      currentScene,
      heartLesson,
      parseChallenge,
      scene,
      setCurrentScene,
      setShowHeartLesson,
      showHeartLesson,
      triggerPageTurn,
    ],
  );

  const handleHeartLessonSelectWithTurn = useCallback(() => {
    if (isTurning) {
      return;
    }

    const fromSnapshot = {
      showHeartLesson,
      sceneIndex: !showHeartLesson ? currentScene : null,
      scene: !showHeartLesson ? scene : null,
      heartLesson: showHeartLesson ? heartLesson : null,
      sceneChallenge: !showHeartLesson
        ? parseChallenge(scene?.challenge)
        : null,
      sceneAnswerState:
        !showHeartLesson && scene?.id
          ? challengeAnswers?.[scene.id] || null
          : null,
    };

    setTurnFrom(fromSnapshot);
    triggerPageTurn("next");
    setShowHeartLesson(true);
  }, [
    isTurning,
    challengeAnswers,
    currentScene,
    heartLesson,
    parseChallenge,
    scene,
    setShowHeartLesson,
    showHeartLesson,
    triggerPageTurn,
  ]);

  const continueWithoutNarration = () => {
    updateDraft((d) => ({
      ...(d || {}),
      voiceOptions: {
        ...(d?.voiceOptions || {}),
        includeNarration: false,
        voiceMode: "default",
        selectedVoiceProfileId: null,
      },
    }));
  };

  const onSaveStory = () => {
    handleSaveStory({
      draft,
      includeNarration,
      voiceMode,
      selectedVoiceProfileId,
      coverImageUrl,
      scenes,
      heartLesson,
      storyEmotion,
      storyLearned,
      clearDraft,
    });
  };

  // Show loading while images are being populated
  if (story && !imagesPopulated) {
    return (
      <>
        <LoadingScreen theme={theme} />
        <PageTurnStyles />
      </>
    );
  }

  if (story && totalPictures > 0 && !allPicturesReady) {
    return (
      <>
        <PictureGenerationScreen
          theme={theme}
          donePictures={donePictures}
          totalPictures={totalPictures}
          autoImageState={autoImageState}
          isInterleaved={!!story?.interleavedMode}
        />
        <PageTurnStyles />
      </>
    );
  }

  // Show script generation screen if narration is enabled and scripts aren't ready yet
  if (story && totalPictures > 0 && includeNarration && !scriptsReady) {
    return (
      <>
        <NarrationGenerationScreen
          theme={theme}
          doneNarrations={0}
          totalPictures={totalPictures}
          narrationPrep={{ running: isGeneratingScript, error: scriptError }}
          onRetry={retryScript}
          onContinueWithoutNarration={continueWithoutNarration}
          message="Preparing narration scripts..."
        />
        <PageTurnStyles />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <LoadingScreen theme={theme} />
        <PageTurnStyles />
      </>
    );
  }

  if (mergedError || !story) {
    const message = mergedError || "Draft story not found";

    return (
      <>
        <ErrorScreen theme={theme} message={message} />
        <PageTurnStyles />
      </>
    );
  }

  const pageKeySuffix = showHeartLesson ? "heart" : "scene";
  const pageKey = `${pageTurnToken}-${currentScene}-${pageKeySuffix}`;

  return (
    <>
      <div
        className="h-[100dvh] overflow-x-hidden px-3 sm:px-4 py-4 sm:py-6 relative"
        style={{ backgroundColor: "var(--bg-color)" }}
      >
        <PageBackground theme={theme} />

        <div className="max-w-3xl mx-auto relative z-10 h-full flex flex-col">
          <div className="flex-none">
            <div className="mb-4 sm:mb-6">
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

          {/* Story Display */}
          <div className="flex-1 min-h-0 pb-6 sm:pb-8">
            {/* Keep the preview reader layout the same as the saved-story reader (no special height caps) */}
            <div className="relative h-full">
              <ConfettiAnimation
                sceneId={sceneIdForChallenge}
                confettiSceneId={confettiSceneId}
              />

              <StoryPageContent
                pageKey={pageKey}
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
                onSaveStory={onSaveStory}
                saveStoryStatus={saveStoryStatus}
                SceneContent={SceneContent}
                HeartLessonContent={HeartLessonContent}
                pageTurnDirection={pageTurnDirection}
                turnFrom={turnFrom}
              />
            </div>
          </div>

          <div className="flex-none">
            <div className="pt-1 sm:pt-2">
              <NavigationControls
                currentScene={currentScene}
                showHeartLesson={showHeartLesson}
                scenes={scenes}
                theme={theme}
                onPrevious={handlePreviousWithTurn}
                onNext={handleNextWithTurn}
                onSceneSelect={handleSceneSelectWithTurn}
                onHeartLessonSelect={handleHeartLessonSelectWithTurn}
                isTurning={isTurning}
              />
            </div>

            <StoryInfo story={story} theme={theme} />
          </div>
        </div>
      </div>
      <PageTurnStyles />
    </>
  );
}
