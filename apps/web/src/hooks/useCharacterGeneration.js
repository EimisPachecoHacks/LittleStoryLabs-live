import { useState, useCallback } from "react";
import useUpload from "@/utils/useUpload";

export function useCharacterGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [aiPreviewUrl, setAiPreviewUrl] = useState(null);
  const [analysis, setAnalysis] = useState(null);

  const [upload] = useUpload();

  const generateCharacter = useCallback(
    async (characterName, canvasRef) => {
      if (!characterName || !canvasRef.current) {
        return;
      }

      try {
        setIsGenerating(true);
        setError(null);
        setAiPreviewUrl(null);
        setAnalysis(null);

        // 1) Upload the drawing so we can pass a stable URL to the AI.
        let base64;
        try {
          base64 = canvasRef.current.toDataURL("image/png");
        } catch {
          throw new Error("Could not read the drawing. Please try again.");
        }

        const uploadResult = await upload({ base64 });
        if (uploadResult?.error) {
          throw new Error(uploadResult.error);
        }
        const drawingUrl = uploadResult?.url;
        if (!drawingUrl) {
          throw new Error("Upload failed. Please try again.");
        }

        // 2) Analyze the drawing (VisioMaker)
        const analysisRes = await fetch("/api/agents/VisioMaker", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl: drawingUrl, characterName }),
        });

        if (!analysisRes.ok) {
          const txt = await analysisRes.text().catch(() => "");
          throw new Error(
            `Buddy analysis failed ([${analysisRes.status}] ${analysisRes.statusText}). ${txt}`,
          );
        }

        const analysisJson = await analysisRes.json();
        const nextAnalysis = analysisJson?.analysis || null;
        if (!nextAnalysis?.description || !nextAnalysis?.consistencyPrompt) {
          throw new Error("Buddy analysis did not return a valid result.");
        }

        // 3) Generate a clean, consistent storybook version (Cartoonist)
        const sceneDescription =
          `A full-body character portrait of ${characterName}. ` +
          `${String(nextAnalysis.description).trim()} ` +
          "Kid-friendly, centered, simple background. " +
          "IMPORTANT: NO TEXT, NO LETTERS, NO WORDS, NO LABELS anywhere in this image. Pure illustration only.";

        const cartoonistRes = await fetch("/api/agents/Cartoonist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sceneDescription,
            consistencyPrompt: nextAnalysis.consistencyPrompt,
            textPolicy: "none", // Buddy portraits must NEVER contain text
          }),
        });

        if (!cartoonistRes.ok) {
          const txt = await cartoonistRes.text().catch(() => "");
          throw new Error(
            `Buddy picture generation failed ([${cartoonistRes.status}] ${cartoonistRes.statusText}). ${txt}`,
          );
        }

        const cartoonistJson = await cartoonistRes.json();
        const imageUrl = cartoonistJson?.imageUrl || null;
        if (!imageUrl) {
          throw new Error("Buddy picture generation did not return an image.");
        }

        setAnalysis(nextAnalysis);
        setAiPreviewUrl(imageUrl);
        setIsGenerating(false);
      } catch (err) {
        console.error("Error generating character:", err);
        setError(err?.message || "Failed to generate character");
        setIsGenerating(false);
      }
    },
    [upload],
  );

  const saveCharacter = useCallback(
    async (
      characterName,
      user,
      userLoading,
      includeNarration,
      voiceMode,
      selectedVoiceProfileId,
    ) => {
      if (!aiPreviewUrl || !analysis) {
        return;
      }

      // SAFETY CHECK: Never save raw base64/canvas data
      if (aiPreviewUrl.startsWith("data:")) {
        setError(
          "Cannot save raw drawing. Please generate an AI character first.",
        );
        return;
      }

      if (userLoading) {
        return;
      }

      if (!user) {
        setError("Please sign in first so we can save your Buddy.");
        return;
      }

      if (
        includeNarration &&
        voiceMode === "loved" &&
        !selectedVoiceProfileId
      ) {
        setError("Pick a loved one voice (or switch back to default voices).");
        return;
      }

      try {
        setIsGenerating(true);
        setError(null);

        const characterResponse = await fetch("/api/characters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: characterName,
            imageUrl: aiPreviewUrl,
            description: analysis.description,
            personalityTraits: Array.isArray(analysis.personalityTraits)
              ? analysis.personalityTraits.join(", ")
              : analysis.personalityTraits,
            consistencyPrompt: analysis.consistencyPrompt,
            characterType: "buddy", // NEW: Explicitly mark as buddy
          }),
        });

        if (!characterResponse.ok) {
          if (characterResponse.status === 401) {
            throw new Error(
              "You're signed out. Please sign in first so we can save your Buddy.",
            );
          }

          const errText = await characterResponse.text();
          throw new Error(`Failed to save buddy - ${errText}`);
        }

        const json = await characterResponse.json();
        const savedCharacterId = json?.character?.id;
        if (!savedCharacterId) {
          throw new Error("Buddy saved, but no ID was returned.");
        }

        window.location.href = `/lessons?characterId=${savedCharacterId}`;
      } catch (err) {
        console.error("Error saving character:", err);
        setError(err?.message || "Failed to save buddy");
        setIsGenerating(false);
      }
    },
    [aiPreviewUrl, analysis],
  );

  const resetPreview = useCallback(() => {
    setAiPreviewUrl(null);
    setAnalysis(null);
  }, []);

  return {
    isGenerating,
    error,
    setError,
    aiPreviewUrl,
    analysis,
    generateCharacter,
    saveCharacter,
    resetPreview,
  };
}
