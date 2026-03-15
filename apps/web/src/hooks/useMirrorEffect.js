import { useState, useCallback } from "react";
import { buildEffectPrompt } from "@/components/WonderMirror/mirrorData";

export function useMirrorEffect() {
  const [generatedImage, setGeneratedImage] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  const applyEffect = useCallback(
    async (imageBase64, selectedEffect, activeTab) => {
      if (!selectedEffect || !imageBase64) {
        setGenerateError("Missing effect or image data.");
        return;
      }

      setGenerating(true);
      setGenerateError(null);
      setGeneratedImage(null);

      try {
        const effectPrompt = buildEffectPrompt(selectedEffect, activeTab);
        const res = await fetch("/api/agents/mirror-effect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64,
            effectPrompt,
            effectName: selectedEffect.label,
            tabName: activeTab,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Failed (${res.status})`);
        }
        const data = await res.json();
        setGeneratedImage({
          url: data.imageUrl,
          effectName: data.effectName,
          tabName: data.tabName,
        });
      } catch (err) {
        console.error("[WonderMirror] Generate error:", err);
        setGenerateError(err.message || "Magic fizzled! Try again.");
      } finally {
        setGenerating(false);
      }
    },
    [],
  );

  const clearEffect = useCallback(() => {
    setGeneratedImage(null);
    setGenerateError(null);
  }, []);

  return {
    generatedImage,
    generating,
    generateError,
    applyEffect,
    clearEffect,
  };
}
