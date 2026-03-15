"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Home } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/context/ThemeContext";
import ThemeDecoration from "@/components/ThemeDecoration";
import { useMediaPipe } from "@/hooks/useMediaPipe";
import { useMirrorCamera } from "@/hooks/useMirrorCamera";
import { useMirrorEffect } from "@/hooks/useMirrorEffect";
import { useMirrorSnapshot } from "@/hooks/useMirrorSnapshot";
import { MirrorFrame } from "@/components/WonderMirror/MirrorFrame";
import { MirrorControls } from "@/components/WonderMirror/MirrorControls";
import { MirrorTabs } from "@/components/WonderMirror/MirrorTabs";
import { EffectOptions } from "@/components/WonderMirror/EffectOptions";
import { CollapsibleSection } from "@/components/WonderMirror/CollapsibleSection";
import { VoiceCommandsSection } from "@/components/WonderMirror/VoiceCommandsSection";
import { DetectionRegionsSection } from "@/components/WonderMirror/DetectionRegionsSection";
import { WorkflowSection } from "@/components/WonderMirror/WorkflowSection";
import { GallerySection } from "@/components/WonderMirror/GallerySection";
import { LightboxModal } from "@/components/WonderMirror/LightboxModal";
import {
  TOUCHUP_OPTIONS,
  BACKGROUND_OPTIONS,
  SCARE_OPTIONS,
  ENTERTAIN_OPTIONS,
  FRAME_STYLES,
} from "@/components/WonderMirror/mirrorData";

