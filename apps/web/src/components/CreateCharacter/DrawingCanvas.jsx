import { Hand, Loader, Camera, CameraOff } from "lucide-react";

export function DrawingCanvas({
  canvasRef,
  startDrawing,
  draw,
  stopDrawing,
  fingerDrawing,
  theme,
}) {
  const hasFingerDrawing = !!fingerDrawing;
  const isActive = fingerDrawing?.isActive || false;
  const isLoading = fingerDrawing?.isLoading || false;
  const fingerError = fingerDrawing?.error || null;
  const isFingerDown = fingerDrawing?.isFingerDown || false;
  const currentGesture = fingerDrawing?.currentGesture || null;

  const gestureLabel = currentGesture?.description || "Show your hand";
  const gestureType = currentGesture?.type || "idle";
  const isDrawingGesture = gestureType === "draw";
  const isErasing = gestureType === "eraser";
  const isFist = gestureType === "fist";
  const isThumbsUp = gestureType === "thumbs_up";
  const isBrushChange =
    gestureType === "brush_small" || gestureType === "brush_large";
  const isActionGesture =
    isDrawingGesture || isErasing || isFist || isThumbsUp || isBrushChange;

  const statusDotColor = isFingerDown
    ? isErasing
      ? "#EF4444"
      : "#10B981"
    : isFist
      ? "#F59E0B"
      : isThumbsUp
        ? "#22C55E"
        : isBrushChange
          ? "#3B82F6"
          : "#9CA3AF";

  const showCameraUI = isLoading || isActive;

  return (
    <div>
      {/* Canvas area */}
      <div className="neu-pressed p-2 overflow-hidden bg-white/50 w-full aspect-video relative">
        <canvas
          ref={canvasRef}
          width={1600}
          height={900}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
          className="w-full h-full bg-white rounded-xl cursor-crosshair"
          style={{ display: "block", touchAction: "none" }}
        />

        {/* Finger tracking overlay — ALWAYS mounted so the ref is
            available the instant the detection loop starts.
            Hidden via opacity when camera is off. */}
        {hasFingerDrawing && (
          <canvas
            ref={fingerDrawing.overlayCanvasRef}
            width={1600}
            height={900}
            className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] rounded-xl pointer-events-none"
            style={{
              zIndex: 10,
              opacity: isActive ? 1 : 0,
            }}
          />
        )}

        {/* Loading overlay */}
        {isLoading && (
          <div
            className="absolute inset-2 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.85)", zIndex: 30 }}
          >
            <div className="text-center">
              <Loader
                className="w-10 h-10 mx-auto mb-3"
                style={{
                  color: theme?.accent || "#4285F4",
                  animation: "spin 1s linear infinite",
                }}
              />
              <div
                className="text-sm font-bold"
                style={{ color: theme?.primaryText || "#333" }}
              >
                Loading camera & hand tracking...
              </div>
              <div
                className="text-xs mt-1"
                style={{ color: theme?.secondaryText || "#666" }}
              >
                This may take a moment the first time
              </div>
            </div>
          </div>
        )}
      </div>

      {/*
        SINGLE video element — ALWAYS mounted so videoRef is never null.
        It feeds MediaPipe only; it stays offscreen permanently.
      */}
      {hasFingerDrawing && (
        <video
          ref={fingerDrawing.videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: 1,
            height: 1,
            position: "absolute",
            left: -9999,
            top: -9999,
            opacity: 0,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Finger drawing controls */}
      {hasFingerDrawing && (
        <div className="mt-3">
          {/* Idle state: just the activate button */}
          {!isActive && !isLoading && (
            <button
              type="button"
              onClick={fingerDrawing.toggle}
              className="neu-btn px-4 py-2.5 gap-2 inline-flex items-center text-sm font-bold transition-all"
              style={{ color: theme?.secondaryText || "#666" }}
            >
              <Camera className="w-4 h-4" />✋ Draw with Finger
            </button>
          )}

          {/* Active state: compact single-line status bar */}
          {isActive && !isLoading && (
            <div
              className="flex items-center gap-3 px-4 py-2.5 rounded-2xl"
              style={{ backgroundColor: "rgba(255,255,255,0.85)" }}
            >
              {/* Live dot + gesture label */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: statusDotColor }}
                />
                <span
                  className="text-sm font-bold whitespace-nowrap"
                  style={{
                    color: isActionGesture
                      ? theme?.primaryText || "#333"
                      : "#999",
                  }}
                >
                  {gestureLabel}
                </span>
              </div>

              {/* Compact gesture hints — hidden on small screens */}
              <div
                className="hidden sm:flex items-center gap-2 text-xs"
                style={{ color: "#aaa" }}
              >
                <span>☝️ Draw</span>
                <span className="opacity-40">·</span>
                <span>🖐️ Erase (hold 3s)</span>
                <span className="opacity-40">·</span>
                <span>✊ Undo (hold 3s)</span>
                <span className="opacity-40">·</span>
                <span>👍 Generate (hold 3s)</span>
              </div>

              {/* Stop button — pushed to the right */}
              <button
                type="button"
                onClick={fingerDrawing.toggle}
                className="ml-auto neu-btn px-3 py-1.5 gap-1.5 inline-flex items-center text-xs font-bold rounded-xl"
                style={{ color: "#fff", backgroundColor: "#EF4444" }}
              >
                <CameraOff className="w-3.5 h-3.5" />
                Stop
              </button>
            </div>
          )}

          {fingerError && (
            <div className="mt-2 text-xs text-red-600 font-medium">
              {fingerError}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
