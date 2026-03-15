import { useState, useRef, useCallback, useEffect } from "react";

/**
 * useFingerDrawing — MediaPipe GestureRecognizer for canvas drawing
 *
 * Uses the ML-based GestureRecognizer instead of raw landmark math.
 * The model natively classifies: Closed_Fist, Open_Palm, Pointing_Up,
 * Thumb_Down, Thumb_Up, Victory, ILoveYou — far more reliably than
 * manual distance/angle heuristics.
 *
 * GESTURES (action gestures require 3-second hold to confirm):
 * ✏️ Pointing_Up (index finger)  → Draw (INSTANT — no delay)
 * ✌️ Victory (peace sign)        → Small brush (3s hold, 🔵 blue ring)
 * 🤟 ILoveYou (three fingers)    → Large brush (3s hold, 🔵 blue ring)
 * 🖐️ Open_Palm                   → Eraser (3s hold, 🔴 red ring)
 * ✊ Closed_Fist                  → Undo (3s hold, 🟠 orange ring)
 * 👍 Thumb_Up                    → Generate (3s hold, 🟢 green ring)
 * 👎 Thumb_Down / None           → Pause / idle (instant)
 */

const WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const GESTURE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

const CONFIRM_DELAY_MS = 3000;

// Landmark index for fingertip tracking (drawing position)
const INDEX_TIP = 8;

const GESTURE_COLORS = {
  brush_small: "#3B82F6",
  brush_large: "#3B82F6",
  eraser: "#EF4444",
  fist: "#F59E0B",
  thumbs_up: "#22C55E",
};

const DELAYED_GESTURES = new Set([
  "eraser",
  "brush_small",
  "brush_large",
  "fist",
  "thumbs_up",
]);

/**
 * Map MediaPipe's ML gesture categories to our app actions.
 * The ML model handles all the tricky distinction (fist vs thumbs up, etc.)
 */
function mapGesture(gestureCategory) {
  if (!gestureCategory)
    return { type: "idle", description: "Show a finger to draw" };

  const name = gestureCategory.categoryName;
  const score = gestureCategory.score;

  // Require minimum confidence to avoid flickers
  if (score < 0.5) return { type: "idle", description: "Hold still..." };

  switch (name) {
    case "Pointing_Up":
      return { type: "draw", description: "Drawing ✏️" };
    case "Victory":
      return { type: "brush_small", description: "Small Brush ✌️" };
    case "ILoveYou":
      return { type: "brush_large", description: "Large Brush 🤟" };
    case "Open_Palm":
      return { type: "eraser", description: "Eraser 🖐️" };
    case "Closed_Fist":
      return { type: "fist", description: "Undo ✊" };
    case "Thumb_Up":
      return { type: "thumbs_up", description: "Generate 👍" };
    case "Thumb_Down":
      return { type: "idle", description: "Paused 👎" };
    case "None":
      return { type: "idle", description: "Show a gesture..." };
    default:
      return { type: "idle", description: "Show a finger to draw" };
  }
}

// ─── Overlay drawing helpers ────────────────────────────────────

function drawCrayon(ctx, x, y, color, scale) {
  const s = scale || 1.8;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Graphite point
  ctx.fillStyle = "#2d2d2d";
  ctx.beginPath();
  ctx.moveTo(-3, -5);
  ctx.lineTo(3, -5);
  ctx.lineTo(0, 2);
  ctx.closePath();
  ctx.fill();

  // Colored cone
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-5, -12);
  ctx.lineTo(5, -12);
  ctx.lineTo(3, -5);
  ctx.lineTo(-3, -5);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.lineTo(6, -42);
  ctx.lineTo(5, -12);
  ctx.lineTo(-5, -12);
  ctx.closePath();
  ctx.fill();

  // Paper wrapper
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.moveTo(-6, -36);
  ctx.lineTo(6, -36);
  ctx.lineTo(6, -24);
  ctx.lineTo(-6, -24);
  ctx.closePath();
  ctx.fill();

  // Wrapper lines
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-6, -36);
  ctx.lineTo(6, -36);
  ctx.moveTo(-6, -24);
  ctx.lineTo(6, -24);
  ctx.stroke();

  // Top cap
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -42, 6, Math.PI, 0);
  ctx.fill();

  // Outline
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.lineTo(-5, -12);
  ctx.lineTo(-3, -5);
  ctx.lineTo(0, 2);
  ctx.lineTo(3, -5);
  ctx.lineTo(5, -12);
  ctx.lineTo(6, -42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -42, 6, Math.PI, 0);
  ctx.stroke();

  ctx.restore();
}

