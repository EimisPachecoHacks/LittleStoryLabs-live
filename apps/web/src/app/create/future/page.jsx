"use client";

import { useMemo } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useFutureStoryData } from "@/hooks/useFutureStoryData";
import { useFutureStoryForm } from "@/hooks/useFutureStoryForm";
import { useFutureStoryCreation } from "@/hooks/useFutureStoryCreation";
import { useLovedVoices } from "@/hooks/useLovedVoices";
import {
  roleOptions,
  superpowerOptions,
  settingOptions,
} from "@/utils/futureStoryOptions";
import {
  generateLessonTitle,
  generateLessonDescription,
} from "@/utils/futureStoryHelpers";
import { PageBackground } from "@/components/FuturePage/PageBackground";
import { NavigationBar } from "@/components/FuturePage/NavigationBar";
import { PageHeader } from "@/components/FuturePage/PageHeader";
import { ErrorDisplay } from "@/components/FuturePage/ErrorDisplay";
import { KidProfileSection } from "@/components/FuturePage/KidProfileSection";
import { BuddySelector } from "@/components/FuturePage/BuddySelector";
import { FutureSetupForm } from "@/components/FuturePage/FutureSetupForm";
import { VoiceOptionsPanel } from "@/components/FuturePage/VoiceOptionsPanel";
import { CreateStoryButton } from "@/components/FuturePage/CreateStoryButton";

export default function MyFutureSelfCreatePage() {
  const { theme } = useTheme();

  const {
    charactersQuery,
    kidProfile,
    buddies,
    kidName,
    kidPhotoUrl,
    kidReady,
  } = useFutureStoryData();

  const {
    selectedBuddyId,
    role,
    superpower,
    setting,
    loveThing,
    includeNarration,
    voiceMode,
    selectedVoiceProfileId,
    setRole,
    setSuperpower,
    setSetting,
    setLoveThing,
    setIncludeNarration,
    setVoiceMode,
    setSelectedVoiceProfileId,
    onPickBuddy,
  } = useFutureStoryForm();

  const { lovedVoicesQuery, lovedVoices } = useLovedVoices(
    includeNarration && voiceMode === "loved",
  );

  const selectedBuddy = useMemo(() => {
    if (!selectedBuddyId) return null;
    return (
      buddies.find((b) => Number(b.id) === Number(selectedBuddyId)) || null
    );
  }, [buddies, selectedBuddyId]);

  const selectedRole = roleOptions.find((r) => r.id === role) || roleOptions[0];
  const selectedPower =
    superpowerOptions.find((p) => p.id === superpower) || superpowerOptions[0];
  const selectedSetting =
    settingOptions.find((s) => s.id === setting) || settingOptions[0];

  const lessonTitle = useMemo(() => {
    return generateLessonTitle(kidName, selectedRole);
  }, [kidName, selectedRole]);

  const lessonDescriptionBase = useMemo(() => {
    return generateLessonDescription({
      kidName,
      loveThing,
      selectedPower,
      selectedRole,
      selectedSetting,
    });
  }, [kidName, loveThing, selectedPower, selectedRole, selectedSetting]);

  const { uiError, isGenerating, handleCreateStory } = useFutureStoryCreation({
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
  });

  // Buddy is optional for this mode.
  const createDisabled = !kidReady || isGenerating;

  const disabledHint = useMemo(() => {
    if (!kidReady) {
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
          to enable this.
        </span>
      );
    }
    return null;
  }, [kidReady, theme.accent]);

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

        <KidProfileSection
          theme={theme}
          charactersQuery={charactersQuery}
          kidReady={kidReady}
          kidName={kidName}
          kidPhotoUrl={kidPhotoUrl}
        />

        <BuddySelector
          theme={theme}
          charactersQuery={charactersQuery}
          buddies={buddies}
          selectedBuddyId={selectedBuddyId}
          onPickBuddy={(id) => onPickBuddy(id || null)}
        />

        <FutureSetupForm
          theme={theme}
          kidName={kidName}
          loveThing={loveThing}
          setLoveThing={setLoveThing}
          role={role}
          setRole={setRole}
          roleOptions={roleOptions}
          superpower={superpower}
          setSuperpower={setSuperpower}
          superpowerOptions={superpowerOptions}
          setting={setting}
          setSetting={setSetting}
          settingOptions={settingOptions}
        />

        <VoiceOptionsPanel
          theme={theme}
          includeNarration={includeNarration}
          setIncludeNarration={setIncludeNarration}
          voiceMode={voiceMode}
          setVoiceMode={setVoiceMode}
          setSelectedVoiceProfileId={setSelectedVoiceProfileId}
          selectedVoiceProfileId={selectedVoiceProfileId}
          lovedVoicesQuery={lovedVoicesQuery}
          lovedVoices={lovedVoices}
        />

        <CreateStoryButton
          theme={theme}
          createDisabled={createDisabled}
          disabledHint={disabledHint}
          isGenerating={isGenerating}
          includeNarration={includeNarration}
          handleCreateStory={handleCreateStory}
        />
      </div>
    </div>
  );
}
