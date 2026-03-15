import { useState, useRef, useCallback, useEffect } from "react";

export function useVoiceRecording() {
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  const [recordingState, setRecordingState] = useState({
    status: "idle", // idle | recording | ready
    seconds: 0,
    audioUrl: null,
    file: null,
    error: null,
  });

  const canRecord =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined";

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      try {
        if (mediaRecorderRef.current) {
          mediaRecorderRef.current.ondataavailable = null;
          mediaRecorderRef.current.onstop = null;
        }
      } catch {
        // ignore
      }
      try {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        }
      } catch {
        // ignore
      }
      try {
        if (recordingState?.audioUrl) {
          URL.revokeObjectURL(recordingState.audioUrl);
        }
      } catch {
        // ignore
      }
    };
  }, [recordingState?.audioUrl]);

  const discardRecording = useCallback(() => {
    try {
      if (recordingState?.audioUrl) {
        URL.revokeObjectURL(recordingState.audioUrl);
      }
    } catch {
      // ignore
    }
    setRecordingState({
      status: "idle",
      seconds: 0,
      audioUrl: null,
      file: null,
      error: null,
    });
  }, [recordingState?.audioUrl]);

  const startRecording = useCallback(async () => {
    if (!canRecord) {
      setRecordingState((prev) => ({
        ...prev,
        error: "Recording isn't supported in this browser.",
      }));
      return;
    }

    // Reset any previous recording
    discardRecording();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      recordingChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          recordingChunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = () => {
        try {
          const blob = new Blob(recordingChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });

          const ext = blob.type.includes("webm") ? "webm" : "wav";
          const file = new File([blob], `voice-sample.${ext}`, {
            type: blob.type || "audio/webm",
          });

          const audioUrl = URL.createObjectURL(blob);

          setRecordingState({
            status: "ready",
            seconds: 0,
            audioUrl,
            file,
            error: null,
          });
        } catch (e) {
          console.error(e);
          setRecordingState({
            status: "idle",
            seconds: 0,
            audioUrl: null,
            file: null,
            error: "Could not finish recording.",
          });
        } finally {
          try {
            if (mediaStreamRef.current) {
              mediaStreamRef.current.getTracks().forEach((t) => t.stop());
            }
          } catch {
            // ignore
          }
          mediaStreamRef.current = null;
          mediaRecorderRef.current = null;
          recordingChunksRef.current = [];
        }
      };

      recorder.start();

      setRecordingState({
        status: "recording",
        seconds: 0,
        audioUrl: null,
        file: null,
        error: null,
      });

      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      recordingTimerRef.current = setInterval(() => {
        setRecordingState((prev) => {
          if (prev.status !== "recording") return prev;
          return { ...prev, seconds: prev.seconds + 1 };
        });
      }, 1000);
    } catch (e) {
      console.error(e);
      setRecordingState((prev) => ({
        ...prev,
        status: "idle",
        error:
          e?.message ||
          "Microphone permission was denied. Please allow microphone access.",
      }));
    }
  }, [canRecord, discardRecording]);

  const stopRecording = useCallback(() => {
    try {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }
    } catch (e) {
      console.error(e);
      setRecordingState((prev) => ({
        ...prev,
        status: "idle",
        error: "Could not stop recording.",
      }));
    }
  }, []);

  return {
    recordingState,
    canRecord,
    startRecording,
    stopRecording,
    discardRecording,
  };
}
