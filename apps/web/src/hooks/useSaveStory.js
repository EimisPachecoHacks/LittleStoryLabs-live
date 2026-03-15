import { useState } from "react";
import { toast } from "sonner";

export function useSaveStory() {
  const [saveStoryStatus, setSaveStoryStatus] = useState({
    submitting: false,
    saved: false,
    error: null,
  });

  const handleSaveStory = async ({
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
  }) => {
    if (saveStoryStatus.submitting || saveStoryStatus.saved) {
      return;
    }

    if (!draft?.characterId || !draft?.lessonId || !draft?.title) {
      setSaveStoryStatus({
        submitting: false,
        saved: false,
        error:
          "This draft is missing required info. Please create a new story.",
      });
      toast.error(
        "This draft is missing required info. Please create a new story.",
      );
      return;
    }

    if (includeNarration && voiceMode === "loved" && !selectedVoiceProfileId) {
      setSaveStoryStatus({
        submitting: false,
        saved: false,
        error: "Pick a loved one voice (or switch back to default voices).",
      });
      toast.error("Pick a loved one voice (or switch back to default voices).");
      return;
    }

    setSaveStoryStatus({ submitting: true, saved: false, error: null });

    const toastId = toast.loading("Saving story...");

    try {
      const voiceProfileIdToSave =
        includeNarration && voiceMode === "loved" && selectedVoiceProfileId
          ? selectedVoiceProfileId
          : draft.voiceProfileId;

      // Cost control:
      // If narration/voices are OFF, do not save any audio fields.
      // (This also protects against cases where narration was turned on, generated,
      // then turned off before saving.)
      const scenesToSave = Array.isArray(scenes)
        ? includeNarration
          ? scenes
          : scenes.map((s) => {
              if (!s || typeof s !== "object") {
                return s;
              }
              const { audio_url, audio_segments, ...rest } = s;
              return rest;
            })
        : scenes;

      const response = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: draft.characterId,
          lessonId: draft.lessonId,
          voiceProfileId: voiceProfileIdToSave,
          title: draft.title,
          coverImageUrl,
          scenes: scenesToSave,
          heartLesson,
        }),
      });

      if (!response.ok) {
        let msg = `Could not save story (server returned ${response.status}).`;
        try {
          const jsonErr = await response.json();
          const detail = jsonErr?.detail ? ` (${jsonErr.detail})` : "";
          const serverMsg = jsonErr?.error ? ` ${jsonErr.error}` : "";
          msg = `${msg}${serverMsg}${detail}`.trim();
        } catch {
          try {
            const errText = await response.text();
            if (errText) {
              msg = `${msg} ${errText}`;
            }
          } catch {
            // ignore
          }
        }
        toast.error(msg, { id: toastId });
        throw new Error(msg);
      }

      const json = await response.json();
      const savedId = json?.story?.id;
      if (!savedId) {
        toast.error("Saved, but the server did not return a story id.", {
          id: toastId,
        });
        throw new Error("Saved, but the server did not return a story id.");
      }

      // Save end-of-story reflection WITH the story id (emotion + learned)
      const learnedText = String(storyLearned || "").trim();
      const emotionKey = storyEmotion || null;
      if (learnedText || emotionKey) {
        try {
          await fetch("/api/interaction-events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType: "story_reflection_submit",
              storyId: savedId,
              sceneId: null,
              emotion: emotionKey,
              durationMs: null,
              meta: {
                learned: learnedText || null,
                source: "story_end",
                storySavedFrom: "story_preview",
              },
            }),
          });
        } catch (e) {
          console.error("Failed to save story reflection", e);
        }
      }

      setSaveStoryStatus({ submitting: false, saved: true, error: null });
      toast.success("Story saved! Opening it…", { id: toastId });

      if (clearDraft) {
        clearDraft();
      }

      setTimeout(() => {
        window.location.href = `/story/${savedId}`;
      }, 900);
    } catch (e) {
      console.error(e);
      setSaveStoryStatus({
        submitting: false,
        saved: false,
        error: e?.message || "Could not save story",
      });
    }
  };

  return {
    saveStoryStatus,
    handleSaveStory,
  };
}
