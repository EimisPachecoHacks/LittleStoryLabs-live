import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  DRAFT_STORAGE_KEY,
  safeTrim,
  buildLessonTitle,
  buildBaseLessonDescription,
  buildFullLessonDescription,
  buildBuddyDetails,
  buildHeroDetails,
  buildDraftConsistency,
} from "@/utils/dreamStoryHelpers";

// 🧪 TESTING MODE: Placeholder image for story scenes
const PLACEHOLDER_SCENE_IMAGE =
  "https://ucarecdn.com/e52dec1f-0071-406f-a487-e789ec055091/-/format/auto/";

export function useDreamStoryCreation({
  selectedBuddy,
  includeKidFace,
  kidReady,
  kidProfile,
  kidName,
  kidPhotoUrl,
  includeNarration,
  voiceMode,
  selectedVoiceProfileId,
  selectedTags,
  vibe,
  lessonFocus,
  dreamDetail,
  selectedVibe,
  selectedLesson,
}) {
  const [uiError, setUiError] = useState(null);

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      setUiError(null);

      // Buddy is optional in this mode.
      // We can create the story if either:
      // - a Buddy is selected, or
      // - the kid profile exists (we'll use it as the main character)
      const hasBuddy = !!selectedBuddy?.id;
      const hasKid = !!kidProfile?.id && !!kidReady;
      const hasAnyCharacterSource = hasBuddy || hasKid;

      if (!hasAnyCharacterSource) {
        throw new Error(
          "Please pick a Buddy, or add your kid's name and photo in Settings → Kid Profile.",
        );
      }

      if (includeKidFace && !kidReady) {
        throw new Error(
          "Please add your kid's name and photo in Settings → Kid Profile first.",
        );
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

      // Decide which character drives the story generation.
      // If kid face is enabled OR no buddy exists, use the kid profile as the main character.
      const useKidAsMain = includeKidFace || !hasBuddy;

      // Production: analyze kid photo only when kid-face is explicitly enabled.
      let kidPhotoAnalysis = null;
      let kidConsistencyFromPhoto = "";
      let kidDescriptionFromPhoto = "";

      if (includeKidFace) {
        const photoUrl = safeTrim(kidPhotoUrl || kidProfile?.image_url);
        const name = safeTrim(kidName || kidProfile?.name) || "Kid";

        if (!photoUrl) {
          throw new Error(
            "Kid photo is missing. Please add it in Settings → Kid Profile.",
          );
        }

        try {
          const res = await fetch("/api/agents/VisioMaker", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: photoUrl, characterName: name }),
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
          kidPhotoAnalysis = null;
          kidConsistencyFromPhoto = "";
          kidDescriptionFromPhoto = "";
        }
      }

      const buddyDetails = hasBuddy ? buildBuddyDetails(selectedBuddy) : "";
      const heroDetails = includeKidFace
        ? buildHeroDetails(kidDescriptionFromPhoto, kidConsistencyFromPhoto)
        : "";

      // For lesson text, treat the kid as hero if kid-face is on OR there is no buddy.
      const effectiveKidHero = includeKidFace || !hasBuddy;

      const baseLessonDescription = buildBaseLessonDescription({
        selectedTags,
        dreamDetail,
        includeKidFace: effectiveKidHero,
        kidName,
        selectedVibe,
        selectedLesson,
      });

      const fullLessonDescription = buildFullLessonDescription({
        baseLessonDescription,
        includeKidFace: includeKidFace, // only attach heroDetails/sidekick rules when kid-face is explicitly on
        heroDetails,
        buddyDetails,
      });

      const lessonTitle = buildLessonTitle(effectiveKidHero, selectedTags);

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

      const mainCharacterId = useKidAsMain
        ? Number(kidProfile.id)
        : Number(selectedBuddy.id);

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

      const draftConsistency = buildDraftConsistency({
        includeKidFace: includeKidFace, // only override from photo analysis when explicitly enabled
        kidConsistencyFromPhoto,
        draftStoryConsistency: draft?.story?.character_consistency_prompt,
        selectedBuddy,
      });

      const draftWithOptions = {
        ...draft,
        voiceOptions,
        meta: {
          ...(draft?.meta || {}),
          mode: "dream_inspired",
          vibe,
          lessonFocus,
          tags: selectedTags,
          usesKidFace: includeKidFace,
          buddyId: hasBuddy ? selectedBuddy?.id || null : null,
          buddyName: hasBuddy ? selectedBuddy?.name || null : null,
          kidProfileId: useKidAsMain ? kidProfile?.id || null : null,
        },
        story: {
          ...draft.story,
          character_consistency_prompt:
            draftConsistency || draft?.story?.character_consistency_prompt,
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
              mode: "dream_inspired",
              vibe,
              lessonFocus,
              tags: selectedTags,
              usesKidFace: includeKidFace,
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

  return {
    createStoryMutation,
    uiError,
    setUiError,
  };
}
