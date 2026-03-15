// Plays a real (hosted) cheer/applause sound. If it can't play (browser blocks it), we do nothing.

let sharedApplauseAudio = null;

// Use a real crowd celebration clip from Google's sound library (CORS-enabled).
// (The previous URL we used was invalid and forced a synthetic fallback.)
const DEFAULT_APPLAUSE_URL =
  "https://actions.google.com/sounds/v1/crowds/female_crowd_celebration.ogg";

function getApplauseAudio(url) {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    if (!sharedApplauseAudio || sharedApplauseAudio.src !== url) {
      const a = new Audio(url);
      a.preload = "auto";
      a.crossOrigin = "anonymous";
      sharedApplauseAudio = a;
    }
    return sharedApplauseAudio;
  } catch {
    return null;
  }
}

async function playSampleApplause({ volume, url }) {
  const audio = getApplauseAudio(url || DEFAULT_APPLAUSE_URL);
  if (!audio) {
    return false;
  }

  try {
    audio.pause();
    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, volume));

    const p = audio.play();
    if (p && typeof p.then === "function") {
      await p;
    }

    // Stop applause after 5 seconds max
    setTimeout(() => {
      if (audio && !audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }
    }, 5000);

    return true;
  } catch {
    return false;
  }
}

export default async function playApplause(options = {}) {
  if (typeof window === "undefined") {
    return;
  }

  const volume =
    typeof options.volume === "number" ? Math.max(0, options.volume) : 0.5;

  const url = typeof options.url === "string" ? options.url : undefined;
  await playSampleApplause({ volume, url });
}
