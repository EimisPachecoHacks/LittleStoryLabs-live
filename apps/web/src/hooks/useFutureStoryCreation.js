import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";

// 🧪 TESTING MODE: Placeholder image for story scenes
const PLACEHOLDER_SCENE_IMAGE =
  "https://ucarecdn.com/e52dec1f-0071-406f-a487-e789ec055091/-/format/auto/";

function safeTrim(v) {
  return String(v || "").trim();
}

export function useFutureStoryCreation({
  kidProfile,
  selectedBuddy,
  role,
  superpower,
  setting,
  loveThing,
  lessonTitle,
  lessonDescriptionBase,
  includeNarration,
  voiceMode,
  selectedVoiceProfileId,
}) {
  const [uiError, setUiError] = useState(null);

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      setUiError(null);

      const kidName = safeTrim(kidProfile?.name);
      const kidPhotoUrl = safeTrim(kidProfile?.image_url);
      const kidReady = !!kidProfile?.id && !!kidName && !!kidPhotoUrl;

      if (!kidReady) {
        throw new Error(
          "Please add your kid's name and photo in Settings → Kid Profile first.",
        );
      }

      // Buddy is optional in this mode.

      if (
        includeNarration &&
        voiceMode === "loved" &&
        !selectedVoiceProfileId
      ) {
        throw new Error(
          "Pick a loved one voice (or switch back to default voices).",
        );
      }

      // Production: analyze kid photo to build stronger consistency prompts.
      let kidPhotoAnalysis = null;
      let kidConsistencyFromPhoto = "";
      let kidDescriptionFromPhoto = "";

      try {
        const res = await fetch("/api/agents/VisioMaker", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: kidPhotoUrl,
            characterName: kidName || "Kid",
          }),
        });

        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(
            `Kid photo analysis failed ([${res.status}] ${res.statusText}). ${txt}`,
          );
        }

        const json = await res.json();
        kidPhotoAnalysis = json?.analysis || null;
        kidConsistencyFromPhoto = safeTrim(kidPhotoAnalysis?.consistencyPrompt);
        kidDescriptionFromPhoto = safeTrim(kidPhotoAnalysis?.description);
      } catch (e) {
        console.error(e);
        // Continue without analysis
        kidPhotoAnalysis = null;
        kidConsistencyFromPhoto = "";
        kidDescriptionFromPhoto = "";
      }

      const hasBuddy = !!selectedBuddy?.id;

      const buddyDetails = hasBuddy
        ? [
            safeTrim(selectedBuddy?.description)
              ? `Buddy description: ${safeTrim(selectedBuddy.description)}`
              : "",
            safeTrim(selectedBuddy?.consistency_prompt)
              ? `Buddy visual consistency (follow in every illustration): ${safeTrim(selectedBuddy.consistency_prompt)}`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const heroDetails = [
        kidDescriptionFromPhoto
          ? `Hero appearance: ${kidDescriptionFromPhoto}`
          : "",
        kidConsistencyFromPhoto
          ? `Hero visual consistency (follow in every illustration): ${kidConsistencyFromPhoto}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const fullLessonDescription = [
        lessonDescriptionBase,
        heroDetails ? `\n\n${heroDetails}` : "",
        hasBuddy && buddyDetails
          ? `\n\nIMPORTANT: Include the sidekick Buddy in EVERY scene illustration, and keep the Buddy looking identical across all pages.\n${buddyDetails}`
          : "",
      ]
        .filter(Boolean)
        .join("");

      // 2) Create custom lesson (existing API)
      const lessonRes = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonTitle,
          description: fullLessonDescription,
        }),
      });

      if (!lessonRes.ok) {
        const txt = await lessonRes.text().catch(() => "");
        throw new Error(
          `Could not create the story setup (server returned ${lessonRes.status}). ${txt}`,
        );
      }

      const lessonJson = await lessonRes.json();
      const lessonId = lessonJson?.lesson?.id;
      if (!lessonId) {
        throw new Error("Lesson created, but no lesson id was returned.");
      }

      // 3) Generate story using the kid profile as the MAIN character.
      const storyRes = await fetch("/api/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: Number(kidProfile.id),
          lessonId,
        }),
      });

      if (!storyRes.ok) {
        const errText = await storyRes.text().catch(() => "");
        throw new Error(
          `We couldn't create your story right now (server returned ${storyRes.status}). ${errText}`,
        );
      }

      const storyJson = await storyRes.json();
      const draft = storyJson?.draft || null;

      if (!draft?.story?.title || !Array.isArray(draft?.scenes)) {
        throw new Error(
          "The story was created, but the server did not return a draft payload. Please try again.",
        );
      }

      // 🧪 TESTING MODE: Do NOT generate images now (or even use placeholders).
      // /story/preview will reuse existing scene images from older stories via /api/testing/reuse-scene-images.

      const voiceOptions = {
        includeNarration: !!includeNarration,
        voiceMode: voiceMode === "loved" ? "loved" : "default",
        selectedVoiceProfileId:
          includeNarration && voiceMode === "loved" && selectedVoiceProfileId
            ? Number(selectedVoiceProfileId)
            : null,
      };

      // 4) Override consistency prompt in draft so picture generation uses the kid photo analysis.
      const draftConsistencyParts = [
        kidConsistencyFromPhoto ||
          safeTrim(draft?.story?.character_consistency_prompt),
      ];
      if (hasBuddy) {
        const buddyConsistency = safeTrim(selectedBuddy?.consistency_prompt)
          ? safeTrim(selectedBuddy.consistency_prompt)
          : safeTrim(selectedBuddy?.description)
            ? safeTrim(selectedBuddy.description)
            : "";
        if (buddyConsistency) {
          draftConsistencyParts.push(
            `Sidekick Buddy (must also stay consistent in every picture): ${buddyConsistency}`,
          );
        }
      }

      const draftWithOptions = {
        ...draft,
        voiceOptions,
        meta: {
          ...(draft?.meta || {}),
          mode: "my_future_self",
          buddyId: hasBuddy ? selectedBuddy?.id || null : null,
          buddyName: hasBuddy ? selectedBuddy?.name || null : null,
          kidProfileId: kidProfile?.id || null,
          role,
          superpower,
          setting,
        },
        story: {
          ...draft.story,
          character_consistency_prompt: draftConsistencyParts
            .filter(Boolean)
            .join("\n\n"),
        },
      };

      try {
        sessionStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify(draftWithOptions),
        );
      } catch (e) {
        console.error(e);
        throw new Error(
          "Your browser could not store the draft story. Please try again (or disable private mode).",
        );
      }

      try {
        await fetch("/api/interaction-events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "create_mode_start",
            emotion: null,
            meta: {
              mode: "my_future_self",
              role,
              superpower,
              setting,
              usesKidFace: true,
              buddyId: hasBuddy ? selectedBuddy?.id || null : null,
            },
          }),
        });
      } catch {
        // ignore
      }

      return true;
    },
    onSuccess: () => {
      window.location.href = "/story/preview";
    },
    onError: (e) => {
      console.error(e);
      setUiError(e?.message || "Could not create story");
    },
  });

  const handleCreateStory = useCallback(() => {
    createStoryMutation.mutate();
  }, [createStoryMutation]);

  return {
    uiError,
    isGenerating: createStoryMutation.isPending,
    handleCreateStory,
  };
}
