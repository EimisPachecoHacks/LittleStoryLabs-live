import { useState, useRef, useCallback, useEffect } from "react";

/**
 * Browser-based voice input using the Web Speech API.
 *
 * Features:
 *   - Real-time speech-to-text transcription
 *   - Interim (live) + final transcript
 *   - Multi-language support via BCP-47 language codes
 *   - Auto-detects browser support
 *   - Graceful fallback when unsupported
 *
 * BCP-47 language mapping for SpeechRecognition:
 *   "en" → "en-US", "es" → "es-ES", etc.
 */

const LANG_MAP = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  pt: "pt-BR",
  it: "it-IT",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "zh-CN",
  ar: "ar-SA",
  hi: "hi-IN",
  ru: "ru-RU",
  nl: "nl-NL",
  pl: "pl-PL",
  sv: "sv-SE",
  tr: "tr-TR",
  th: "th-TH",
  vi: "vi-VN",
  uk: "uk-UA",
  el: "el-GR",
  he: "he-IL",
  id: "id-ID",
  ms: "ms-MY",
  ro: "ro-RO",
};

function getSpeechRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useVoiceInput({ language = "en", onResult } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const isSupported = typeof window !== "undefined" && !!getSpeechRecognition();

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Try Chrome or Edge.",
      );
      return;
    }

    // Stop any existing session
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        // ignore
      }
    }

    setError(null);
    setInterimTranscript("");
    setFinalTranscript("");
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    // Configure
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = LANG_MAP[language] || language;

    recognition.onstart = () => {
      setIsListening(true);
      console.log("[useVoiceInput] Listening started");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;

        if (result.isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      // Update both state and refs
      finalTranscriptRef.current = final;
      interimTranscriptRef.current = interim;
      setFinalTranscript(final);
      setInterimTranscript(interim);

      console.log(
        "[useVoiceInput] Transcript update - final:",
        final,
        "interim:",
        interim,
      );
    };

    recognition.onerror = (event) => {
      console.error("SpeechRecognition error:", event.error);

      if (event.error === "not-allowed") {
        setError(
          "Microphone access was denied. Please allow microphone access in your browser settings.",
        );
      } else if (event.error === "no-speech") {
        // This is normal — just means silence was detected
        setError(null);
      } else if (event.error === "network") {
        setError("Network error — voice input needs an internet connection.");
      } else {
        setError("Could not hear you. Please try again.");
      }

      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      console.log("[useVoiceInput] Recognition ended");
      setIsListening(false);

      // Collect the full accumulated transcript from refs (not stale state)
      const fullText = (
        finalTranscriptRef.current +
        " " +
        interimTranscriptRef.current
      ).trim();

      console.log("[useVoiceInput] Full accumulated text:", fullText);

      // Clear the transcript states and refs
      setFinalTranscript("");
      setInterimTranscript("");
      finalTranscriptRef.current = "";
      interimTranscriptRef.current = "";

      recognitionRef.current = null;

      // Fire the callback with the accumulated text
      if (fullText && onResult) {
        console.log("[useVoiceInput] Calling onResult with:", fullText);
        // Use setTimeout to ensure state updates don't block the callback
        setTimeout(() => {
          onResult(fullText);
        }, 0);
      } else if (!fullText) {
        console.log("[useVoiceInput] No transcript to send (silence or error)");
      }
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition:", e);
      setError("Could not start voice input. Please try again.");
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [language, onResult]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop(); // triggers onend which fires onResult
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // The "live" transcript is the combination of finalized + interim text
  const liveTranscript = (finalTranscript + " " + interimTranscript).trim();

  return {
    isListening,
    isSupported,
    liveTranscript,
    error,
    startListening,
    stopListening,
    toggleListening,
  };
}
