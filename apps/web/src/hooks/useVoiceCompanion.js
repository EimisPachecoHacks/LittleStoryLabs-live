import { useState, useRef, useCallback, useEffect } from "react";
import {
  FUNCTION_DECLARATIONS,
  DESTINATION_MAP,
  DESTINATION_LABELS,
  PAGE_DESCRIPTIONS,
  buildSystemPrompt,
} from "./companionFunctions";

/**
 * useVoiceCompanion — Real-time voice companion using Gemini Live API
 * WITH full function calling support for voice-controlled navigation!
 *
 * Flow:
 *   1. Tap angel → fetch config from backend → open WebSocket → start mic
 *   2. Stream mic audio (PCM 16kHz) to Gemini via WebSocket
 *   3. Receive audio chunks (PCM 24kHz) from Gemini, play in real-time
 *   4. When Gemini calls a function (navigate, fetch data), execute it client-side
 *   5. Send function results back to Gemini → it speaks the result naturally
 *   6. Natural back-and-forth conversation with interruption support
 *   7. Tap again → close session
 */

const STATES = {
  IDLE: "idle",
  CONNECTING: "connecting",
  LISTENING: "listening",
  SPEAKING: "speaking",
};

const SEND_SAMPLE_RATE = 16000;
const RECEIVE_SAMPLE_RATE = 24000;
const BUFFER_SIZE = 4096;

// ─── Audio conversion utilities ───

function float32ToInt16(float32Array) {
  const int16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16;
}

function int16ToFloat32(int16Array) {
  const float32 = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32[i] = int16Array[i] / 0x8000;
  }
  return float32;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// ─── Hook ───

