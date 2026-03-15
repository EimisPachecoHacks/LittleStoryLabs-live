import { useState, useEffect, useRef, useMemo } from "react";

function isDbId(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  if (!s) return false;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) && String(n) === s;
}

export function useImageGeneration(story, scenes, setScenes, options) {
  const disabled = !!options?.disabled;

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState(null);
  const [autoImageState, setAutoImageState] = useState({
    running: false,
    done: 0,
    total: 0,
    lastError: null,
  });

  const scenesRef = useRef([]);
  const autoAbortRef = useRef(false);
  const autoRunningRef = useRef(false);

  useEffect(() => {
    scenesRef.current = Array.isArray(scenes) ? scenes : [];
  }, [scenes]);

  // ═══════════════════════════════════════════════════════════════════
  // INTERLEAVED GENERATION — Text + Image together via one AI call
  // ═══════════════════════════════════════════════════════════════════
  const generateAllScenesInterleaved = async (scenesToGenerate) => {
    if (
      disabled ||
      !story ||
      !Array.isArray(scenesToGenerate) ||
      scenesToGenerate.length === 0
    ) {
      return null;
    }

    const storyConsistencyPrompt = story?.character_consistency_prompt || null;
    const artStyle = story?.artStyle || options?.artStyle || null;
    const characterName = story?.character_name || "the character";
    const totalScenes = scenesToGenerate.length;

    let previousContext = "";
    const updatedScenes = [];

    for (let i = 0; i < scenesToGenerate.length; i++) {
      if (autoAbortRef.current) {
        throw new Error("Generation was cancelled.");
      }

      const scene = scenesToGenerate[i];
      const settingLine = scene.setting ? `Setting: ${scene.setting}.` : "";
      const emotionLine = scene.emotion ? `Emotion: ${scene.emotion}.` : "";
      const sceneDescription =
        `${scene.title}. ${settingLine} ${emotionLine} ${scene.text}`.trim();

      console.log(
        `🎨✨ Interleaved generation: scene ${i + 1}/${totalScenes}...`,
      );

      // Update progress
      setAutoImageState((prev) => ({
        ...prev,
        running: true,
        done: i,
        total: totalScenes,
        lastError: null,
      }));

      const res = await fetch("/api/agents/interleaved-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sceneDescription,
          consistencyPrompt: storyConsistencyPrompt,
          artStyle,
          characterName,
          previousContext: previousContext || null,
          sceneNumber: i + 1,
          totalScenes,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(
          `Interleaved generation failed for scene ${i + 1}: ${errText}`,
        );
      }

      const json = await res.json();
      const imageUrl = json?.imageUrl || null;
      const interleavedText = json?.text || null;

      if (!imageUrl) {
        console.warn(
          `⚠️ Scene ${i + 1} interleaved: no image returned, continuing...`,
        );
      }

      // Build updated scene — keep original text as fallback, use interleaved text if available
      const updatedScene = {
        ...scene,
        image_url: imageUrl || scene.image_url,
        // Optionally enrich the scene text with the interleaved version
        text: interleavedText || scene.text,
      };

      // If this is a saved story (DB IDs), persist to the backend
      if (isDbId(scene?.id) && imageUrl) {
        try {
          const patchRes = await fetch(`/api/story-scenes/${scene.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl }),
          });

          if (patchRes.ok) {
            const patchJson = await patchRes.json();
            if (patchJson?.scene) {
              updatedScene.image_url =
                patchJson.scene.image_url || updatedScene.image_url;
            }
          }
        } catch (e) {
          console.warn(`Could not persist scene ${i + 1} image:`, e.message);
        }
      }

      updatedScenes.push(updatedScene);

      // Build up context for next scene
      previousContext += `Scene ${i + 1}: ${interleavedText || scene.text}\n`;

      // Update scenes after each one completes (progressive UI)
      setScenes((prev) => {
        const prevList = Array.isArray(prev) ? prev : [];
        return prevList.map((s) => (s.id === scene.id ? updatedScene : s));
      });
    }

    return updatedScenes;
  };

  // NEW: Batch generate all scenes at once (faster, cheaper)
  const generateAllScenesInBatch = async (scenesToGenerate) => {
    if (
      disabled ||
      !story ||
      !Array.isArray(scenesToGenerate) ||
      scenesToGenerate.length === 0
    ) {
      return null;
    }

    const storyConsistencyPrompt = story?.character_consistency_prompt || null;
    const artStyle = story?.artStyle || options?.artStyle || null;

    // Build scene descriptions for batch
    const sceneDescriptions = scenesToGenerate.map((scene) => {
      const settingLine = scene.setting ? `Setting: ${scene.setting}.` : "";
      const emotionLine = scene.emotion ? `Emotion: ${scene.emotion}.` : "";
      return `${scene.title}. ${settingLine} ${emotionLine} ${scene.text}`.trim();
    });

    const batchRes = await fetch("/api/agents/Cartoonist/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenes: sceneDescriptions,
        consistencyPrompt: storyConsistencyPrompt,
        artStyle,
      }),
    });

    if (!batchRes.ok) {
      const errText = await batchRes.text();
      throw new Error(`Batch picture creation failed - ${errText}`);
    }

    const batchJson = await batchRes.json();
    const imageUrls = batchJson?.imageUrls || [];

    if (
      !Array.isArray(imageUrls) ||
      imageUrls.length !== scenesToGenerate.length
    ) {
      throw new Error(
        `Batch generation returned ${imageUrls.length} images, expected ${scenesToGenerate.length}`,
      );
    }

    // Update all scenes with their images
    const updatedScenes = [];
    for (let i = 0; i < scenesToGenerate.length; i++) {
      const scene = scenesToGenerate[i];
      const imageUrl = imageUrls[i];

      // If this is a saved story (DB IDs), persist to the backend
      if (isDbId(scene?.id)) {
        const patchRes = await fetch(`/api/story-scenes/${scene.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl }),
        });

        if (!patchRes.ok) {
          const errText = await patchRes.text();
          throw new Error(
            `Could not save image for scene ${i + 1} - ${errText}`,
          );
        }

        const patchJson = await patchRes.json();
        updatedScenes.push(
          patchJson?.scene || { ...scene, image_url: imageUrl },
        );
      } else {
        updatedScenes.push({ ...scene, image_url: imageUrl });
      }
    }

    // Update all scenes at once
    setScenes((prev) => {
      const prevList = Array.isArray(prev) ? prev : [];
      return prevList.map((s) => {
        const updated = updatedScenes.find((u) => u.id === s.id);
        return updated || s;
      });
    });

    return updatedScenes;
  };

  // EXISTING: Generate one scene at a time (fallback)
  const generateImageForScene = async (scene) => {
    if (disabled) {
      return null;
    }

    if (!story || !scene || scene.image_url) {
      return null;
    }

    const storyConsistencyPrompt = story?.character_consistency_prompt || null;
    const artStyle = story?.artStyle || options?.artStyle || null;

    const settingLine = scene.setting ? `Setting: ${scene.setting}.` : "";
    const emotionLine = scene.emotion ? `Emotion: ${scene.emotion}.` : "";
    const sceneDescription =
      `${scene.title}. ${settingLine} ${emotionLine} ${scene.text}`.trim();

    const cartoonistRes = await fetch("/api/agents/Cartoonist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sceneDescription,
        consistencyPrompt: storyConsistencyPrompt,
        artStyle,
      }),
    });

    if (!cartoonistRes.ok) {
      const errText = await cartoonistRes.text();
      throw new Error(`Picture creation failed - ${errText}`);
    }

    const cartoonistJson = await cartoonistRes.json();
    const imageUrl = cartoonistJson?.imageUrl || null;
    if (!imageUrl) {
      throw new Error("Cartoonist did not return an imageUrl");
    }

    if (isDbId(scene?.id)) {
      const patchRes = await fetch(`/api/story-scenes/${scene.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl }),
      });

      if (!patchRes.ok) {
        const errText = await patchRes.text();
        throw new Error(`Could not save image - ${errText}`);
      }

      const patchJson = await patchRes.json();
      const updated = patchJson?.scene || null;

      if (!updated?.id) {
        throw new Error("Image saved, but no updated scene was returned");
      }

      setScenes((prev) => {
        const prevList = Array.isArray(prev) ? prev : [];
        return prevList.map((s) => (s.id === updated.id ? updated : s));
      });

      return updated;
    }

    const updatedDraft = { ...scene, image_url: imageUrl };
    setScenes((prev) => {
      const prevList = Array.isArray(prev) ? prev : [];
      return prevList.map((s) => (s.id === scene.id ? updatedDraft : s));
    });

    return updatedDraft;
  };

  // Kept for backwards compatibility, but UI no longer exposes a per-scene button.
  const handleGenerateSceneImage = async (currentScene) => {
    if (disabled) {
      return;
    }

    const current = scenes?.[currentScene] || null;
    if (!story || !current || current.image_url) {
      return;
    }

    try {
      setIsGeneratingImage(true);
      setImageError(null);

      await generateImageForScene(current);

      setIsGeneratingImage(false);
    } catch (e) {
      console.error(e);
      setImageError(e?.message || "Could not generate image");
      setIsGeneratingImage(false);
    }
  };

  useEffect(() => {
    autoAbortRef.current = false;
    autoRunningRef.current = false;
    setAutoImageState({ running: false, done: 0, total: 0, lastError: null });

    return () => {
      autoAbortRef.current = true;
    };
  }, [story?.id]);

  // Stable key: only changes when story ID or the set of scenes-without-images changes
  const storyId = story?.id || null;
  const isInterleavedMode = !!story?.interleavedMode;
  const scenesWithoutImages = useMemo(() => {
    if (!Array.isArray(scenes)) return "";
    return scenes
      .filter((s) => !s?.image_url)
      .map((s) => s?.id || "unknown")
      .join(",");
  }, [scenes]);

  // UPDATED: Auto-generation with interleaved mode support
  useEffect(() => {
    if (disabled) {
      console.log("🎨 Image generation disabled");
      return;
    }
    if (!storyId) {
      console.log("🎨 No story found, skipping image generation");
      return;
    }
    if (!scenesWithoutImages) {
      const currentScenes = scenesRef.current;
      if (currentScenes.length > 0) {
        setAutoImageState({
          running: false,
          done: currentScenes.length,
          total: currentScenes.length,
          lastError: null,
        });
      }
      return;
    }
    if (autoRunningRef.current) {
      console.log("🎨 Image generation already running");
      return;
    }

    const currentScenes = scenesRef.current;
    const totalScenes = currentScenes.length;
    const initialDone = currentScenes.filter((s) => !!s?.image_url).length;
    const initialMissing = totalScenes - initialDone;

    console.log(
      `🎨 Image generation check: ${initialDone}/${totalScenes} scenes have images (interleaved: ${isInterleavedMode})`,
    );

    if (initialMissing <= 0) {
      console.log("🎨 All scenes already have images, skipping generation");
      setAutoImageState({
        running: false,
        done: initialDone,
        total: totalScenes,
        lastError: null,
      });
      return;
    }

    autoRunningRef.current = true;

    const run = async () => {
      try {
        const mode = isInterleavedMode ? "INTERLEAVED" : "BATCH";
        console.log(
          `🎨 Starting ${mode} image generation for ${initialMissing} scenes...`,
        );

        setAutoImageState({
          running: true,
          done: initialDone,
          total: totalScenes,
          lastError: null,
        });

        const latestScenes = scenesRef.current;
        const missingScenes = latestScenes.filter((s) => !s?.image_url);

        console.log(`🎨 Found ${missingScenes.length} scenes without images`);

        if (missingScenes.length > 8) {
          throw new Error(
            `Story has ${missingScenes.length} scenes, but generation only supports up to 8 scenes. Please reduce the story length.`,
          );
        }

        if (isInterleavedMode) {
          // ═══════════════════════════════════════════════════════
          // INTERLEAVED PATH — text + image together, scene by scene
          // ═══════════════════════════════════════════════════════
          console.log(
            `🎨✨ Starting INTERLEAVED generation for ${missingScenes.length} scenes...`,
          );
          await generateAllScenesInterleaved(missingScenes);
        } else {
          // ═══════════════════════════════════════════════════════
          // BATCH PATH — Cartoonist generates all images at once
          // ═══════════════════════════════════════════════════════
          console.log(
            `🎨 Starting BATCH generation for ${missingScenes.length} scenes...`,
          );
          await generateAllScenesInBatch(missingScenes);
        }

        const finalList = scenesRef.current;
        const finalDone = finalList.filter((s) => !!s?.image_url).length;

        setAutoImageState({
          running: false,
          done: finalDone,
          total: finalList.length,
          lastError: null,
        });

        console.log(
          `✅ ${isInterleavedMode ? "INTERLEAVED" : "BATCH"} generation completed: ${finalDone}/${totalScenes} scenes`,
        );
      } catch (e) {
        console.error(
          `❌ ${isInterleavedMode ? "Interleaved" : "Batch"} generation failed:`,
          e,
        );
        const latest = scenesRef.current;
        const doneNow = latest.filter((s) => !!s?.image_url).length;

        setAutoImageState({
          running: false,
          done: doneNow,
          total: latest.length || totalScenes || 0,
          lastError: `${isInterleavedMode ? "Interleaved" : "Batch"} picture generation failed: ${e?.message || "Unknown error"}. Please check the console and try creating the story again.`,
        });
      } finally {
        autoRunningRef.current = false;
      }
    };

    run();
  }, [disabled, storyId, scenesWithoutImages, isInterleavedMode]);

  return {
    isGeneratingImage,
    imageError,
    autoImageState,
    handleGenerateSceneImage,
  };
}
