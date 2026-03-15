import { useEffect, useRef, useState } from "react";

/**
 * Hook that generates audio for the current scene on-demand.
 * Each time the scene changes, it generates fresh audio for that scene.
 */
export function useSceneNarration(
  currentScene,
  scriptData,
  includeNarration,
  scenes,
  setScenes,
) {
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const lastGeneratedSceneRef = useRef(-1);

  useEffect(() => {
    // Only generate if:
    // 1. We have scriptData (scripts are ready)
    // 2. Narration is enabled
    // 3. We're not currently generating
    // 4. This is a new scene navigation (always regenerate, even if same scene)

    if (!scriptData || !includeNarration || isGeneratingAudio) {
      return;
    }

    const { dialogueByScene, speakerToVoiceId } = scriptData;

    if (
      !Array.isArray(dialogueByScene) ||
      currentScene < 0 ||
      currentScene >= dialogueByScene.length
    ) {
      return;
    }

    const sceneScript = dialogueByScene[currentScene];
    if (!sceneScript?.segments || sceneScript.segments.length === 0) {
      console.log(
        `🎤 Scene ${currentScene + 1} has no dialogue segments, skipping audio.`,
      );
      return;
    }

    // Generate audio every time we navigate to this scene
    console.log(`🎤 Generating audio for scene ${currentScene + 1}...`);

    let isActive = true;

    (async () => {
      try {
        setIsGeneratingAudio(true);
        setAudioError(null);

        const audioPayload = {
          task: "generate_audio",
          segments: sceneScript.segments,
          speakerToVoiceId,
        };

        const audioRes = await fetch("/api/drafts/generate-narration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(audioPayload),
        });

        if (!audioRes.ok) {
          const txt = await audioRes.text().catch(() => "");
          throw new Error(`Scene ${currentScene + 1} audio failed: ${txt}`);
        }

        const audioJson = await audioRes.json();
        const audioSegments = audioJson.audioSegments || [];

        if (!isActive) return;

        // Update the scene with the audio segments
        setScenes((prevScenes) => {
          const next = [...prevScenes];
          if (next[currentScene]) {
            next[currentScene] = {
              ...next[currentScene],
              audio_segments: audioSegments,
            };
          }
          return next;
        });

        console.log(`✅ Scene ${currentScene + 1} audio complete.`);
        lastGeneratedSceneRef.current = currentScene;
        setIsGeneratingAudio(false);
      } catch (e) {
        console.error(
          `❌ Error generating scene ${currentScene + 1} audio:`,
          e,
        );
        if (!isActive) return;

        setAudioError(
          e?.message ||
            `Could not generate audio for scene ${currentScene + 1}.`,
        );
        setIsGeneratingAudio(false);
      }
    })();

    return () => {
      isActive = false;
    };
  }, [
    currentScene,
    scriptData,
    includeNarration,
    isGeneratingAudio,
    setScenes,
  ]);

  const retryAudio = () => {
    setAudioError(null);
    // Just clearing the error will trigger the effect again
  };

  return {
    isGeneratingAudio,
    audioError,
    retryAudio,
  };
}
