import { useState, useEffect, useRef, useCallback } from "react";

export function useStoryPlayer(storyId) {
  const [story, setStory] = useState(null);
  const [scenes, setScenes] = useState([]);
  const [heartLesson, setHeartLesson] = useState(null);
  const [currentScene, setCurrentScene] = useState(0);
  const [showHeartLesson, setShowHeartLesson] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const sessionStartRef = useRef(Date.now());
  const viewStartRef = useRef(Date.now());
  const prevViewRef = useRef({ currentScene: 0, showHeartLesson: false });

  const scenesRef = useRef([]);
  const currentSceneRef = useRef(0);
  const showHeartLessonRef = useRef(false);

  useEffect(() => {
    scenesRef.current = Array.isArray(scenes) ? scenes : [];
  }, [scenes]);

  useEffect(() => {
    currentSceneRef.current = currentScene;
  }, [currentScene]);

  useEffect(() => {
    showHeartLessonRef.current = showHeartLesson;
  }, [showHeartLesson]);

  const logEvent = async ({
    eventType,
    sceneId,
    emotion,
    durationMs,
    meta,
  }) => {
    try {
      const res = await fetch("/api/interaction-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          storyId: Number(storyId),
          sceneId: sceneId ?? null,
          emotion: emotion ?? null,
          durationMs: durationMs ?? null,
          meta: meta ?? {},
        }),
      });
      if (!res.ok) {
        return;
      }
    } catch {
      // ignore
    }
  };

  const fetchStory = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/stories/${storyId}`);

      if (!response.ok) {
        let friendlyMessage = "Failed to load story";
        try {
          const errData = await response.json();
          if (errData?.error) {
            friendlyMessage = errData.error;
          }
        } catch {
          // If parsing fails, use the default message
        }
        throw new Error(friendlyMessage);
      }

      const data = await response.json();
      setStory(data.story);
      setScenes(data.scenes);
      setHeartLesson(data.heartLesson);
    } catch (err) {
      console.error("Error fetching story:", err);
      setError(err?.message || "Failed to load story");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sessionStartRef.current = Date.now();
    viewStartRef.current = Date.now();
    prevViewRef.current = { currentScene: 0, showHeartLesson: false };

    logEvent({ eventType: "story_open", meta: { source: "story_player" } });

    return () => {
      const sessionDuration = Date.now() - sessionStartRef.current;

      const latestScenes = scenesRef.current;
      const latestSceneIndex = currentSceneRef.current;
      const endedOnHeartLesson = !!showHeartLessonRef.current;
      const lastScene = !endedOnHeartLesson
        ? latestScenes?.[latestSceneIndex] || null
        : null;

      logEvent({
        eventType: "story_close",
        durationMs: sessionDuration,
        sceneId: lastScene?.id ?? null,
        meta: {
          source: "story_player",
          endedOnHeartLesson,
          lastSceneIndex: endedOnHeartLesson ? null : latestSceneIndex,
          lastSceneTitle: lastScene?.title ?? null,
        },
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId]);

  useEffect(() => {
    fetchStory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId]);

  useEffect(() => {
    if (loading) return;

    const prev = prevViewRef.current;
    const now = Date.now();
    const duration = now - viewStartRef.current;

    if (prev) {
      const prevSceneId = !prev.showHeartLesson
        ? scenes?.[prev.currentScene]?.id
        : null;
      const prevType = prev.showHeartLesson
        ? "heart_lesson_view"
        : "scene_time";
      logEvent({
        eventType: prevType,
        sceneId: prevSceneId,
        durationMs: duration,
      });
    }

    viewStartRef.current = now;
    prevViewRef.current = { currentScene, showHeartLesson };

    const sceneId = !showHeartLesson ? scenes?.[currentScene]?.id : null;

    if (showHeartLesson) {
      logEvent({ eventType: "heart_lesson_view" });
      logEvent({ eventType: "story_complete" });
    } else {
      logEvent({ eventType: "scene_view", sceneId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentScene, showHeartLesson, loading]);

  const handleNext = useCallback(() => {
    const latestScenes = scenesRef.current;
    const latestIndex = currentSceneRef.current;

    if (latestIndex < latestScenes.length - 1) {
      setCurrentScene((prev) => {
        const maxIndex = latestScenes.length - 1;
        return Math.min(prev + 1, maxIndex);
      });
      return;
    }

    setShowHeartLesson(true);
  }, []);

  const handlePrevious = useCallback(() => {
    const onHeart = !!showHeartLessonRef.current;

    if (onHeart) {
      setShowHeartLesson(false);
      return;
    }

    setCurrentScene((prev) => Math.max(prev - 1, 0));
  }, []);

  return {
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
  };
}
