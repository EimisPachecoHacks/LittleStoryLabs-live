"use client";

import { useCallback, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useDreamCharacters } from "@/hooks/useDreamCharacters";
import { useDreamVoiceOptions } from "@/hooks/useDreamVoiceOptions";
import { useDreamStoryCreation } from "@/hooks/useDreamStoryCreation";
import {
  dreamTags,
  vibeOptions,
  lessonOptions,
} from "@/utils/dreamStoryOptions";
import { PageBackground } from "@/components/DreamPage/PageBackground";
import { NavigationBar } from "@/components/DreamPage/NavigationBar";
import { PageHeader } from "@/components/DreamPage/PageHeader";
import { ErrorDisplay } from "@/components/DreamPage/ErrorDisplay";
import { KidFaceSection } from "@/components/DreamPage/KidFaceSection";
import { BuddySelector } from "@/components/DreamPage/BuddySelector";
import { DreamBuilderForm } from "@/components/DreamPage/DreamBuilderForm";
import { VoiceOptionsPanel } from "@/components/DreamPage/VoiceOptionsPanel";
import { CreateStoryButton } from "@/components/DreamPage/CreateStoryButton";

export default function DreamInspiredCreatePage() {
  const { theme } = useTheme();

  const [selectedBuddyId, setSelectedBuddyId] = useState(null);
  const [includeKidFace, setIncludeKidFace] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [vibe, setVibe] = useState("cozy");
  const [lessonFocus, setLessonFocus] = useState("confidence");
  const [dreamDetail, setDreamDetail] = useState("");

  const {
    charactersQuery,
    buddies,
    kidProfile,
    kidName,
    kidPhotoUrl,
    kidReady,
  } = useDreamCharacters();

  const {
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    lovedVoicesQuery,
  } = useDreamVoiceOptions();

  const selectedBuddy = useMemo(() => {
    if (!selectedBuddyId) return null;
    return (
      buddies.find((b) => Number(b.id) === Number(selectedBuddyId)) || null
    );
  }, [buddies, selectedBuddyId]);

  const selectedVibe = vibeOptions.find((v) => v.id === vibe) || vibeOptions[0];
  const selectedLesson =
    lessonOptions.find((l) => l.id === lessonFocus) || lessonOptions[0];

  const selectedTagsText =
    selectedTags.length > 0 ? selectedTags.join(", ") : "None yet";

  const { createStoryMutation, uiError, setUiError } = useDreamStoryCreation({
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
  });

  const toggleTag = useCallback(
    (tag) => {
      setSelectedTags((prev) => {
        const exists = prev.includes(tag);
        if (exists) {
          return prev.filter((t) => t !== tag);
        }
        if (prev.length >= 5) {
          return prev;
        }
        return [...prev, tag];
      });
      setUiError(null);
    },
    [setUiError],
  );

  const onPickBuddy = useCallback(
    (id) => {
      setSelectedBuddyId(id || null);
      setUiError(null);
    },
    [setUiError],
  );

  const lovedVoices = lovedVoicesQuery.data || [];
  const isGenerating = createStoryMutation.isPending;

  const kidGateError = includeKidFace && !kidReady;
  const hasAnyCharacterSource = !!selectedBuddy || !!kidReady;
  const createDisabled = isGenerating || kidGateError || !hasAnyCharacterSource;

  const disabledHint = useMemo(() => {
    if (kidGateError) {
      return (
        <span>
          Add your kid's name + photo in{" "}
          <a
            href="/settings/kid-profile"
            className="underline font-semibold"
            style={{ color: theme.accent }}
          >
            Kid Profile
          </a>{" "}
          to use kid face.
        </span>
      );
    }

    if (!hasAnyCharacterSource) {
      return (
        <span>
          To start this story, either add a kid photo in{" "}
          <a
            href="/settings/kid-profile"
            className="underline font-semibold"
            style={{ color: theme.accent }}
          >
            Kid Profile
          </a>{" "}
          or create at least one Buddy first.
        </span>
      );
    }

    return null;
  }, [hasAnyCharacterSource, kidGateError, theme.accent]);

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <PageBackground theme={theme} />

      <div className="max-w-5xl mx-auto relative z-10 p-4 py-8">
        <NavigationBar theme={theme} />
        <PageHeader theme={theme} />
        <ErrorDisplay error={uiError} />

        <KidFaceSection
          theme={theme}
          includeKidFace={includeKidFace}
          setIncludeKidFace={setIncludeKidFace}
          setUiError={setUiError}
          charactersQuery={charactersQuery}
          kidReady={kidReady}
          kidPhotoUrl={kidPhotoUrl}
          kidName={kidName}
        />

        <BuddySelector
          theme={theme}
          includeKidFace={includeKidFace}
          charactersQuery={charactersQuery}
          buddies={buddies}
          selectedBuddyId={selectedBuddyId}
          onPickBuddy={onPickBuddy}
        />

        <DreamBuilderForm
          theme={theme}
          dreamTags={dreamTags}
          selectedTags={selectedTags}
          toggleTag={toggleTag}
          selectedTagsText={selectedTagsText}
          vibeOptions={vibeOptions}
          vibe={vibe}
          setVibe={setVibe}
          lessonOptions={lessonOptions}
          lessonFocus={lessonFocus}
          setLessonFocus={setLessonFocus}
          dreamDetail={dreamDetail}
          setDreamDetail={setDreamDetail}
        />

        <VoiceOptionsPanel
          theme={theme}
          includeNarration={includeNarration}
          setIncludeNarration={setIncludeNarration}
          voiceMode={voiceMode}
          setVoiceMode={setVoiceMode}
          setSelectedVoiceProfileId={setSelectedVoiceProfileId}
          lovedVoicesQuery={lovedVoicesQuery}
          lovedVoices={lovedVoices}
          selectedVoiceProfileId={selectedVoiceProfileId}
        />

        <CreateStoryButton
          theme={theme}
          createDisabled={createDisabled}
          isGenerating={isGenerating}
          includeNarration={includeNarration}
          disabledHint={disabledHint}
          onCreateStory={() => createStoryMutation.mutate()}
        />
      </div>
    </div>
  );
}
