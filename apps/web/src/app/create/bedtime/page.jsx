"use client";

import { useCallback, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useBedtimeCharacters } from "@/hooks/useBedtimeCharacters";
import { useBedtimeVoiceOptions } from "@/hooks/useBedtimeVoiceOptions";
import { useBedtimeStoryCreation } from "@/hooks/useBedtimeStoryCreation";
import { themeOptions, focusOptions } from "@/utils/bedtimeStoryOptions";
import {
  buildLessonTitle,
  buildBaseLessonDescription,
} from "@/utils/bedtimeStoryHelpers";
import { PageHeader } from "@/components/BedtimePage/PageHeader";
import { NavigationBar } from "@/components/BedtimePage/NavigationBar";
import { PageBackground } from "@/components/BedtimePage/PageBackground";
import { ErrorDisplay } from "@/components/BedtimePage/ErrorDisplay";
import { KidFaceSection } from "@/components/BedtimePage/KidFaceSection";
import { BuddySelector } from "@/components/BedtimePage/BuddySelector";
import { BedtimeRecipeForm } from "@/components/BedtimePage/BedtimeRecipeForm";
import { VoiceOptionsPanel } from "@/components/BedtimePage/VoiceOptionsPanel";
import { PhotoOptionsPanel } from "@/components/BedtimePage/PhotoOptionsPanel";
import { CreateStoryButton } from "@/components/BedtimePage/CreateStoryButton";

export default function BedtimeMagicTaleCreatePage() {
  const { theme } = useTheme();

  const [selectedBuddyId, setSelectedBuddyId] = useState(null);
  const [includeKidFace, setIncludeKidFace] = useState(false);
  const [themePick, setThemePick] = useState("starlight");
  const [extraSleepy, setExtraSleepy] = useState(true);
  const [bedtimeFocus, setBedtimeFocus] = useState("gratitude");
  const [note, setNote] = useState("");
  const [includeToyPhoto, setIncludeToyPhoto] = useState(false);
  const [includePetPhoto, setIncludePetPhoto] = useState(false);
  const [uiError, setUiError] = useState(null);

  const {
    charactersQuery,
    buddies,
    kidProfile,
    kidName,
    kidPhotoUrl,
    kidReady,
    toyPhotoUrl,
    petPhotoUrl,
  } = useBedtimeCharacters();

  const {
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    lovedVoicesQuery,
    lovedVoices,
  } = useBedtimeVoiceOptions();

  const selectedBuddy = useMemo(() => {
    if (!selectedBuddyId) return null;
    return (
      buddies.find((b) => Number(b.id) === Number(selectedBuddyId)) || null
    );
  }, [buddies, selectedBuddyId]);

  const selectedTheme =
    themeOptions.find((t) => t.id === themePick) || themeOptions[0];
  const selectedFocus =
    focusOptions.find((f) => f.id === bedtimeFocus) || focusOptions[0];

  const isKidHeroInPrompt = includeKidFace || (!selectedBuddy && kidReady);

  const lessonTitle = useMemo(() => {
    return buildLessonTitle(isKidHeroInPrompt, selectedTheme);
  }, [isKidHeroInPrompt, selectedTheme]);

  const baseLessonDescription = useMemo(() => {
    return buildBaseLessonDescription({
      includeKidFace: isKidHeroInPrompt,
      kidName,
      selectedTheme,
      selectedFocus,
      extraSleepy,
      note,
    });
  }, [
    isKidHeroInPrompt,
    kidName,
    selectedTheme,
    selectedFocus,
    extraSleepy,
    note,
  ]);

  const onPickBuddy = useCallback((id) => {
    setSelectedBuddyId(id || null);
    setUiError(null);
  }, []);

  const createStoryMutation = useBedtimeStoryCreation({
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
    toyPhotoUrl: includeToyPhoto ? toyPhotoUrl : null,
    petPhotoUrl: includePetPhoto ? petPhotoUrl : null,
  });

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

        <BedtimeRecipeForm
          theme={theme}
          extraSleepy={extraSleepy}
          setExtraSleepy={setExtraSleepy}
          themePick={themePick}
          setThemePick={setThemePick}
          bedtimeFocus={bedtimeFocus}
          setBedtimeFocus={setBedtimeFocus}
          note={note}
          setNote={setNote}
        />

        <PhotoOptionsPanel
          theme={theme}
          toyPhotoUrl={toyPhotoUrl}
          petPhotoUrl={petPhotoUrl}
          includeToyPhoto={includeToyPhoto}
          setIncludeToyPhoto={setIncludeToyPhoto}
          includePetPhoto={includePetPhoto}
          setIncludePetPhoto={setIncludePetPhoto}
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
          disabledHint={disabledHint}
          isGenerating={isGenerating}
          includeNarration={includeNarration}
          onCreateStory={() => createStoryMutation.mutate()}
        />
      </div>
    </div>
  );
}