export function useVoiceCompanion({ kidName, kidPronouns, enabled }) {
  const [state, setState] = useState(STATES.IDLE);
  const [error, setError] = useState(null);
  const [lastResponse, setLastResponse] = useState("");
  const [transcript, setTranscript] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null); // e.g. { type: "navigate", label: "Opening drawing studio..." }

  // Refs for cleanup
  const wsRef = useRef(null);
  const micStreamRef = useRef(null);
  const captureContextRef = useRef(null);
  const processorRef = useRef(null);
  const playbackContextRef = useRef(null);
  const playbackTimeRef = useRef(0);
  const stateRef = useRef(STATES.IDLE);
  const setupCompleteRef = useRef(false);
  const sourceNodeRef = useRef(null);
  const silentGainRef = useRef(null);
  const connectTimeoutRef = useRef(null);
  const actionFeedbackTimerRef = useRef(null);

  // Keep state ref in sync
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ─── Show action feedback briefly ───

  const showActionFeedback = useCallback((type, label) => {
    setActionFeedback({ type, label });
    // Clear after a few seconds
    if (actionFeedbackTimerRef.current) {
      clearTimeout(actionFeedbackTimerRef.current);
    }
    actionFeedbackTimerRef.current = setTimeout(() => {
      setActionFeedback(null);
    }, 4000);
  }, []);

  // ─── Function executors (client-side) ───

  const executeFunction = useCallback(
    async (functionName, args) => {
      console.log(
        `[VoiceCompanion] ⚡ Executing function: ${functionName}`,
        args,
      );

      try {
        switch (functionName) {
          case "navigate_to": {
            const destination = args?.destination;
            const path = DESTINATION_MAP[destination];
            const label = DESTINATION_LABELS[destination];

            if (!path) {
              return {
                success: false,
                error: `Unknown destination: ${destination}`,
              };
            }

            // Already-here detection — don't reload if we're already on this page
            const currentPath = window.location.pathname;
            if (currentPath === path) {
              console.log(
                `[VoiceCompanion] 📍 Already on ${path} — skipping navigation`,
              );
              return {
                success: true,
                alreadyHere: true,
                message: `The child is ALREADY on ${label}. Do NOT navigate. Instead, tell them playfully that they're already here and describe what they can do on this page.`,
                currentPage: path,
              };
            }

            showActionFeedback("navigate", `Going to ${label}... ✨`);
            console.log(`[VoiceCompanion] 🧭 Navigating to ${path} (${label})`);

            // Navigate!
            window.location.href = path;

            return {
              success: true,
              alreadyHere: false,
              message: `Navigated to ${label}. The page is now loading.`,
              currentPage: path,
            };
          }

          case "go_back": {
            showActionFeedback("navigate", "Going back... ✨");
            console.log("[VoiceCompanion] ⬅️ Going back");

            window.history.back();

            return {
              success: true,
              message: "Went back to the previous page",
            };
          }

          case "get_my_buddies": {
            showActionFeedback("fetch", "Checking your buddies... 🐾");
            console.log("[VoiceCompanion] 🐾 Fetching buddies...");

            const res = await fetch("/api/characters?type=buddy");
            if (!res.ok) {
              throw new Error("Failed to fetch buddies");
            }
            const data = await res.json();
            const buddies = data?.characters || [];

            if (buddies.length === 0) {
              return {
                success: true,
                buddies: [],
                message:
                  "The child has no buddy characters yet. Suggest they paint one!",
              };
            }

            const buddyList = buddies.map((b) => ({
              id: b.id,
              name: b.name,
              description: b.description || "A magical buddy",
            }));

            return {
              success: true,
              count: buddyList.length,
              buddies: buddyList,
              message: `Found ${buddyList.length} buddies!`,
            };
          }

          case "get_my_stories": {
            showActionFeedback("fetch", "Looking at your stories... 📚");
            console.log("[VoiceCompanion] 📚 Fetching stories...");

            const res = await fetch("/api/stories");
            if (!res.ok) {
              throw new Error("Failed to fetch stories");
            }
            const data = await res.json();
            const stories = data?.stories || [];

            if (stories.length === 0) {
              return {
                success: true,
                stories: [],
                message:
                  "The child has no saved stories yet. Suggest they create one!",
              };
            }

            const storyList = stories.slice(0, 10).map((s) => ({
              id: s.id,
              title: s.title,
              characterName: s.character_name || "a buddy",
              lessonTitle: s.lesson_title || "an adventure",
            }));

            return {
              success: true,
              count: stories.length,
              stories: storyList,
              message: `Found ${stories.length} stories!`,
            };
          }

          case "read_story": {
            const storyId = args?.story_id;
            if (!storyId) {
              return {
                success: false,
                error: "No story ID provided",
              };
            }

            showActionFeedback("navigate", "Opening your story... 📖✨");
            console.log(`[VoiceCompanion] 📖 Opening story #${storyId}`);

            window.location.href = `/story/${storyId}`;

            return {
              success: true,
              message: `Opened story #${storyId} for reading`,
            };
          }

          case "describe_current_page": {
            const currentPath = window.location.pathname;
            let description = PAGE_DESCRIPTIONS[currentPath];

            if (!description) {
              // Try partial matches
              if (currentPath.startsWith("/story/preview")) {
                description =
                  "This is the Story Preview! The kid's new story is being created with pictures and narration. They can flip through the pages as they're generated.";
              } else if (currentPath.startsWith("/story/")) {
                description =
                  "This is the Story Reader! The kid can read their story page by page, see the beautiful illustrations, and listen to narration.";
              } else {
                description =
                  "This is a page in the app. The kid can explore or ask me for help navigating!";
              }
            }

            return {
              success: true,
              currentPage: currentPath,
              description: description,
            };
          }

          default: {
            console.warn(`[VoiceCompanion] Unknown function: ${functionName}`);
            return {
              success: false,
              error: `Unknown function: ${functionName}`,
            };
          }
        }
      } catch (err) {
        console.error(`[VoiceCompanion] Function ${functionName} failed:`, err);
        return {
          success: false,
          error: err.message || "Something went wrong",
        };
      }
    },
    [showActionFeedback],
  );

  // ─── Send tool response back to Gemini ───

  const sendToolResponse = useCallback(
    (ws, functionCallId, functionName, result) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        console.warn(
          "[VoiceCompanion] Cannot send tool response — WS not open",
        );
        return;
      }

      // Use the toolResponse format (confirmed working for Live API WebSocket)
      const toolResponseMsg = {
        toolResponse: {
          functionResponses: [
            {
              id: functionCallId,
              name: functionName,
              response: result,
            },
          ],
        },
      };

      console.log(
        "[VoiceCompanion] 📤 Sending toolResponse:",
        JSON.stringify(toolResponseMsg).slice(0, 200),
      );

      try {
        ws.send(JSON.stringify(toolResponseMsg));
      } catch (e) {
        console.error("[VoiceCompanion] Failed to send tool response:", e);

        // Fallback: try the clientContent format (workaround from community)
        try {
          const fallbackMsg = {
            clientContent: {
              turns: [
                {
                  role: "user",
                  parts: [
                    {
                      functionResponse: {
                        name: functionName,
                        response: {
                          output: result,
                        },
                      },
                    },
                  ],
                },
              ],
              turnComplete: true,
            },
          };
          ws.send(JSON.stringify(fallbackMsg));
          console.log(
            "[VoiceCompanion] Sent fallback clientContent tool response",
          );
        } catch (e2) {
          console.error(
            "[VoiceCompanion] Fallback tool response also failed:",
            e2,
          );
        }
      }
    },
    [],
  );

  // ─── Handle toolCall messages from Gemini ───

  const handleToolCall = useCallback(
    async (toolCallMsg) => {
      const functionCalls = toolCallMsg?.functionCalls || [];

      if (functionCalls.length === 0) {
        console.warn("[VoiceCompanion] toolCall with no functionCalls");
        return;
      }

      console.log(
        `[VoiceCompanion] 🔧 Received ${functionCalls.length} function call(s)`,
      );

      const ws = wsRef.current;

      for (const fc of functionCalls) {
        const functionName = fc.name;
        const functionArgs = fc.args || {};
        const functionCallId = fc.id || functionName;

        console.log(
          `[VoiceCompanion] ▶️ Function: ${functionName}(${JSON.stringify(functionArgs)})`,
        );

        // Execute the function
        const result = await executeFunction(functionName, functionArgs);

        // Send result back to Gemini
        sendToolResponse(ws, functionCallId, functionName, result);
      }
    },
    [executeFunction, sendToolResponse],
  );

  // ─── Cleanup everything ───

  const cleanup = useCallback(() => {
    console.log("[VoiceCompanion] Cleaning up session...");

    // Clear timers
    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
    if (actionFeedbackTimerRef.current) {
      clearTimeout(actionFeedbackTimerRef.current);
      actionFeedbackTimerRef.current = null;
    }

    // Stop mic capture
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch (e) {
        // ignore
      }
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch (e) {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch (e) {
        // ignore
      }
      silentGainRef.current = null;
    }
    if (captureContextRef.current) {
      captureContextRef.current.close().catch(() => {});
      captureContextRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    // Stop playback
    if (playbackContextRef.current) {
      playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
    }

    // Close WebSocket
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (e) {
        // ignore
      }
      wsRef.current = null;
    }

    setupCompleteRef.current = false;
    playbackTimeRef.current = 0;
    setActionFeedback(null);
    setState(STATES.IDLE);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  // ─── Play received audio chunk ───

  const playAudioChunk = useCallback((base64Data) => {
    try {
      if (
        !playbackContextRef.current ||
        playbackContextRef.current.state === "closed"
      ) {
        playbackContextRef.current = new AudioContext({
          sampleRate: RECEIVE_SAMPLE_RATE,
        });
        playbackTimeRef.current = 0;
      }

      const ctx = playbackContextRef.current;

      // Resume context if suspended (autoplay policy)
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const arrayBuf = base64ToArrayBuffer(base64Data);
      const int16 = new Int16Array(arrayBuf);
      const float32 = int16ToFloat32(int16);

      const audioBuffer = ctx.createBuffer(
        1,
        float32.length,
        RECEIVE_SAMPLE_RATE,
      );
      audioBuffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const currentTime = ctx.currentTime;
      const startTime = Math.max(currentTime, playbackTimeRef.current);
      source.start(startTime);
      playbackTimeRef.current = startTime + audioBuffer.duration;
    } catch (e) {
      console.error("[VoiceCompanion] Audio playback error:", e);
    }
  }, []);

  // ─── Stop pending playback (for interruptions) ───

  const clearPlaybackQueue = useCallback(() => {
    if (
      playbackContextRef.current &&
      playbackContextRef.current.state !== "closed"
    ) {
      playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
      playbackTimeRef.current = 0;
    }
  }, []);

  // ─── Start mic capture and stream to WebSocket ───

  const startMicCapture = useCallback((stream) => {
    console.log("[VoiceCompanion] Starting mic capture...");

    const audioContext = new AudioContext({ sampleRate: SEND_SAMPLE_RATE });
    captureContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    sourceNodeRef.current = source;

    // ScriptProcessor for raw PCM access
    const processor = audioContext.createScriptProcessor(BUFFER_SIZE, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      const ws = wsRef.current;
      if (
        !ws ||
        ws.readyState !== WebSocket.OPEN ||
        !setupCompleteRef.current
      ) {
        return;
      }

      const pcmFloat = e.inputBuffer.getChannelData(0);
      const int16 = float32ToInt16(pcmFloat);
      const base64 = arrayBufferToBase64(int16.buffer);

      try {
        ws.send(
          JSON.stringify({
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: "audio/pcm;rate=" + SEND_SAMPLE_RATE,
                  data: base64,
                },
              ],
            },
          }),
        );
      } catch (sendErr) {
        console.error("[VoiceCompanion] Failed to send audio:", sendErr);
      }
    };

    source.connect(processor);

    // Connect through a silent gain node so the processor fires
    // but doesn't play the mic input through speakers
    const silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    processor.connect(silentGain);
    silentGain.connect(audioContext.destination);
    silentGainRef.current = silentGain;

    console.log("[VoiceCompanion] Mic capture active");
  }, []);

  // ─── Start a live session ───

  const startSession = useCallback(async () => {
    if (stateRef.current !== STATES.IDLE) {
      console.warn("[VoiceCompanion] Already in a session");
      return;
    }

    setError(null);
    setLastResponse("");
    setTranscript("");
    setActionFeedback(null);
    setState(STATES.CONNECTING);

    try {
      // 1. Get mic access first (triggers permission prompt early)
      console.log("[VoiceCompanion] Requesting mic access...");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;
      console.log("[VoiceCompanion] Mic access granted");

      // 2. Fetch config from backend
      console.log("[VoiceCompanion] Fetching live config...");
      const configRes = await fetch("/api/agents/companion/live-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kidName: kidName || "buddy",
          kidPronouns: kidPronouns || "they/them",
          currentPath: window.location.pathname,
        }),
      });

      if (!configRes.ok) {
        const errData = await configRes.json().catch(() => ({}));
        throw new Error(
          errData?.error || "Config request failed (" + configRes.status + ")",
        );
      }

      const config = await configRes.json();
      const wsUrl = config.wsUrl;
      const model = config.model;
      const voice = config.voice;

      // Build system prompt client-side using shared function declarations data
      const systemPrompt = buildSystemPrompt({
        name: config.kidName,
        pronouns: config.kidPronouns,
        pageName: config.pageName,
        pronounSubject: config.pronounSubject,
        kidAge: config.kidAge || null,
      });

      console.log("[VoiceCompanion] Config received, voice:", voice);

      // 3. Open WebSocket to Gemini Live API
      console.log("[VoiceCompanion] Opening WebSocket...");
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // Timeout for connection
      connectTimeoutRef.current = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          console.error("[VoiceCompanion] WebSocket connection timeout");
          ws.close();
          setError("Connection timed out. Try again!");
          cleanup();
        }
      }, 15000);

      ws.onopen = () => {
        if (connectTimeoutRef.current) {
          clearTimeout(connectTimeoutRef.current);
          connectTimeoutRef.current = null;
        }
        console.log("[VoiceCompanion] WebSocket connected, sending setup...");

        // Send setup message — NOW WITH FUNCTION DECLARATIONS! ✨
        const setupMsg = {
          setup: {
            model: model,
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: voice,
                  },
                },
              },
            },
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            tools: [
              {
                functionDeclarations: FUNCTION_DECLARATIONS,
              },
            ],
            realtimeInputConfig: {
              automaticActivityDetection: {
                disabled: false,
              },
            },
          },
        };

        ws.send(JSON.stringify(setupMsg));
        console.log(
          "[VoiceCompanion] Setup message sent with",
          FUNCTION_DECLARATIONS.length,
          "function declarations",
        );
      };

      ws.onmessage = async (event) => {
        try {
          // Gemini Live API sends messages as Blob (binary frames)
          let rawData = event.data;
          if (rawData instanceof Blob) {
            rawData = await rawData.text();
          }

          const msg = JSON.parse(rawData);

          // Setup complete — start streaming mic
          if (msg.setupComplete !== undefined) {
            console.log(
              "[VoiceCompanion] ✅ Setup complete! Starting mic capture...",
            );
            setupCompleteRef.current = true;
            startMicCapture(stream);
            setState(STATES.LISTENING);

            // Send an initial greeting trigger so the angel speaks first
            const childName = config.kidName || "buddy";
            ws.send(
              JSON.stringify({
                clientContent: {
                  turns: [
                    {
                      role: "user",
                      parts: [
                        {
                          text:
                            "[The child just tapped on their little angel companion. Say hi to " +
                            childName +
                            " warmly and ask what they'd like to do! Keep it to one short excited sentence. You have magical powers to navigate the app for them — mention that you can help them create stories, paint buddies, or read their library!]",
                        },
                      ],
                    },
                  ],
                  turnComplete: true,
                },
              }),
            );
            return;
          }

          // ─── TOOL CALL — Gemini wants to call a function! ───
          if (msg.toolCall) {
            console.log(
              "[VoiceCompanion] 🪄 TOOL CALL received!",
              JSON.stringify(msg.toolCall).slice(0, 300),
            );
            await handleToolCall(msg.toolCall);
            return;
          }

          // ─── Server content (model turn with audio or function call parts) ───
          if (msg.serverContent) {
            const serverContent = msg.serverContent;

            // Model is speaking — play audio chunks
            if (serverContent.modelTurn && serverContent.modelTurn.parts) {
              const parts = serverContent.modelTurn.parts;

              // Check for functionCall parts (alternative format)
              let hasFunctionCall = false;
              for (const part of parts) {
                if (part.functionCall) {
                  hasFunctionCall = true;
                  console.log(
                    "[VoiceCompanion] 🪄 functionCall in modelTurn part:",
                    part.functionCall,
                  );

                  const fc = part.functionCall;
                  const result = await executeFunction(fc.name, fc.args || {});

                  // Send response back using clientContent format (more reliable for this path)
                  if (ws && ws.readyState === WebSocket.OPEN) {
                    const responseMsg = {
                      toolResponse: {
                        functionResponses: [
                          {
                            id: fc.id || fc.name,
                            name: fc.name,
                            response: result,
                          },
                        ],
                      },
                    };
                    ws.send(JSON.stringify(responseMsg));
                    console.log(
                      "[VoiceCompanion] 📤 Sent function response for",
                      fc.name,
                    );
                  }
                }
              }

              // If there were no function calls, process audio/text as normal
              if (!hasFunctionCall) {
                if (stateRef.current !== STATES.SPEAKING) {
                  setState(STATES.SPEAKING);
                }

                for (const part of parts) {
                  if (part.inlineData && part.inlineData.data) {
                    playAudioChunk(part.inlineData.data);
                  }
                  if (part.text) {
                    setLastResponse((prev) => prev + part.text);
                  }
                }
              }
            }

            // Turn complete — model finished speaking, back to listening
            if (serverContent.turnComplete) {
              console.log("[VoiceCompanion] Turn complete");
              setTimeout(() => {
                if (stateRef.current === STATES.SPEAKING) {
                  setState(STATES.LISTENING);
                }
              }, 500);
            }

            // Interrupted — model was cut off by user speaking
            if (serverContent.interrupted) {
              console.log("[VoiceCompanion] Model interrupted by user");
              clearPlaybackQueue();
              setState(STATES.LISTENING);
            }
          }
        } catch (parseErr) {
          console.error("[VoiceCompanion] Failed to parse message:", parseErr);
        }
      };

      ws.onerror = () => {
        if (connectTimeoutRef.current) {
          clearTimeout(connectTimeoutRef.current);
          connectTimeoutRef.current = null;
        }
        console.error("[VoiceCompanion] WebSocket error");
        setError("Connection error. Try again!");
        cleanup();
      };

      ws.onclose = (e) => {
        if (connectTimeoutRef.current) {
          clearTimeout(connectTimeoutRef.current);
          connectTimeoutRef.current = null;
        }
        console.log("[VoiceCompanion] WebSocket closed:", e.code, e.reason);

        if (stateRef.current !== STATES.IDLE) {
          if (e.code !== 1000) {
            setError("Connection ended. Tap to reconnect!");
          }
          cleanup();
        }
      };
    } catch (e) {
      console.error("[VoiceCompanion] Start session error:", e);

      if (e.name === "NotAllowedError") {
        setError("Please allow microphone access to talk to me! 🎤");
      } else if (e.name === "NotFoundError") {
        setError("No microphone found! 🎤");
      } else {
        setError(e.message || "Could not start voice session");
      }

      cleanup();
    }
  }, [
    kidName,
    kidPronouns,
    cleanup,
    startMicCapture,
    playAudioChunk,
    clearPlaybackQueue,
    handleToolCall,
    executeFunction,
  ]);

  // ─── Toggle: tap to start/stop session ───

  const toggle = useCallback(() => {
    console.log("[VoiceCompanion] toggle() — current state:", stateRef.current);

    if (stateRef.current === STATES.IDLE) {
      startSession();
    } else {
      // Any active state → close session
      cleanup();
    }
  }, [startSession, cleanup]);

  // ─── Public API ───

  const isSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function";

  return {
    state,
    isIdle: state === STATES.IDLE,
    isConnecting: state === STATES.CONNECTING,
    isListening: state === STATES.LISTENING,
    isThinking: state === STATES.CONNECTING,
    isSpeaking: state === STATES.SPEAKING,
    transcript,
    lastResponse,
    error,
    isSupported,
    actionFeedback,
    toggle,
    cancel: cleanup,
    startListening: startSession,
    finishListening: cleanup,
  };
}
