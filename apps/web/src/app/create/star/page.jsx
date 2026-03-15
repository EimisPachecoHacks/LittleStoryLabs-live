"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, User } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useStarStoryForm } from "@/hooks/useStarStoryForm";
import { useStarStoryCreation } from "@/hooks/useStarStoryCreation";
import { PageBackground } from "@/components/StarPage/PageBackground";
import { NavigationBar } from "@/components/StarPage/NavigationBar";
import { PageHeader } from "@/components/StarPage/PageHeader";
import { ErrorDisplay } from "@/components/StarPage/ErrorDisplay";
import { BuddySelector } from "@/components/StarPage/BuddySelector";
import { StorySetupForm } from "@/components/StarPage/StorySetupForm";
import { VoiceOptionsPanel } from "@/components/StarPage/VoiceOptionsPanel";
import { PhotoOptionsPanel } from "@/components/StarPage/PhotoOptionsPanel";
import { CreateStoryButton } from "@/components/StarPage/CreateStoryButton";
import {
  getAiBuddiesFromCharacters,
  getKidProfileFromCharacters,
  getKidExtraPhotos,
} from "@/utils/characterFilters";

function safeTrim(v) {
  return String(v || "").trim();
}

export default function ImTheStarCreatePage() {
  const { theme } = useTheme();
  const [selectedCharacterId, setSelectedCharacterId] = useState(null);

  const charactersQuery = useQuery({
    queryKey: ["characters"],
    queryFn: async () => {
      const res = await fetch("/api/characters");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/characters, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      return Array.isArray(data?.characters) ? data.characters : [];
    },
  });

  const allCharacters = charactersQuery.data || [];

  const kidProfile = useMemo(() => {
    return getKidProfileFromCharacters(allCharacters);
  }, [allCharacters]);

  const buddies = useMemo(() => {
    return getAiBuddiesFromCharacters(allCharacters);
  }, [allCharacters]);

  const { toyPhotoUrl, petPhotoUrl } = useMemo(() => {
    return kidProfile
      ? getKidExtraPhotos(kidProfile)
      : { toyPhotoUrl: null, petPhotoUrl: null };
  }, [kidProfile]);

  const selectedBuddy = useMemo(() => {
    if (!selectedCharacterId) return null;
    return (
      buddies.find((c) => Number(c.id) === Number(selectedCharacterId)) || null
    );
  }, [buddies, selectedCharacterId]);

  const kidName = safeTrim(kidProfile?.name);
  const kidPhotoUrl = safeTrim(kidProfile?.image_url);
  const kidReady = !!kidProfile?.id && !!kidName && !!kidPhotoUrl;

  const {
    mood,
    setMood,
    adventure,
    setAdventure,
    lessonFocus,
    setLessonFocus,
    momentDetail,
    setMomentDetail,
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
    includeToyPhoto,
    setIncludeToyPhoto,
    includePetPhoto,
    setIncludePetPhoto,
    moodOptions,
    adventureOptions,
    lessonOptions,
    lessonTitle,
    lessonDescription,
    loadVoiceOptions,
    saveVoiceOptions,
  } = useStarStoryForm({ kidName, selectedBuddy });

  const lovedVoicesQuery = useQuery({
    queryKey: ["voice-profiles"],
    enabled: includeNarration && voiceMode === "loved",
    queryFn: async () => {
      const res = await fetch("/api/voice-profiles");
      if (!res.ok) {
        throw new Error(
          `When fetching /api/voice-profiles, the response was [${res.status}] ${res.statusText}`,
        );
      }
      const data = await res.json();
      const all = Array.isArray(data?.voices) ? data.voices : [];
      return all.filter((v) => v?.owner_id != null);
    },
  });

  useEffect(() => {
    loadVoiceOptions();
  }, [loadVoiceOptions]);

  useEffect(() => {
    saveVoiceOptions();
  }, [saveVoiceOptions]);

  const { createStory, isGenerating, uiError, setUiError } =
    useStarStoryCreation({
      kidProfile,
      selectedBuddy,
      lessonTitle,
      lessonDescription,
      includeNarration,
      voiceMode,
      selectedVoiceProfileId,
      mood,
      adventure,
      lessonFocus,
      isEnabled: kidReady,
      toyPhotoUrl: includeToyPhoto ? toyPhotoUrl : null,
      petPhotoUrl: includePetPhoto ? petPhotoUrl : null,
    });

  const lovedVoices = lovedVoicesQuery.data || [];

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

        {/* Hero (kid profile) */}
        <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div
                className="text-sm font-bold uppercase tracking-wider"
                style={{ color: theme.secondaryText }}
              >
                Your hero
              </div>
              <div
                className="text-2xl font-bold"
                style={{ color: theme.primaryText }}
              >
                Kid Profile (main character)
              </div>
            </div>

            <a
              href="/settings/kid-profile"
              className="neu-btn px-5 py-3 hover:opacity-80 font-bold inline-flex items-center gap-2"
              style={{ color: theme.secondaryText }}
            >
              <User className="w-4 h-4" />
              Edit Kid Profile
            </a>
          </div>

          {charactersQuery.isLoading ? (
            <div
              className="mt-4 text-sm"
              style={{ color: theme.secondaryText }}
            >
              Loading…
            </div>
          ) : kidReady ? (
            <div className="mt-5 flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-2xl overflow-hidden bg-white/70 border border-black/10"
                style={{ borderColor: theme.accent + "33" }}
              >
                <img
                  src={kidPhotoUrl}
                  alt={kidName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div
                  className="text-lg font-bold truncate"
                  style={{ color: theme.primaryText }}
                >
                  {kidName}
                </div>
                <div
                  className="text-xs opacity-70"
                  style={{ color: theme.secondaryText }}
                >
                  We’ll use this photo to keep the hero consistent in the
                  pictures.
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-amber-900">
                    Add your kid’s name + photo first
                  </div>
                  <div className="text-sm text-amber-800 mt-1">
                    This mode works best when we can see your kid’s photo.
                  </div>
                  <div className="mt-3">
                    <a
                      href="/settings/kid-profile"
                      className="underline font-semibold"
                      style={{ color: theme.accent }}
                    >
                      Go to Kid Profile →
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <BuddySelector
          theme={theme}
          characters={buddies}
          selectedCharacterId={selectedCharacterId}
          onPickCharacter={(id) => {
            setSelectedCharacterId(id || null);
            setUiError(null);
          }}
          isLoading={charactersQuery.isLoading}
          isError={charactersQuery.isError}
        />

        <StorySetupForm
          theme={theme}
          kidName={kidName}
          momentDetail={momentDetail}
          setMomentDetail={setMomentDetail}
          moodOptions={moodOptions}
          mood={mood}
          setMood={setMood}
          adventureOptions={adventureOptions}
          adventure={adventure}
          setAdventure={setAdventure}
          lessonOptions={lessonOptions}
          lessonFocus={lessonFocus}
          setLessonFocus={setLessonFocus}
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
