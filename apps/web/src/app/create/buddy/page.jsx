"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useBuddyStoryData } from "@/hooks/useBuddyStoryData";
import { useBuddyStoryForm } from "@/hooks/useBuddyStoryForm";
import { useBuddyStoryCreation } from "@/hooks/useBuddyStoryCreation";
import { useLovedVoices } from "@/hooks/useLovedVoices";

import { PageBackground } from "@/components/StarPage/PageBackground";
import { NavigationBar } from "@/components/StarPage/NavigationBar";
import { ErrorDisplay } from "@/components/StarPage/ErrorDisplay";
import { VoiceOptionsPanel } from "@/components/StarPage/VoiceOptionsPanel";
import { CreateStoryButton } from "@/components/StarPage/CreateStoryButton";

import { PageHeader } from "@/components/BuddyStoryPage/PageHeader";
import { BuddySelector } from "@/components/BuddyStoryPage/BuddySelector";
import { KidFaceSection } from "@/components/BuddyStoryPage/KidFaceSection";
import { StoryFriendForm } from "@/components/BuddyStoryPage/StoryFriendForm";

export default function StoryBuddyCreatePage() {
  const { theme } = useTheme();

  const {
    charactersQuery,
    kidProfile,
    buddies,
    kidName,
    kidPhotoUrl,
    kidReady,
  } = useBuddyStoryData();

  const [selectedBuddyId, setSelectedBuddyId] = useState(null);

  const selectedBuddy = useMemo(() => {
    if (!selectedBuddyId) return null;
    const found = buddies.find((b) => Number(b.id) === Number(selectedBuddyId));
    return found || null;
  }, [buddies, selectedBuddyId]);

  const {
    storyIdea,
    setStoryIdea,
    setting,
    setSetting,
    vibe,
    setVibe,
    buddyRole,
    setBuddyRole,
    includeKidFace,
    setIncludeKidFace,
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    lessonTitle,
    lessonDescription,
    loadOptions,
    saveOptions,
    markKidFaceTouched,
  } = useBuddyStoryForm({ kidName, kidReady, selectedBuddy });

  // Default optional kid-face toggle ON if Kid Profile is ready.
  useEffect(() => {
    if (kidReady) {
      markKidFaceTouched(false);
    }
  }, [kidReady, markKidFaceTouched]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    saveOptions();
  }, [saveOptions]);

  const { lovedVoicesQuery, lovedVoices } = useLovedVoices(
    includeNarration && voiceMode === "loved",
  );

  const { createStory, isGenerating, uiError, setUiError } =
    useBuddyStoryCreation({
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
    });

  const createDisabled = !selectedBuddy?.id || isGenerating;

  const disabledHint = useMemo(() => {
    if (!selectedBuddy?.id) {
      return "Pick a Story Buddy to invite into the story.";
    }
    return null;
  }, [selectedBuddy?.id]);

  const buddyName = selectedBuddy?.name || "your Buddy";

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

        <BuddySelector
          theme={theme}
          charactersQuery={charactersQuery}
          buddies={buddies}
          selectedBuddyId={selectedBuddyId}
          onPickBuddy={(id) => {
            setSelectedBuddyId(id || null);
            setUiError(null);
          }}
        />

        <KidFaceSection
          theme={theme}
          includeKidFace={includeKidFace}
          setIncludeKidFace={(next) => {
            markKidFaceTouched(true);
            setIncludeKidFace(next);
            setUiError(null);
          }}
          charactersQuery={charactersQuery}
          kidReady={kidReady}
          kidPhotoUrl={kidPhotoUrl}
          kidName={kidName}
        />

        <StoryFriendForm
          theme={theme}
          buddyName={buddyName}
          storyIdea={storyIdea}
          setStoryIdea={(v) => {
            setStoryIdea(v);
            setUiError(null);
          }}
          setting={setting}
          setSetting={(v) => {
            setSetting(v);
            setUiError(null);
          }}
          vibe={vibe}
          setVibe={(v) => {
            setVibe(v);
            setUiError(null);
          }}
          buddyRole={buddyRole}
          setBuddyRole={(v) => {
            setBuddyRole(v);
            setUiError(null);
          }}
        />

        <VoiceOptionsPanel
          theme={theme}
          includeNarration={includeNarration}
          setIncludeNarration={setIncludeNarration}
          voiceMode={voiceMode}
          setVoiceMode={setVoiceMode}
          selectedVoiceProfileId={selectedVoiceProfileId}
          setSelectedVoiceProfileId={setSelectedVoiceProfileId}
          lovedVoices={lovedVoices}
          isLoadingVoices={lovedVoicesQuery.isLoading}
        />

        <CreateStoryButton
          theme={theme}
          includeNarration={includeNarration}
          isGenerating={isGenerating}
          onCreateStory={createStory}
          disabled={createDisabled}
          disabledHint={disabledHint}
        />
      </div>
    </div>
  );
}
