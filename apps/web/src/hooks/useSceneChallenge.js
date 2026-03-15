import { useState, useCallback } from "react";
import playApplause from "@/utils/playApplause";

export function useSceneChallenge(logEvent) {
  const [challengeAnswers, setChallengeAnswers] = useState({});
  const [confettiSceneId, setConfettiSceneId] = useState(null);

  const parseChallenge = useCallback((raw) => {
    if (!raw) return null;
    if (typeof raw === "object") return raw;
    if (typeof raw !== "string") return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, []);

  const handleChallengeAnswer = useCallback(
    async ({ sceneId, selectedIndex, challenge }) => {
      if (!sceneId || !challenge) {
        return;
      }

      const correctIndex = Number(challenge.correctIndex);
      const isCorrect = selectedIndex === correctIndex;

      setChallengeAnswers((prev) => {
        const prevState = prev?.[sceneId] || {};
        const nextState = {
          ...prevState,
          selectedIndex,
          status: isCorrect ? "correct" : "wrong",
          attempts: Number(prevState.attempts || 0) + 1,
        };
        return { ...(prev || {}), [sceneId]: nextState };
      });

      if (isCorrect) {
        setConfettiSceneId(sceneId);

        // 👏 Celebration sound (no asset needed)
        // This runs inside a user gesture (the answer click), so it should play reliably.
        playApplause({ volume: 0.22 });
      }

      await logEvent({
        eventType: "scene_challenge_answer",
        sceneId,
        meta: {
          question:
            typeof challenge.question === "string" ? challenge.question : null,
          selectedIndex,
          correctIndex,
          isCorrect,
        },
      });
    },
    [logEvent],
  );

  return {
    challengeAnswers,
    confettiSceneId,
    setConfettiSceneId,
    parseChallenge,
    handleChallengeAnswer,
  };
}
