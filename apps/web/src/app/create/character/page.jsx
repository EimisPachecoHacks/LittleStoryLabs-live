"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import useUser from "@/utils/useUser";
import ThemeDecoration from "@/components/ThemeDecoration";
import { ProgressSteps } from "@/components/ProgressSteps";
import { useDrawingCanvas } from "@/hooks/useDrawingCanvas";
import { useVoiceOptions } from "@/hooks/useVoiceOptions";
import { useCharacterGeneration } from "@/hooks/useCharacterGeneration";
import { useFingerDrawing } from "@/hooks/useFingerDrawing";
import { PageHeader } from "@/components/CreateCharacter/PageHeader";
import { SignInPrompt } from "@/components/CreateCharacter/SignInPrompt";
import { VoiceOptionsPanel } from "@/components/CreateCharacter/VoiceOptionsPanel";
import { DrawingCanvas } from "@/components/CreateCharacter/DrawingCanvas";
import { ColorPalette } from "@/components/CreateCharacter/ColorPalette";
import { BrushSizeControl } from "@/components/CreateCharacter/BrushSizeControl";
import { DrawingToolbar } from "@/components/CreateCharacter/DrawingToolbar";
import { GenerateButton } from "@/components/CreateCharacter/GenerateButton";
import { CharacterPreview } from "@/components/CreateCharacter/CharacterPreview";

const colors = [
  // Warm
  "#FF6B6B", // red
  "#FF8B94", // pink
  "#FFB347", // orange
  "#FFE66D", // yellow
  "#F7D794", // sand
  "#F8A5C2", // rose

  // Greens
  "#4ECDC4", // turquoise
  "#95E1D3", // mint
  "#A8E6CF", // light green
  "#55E6C1", // teal green
  "#2ED573", // green
  "#1E90FF", // blue-ish (bridge)

  // Blues / Purples
  "#74B9FF", // sky blue
  "#0984E3", // blue
  "#6C5CE7", // purple
  "#C7CEEA", // lavender
  "#A29BFE", // soft purple
  "#B8E994", // soft lime

  // Neutrals / skin / brown / black
  "#D7CCC8", // warm gray
  "#BCAAA4", // taupe
  "#A1887F", // brown
  "#6D4C41", // deep brown
  "#34495E", // charcoal
  "#111827", // near black
];

