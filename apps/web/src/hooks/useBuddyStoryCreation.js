import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";

// 🧪 TESTING MODE: Placeholder image for story scenes
const PLACEHOLDER_SCENE_IMAGE =
  "https://ucarecdn.com/e52dec1f-0071-406f-a487-e789ec055091/-/format/auto/";

function safeTrim(v) {
  return String(v || "").trim();
}

export function useBuddyStoryCreation({
  kidProfile,
  kidReady,
  kidName,
  kidPhotoUrl,
  selectedBuddy,
  includeKidFace,
  lessonTitle,
  lessonDescription,
  includeNarration,
  voiceMode,
  selectedVoiceProfileId,
  vibe,
  buddyRole,
}) {
  const [uiError, setUiError] = useState(null);

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      setUiError(null);

      if (!selectedBuddy?.id) {
        throw new Error("Pick a Story Buddy first.");
      }

      if (
        includeNarration &&
        voiceMode === "loved" &&
        !selectedVoiceProfileId
      ) {
        throw new Error(
          "Pick a loved one voice (or switch back to default voices).",
        );
      }

      const useKidAsHero = !!includeKidFace;
      const kidNameSafe = safeTrim(kidName) || "Kid";
      const kidPhotoUrlSafe = safeTrim(kidPhotoUrl);

      if (useKidAsHero && !kidReady) {
        throw new Error(
          "To include your kid in the pictures, add a kid name + photo in Settings → Kid Profile.",
        );
      }

      // Production: analyze kid photo only when kid-face is enabled.
      let kidPhotoAnalysis = null;
      let kidConsistencyFromPhoto = "";
      let kidDescriptionFromPhoto = "";

      if (useKidAsHero) {
        if (!kidPhotoUrlSafe) {
          throw new Error(
            "Kid photo is missing. Please add it in Settings → Kid Profile.",
          );
        }

        try {
          const res = await fetch("/api/agents/VisioMaker", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageUrl: kidPhotoUrlSafe,
              characterName: kidNameSafe,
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
          kidConsistencyFromPhoto = safeTrim(
            kidPhotoAnalysis?.consistencyPrompt,
          );
          kidDescriptionFromPhoto = safeTrim(kidPhotoAnalysis?.description);
        } catch (e) {
          console.error(e);
          // Continue without analysis
          kidPhotoAnalysis = null;
          kidConsistencyFromPhoto = "";
          kidDescriptionFromPhoto = "";
        }
      }

      const buddyDesc = safeTrim(selectedBuddy?.description);
      const buddyConsistency = safeTrim(selectedBuddy?.consistency_prompt);

      const buddyDetails = [
        buddyDesc ? `Buddy description: ${buddyDesc}` : "",
        buddyConsistency
          ? `Buddy visual consistency (follow in every illustration): ${buddyConsistency}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const heroDetails = useKidAsHero
        ? [
            kidDescriptionFromPhoto
              ? `Hero appearance: ${kidDescriptionFromPhoto}`
              : "",
            kidConsistencyFromPhoto
              ? `Hero visual consistency (follow in every illustration): ${kidConsistencyFromPhoto}`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const fullLessonDescription = [
        lessonDescription,
        heroDetails ? `\n\n${heroDetails}` : "",
        "\n\nIMPORTANT: The Buddy is a story friend. Include the Buddy in EVERY scene illustration and keep the Buddy looking identical across all pages.",
        buddyDetails ? `\n${buddyDetails}` : "",
      ]
        .filter(Boolean)
        .join("");

      // 2) Create a temporary custom lesson (existing API) to steer the story.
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

      // 3) Generate story using kid profile (if selected) or buddy as the main.
      const mainCharacterId = useKidAsHero
        ? Number(kidProfile?.id)
        : Number(selectedBuddy?.id);

      const storyRes = await fetch("/api/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: mainCharacterId,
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

      // 4) Override consistency prompt in draft so picture generation stays consistent.
      const draftConsistencyParts = [];

      if (useKidAsHero) {
        draftConsistencyParts.push(
          kidConsistencyFromPhoto ||
            safeTrim(draft?.story?.character_consistency_prompt),
        );
      } else {
        // Buddy as main character.
        draftConsistencyParts.push(
          buddyConsistency ||
            safeTrim(draft?.story?.character_consistency_prompt) ||
            buddyDesc,
        );
      }

      // Always include the Buddy consistency as well.
      const buddyConsistencyLine = buddyConsistency || buddyDesc;
      if (buddyConsistencyLine) {
        draftConsistencyParts.push(
          `Story Buddy (must stay consistent in every picture): ${buddyConsistencyLine}`,
        );
      }

      const draftWithOptions = {
        ...draft,
        voiceOptions,
        meta: {
          ...(draft?.meta || {}),
          mode: "story_buddy",
          vibe,
          buddyRole,
          buddyId: selectedBuddy?.id || null,
          buddyName: selectedBuddy?.name || null,
          kidProfileId: useKidAsHero ? kidProfile?.id || null : null,
          includeKidFace: !!useKidAsHero,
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

      // Lightweight analytics (don't fail the flow if it fails)
      try {
        await fetch("/api/interaction-events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "create_mode_start",
            emotion: null,
            meta: {
              mode: "story_buddy",
              vibe,
              buddyRole,
              buddyId: selectedBuddy?.id || null,
              includeKidFace: !!useKidAsHero,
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

  return {
    createStory: createStoryMutation.mutate,
    isGenerating: createStoryMutation.isPending,
    uiError,
    setUiError,
  };
}
