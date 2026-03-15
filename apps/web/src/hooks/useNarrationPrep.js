import { useEffect, useState } from "react";

export function useNarrationPrep(
  story,
  scenes,
  includeNarration,
  allPicturesReady,
  voiceMode,
  selectedVoiceProfileId,
  setScenes,
  draft,
  updateDraft,
) {
  const [scriptData, setScriptData] = useState(null); // { dialogueByScene, speakerToVoiceId }
  const [scriptError, setScriptError] = useState(null);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);

  const totalPictures = Array.isArray(scenes) ? scenes.length : 0;

  const scriptsReady = !!scriptData;

  // If the user turns narration OFF, don't keep script arrays around.
  // (Also prevents any follow-up work from happening.)
  useEffect(() => {
    if (includeNarration) {
      return;
    }

    setScriptData(null);
    setScriptError(null);
    setIsGeneratingScript(false);
  }, [includeNarration]);

  useEffect(() => {
    console.log("🎤 Script generation check:", {
      hasStory: !!story,
      includeNarration,
      allPicturesReady,
      scriptsReady,
      isGeneratingScript,
      hasError: !!scriptError,
      voiceMode,
      selectedVoiceProfileId,
      totalPictures,
    });

    const shouldRun =
      !!story &&
      includeNarration &&
      allPicturesReady &&
      !scriptsReady &&
      !isGeneratingScript &&
      !scriptError;

    console.log("🎤 Should run script generation?", shouldRun);

    if (!shouldRun) {
      return;
    }

    if (voiceMode === "loved" && !selectedVoiceProfileId) {
      setScriptError(
        "Loved one voices were selected, but no narrator voice was picked. Please go back and pick a voice.",
      );
      return;
    }

    let isActive = true;
    const controller = new AbortController();

    (async () => {
      try {
        console.log("🎤 Starting script generation for all 8 scenes...");

        setIsGeneratingScript(true);
        setScriptError(null);

        const scriptPayload = {
          task: "generate_script",
          voiceMode,
          voiceProfileId: voiceMode === "loved" ? selectedVoiceProfileId : null,
          characterName: story?.character_name || story?.characterName || null,
          characterPersonalityTraits:
            story?.character_personality_traits ||
            story?.characterPersonalityTraits ||
            "",
          scenes: Array.isArray(scenes)
            ? scenes.map((s) => ({
                text: s?.text || "",
              }))
            : [],
        };

        console.log("🎤 Requesting script generation...");
        const scriptRes = await fetch("/api/drafts/generate-narration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(scriptPayload),
          signal: controller.signal,
        });

        if (!scriptRes.ok) {
          const txt = await scriptRes.text().catch(() => "");
          throw new Error(
            `Could not generate script (server returned ${scriptRes.status}). ${txt}`,
          );
        }

        const scriptJson = await scriptRes.json();
        const { dialogueByScene, speakerToVoiceId } = scriptJson;

        if (!Array.isArray(dialogueByScene)) {
          throw new Error("Invalid script response from server.");
        }

        console.log("✅ Script generation completed successfully");

        if (isActive) {
          setScriptData({ dialogueByScene, speakerToVoiceId });
          setIsGeneratingScript(false);
        }
      } catch (e) {
        // If narration was toggled off mid-request, we don't want to surface an error.
        if (e?.name === "AbortError") {
          if (isActive) {
            setIsGeneratingScript(false);
          }
          return;
        }

        console.error("❌ Script generation failed:", e);
        if (!isActive) {
          return;
        }
        setScriptError(
          e?.message ||
            "Could not generate narration script right now. You can continue without audio.",
        );
        setIsGeneratingScript(false);
      }
    })();

    return () => {
      isActive = false;
      try {
        controller.abort();
      } catch {
        // ignore
      }
    };
  }, [
    allPicturesReady,
    includeNarration,
    scriptsReady,
    isGeneratingScript,
    scriptError,
    selectedVoiceProfileId,
    story,
    scenes,
    totalPictures,
    voiceMode,
  ]);

  const retryScript = () => {
    setScriptError(null);
    setScriptData(null);
  };

  return {
    scriptData,
    scriptsReady,
    isGeneratingScript,
    scriptError,
    retryScript,
  };
}
