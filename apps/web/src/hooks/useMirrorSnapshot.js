import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function useMirrorSnapshot() {
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const queryClient = useQueryClient();

  const saveSnapshot = useCallback(
    async (generatedImage) => {
      if (!generatedImage) return;
      setSaving(true);
      setSaveSuccess(false);
      setSaveError(null);
      try {
        const res = await fetch("/api/mirror-snapshots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: generatedImage.url,
            effectName: generatedImage.effectName,
            tabName: generatedImage.tabName,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Save failed");
        }
        setSaveSuccess(true);
        queryClient.invalidateQueries({ queryKey: ["mirror-snapshots"] });
        setTimeout(() => setSaveSuccess(false), 3000);
      } catch (err) {
        console.error("[WonderMirror] Save error:", err);
        setSaveError(err.message || "Could not save snapshot");
      } finally {
        setSaving(false);
      }
    },
    [queryClient],
  );

  const clearSaveError = useCallback(() => {
    setSaveError(null);
  }, []);

  const downloadImage = useCallback((generatedImage) => {
    if (!generatedImage) return;
    const link = document.createElement("a");
    link.href = generatedImage.url;
    link.download = `wonder-mirror-${(generatedImage.effectName || "effect").replace(/\s+/g, "-")}.png`;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return {
    saving,
    saveSuccess,
    saveError,
    saveSnapshot,
    clearSaveError,
    downloadImage,
  };
}
