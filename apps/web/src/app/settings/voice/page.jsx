"use client";

import { useMemo, useState, useRef, useCallback } from "react";
import { useTheme } from "@/context/ThemeContext";
import { toast } from "sonner";
import useUpload from "@/utils/useUpload";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useVoicePreview } from "@/hooks/useVoicePreview";
import { useVoiceProfiles } from "@/hooks/useVoiceProfiles";
import { useNarrators } from "@/hooks/useNarrators";
import { PageHeader } from "@/components/VoicePage/PageHeader";
import { NarratorsSection } from "@/components/VoicePage/NarratorsSection";
import { FamilyVoicesSection } from "@/components/VoicePage/FamilyVoicesSection";

export default function VoicePage() {
  const { theme } = useTheme();
  const [upload, { loading: uploadLoading }] = useUpload();

  const [isAdding, setIsAdding] = useState(false);
  const [newVoiceName, setNewVoiceName] = useState("");

  const nameInputRef = useRef(null);

  const {
    recordingState,
    canRecord,
    startRecording,
    stopRecording,
    discardRecording,
  } = useVoiceRecording();

  const { playing, previewCache, previewMutation, togglePlay } =
    useVoicePreview();

  const { voicesQuery, createVoiceMutation, familyVoices } = useVoiceProfiles();

  const {
    narratorsQuery,
    preferencesQuery,
    savePreferencesMutation,
    narrators,
    selectedNarratorVoiceId,
  } = useNarrators();

  const familyPresets = useMemo(
    () => [
      "Mom",
      "Dad",
      "Mommy",
      "Daddy",
      "Grandma",
      "Grandpa",
      "Aunt",
      "Uncle",
      "Sister",
      "Brother",
      "Cousin",
      "Nanny",
      "Teacher",
    ],
    [],
  );

  const onPickFamilyPreset = useCallback((preset) => {
    setNewVoiceName(preset);
    if (nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select?.();
    }
  }, []);

  const handleStartRecording = useCallback(async () => {
    if (!newVoiceName.trim()) {
      toast.error("Please choose a name first.");
      return;
    }
    await startRecording();
  }, [newVoiceName, startRecording]);

  const createFromRecording = useCallback(async () => {
    const safeName = String(newVoiceName || "").trim();
    if (!safeName) {
      toast.error("Please choose a name first.");
      return;
    }

    if (!recordingState?.file) {
      toast.error("Record your voice first.");
      return;
    }

    const toastId = toast.loading("Uploading recording…");

    try {
      const { url, error } = await upload({ file: recordingState.file });
      if (error) {
        throw new Error(error);
      }

      toast.loading("Creating voice clone… (this can take a bit)", {
        id: toastId,
      });

      await createVoiceMutation.mutateAsync({ name: safeName, sampleUrl: url });
      toast.success("Voice added!", { id: toastId });

      setNewVoiceName("");
      setIsAdding(false);
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Could not add voice", { id: toastId });
    }
  }, [createVoiceMutation, newVoiceName, recordingState?.file, upload]);

  const onGoBack = useCallback(() => {
    if (typeof window === "undefined") return;
    window.history.back();
  }, []);

  const onSelectNarrator = async (voiceId) => {
    const safe = voiceId ? String(voiceId) : "";
    if (!safe) return;

    const toastId = toast.loading("Saving narrator…");
    try {
      await savePreferencesMutation.mutateAsync({
        defaultNarratorVoiceId: safe,
      });
      toast.success("Default narrator saved", { id: toastId });
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Could not save narrator", { id: toastId });
    }
  };

  const handleCancelAdding = useCallback(() => {
    setIsAdding(false);
    setNewVoiceName("");
    discardRecording();
  }, [discardRecording]);

  const isBusyCreating = uploadLoading || createVoiceMutation.isPending;

  const recordHelp = canRecord
    ? "Tap Record, speak for ~30–60 seconds, then Stop."
    : "Recording isn't supported in this browser. Try Chrome or Safari.";

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000 opacity-60 pointer-events-none"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-white/80 z-0 pointer-events-none backdrop-blur-sm" />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
        <PageHeader theme={theme} onGoBack={onGoBack} />

        <NarratorsSection
          theme={theme}
          narratorsQuery={narratorsQuery}
          preferencesQuery={preferencesQuery}
          narrators={narrators}
          selectedNarratorVoiceId={selectedNarratorVoiceId}
          playing={playing}
          previewMutation={previewMutation}
          onTogglePlay={togglePlay}
          onSelectNarrator={onSelectNarrator}
          savePreferencesMutation={savePreferencesMutation}
        />

        <FamilyVoicesSection
          theme={theme}
          familyPresets={familyPresets}
          isAdding={isAdding}
          onStartAdding={() => setIsAdding(true)}
          voiceName={newVoiceName}
          onVoiceNameChange={setNewVoiceName}
          nameInputRef={nameInputRef}
          onPickPreset={onPickFamilyPreset}
          canRecord={canRecord}
          recordHelp={recordHelp}
          recordingState={recordingState}
          onStartRecording={handleStartRecording}
          onStopRecording={stopRecording}
          onDiscardRecording={discardRecording}
          isBusy={isBusyCreating}
          onCancel={handleCancelAdding}
          onCreate={createFromRecording}
          voicesQuery={voicesQuery}
          familyVoices={familyVoices}
          playing={playing}
          previewCache={previewCache}
          previewMutation={previewMutation}
          onTogglePlay={togglePlay}
        />
      </div>
    </div>
  );
}
