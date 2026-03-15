import { useState, useMemo, useCallback } from "react";

export function useStoryReflection(logEvent) {
  const [storyEmotion, setStoryEmotion] = useState(null);
  const [storyLearned, setStoryLearned] = useState("");
  const [reflectionStatus, setReflectionStatus] = useState({
    submitting: false,
    submitted: false,
    error: null,
  });

  const emotionChoices = useMemo(
    () => [
      { key: "happy", label: "Happy", emoji: "😊" },
      { key: "calm", label: "Calm", emoji: "😌" },
      { key: "excited", label: "Excited", emoji: "🤩" },
      { key: "proud", label: "Proud", emoji: "😄" },
      { key: "sad", label: "Sad", emoji: "😢" },
      { key: "scared", label: "Scared", emoji: "😨" },
      { key: "worried", label: "Worried", emoji: "😟" },
      { key: "angry", label: "Angry", emoji: "😠" },
    ],
    [],
  );

  const submitStoryReflection = async () => {
    if (reflectionStatus.submitting || reflectionStatus.submitted) {
      return;
    }

    const learnedText = String(storyLearned || "").trim();
    const hasAnyAnswer = !!storyEmotion || !!learnedText;
    if (!hasAnyAnswer) {
      setReflectionStatus({
        submitting: false,
        submitted: false,
        error:
          "Pick how the story made you feel, or type what you learned (either one is fine).",
      });
      return;
    }

    setReflectionStatus({ submitting: true, submitted: false, error: null });

    try {
      await logEvent({
        eventType: "story_reflection_submit",
        sceneId: null,
        emotion: storyEmotion,
        meta: {
          learned: learnedText || null,
          source: "story_end",
        },
      });

      setReflectionStatus({ submitting: false, submitted: true, error: null });
    } catch (e) {
      console.error(e);
      setReflectionStatus({
        submitting: false,
        submitted: false,
        error: "Could not save that just now. Please try again.",
      });
    }
  };

  const resetReflection = useCallback(() => {
    setStoryEmotion(null);
    setStoryLearned("");
    setReflectionStatus({ submitting: false, submitted: false, error: null });
  }, []);

  return {
    storyEmotion,
    setStoryEmotion,
    storyLearned,
    setStoryLearned,
    reflectionStatus,
    setReflectionStatus,
    emotionChoices,
    submitStoryReflection,
    resetReflection,
  };
}