function drawEraser(ctx, x, y, scale) {
  const s = scale || 1.8;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Body
  ctx.fillStyle = "#F9A8D4";
  ctx.beginPath();
  ctx.moveTo(-10, -30);
  ctx.lineTo(10, -30);
  ctx.lineTo(10, -5);
  ctx.lineTo(-10, -5);
  ctx.closePath();
  ctx.fill();

  // Rubber tip
  ctx.fillStyle = "#EC4899";
  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.lineTo(10, -5);
  ctx.lineTo(8, 2);
  ctx.lineTo(-8, 2);
  ctx.closePath();
  ctx.fill();

  // Metal band
  ctx.fillStyle = "#A0AEC0";
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(10, -12);
  ctx.lineTo(10, -5);
  ctx.lineTo(-10, -5);
  ctx.closePath();
  ctx.fill();

  // Band ridges
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 0.8;
  for (let ly = -11; ly <= -6; ly += 2.5) {
    ctx.beginPath();
    ctx.moveTo(-10, ly);
    ctx.lineTo(10, ly);
    ctx.stroke();
  }

  // "ERASER" label
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "bold 5px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ERASER", 0, -18);

  // Outline
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-10, -30);
  ctx.lineTo(10, -30);
  ctx.lineTo(10, -5);
  ctx.lineTo(8, 2);
  ctx.lineTo(-8, 2);
  ctx.lineTo(-10, -5);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

function drawConfirmationRing(ctx, x, y, progress, color, confirmed) {
  const radius = 38;
  const lineWidth = 6;

  // Background ring
  ctx.strokeStyle = "rgba(200,200,200,0.35)";
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y - 50, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Progress arc
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.beginPath();
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + Math.PI * 2 * progress;
  ctx.arc(x, y - 50, radius, startAngle, endAngle);
  ctx.stroke();
  ctx.lineCap = "butt";

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (confirmed) {
    ctx.fillStyle = color;
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("✓", x, y - 50);
  } else {
    const secsLeft = Math.ceil((1 - progress) * (CONFIRM_DELAY_MS / 1000));
    ctx.fillStyle = color;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(`${secsLeft}`, x, y - 50);
  }
}

// ─── Hook ──────────────────────────────────────────────────────

