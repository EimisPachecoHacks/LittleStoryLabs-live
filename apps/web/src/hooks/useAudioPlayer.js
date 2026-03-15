import { useState, useRef, useEffect, useCallback } from "react";

export function useAudioPlayer() {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState({ key: null, isPlaying: false });

  useEffect(() => {
    audioRef.current = new Audio();

    const audio = audioRef.current;
    const onEnded = () => setPlaying({ key: null, isPlaying: false });
    const onPause = () => setPlaying((prev) => ({ ...prev, isPlaying: false }));
    const onPlay = () => setPlaying((prev) => ({ ...prev, isPlaying: true }));

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("play", onPlay);

    return () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("play", onPlay);
      audio.pause();
    };
  }, []);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setPlaying({ key: null, isPlaying: false });
  }, []);

  const play = useCallback(
    async (key, audioUrl) => {
      const audio = audioRef.current;
      if (!audio) return;

      // If asked to play the currently playing key, toggle pause.
      if (playing.key === key && playing.isPlaying) {
        audio.pause();
        return;
      }

      // If no URL, just stop.
      if (!audioUrl) {
        pause();
        return;
      }

      audio.pause();
      setPlaying({ key, isPlaying: false });

      audio.src = audioUrl;
      await audio.play();
    },
    [pause, playing.isPlaying, playing.key],
  );

  return { playing, play, pause };
}
