/**
 * useMediaPipe.js — Face + hand landmark detection using MediaPipe Tasks Vision.
 * Loaded dynamically from CDN since MediaPipe isn't bundled with the app.
 */

import { useState, useRef, useCallback, useEffect } from "react";

const WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const HAND_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// Face region landmark indices for detecting which part the finger is pointing at
const FACE_REGIONS = {
  leftEye: [33, 7, 163, 144, 145, 153, 154, 155, 133],
  rightEye: [362, 382, 381, 380, 374, 373, 390, 249, 263],
  nose: [1, 2, 3, 4, 5, 6, 168, 195],
  mouth: [13, 14, 78, 308, 61, 291, 0, 17],
  forehead: [10, 67, 109, 151, 338, 297],
  leftCheek: [234, 93, 132, 58, 172],
  rightCheek: [454, 323, 361, 288, 397],
  chin: [152, 148, 176, 149, 150],
};

function regionCenter(landmarks, indices) {
  let x = 0;
  let y = 0;
  let count = 0;
  for (const i of indices) {
    if (landmarks[i]) {
      x += landmarks[i].x;
      y += landmarks[i].y;
      count++;
    }
  }
  if (count === 0) return null;
  return { x: x / count, y: y / count };
}

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function useMediaPipe({ videoRef, enabled }) {
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [error, setError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [indexFingerTip, setIndexFingerTip] = useState(null);
  const [pointedRegion, setPointedRegion] = useState(null);
  const [faceBounds, setFaceBounds] = useState(null);

  const faceLandmarkerRef = useRef(null);
  const handLandmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(-1);
  const enabledRef = useRef(enabled);
  const canvasRef = useRef(null);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  // Initialize MediaPipe from CDN
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function init() {
      setStatus("loading");
      setError(null);

      try {
        // Dynamic import from CDN — @vite-ignore tells Vite not to bundle this
        const vision = await import(
          /* @vite-ignore */ "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs"
        );

        if (cancelled) return;

        const filesetResolver =
          await vision.FilesetResolver.forVisionTasks(WASM_PATH);

        if (cancelled) return;

        const [faceLandmarker, handLandmarker] = await Promise.all([
          vision.FaceLandmarker.createFromOptions(filesetResolver, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
            runningMode: "VIDEO",
            numFaces: 1,
          }),
          vision.HandLandmarker.createFromOptions(filesetResolver, {
            baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
            runningMode: "VIDEO",
            numHands: 1,
          }),
        ]);

        if (cancelled) return;

        faceLandmarkerRef.current = faceLandmarker;
        handLandmarkerRef.current = handLandmarker;
        setStatus("ready");
      } catch (err) {
        if (!cancelled) {
          console.error("[MediaPipe] Init error:", err);
          setError(err.message || "Failed to load face detection");
          setStatus("error");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try {
        faceLandmarkerRef.current?.close?.();
      } catch (e) {
        /* ignore */
      }
      try {
        handLandmarkerRef.current?.close?.();
      } catch (e) {
        /* ignore */
      }
      faceLandmarkerRef.current = null;
      handLandmarkerRef.current = null;
    };
  }, [enabled]);

  // Start the detection loop
  const startDetection = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    function detect() {
      if (!enabledRef.current || !faceLandmarkerRef.current) return;

      const video = videoRef.current;
      if (!video || video.paused || video.ended || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      const now = performance.now();
      if (now <= lastTimeRef.current) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }
      lastTimeRef.current = now;

      try {
        // Face detection
        const faceResults = faceLandmarkerRef.current.detectForVideo(
          video,
          now,
        );
        const fl = faceResults?.faceLandmarks?.[0] || null;
        setFaceDetected(!!fl);

        if (fl) {
          // Calculate face bounding box from landmarks
          let minX = 1,
            maxX = 0,
            minY = 1,
            maxY = 0;
          for (const lm of fl) {
            if (lm.x < minX) minX = lm.x;
            if (lm.x > maxX) maxX = lm.x;
            if (lm.y < minY) minY = lm.y;
            if (lm.y > maxY) maxY = lm.y;
          }
          setFaceBounds({ x: minX, y: minY, w: maxX - minX, h: maxY - minY });
        } else {
          setFaceBounds(null);
        }

        // Hand detection
        let hl = null;
        if (handLandmarkerRef.current) {
          const handResults = handLandmarkerRef.current.detectForVideo(
            video,
            now,
          );
          hl = handResults?.landmarks?.[0] || null;
        }

        // Index finger tip tracking + face region detection
        if (hl) {
          const tip = hl[8]; // Index finger tip
          setIndexFingerTip({ x: tip.x, y: tip.y });

          if (fl) {
            let closest = null;
            let closestDist = Infinity;
            for (const [name, indices] of Object.entries(FACE_REGIONS)) {
              const center = regionCenter(fl, indices);
              if (!center) continue;
              const d = dist(tip, center);
              if (d < closestDist && d < 0.12) {
                closestDist = d;
                closest = name;
              }
            }
            setPointedRegion(closest);
          } else {
            setPointedRegion(null);
          }
        } else {
          setIndexFingerTip(null);
          setPointedRegion(null);
        }

        // Draw wand overlay on canvas
        drawWandOverlay(canvasRef.current, video, hl, fl);
      } catch (err) {
        // Silently handle per-frame errors
      }

      rafRef.current = requestAnimationFrame(detect);
    }

    rafRef.current = requestAnimationFrame(detect);
  }, [videoRef]);

  const stopDetection = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setFaceDetected(false);
    setIndexFingerTip(null);
    setPointedRegion(null);
    setFaceBounds(null);
    // Clear the overlay canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  return {
    status,
    error,
    faceDetected,
    indexFingerTip,
    pointedRegion,
    faceBounds,
    canvasRef,
    startDetection,
    stopDetection,
    isReady: status === "ready",
    isLoading: status === "loading",
  };
}

