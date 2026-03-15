import { useMutation } from "@tanstack/react-query";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";

// 🧪 TESTING MODE: Placeholder image for story scenes
const PLACEHOLDER_SCENE_IMAGE =
  "https://ucarecdn.com/e52dec1f-0071-406f-a487-e789ec055091/-/format/auto/";

function safeTrim(v) {
  return String(v || "").trim();
}

export function useBedtimeStoryCreation({
  selectedBuddy,
  includeKidFace,
  kidProfile,
  kidReady,
  kidPhotoUrl,
  kidName,
  includeNarration,
  voiceMode,
  selectedVoiceProfileId,
  lessonTitle,
  baseLessonDescription,
  themePick,
  extraSleepy,
  bedtimeFocus,
  setUiError,
  toyPhotoUrl,
  petPhotoUrl,
}) {
  const createStoryMutation = useMutation({
    mutationFn: async () => {
      setUiError(null);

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

      // Production: only analyze kid photo when kid-face is explicitly enabled.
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
          // Don't block story creation if analysis fails; we can still proceed.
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

      const heroDetails = includeKidFace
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

      // Build optional extra details section (toy/pet photos)
      const extraDetailsLines = [];
      if (toyPhotoUrl) {
        extraDetailsLines.push(
          `Optional visual reference - Favorite toy picture: ${toyPhotoUrl}`,
        );
      }
      if (petPhotoUrl) {
        extraDetailsLines.push(
          `Optional visual reference - Pet picture: ${petPhotoUrl}`,
        );
      }
      const extraDetails =
        extraDetailsLines.length > 0
          ? `\n\nOptional picture references (use only if they fit naturally):\n${extraDetailsLines.join("\n")}`
          : "";

      // Only attach the strict sidekick-in-every-illustration rules when kid-face is explicitly enabled.
      const fullLessonDescription = [
        baseLessonDescription,
        includeKidFace && heroDetails ? `\n\n${heroDetails}` : "",
        includeKidFace && hasBuddy && buddyDetails
          ? `\n\nIMPORTANT: Include the sidekick Buddy in EVERY scene illustration, and keep the Buddy looking identical across all pages.\n${buddyDetails}`
          : "",
        extraDetails,
      ]
        .filter(Boolean)
        .join("");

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

      // Voice options for the preview
      const voiceOptions = {
        includeNarration: !!includeNarration,
        voiceMode: voiceMode === "loved" ? "loved" : "default",
        selectedVoiceProfileId:
          includeNarration && voiceMode === "loved" && selectedVoiceProfileId
            ? Number(selectedVoiceProfileId)
            : null,
      };

      const draftConsistency = includeKidFace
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
          mode: "bedtime_magic_tale",
          theme: themePick,
          extraSleepy,
          focus: bedtimeFocus,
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
              mode: "bedtime_magic_tale",
              theme: themePick,
              extraSleepy,
              focus: bedtimeFocus,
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

  return createStoryMutation;
}
