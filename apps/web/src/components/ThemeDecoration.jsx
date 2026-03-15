"use client";

import { useState, useEffect, useRef } from "react";

/**
 * ThemeDecoration renders the theme decoration image with
 * canvas-based background removal so there's no visible
 * square/rectangle behind the illustration.
 */
export default function ThemeDecoration({
  src,
  alt = "Theme decoration",
  className = "",
  style = {},
}) {
  const [processedUrl, setProcessedUrl] = useState(null);
  const [fallback, setFallback] = useState(false);
  const prevSrcRef = useRef(null);

  useEffect(() => {
    if (!src) {
      setProcessedUrl(null);
      return;
    }

    // If same src, skip re-processing
    if (prevSrcRef.current === src && processedUrl) return;
    prevSrcRef.current = src;

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imageData.data;
        const w = canvas.width;
        const h = canvas.height;

        // Sample corners and edges to detect the background color
        const samplePositions = [];
        const edgeSamples = 20;

        // Top edge
        for (let i = 0; i < edgeSamples; i++) {
          const x = Math.floor((i / edgeSamples) * w);
          samplePositions.push({ x, y: 0 });
          samplePositions.push({ x, y: 1 });
          samplePositions.push({ x, y: 2 });
        }
        // Bottom edge
        for (let i = 0; i < edgeSamples; i++) {
          const x = Math.floor((i / edgeSamples) * w);
          samplePositions.push({ x, y: h - 1 });
          samplePositions.push({ x, y: h - 2 });
          samplePositions.push({ x, y: h - 3 });
        }
        // Left edge
        for (let i = 0; i < edgeSamples; i++) {
          const y = Math.floor((i / edgeSamples) * h);
          samplePositions.push({ x: 0, y });
          samplePositions.push({ x: 1, y });
          samplePositions.push({ x: 2, y });
        }
        // Right edge
        for (let i = 0; i < edgeSamples; i++) {
          const y = Math.floor((i / edgeSamples) * h);
          samplePositions.push({ x: w - 1, y });
          samplePositions.push({ x: w - 2, y });
          samplePositions.push({ x: w - 3, y });
        }

        // Compute the average background color from the sampled edge pixels
        let totalR = 0,
          totalG = 0,
          totalB = 0,
          count = 0;
        for (const { x, y } of samplePositions) {
          if (x >= 0 && x < w && y >= 0 && y < h) {
            const idx = (y * w + x) * 4;
            totalR += d[idx];
            totalG += d[idx + 1];
            totalB += d[idx + 2];
            count++;
          }
        }

        const bgR = count > 0 ? totalR / count : 255;
        const bgG = count > 0 ? totalG / count : 255;
        const bgB = count > 0 ? totalB / count : 255;

        // Now remove pixels that are close to the detected background color
        // Use a color distance threshold
        const threshold = 55; // How close a pixel needs to be to be considered "background"
        const fadeThreshold = 80; // Pixels in this range get partial transparency

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          // Color distance from detected background
          const dist = Math.sqrt(
            (r - bgR) * (r - bgR) +
              (g - bgG) * (g - bgG) +
              (b - bgB) * (b - bgB),
          );

          if (dist < threshold) {
            // Very close to background — make fully transparent
            d[i + 3] = 0;
          } else if (dist < fadeThreshold) {
            // Partially close — fade out proportionally
            const fade = (dist - threshold) / (fadeThreshold - threshold);
            d[i + 3] = Math.round(d[i + 3] * fade);
          }

          // Also catch pure white/near-white regardless of detected bg
          if (r > 240 && g > 240 && b > 240) {
            d[i + 3] = 0;
          } else if (r > 225 && g > 225 && b > 225) {
            const lightness = (r + g + b) / 3;
            const wFade = Math.max(0, 1 - (lightness - 225) / 30);
            d[i + 3] = Math.min(d[i + 3], Math.round(255 * wFade));
          }
        }

        ctx.putImageData(imageData, 0, 0);
        setProcessedUrl(canvas.toDataURL("image/png"));
        setFallback(false);
      } catch (e) {
        console.error("ThemeDecoration: background removal failed", e);
        setFallback(true);
        setProcessedUrl(src);
      }
    };

    img.onerror = () => {
      setFallback(true);
      setProcessedUrl(src);
    };

    img.src = src;
  }, [src]);

  if (!processedUrl) return null;

  return (
    <img
      key={src}
      src={processedUrl}
      alt={alt}
      className={className}
      style={{
        ...style,
        // If fallback (CORS fail, etc), use mix-blend-multiply as safety net
        ...(fallback ? { mixBlendMode: "multiply" } : {}),
      }}
      draggable={false}
    />
  );
}