// ─── Canvas drawing: magic wand + face region highlights ───

function drawWandOverlay(canvas, video, handLandmarks, faceLandmarks) {
  if (!canvas || !video) return;

  const ctx = canvas.getContext("2d");
  const w = video.videoWidth;
  const h = video.videoHeight;

  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  ctx.clearRect(0, 0, w, h);

  if (!handLandmarks) return;

  // Index finger tip (landmark 8) — the magic wand
  const tip = handLandmarks[8];
  // Mirror the x coordinate since camera is mirrored
  const tx = (1 - tip.x) * w;
  const ty = tip.y * h;

  // Draw sparkle trail from wrist (0) to finger tip (8)
  const wrist = handLandmarks[0];
  const wx = (1 - wrist.x) * w;
  const wy = wrist.y * h;

  // Wand line (subtle golden line from wrist to tip)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 215, 0, 0.4)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  // Magic wand star at the tip
  drawStar(ctx, tx, ty, 18, 8, 5, "rgba(255, 215, 0, 0.9)");
  drawStar(ctx, tx, ty, 12, 5, 4, "rgba(255, 255, 255, 0.8)");

  // Sparkle glow
  const gradient = ctx.createRadialGradient(tx, ty, 0, tx, ty, 30);
  gradient.addColorStop(0, "rgba(255, 215, 0, 0.4)");
  gradient.addColorStop(1, "rgba(255, 215, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(tx, ty, 30, 0, Math.PI * 2);
  ctx.fill();

  // Sparkle particles around the tip
  const time = Date.now() * 0.003;
  for (let i = 0; i < 6; i++) {
    const angle = time + (i * Math.PI * 2) / 6;
    const radius = 15 + Math.sin(time * 2 + i) * 8;
    const sx = tx + Math.cos(angle) * radius;
    const sy = ty + Math.sin(angle) * radius;
    const size = 2 + Math.sin(time * 3 + i * 0.7) * 1.5;
    ctx.fillStyle = `rgba(255, 255, 200, ${0.5 + Math.sin(time + i) * 0.3})`;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }

  // If pointing at a face region, highlight it
  if (faceLandmarks) {
    let closestRegion = null;
    let closestDist = Infinity;

    for (const [name, indices] of Object.entries(FACE_REGIONS)) {
      const center = regionCenter(faceLandmarks, indices);
      if (!center) continue;
      const d = dist(tip, center);
      if (d < closestDist && d < 0.12) {
        closestDist = d;
        closestRegion = { name, indices };
      }
    }

    if (closestRegion) {
      // Draw a subtle highlight around the detected region
      ctx.fillStyle = "rgba(255, 215, 0, 0.12)";
      ctx.strokeStyle = "rgba(255, 215, 0, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();

      const points = closestRegion.indices
        .filter((i) => faceLandmarks[i])
        .map((i) => ({
          x: (1 - faceLandmarks[i].x) * w,
          y: faceLandmarks[i].y * h,
        }));

      if (points.length > 2) {
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawStar(ctx, cx, cy, outerR, innerR, points, color) {
  const angle = Math.PI / points;
  const rotation = -Math.PI / 2 + Date.now() * 0.002;

  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 2 * points; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotation + i * angle;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}
