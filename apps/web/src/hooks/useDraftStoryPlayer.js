import { useCallback, useEffect, useRef, useState } from "react";

// Draft story player: same UI behavior as useStoryPlayer, but no backend fetch.
// It logs events without storyId/sceneId (safeInt() will store null) so it won't crash.
export function useDraftStoryPlayer(draft) {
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
          storyId: null,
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

  useEffect(() => {
    setLoading(true);
    setError(null);

    if (!draft?.story || !Array.isArray(draft?.scenes)) {
      setStory(null);
      setScenes([]);
      setHeartLesson(null);
      setLoading(false);
      setError("No draft story found. Please create a new story.");
      return;
    }

    // Merge top-level draft flags into the story object so downstream hooks
    // (e.g. useImageGeneration) can access them via the story reference.
    setStory({
      ...draft.story,
      interleavedMode: !!draft.interleavedMode,
      artStyle: draft.artStyle || draft.story.artStyle || null,
    });
    setScenes(draft.scenes);
    setHeartLesson(draft.heartLesson || null);
    setCurrentScene(0);
    setShowHeartLesson(false);

    setLoading(false);
  }, [draft]);

  useEffect(() => {
    // Session tracking
    sessionStartRef.current = Date.now();
    viewStartRef.current = Date.now();
    prevViewRef.current = { currentScene: 0, showHeartLesson: false };

    logEvent({ eventType: "story_open", meta: { source: "story_preview" } });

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
          source: "story_preview",
          endedOnHeartLesson,
          lastSceneIndex: endedOnHeartLesson ? null : latestSceneIndex,
          lastSceneTitle: lastScene?.title ?? null,
        },
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id]);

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