export function useFingerDrawing({
  canvasRef,
  currentColor,
  brushSize,
  saveToHistory,
  onBrushSizeChange,
  onUndo,
  onSave,
}) {
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFingerDown, setIsFingerDown] = useState(false);
  const [currentGesture, setCurrentGesture] = useState(null);

  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const gestureRecognizerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastPosRef = useRef(null);
  const wasDrawingRef = useRef(false);
  const historySavedRef = useRef(false);
  const gestureRef = useRef(null);
  const frameCountRef = useRef(0);

  const gestureHoldStartRef = useRef(null);
  const gestureActionFiredRef = useRef(false);
  const eraserModeActiveRef = useRef(false);

  const currentColorRef = useRef(currentColor);
  const brushSizeRef = useRef(brushSize);

  useEffect(() => {
    currentColorRef.current = currentColor;
  }, [currentColor]);
  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);

  const cleanup = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (gestureRecognizerRef.current) {
      try {
        gestureRecognizerRef.current.close();
      } catch {}
      gestureRecognizerRef.current = null;
    }

    setIsActive(false);
    setIsFingerDown(false);
    setCurrentGesture(null);
    lastPosRef.current = null;
    wasDrawingRef.current = false;
    historySavedRef.current = false;
    gestureRef.current = null;
    frameCountRef.current = 0;
    gestureHoldStartRef.current = null;
    gestureActionFiredRef.current = false;
    eraserModeActiveRef.current = false;
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const loadMediaPipe = useCallback(async () => {
    const { FilesetResolver, GestureRecognizer } = await import(
      /* webpackIgnore: true */
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs"
    );
    const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
    return await GestureRecognizer.createFromOptions(vision, {
      baseOptions: { modelAssetPath: GESTURE_MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }, []);

  /**
   * The detection loop reads overlayCanvasRef.current on EVERY frame
   * instead of capturing it once at start. This way it works even if
   * the overlay <canvas> mounts after the loop begins.
   */
  const startDetectionLoop = useCallback(() => {
    const video = videoRef.current;
    const drawCanvas = canvasRef.current;
    const gestureRecognizer = gestureRecognizerRef.current;

    if (!video || !drawCanvas || !gestureRecognizer) {
      console.error("[FingerDraw] Missing refs for detection loop");
      return;
    }

    const drawCtx = drawCanvas.getContext("2d", { willReadFrequently: true });

    let lastTimestamp = -1;
    const ERASER_SIZE = 40;

    const connections = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [0, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [0, 13],
      [13, 14],
      [14, 15],
      [15, 16],
      [0, 17],
      [17, 18],
      [18, 19],
      [19, 20],
      [5, 9],
      [9, 13],
      [13, 17],
    ];

    const detect = () => {
      if (!gestureRecognizerRef.current) return;
      rafRef.current = requestAnimationFrame(detect);
      if (video.readyState < 2) return;

      const now = performance.now();
      if (now === lastTimestamp) return;
      lastTimestamp = now;
      frameCountRef.current++;

      const liveColor = currentColorRef.current;
      const liveBrushSize = brushSizeRef.current;

      // Read overlay ref EVERY frame so it works after React mounts it
      const overlayCanvas = overlayCanvasRef.current;
      const overlayCtx = overlayCanvas ? overlayCanvas.getContext("2d") : null;

      let results;
      try {
        results = gestureRecognizer.recognizeForVideo(video, now);
      } catch (e) {
        if (frameCountRef.current % 300 === 0)
          console.error("[FingerDraw] Detection error:", e);
        return;
      }

      if (overlayCtx && overlayCanvas) {
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      }

      // ── No hand ──
      if (!results?.landmarks?.length) {
        if (wasDrawingRef.current) {
          wasDrawingRef.current = false;
          historySavedRef.current = false;
          setIsFingerDown(false);
          drawCtx.beginPath();
        }
        lastPosRef.current = null;
        if (gestureRef.current !== null) {
          gestureRef.current = null;
          setCurrentGesture(null);
          gestureHoldStartRef.current = null;
          gestureActionFiredRef.current = false;
          eraserModeActiveRef.current = false;
        }
        return;
      }

      // GestureRecognizer returns both landmarks AND gesture classifications
      const landmarks = results.landmarks[0];
      const topGesture = results.gestures?.[0]?.[0] || null; // highest-confidence gesture
      const gesture = mapGesture(topGesture);

      // Log gesture changes for debugging
      if (gestureRef.current !== gesture.type) {
        const scoreTxt = topGesture
          ? ` (${topGesture.categoryName} ${(topGesture.score * 100).toFixed(0)}%)`
          : "";
        console.log(`[FingerDraw] Gesture: ${gesture.description}${scoreTxt}`);
      }

      // ── Gesture changed ──
      if (gestureRef.current !== gesture.type) {
        gestureRef.current = gesture.type;
        setCurrentGesture(gesture);
        gestureHoldStartRef.current = now;
        gestureActionFiredRef.current = false;
        if (gesture.type !== "eraser") {
          eraserModeActiveRef.current = false;
        }
      }

      // ── 3-second confirmation ──
      const isDelayed = DELAYED_GESTURES.has(gesture.type);
      let holdProgress = 0;
      let holdConfirmed = false;

      if (isDelayed && gestureHoldStartRef.current !== null) {
        const elapsed = now - gestureHoldStartRef.current;
        holdProgress = Math.min(1, elapsed / CONFIRM_DELAY_MS);
        holdConfirmed = elapsed >= CONFIRM_DELAY_MS;

        if (holdConfirmed && !gestureActionFiredRef.current) {
          gestureActionFiredRef.current = true;
          switch (gesture.type) {
            case "eraser":
              eraserModeActiveRef.current = true;
              console.log("[FingerDraw] ✅ Eraser confirmed");
              break;
            case "brush_small":
              if (typeof onBrushSizeChange === "function") onBrushSizeChange(3);
              console.log("[FingerDraw] ✅ Small brush confirmed");
              break;
            case "brush_large":
              if (typeof onBrushSizeChange === "function")
                onBrushSizeChange(20);
              console.log("[FingerDraw] ✅ Large brush confirmed");
              break;
            case "fist":
              if (typeof onUndo === "function") onUndo();
              console.log("[FingerDraw] ✅ Undo confirmed");
              break;
            case "thumbs_up":
              if (typeof onSave === "function") onSave();
              console.log("[FingerDraw] ✅ Generate confirmed");
              break;
          }
        }
      }

      // ── Coordinates (index tip for drawing position) ──
      const indexTip = landmarks[INDEX_TIP];
      const canvasW = drawCanvas.width;
      const canvasH = drawCanvas.height;
      const x = (1 - indexTip.x) * canvasW;
      const y = indexTip.y * canvasH;

      // ── Overlay rendering ──
      if (overlayCtx && overlayCanvas) {
        const oW = overlayCanvas.width;
        const oH = overlayCanvas.height;

        // Skeleton
        overlayCtx.strokeStyle = "rgba(0, 200, 100, 0.25)";
        overlayCtx.lineWidth = 1.5;
        for (const pair of connections) {
          const la = landmarks[pair[0]];
          const lb = landmarks[pair[1]];
          overlayCtx.beginPath();
          overlayCtx.moveTo((1 - la.x) * oW, la.y * oH);
          overlayCtx.lineTo((1 - lb.x) * oW, lb.y * oH);
          overlayCtx.stroke();
        }

        // Dots (skip index tip)
        overlayCtx.fillStyle = "rgba(0, 200, 100, 0.35)";
        for (let i = 0; i < landmarks.length; i++) {
          if (i === INDEX_TIP) continue;
          const lm = landmarks[i];
          overlayCtx.beginPath();
          overlayCtx.arc((1 - lm.x) * oW, lm.y * oH, 2.5, 0, Math.PI * 2);
          overlayCtx.fill();
        }

        const ox = (1 - indexTip.x) * oW;
        const oy = indexTip.y * oH;

        // ── Draw the crayon or eraser at fingertip ──
        const isEraserNow =
          eraserModeActiveRef.current ||
          (gesture.type === "eraser" && holdConfirmed);
        if (isEraserNow) {
          drawEraser(overlayCtx, ox, oy, 1.8);
        } else {
          drawCrayon(overlayCtx, ox, oy, liveColor, 1.8);
        }

        // ── Confirmation ring ──
        if (isDelayed && !holdConfirmed) {
          const ringColor = GESTURE_COLORS[gesture.type] || "#999";
          drawConfirmationRing(
            overlayCtx,
            ox,
            oy,
            holdProgress,
            ringColor,
            false,
          );

          overlayCtx.fillStyle = ringColor;
          overlayCtx.font = "bold 22px sans-serif";
          overlayCtx.textAlign = "center";
          overlayCtx.fillText(gesture.description, ox, oy + 30);

          overlayCtx.fillStyle = "rgba(0,0,0,0.4)";
          overlayCtx.font = "14px sans-serif";
          overlayCtx.fillText("Hold to confirm...", ox, oy + 50);
        }

        if (isDelayed && holdConfirmed) {
          const ringColor = GESTURE_COLORS[gesture.type] || "#999";
          drawConfirmationRing(overlayCtx, ox, oy, 1, ringColor, true);

          overlayCtx.fillStyle = ringColor;
          overlayCtx.font = "bold 22px sans-serif";
          overlayCtx.textAlign = "center";
          overlayCtx.fillText(gesture.description, ox, oy + 30);
        }

        if (gesture.type === "draw") {
          overlayCtx.fillStyle = "rgba(0,0,0,0.5)";
          overlayCtx.font = "bold 18px sans-serif";
          overlayCtx.textAlign = "center";
          overlayCtx.fillText("✏️ Drawing", ox, oy + 22);
        }
      }

      // ── Drawing logic ──
      const shouldDraw =
        gesture.type === "draw" ||
        (gesture.type === "eraser" && eraserModeActiveRef.current);

      if (shouldDraw) {
        if (!wasDrawingRef.current) {
          if (!historySavedRef.current && typeof saveToHistory === "function") {
            saveToHistory();
            historySavedRef.current = true;
          }
          wasDrawingRef.current = true;
          setIsFingerDown(true);
          drawCtx.beginPath();
          drawCtx.moveTo(x, y);
          lastPosRef.current = { x, y };
        } else {
          if (eraserModeActiveRef.current && gesture.type === "eraser") {
            drawCtx.strokeStyle = "#FFFFFF";
            drawCtx.lineWidth = ERASER_SIZE;
          } else {
            drawCtx.strokeStyle = liveColor;
            drawCtx.lineWidth = liveBrushSize;
          }
          drawCtx.lineCap = "round";
          drawCtx.lineJoin = "round";
          drawCtx.lineTo(x, y);
          drawCtx.stroke();
          lastPosRef.current = { x, y };
        }
      } else {
        if (wasDrawingRef.current) {
          wasDrawingRef.current = false;
          historySavedRef.current = false;
          setIsFingerDown(false);
          drawCtx.beginPath();
        }
        lastPosRef.current = null;
      }
    };

    console.log("[FingerDraw] Starting detection loop (GestureRecognizer)");
    rafRef.current = requestAnimationFrame(detect);
  }, [canvasRef, saveToHistory, onBrushSizeChange, onUndo, onSave]);

  const activate = useCallback(async () => {
    setError(null);
    setIsLoading(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) throw new Error("Video element not available");
      video.srcObject = stream;
      await video.play();

      const gestureRecognizer = await loadMediaPipe();
      gestureRecognizerRef.current = gestureRecognizer;

      setIsActive(true);
      setIsLoading(false);
      startDetectionLoop();
    } catch (e) {
      console.error("[FingerDraw] Activation error:", e);
      setIsLoading(false);
      if (e.name === "NotAllowedError") {
        setError(
          "Camera access was denied. Please allow camera access to use finger drawing.",
        );
      } else if (e.name === "NotFoundError") {
        setError(
          "No camera found. Please connect a camera to use finger drawing.",
        );
      } else {
        setError(e.message || "Could not start finger drawing");
      }
      cleanup();
    }
  }, [loadMediaPipe, startDetectionLoop, cleanup]);

  const deactivate = useCallback(() => cleanup(), [cleanup]);
  const toggle = useCallback(() => {
    if (isActive) deactivate();
    else activate();
  }, [isActive, activate, deactivate]);

  return {
    isActive,
    isLoading,
    error,
    isFingerDown,
    currentGesture,
    videoRef,
    overlayCanvasRef,
    activate,
    deactivate,
    toggle,
  };
}
