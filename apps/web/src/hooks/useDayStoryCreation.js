import { useCallback, useState } from "react";
import { useMutation } from "@tanstack/react-query";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";

function safeTrim(val) {
  return String(val || "").trim();
}

export function useDayStoryCreation({
  feeling,
  kidProfile,
  selectedBuddy,
  includeNarration,
  voiceMode,
  selectedVoiceProfileId,
}) {
  const [uiError, setUiError] = useState(null);

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      setUiError(null);

      if (!feeling) {
        throw new Error("Please pick a feeling first from the previous page.");
      }

      const kidName = safeTrim(kidProfile?.name);
      const kidPhotoUrl = safeTrim(kidProfile?.image_url);
      const kidReady = !!kidProfile?.id && !!kidName && !!kidPhotoUrl;

      const hasBuddy = !!selectedBuddy?.id;
      const hasAnyCharacterSource = hasBuddy || kidReady;

      if (!hasAnyCharacterSource) {
        throw new Error(
          "Please pick a Buddy, or add your kid's name and photo in Settings → Kid Profile.",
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

      // Decide which character drives the story generation
      const useKidAsMain = kidReady;

      // Production: analyze kid photo when kid profile exists
      let kidPhotoAnalysis = null;
      let kidConsistencyFromPhoto = "";
      let kidDescriptionFromPhoto = "";

      if (kidReady && kidPhotoUrl) {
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

      const heroDetails = kidReady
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

      // Build lesson based on the feeling
      const lessonTitle = `A Day That Felt ${feeling}`;
      const baseLessonDescription = [
        `Create an 8-scene story about a day that felt ${feeling.toLowerCase()}.`,
        kidReady && kidName
          ? `The main character is a child named ${kidName}.`
          : "The story should be told in a kid-friendly way.",
        `The story should explore why the day felt ${feeling.toLowerCase()} and what happened.`,
        "Include moments of reflection and discovery.",
        "Keep the tone warm, supportive, and age-appropriate.",
        "End with a positive takeaway about processing feelings.",
      ]
        .filter(Boolean)
        .join("\n");

      const fullLessonDescription = [
        baseLessonDescription,
        kidReady && heroDetails ? `\n\n${heroDetails}` : "",
        hasBuddy && buddyDetails
          ? `\n\nIMPORTANT: Include the sidekick Buddy in EVERY scene illustration, and keep the Buddy looking identical across all pages.\n${buddyDetails}`
          : "",
      ]
        .filter(Boolean)
        .join("");

      // Create custom lesson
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

      // Generate story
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

      // Voice options for the preview
      const voiceOptions = {
        includeNarration: !!includeNarration,
        voiceMode: voiceMode === "loved" ? "loved" : "default",
        selectedVoiceProfileId:
          includeNarration && voiceMode === "loved" && selectedVoiceProfileId
            ? Number(selectedVoiceProfileId)
            : null,
      };

      const draftConsistency = kidReady
        ? [
            kidConsistencyFromPhoto ||
              safeTrim(draft?.story?.character_consistency_prompt),
            hasBuddy && safeTrim(selectedBuddy?.consistency_prompt)
              ? `Sidekick Buddy (must also stay consistent in every picture): ${safeTrim(selectedBuddy.consistency_prompt)}`
              : hasBuddy && safeTrim(selectedBuddy?.description)
                ? `Sidekick Buddy (must also stay consistent in every picture): ${safeTrim(selectedBuddy.description)}`
                : "",
          ]
            .filter(Boolean)
            .join("\n\n")
        : null;

      const draftWithOptions = {
        ...draft,
        voiceOptions,
        meta: {
          ...(draft?.meta || {}),
          mode: "how_did_today_go",
          feeling,
          usesKidFace: kidReady,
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

      // Log analytics
      try {
        await fetch("/api/interaction-events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "create_mode_start",
            emotion: feeling.toLowerCase(),
            meta: {
              mode: "how_did_today_go",
              feeling,
              usesKidFace: kidReady,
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
    setUiError,
  };
}
