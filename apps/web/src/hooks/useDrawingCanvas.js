import { useState, useRef, useEffect, useCallback } from "react";

export function useDrawingCanvas() {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [context, setContext] = useState(null);
  const [brushSize, setBrushSize] = useState(5);
  const [currentColor, setCurrentColor] = useState("#FF6B6B");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [history, setHistory] = useState([]);

  const MAX_HISTORY = 10; // cap memory usage (ImageData is large)

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      setContext(ctx);

      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const saveToHistory = useCallback(() => {
    if (!context || !canvasRef.current) return;
    const imageData = context.getImageData(
      0,
      0,
      canvasRef.current.width,
      canvasRef.current.height,
    );
    // Keep only the last N states to avoid large memory growth
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), imageData]);
  }, [context]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || !context || !canvasRef.current) return;

    const lastState = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));

    if (lastState) {
      context.putImageData(lastState, 0, 0);
    }
  }, [history, context]);

  const getCanvasCoordinates = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    return { x, y };
  }, []);

  const startDrawing = useCallback(
    (e) => {
      if (!context) return;

      if (typeof e.preventDefault === "function") {
        e.preventDefault();
      }

      if (
        e.currentTarget &&
        typeof e.currentTarget.setPointerCapture === "function"
      ) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      saveToHistory();
      setIsDrawing(true);
      setHasDrawn(true);

      const { x, y } = getCanvasCoordinates(e);
      context.beginPath();
      context.moveTo(x, y);
    },
    [context, getCanvasCoordinates, saveToHistory],
  );

  const draw = useCallback(
    (e) => {
      if (!isDrawing || !context) return;

      if (typeof e.preventDefault === "function") {
        e.preventDefault();
      }

      const { x, y } = getCanvasCoordinates(e);
      context.strokeStyle = currentColor;
      context.lineWidth = brushSize;
      context.lineTo(x, y);
      context.stroke();
    },
    [brushSize, context, currentColor, getCanvasCoordinates, isDrawing],
  );

  const stopDrawing = useCallback(
    (e) => {
      if (typeof e?.preventDefault === "function") {
        e.preventDefault();
      }
      setIsDrawing(false);
      context?.beginPath();

      if (
        e?.currentTarget &&
        typeof e.currentTarget.releasePointerCapture === "function"
      ) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    },
    [context],
  );

  const clearCanvas = useCallback(() => {
    if (!context) {
      return;
    }
    saveToHistory();
    context.fillStyle = "white";
    context.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasDrawn(false);
  }, [context, saveToHistory]);

  const handleImageUpload = useCallback(
    async (e) => {
      const file = e.target.files?.[0];
      if (!file) {
        return;
      }

      try {
        saveToHistory();

        const objectUrl = URL.createObjectURL(file);

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (!context) {
            return;
          }

          context.fillStyle = "white";
          context.fillRect(
            0,
            0,
            canvasRef.current.width,
            canvasRef.current.height,
          );

          const scale = Math.min(
            canvasRef.current.width / img.width,
            canvasRef.current.height / img.height,
          );
          const x = (canvasRef.current.width - img.width * scale) / 2;
          const y = (canvasRef.current.height - img.height * scale) / 2;

          context.drawImage(img, x, y, img.width * scale, img.height * scale);
          setHasDrawn(true);

          URL.revokeObjectURL(objectUrl);
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          throw new Error("Could not load that image. Try a different file.");
        };
        img.src = objectUrl;

        e.target.value = "";
      } catch (err) {
        console.error("Upload preview error:", err);
        throw err;
      }
    },
    [context, saveToHistory],
  );

  return {
    canvasRef,
    isDrawing,
    brushSize,
    setBrushSize,
    currentColor,
    setCurrentColor,
    hasDrawn,
    history,
    startDrawing,
    draw,
    stopDrawing,
    clearCanvas,
    handleImageUpload,
    handleUndo,
    saveToHistory,
  };
}