export default function CreateCharacterPage() {
  const { theme } = useTheme();
  const { data: user, loading: userLoading } = useUser();

  const [characterName, setCharacterName] = useState("");

  useEffect(() => {
    // If a previous session enabled testing mode, clear it so we're always in production.
    try {
      sessionStorage.removeItem("littlestorylab:testingMode:v1");
    } catch {
      // ignore
    }
  }, []);

  const {
    canvasRef,
    brushSize,
    setBrushSize,
    currentColor,
    setCurrentColor,
    hasDrawn,
    history,
    startDrawing,
    draw,
    stopDrawing,
    clearCanvas,
    handleImageUpload,
    handleUndo,
    saveToHistory,
  } = useDrawingCanvas();

  const {
    includeNarration,
    setIncludeNarration,
    voiceMode,
    setVoiceMode,
    voiceProfiles,
    selectedVoiceProfileId,
    setSelectedVoiceProfileId,
  } = useVoiceOptions();

  const {
    isGenerating,
    error,
    setError,
    aiPreviewUrl,
    analysis,
    generateCharacter,
    saveCharacter,
    resetPreview,
  } = useCharacterGeneration();

  const handleGenerateCharacter = () => {
    generateCharacter(characterName, canvasRef);
  };

  // Finger drawing via MediaPipe
  const fingerDrawing = useFingerDrawing({
    canvasRef,
    currentColor,
    brushSize,
    saveToHistory,
    onBrushSizeChange: setBrushSize,
    onUndo: handleUndo,
    onSave: handleGenerateCharacter,
  });

  const handleClearCanvas = () => {
    clearCanvas();
    resetPreview();
  };

  const handleImageUploadWithError = async (e) => {
    try {
      setError(null);
      await handleImageUpload(e);
    } catch (err) {
      setError(err?.message || "Failed to load image");
    }
  };

  const handleUseCharacter = () => {
    saveCharacter(
      characterName,
      user,
      userLoading,
      includeNarration,
      voiceMode,
      selectedVoiceProfileId,
    );
  };

  const handleVoiceModeChange = (mode) => {
    setVoiceMode(mode);
    if (mode === "default") {
      setSelectedVoiceProfileId(null);
    }
  };

  const canGenerate = characterName && hasDrawn && !isGenerating;
  const canUse = !!aiPreviewUrl && !!analysis && !isGenerating;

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

      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0 transition-opacity duration-1000">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>

      <div className="max-w-6xl mx-auto relative z-10 p-4 py-8">
        <PageHeader theme={theme} />

        <div className="text-center mb-8">
          <h1
            className="text-4xl font-bold mb-2 drop-shadow-sm transition-colors duration-500"
            style={{ color: theme.primaryText }}
          >
            Your Buddy Studio ✨
          </h1>
          <p
            className="text-lg transition-colors duration-500"
            style={{ color: theme.secondaryText }}
          >
            Draw or upload your buddy, then give them a name!
          </p>
        </div>

        {!userLoading && !user ? <SignInPrompt theme={theme} /> : null}

        <ProgressSteps currentStep={0} />

        <div className="neu-flat p-6 md:p-8 mb-6 bg-white/80 backdrop-blur-sm">
          <div className="mb-10">
            <label
              className="block text-xl font-bold mb-4 ml-2 transition-colors duration-500"
              style={{ color: theme.primaryText }}
            >
              Create a new adventure Buddy
            </label>

            <DrawingCanvas
              canvasRef={canvasRef}
              startDrawing={startDrawing}
              draw={draw}
              stopDrawing={stopDrawing}
              fingerDrawing={fingerDrawing}
              theme={theme}
            />
          </div>

          <div className="flex flex-col gap-6 mb-10">
            <ColorPalette
              colors={colors}
              currentColor={currentColor}
              onColorChange={setCurrentColor}
              theme={theme}
            />

            {/* Brush size (left) and actions (right) on the same row, so it lines up with Undo */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="w-full md:w-[420px]">
                <BrushSizeControl
                  brushSize={brushSize}
                  onBrushSizeChange={setBrushSize}
                  theme={theme}
                />
              </div>

              <div className="w-full md:w-auto">
                <DrawingToolbar
                  onUndo={handleUndo}
                  onClear={handleClearCanvas}
                  onImageUpload={handleImageUploadWithError}
                  canUndo={history.length > 0}
                  theme={theme}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
            {/* LEFT: voice controls + name + generate (stacked together near the bottom for better balance) */}
            <div className="flex flex-col h-full">
              <div className="mt-auto flex flex-col gap-6">
                <VoiceOptionsPanel
                  includeNarration={includeNarration}
                  onIncludeNarrationChange={setIncludeNarration}
                  voiceMode={voiceMode}
                  onVoiceModeChange={handleVoiceModeChange}
                  voiceProfiles={voiceProfiles}
                  selectedVoiceProfileId={selectedVoiceProfileId}
                  onVoiceProfileChange={setSelectedVoiceProfileId}
                  theme={theme}
                />

                <div>
                  <label
                    className="block text-xl font-bold mb-3 ml-2 transition-colors duration-500"
                    style={{ color: theme.primaryText }}
                  >
                    Your Buddy Name
                  </label>
                  <input
                    type="text"
                    value={characterName}
                    onChange={(e) => setCharacterName(e.target.value)}
                    placeholder="Give your Buddy a name..."
                    className="neu-input text-xl p-4 w-full"
                  />
                </div>

                <GenerateButton
                  onClick={handleGenerateCharacter}
                  disabled={!canGenerate}
                  isGenerating={isGenerating}
                  theme={theme}
                />
              </div>
            </div>

            {/* RIGHT: preview + use/try */}
            <CharacterPreview
              aiPreviewUrl={aiPreviewUrl}
              characterName={characterName}
              analysis={analysis}
              onUseCharacter={handleUseCharacter}
              onTryAgain={handleGenerateCharacter}
              canUse={canUse}
              canGenerate={canGenerate}
              theme={theme}
            />
          </div>
        </div>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