export default function WonderMirrorPage() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("touchup");
  const [selectedEffect, setSelectedEffect] = useState(null);
  const [lightboxSnapshot, setLightboxSnapshot] = useState(null);
  const [expandedSections, setExpandedSections] = useState({
    voiceCommands: false,
    detectionRegions: false,
    workflow: false,
    gallery: true,
  });

  const camera = useMirrorCamera();
  const mediapipe = useMediaPipe({
    videoRef: camera.videoRef,
    enabled: camera.cameraActive,
  });
  const effect = useMirrorEffect();
  const snapshot = useMirrorSnapshot();

  // ─── Gallery query ───
  const {
    data: snapshots = [],
    isLoading: snapshotsLoading,
    error: snapshotsError,
  } = useQuery({
    queryKey: ["mirror-snapshots"],
    queryFn: async () => {
      const res = await fetch("/api/mirror-snapshots");
      if (!res.ok) throw new Error("Failed to fetch snapshots");
      const data = await res.json();
      return data.snapshots || [];
    },
  });

  // ─── Delete mutation ───
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch("/api/mirror-snapshots", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      return res.json();
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["mirror-snapshots"] });
      const previous = queryClient.getQueryData(["mirror-snapshots"]);
      queryClient.setQueryData(["mirror-snapshots"], (old) =>
        (old || []).filter((s) => s.id !== id),
      );
      if (lightboxSnapshot?.id === id) setLightboxSnapshot(null);
      return { previous };
    },
    onError: (err, id, context) => {
      queryClient.setQueryData(["mirror-snapshots"], context.previous);
      console.error("[Gallery] Delete error:", err);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["mirror-snapshots"] });
    },
  });

  useEffect(() => {
    if (mediapipe.isReady && camera.cameraActive) {
      mediapipe.startDetection();
    }
    return () => mediapipe.stopDetection();
  }, [mediapipe.isReady, camera.cameraActive]);

  const toggleSection = useCallback((section) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  }, []);

  const handleApplyMagic = useCallback(async () => {
    if (!selectedEffect || !camera.cameraActive) return;
    const imageBase64 = camera.captureFrame();
    if (!imageBase64) {
      effect.clearEffect();
      return;
    }
    await effect.applyEffect(imageBase64, selectedEffect, activeTab);
  }, [
    selectedEffect,
    camera.cameraActive,
    camera.captureFrame,
    activeTab,
    effect,
  ]);

  const handleSaveSnapshot = useCallback(async () => {
    await snapshot.saveSnapshot(effect.generatedImage);
  }, [effect.generatedImage, snapshot]);

  const handleDownloadImage = useCallback(() => {
    snapshot.downloadImage(effect.generatedImage);
  }, [effect.generatedImage, snapshot]);

  const handleDismiss = useCallback(() => {
    effect.clearEffect();
  }, [effect]);

  const handleReset = useCallback(() => {
    setSelectedEffect(null);
    effect.clearEffect();
  }, [effect]);

  const handleTabChange = useCallback(
    (tabId) => {
      setActiveTab(tabId);
      setSelectedEffect(null);
      effect.clearEffect();
    },
    [effect],
  );

  const handleSelectEffect = useCallback(
    (option) => {
      setSelectedEffect((prev) => (prev?.id === option.id ? null : option));
      effect.clearEffect();
    },
    [effect],
  );

  const handleStopCamera = useCallback(() => {
    mediapipe.stopDetection();
    camera.stopCamera();
  }, [mediapipe, camera]);

  const tabContent = {
    touchup: TOUCHUP_OPTIONS,
    background: BACKGROUND_OPTIONS,
    scare: SCARE_OPTIONS,
    entertain: ENTERTAIN_OPTIONS,
  };
  const currentOptions = tabContent[activeTab] || [];
  const frameStyle = FRAME_STYLES[activeTab] || FRAME_STYLES.touchup;

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />
      <div className="absolute top-10 right-10 w-20 md:w-28 opacity-60 pointer-events-none z-0">
        <ThemeDecoration
          src={theme.decoration}
          alt=""
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-5xl mx-auto relative z-10 px-4 py-5">
        {/* Nav */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <a
            href="/create"
            className="neu-btn px-5 py-2.5 hover:opacity-80 gap-2 inline-flex items-center text-sm"
            style={{ color: theme.secondaryText }}
          >
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </a>
          <a
            href="/"
            className="neu-flat p-2.5 rounded-full hover:scale-105 transition-transform bg-white/60 backdrop-blur-sm"
            style={{ color: theme.secondaryText }}
          >
            <Home className="w-4 h-4" />
          </a>
        </div>

        {/* Title */}
        <div className="text-center mb-4">
          <h1
            className="text-2xl md:text-3xl font-bold font-fredoka flex items-center justify-center gap-2"
            style={{ color: theme.primaryText }}
          >
            🪞 Wonder Mirror On the Wall ✨
          </h1>
          <p className="text-sm mt-1" style={{ color: theme.secondaryText }}>
            {frameStyle.label} — see yourself through a magic mirror!
          </p>
        </div>

        {/* ══════════ BIG MIRROR ══════════ */}
        <div className="mb-5">
          <MirrorFrame
            frameStyle={frameStyle}
            cameraActive={camera.cameraActive}
            videoRef={camera.videoRef}
            mediapipe={mediapipe}
            generatedImage={effect.generatedImage}
            generating={effect.generating}
            cameraError={camera.cameraError}
            selectedEffect={selectedEffect}
            onStartCamera={camera.startCamera}
            theme={theme}
          />

          <MirrorControls
            cameraActive={camera.cameraActive}
            selectedEffect={selectedEffect}
            generatedImage={effect.generatedImage}
            generating={effect.generating}
            saving={snapshot.saving}
            saveSuccess={snapshot.saveSuccess}
            onStartCamera={camera.startCamera}
            onStopCamera={handleStopCamera}
            onApplyMagic={handleApplyMagic}
            onSaveSnapshot={handleSaveSnapshot}
            onDownloadImage={handleDownloadImage}
            onDismiss={handleDismiss}
            onReset={handleReset}
            theme={theme}
          />

          {effect.generateError && (
            <div className="mt-2 text-center text-sm text-red-500 font-medium">
              {effect.generateError}
            </div>
          )}
          {snapshot.saveError && (
            <div className="mt-2 text-center text-sm text-red-500 font-medium">
              {snapshot.saveError}
            </div>
          )}
        </div>

        {/* ══════════ CONTROLS ══════════ */}
        <div className="space-y-4 pb-16">
          <MirrorTabs
            activeTab={activeTab}
            onTabChange={handleTabChange}
            theme={theme}
          />

          <EffectOptions
            activeTab={activeTab}
            options={currentOptions}
            selectedEffect={selectedEffect}
            onSelectEffect={handleSelectEffect}
            theme={theme}
          />

          <CollapsibleSection
            title="Voice Commands"
            emoji="🗣️"
            isOpen={expandedSections.voiceCommands}
            onToggle={() => toggleSection("voiceCommands")}
            theme={theme}
          >
            <VoiceCommandsSection theme={theme} />
          </CollapsibleSection>

          <CollapsibleSection
            title="Detection Regions"
            emoji="🎯"
            isOpen={expandedSections.detectionRegions}
            onToggle={() => toggleSection("detectionRegions")}
            theme={theme}
          >
            <DetectionRegionsSection theme={theme} />
          </CollapsibleSection>

          <CollapsibleSection
            title="How It Works"
            emoji="🔄"
            isOpen={expandedSections.workflow}
            onToggle={() => toggleSection("workflow")}
            theme={theme}
          >
            <WorkflowSection theme={theme} />
          </CollapsibleSection>

          <CollapsibleSection
            title={`My Mirror Gallery${snapshots.length > 0 ? ` (${snapshots.length})` : ""}`}
            emoji="📸"
            isOpen={expandedSections.gallery}
            onToggle={() => toggleSection("gallery")}
            theme={theme}
          >
            <GallerySection
              snapshots={snapshots}
              isLoading={snapshotsLoading}
              error={snapshotsError}
              onSnapshotClick={setLightboxSnapshot}
              onDeleteSnapshot={(id) => deleteMutation.mutate(id)}
              theme={theme}
            />
          </CollapsibleSection>
        </div>
      </div>

      {/* Lightbox placed outside overflow-hidden parent */}
      <LightboxModal
        snapshot={lightboxSnapshot}
        onClose={() => setLightboxSnapshot(null)}
        onDelete={(id) => deleteMutation.mutate(id)}
        theme={theme}
      />
    </div>
  );
}
