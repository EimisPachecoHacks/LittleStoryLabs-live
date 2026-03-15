import { useEffect, useState } from "react";

const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";
const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

function getStorage() {
  if (typeof window === "undefined") return null;
  // Creation hooks write to sessionStorage, so check it first.
  // Fall back to localStorage for backwards compatibility.
  try {
    return window.sessionStorage;
  } catch {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
}

export function useDraftStory() {
  const [draft, setDraft] = useState(null);
  const [draftLoadError, setDraftLoadError] = useState(null);
  const [imagesPopulated, setImagesPopulated] = useState(false);

  useEffect(() => {
    try {
      const storage = getStorage();
      if (!storage) {
        setDraft(null);
        setDraftLoadError("No draft story found. Please create a new one.");
        setImagesPopulated(true);
        return;
      }
      const raw = storage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) {
        setDraft(null);
        setDraftLoadError("No draft story found. Please create a new one.");
        setImagesPopulated(true);
        return;
      }
      const parsed = JSON.parse(raw);

      console.log("📖 Draft story loaded from storage:", parsed);

      // FIX: If draft.voiceOptions is missing, try to merge from VOICE_OPTIONS_KEY.
      let merged = parsed;
      if (!parsed?.voiceOptions) {
        try {
          const rawVoice = storage.getItem(VOICE_OPTIONS_KEY);
          if (rawVoice) {
            const parsedVoice = JSON.parse(rawVoice);
            merged = {
              ...parsed,
              voiceOptions: {
                includeNarration: !!parsedVoice?.includeNarration,
                voiceMode:
                  parsedVoice?.voiceMode === "loved" ? "loved" : "default",
                selectedVoiceProfileId: parsedVoice?.selectedVoiceProfileId
                  ? Number(parsedVoice.selectedVoiceProfileId)
                  : null,
              },
            };
          }
        } catch {
          // ignore
        }
      }

      setDraft(merged);
      setDraftLoadError(null);
      setImagesPopulated(true);
    } catch (e) {
      console.error(e);
      setDraft(null);
      setDraftLoadError(
        "Could not read the draft story. Please create a new one.",
      );
      setImagesPopulated(true);
    }
  }, []);

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        const storage = getStorage();
        if (storage) {
          storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearDraft = () => {
    try {
      const storage = getStorage();
      if (storage) {
        storage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
    setDraft(null);
  };

  return {
    draft,
    draftLoadError,
    setDraft,
    updateDraft,
    clearDraft,
    imagesPopulated,
  };
}
