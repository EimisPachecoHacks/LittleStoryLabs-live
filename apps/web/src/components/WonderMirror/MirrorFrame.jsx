import { Camera, Loader2, Wand2 } from "lucide-react";
import { BulbRow } from "./BulbRow";

export function MirrorFrame({
  frameStyle,
  cameraActive,
  videoRef,
  mediapipe,
  generatedImage,
  generating,
  cameraError,
  selectedEffect,
  onStartCamera,
  theme,
}) {
  return (
    <div
      className="relative rounded-2xl overflow-hidden transition-all duration-500"
      style={{
        border: frameStyle.border,
        borderImage: frameStyle.borderImage,
        boxShadow: frameStyle.boxShadow,
      }}
    >
      <BulbRow
        count={14}
        active={cameraActive}
        color={frameStyle.bulbColor}
        position="top"
      />
      <BulbRow
        count={14}
        active={cameraActive}
        color={frameStyle.bulbColor}
        position="bottom"
      />

      <div
        className="relative"
        style={{
          aspectRatio: "16/9",
          backgroundColor: "#0f0f1a",
          minHeight: "280px",
        }}
      >
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            transform: "scaleX(-1)",
            display: cameraActive ? "block" : "none",
          }}
          playsInline
          muted
        />
        <canvas
          ref={mediapipe.canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ display: cameraActive ? "block" : "none" }}
        />

        {generatedImage && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70">
            <img
              src={generatedImage.url}
              alt="Mirror effect"
              className="max-w-full max-h-full object-contain rounded-lg"
            />
          </div>
        )}

        {generating && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm text-white gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-yellow-300" />
            <p className="text-lg font-bold">Applying magic... ✨</p>
            <p className="text-sm opacity-70">
              The mirror is transforming you!
            </p>
          </div>
        )}

        {!cameraActive && !generatedImage && (
          <CameraPlaceholder onStartCamera={onStartCamera} theme={theme} />
        )}

        {cameraError && (
          <div className="absolute bottom-3 left-3 right-3 bg-red-500/90 text-white text-xs px-3 py-2 rounded-lg text-center z-20">
            {cameraError}
          </div>
        )}

        {cameraActive && !generatedImage && (
          <CameraOverlay
            mediapipe={mediapipe}
            selectedEffect={selectedEffect}
          />
        )}

        {cameraActive && mediapipe.isLoading && (
          <div className="absolute bottom-3 left-3 bg-blue-500/80 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 z-10">
            <Loader2 className="w-3 h-3 animate-spin" /> Loading face
            detection...
          </div>
        )}
      </div>
    </div>
  );
}

function CameraPlaceholder({ onStartCamera, theme }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 gap-4 p-6">
      <div className="w-20 h-20 rounded-full border-4 border-white/15 flex items-center justify-center">
        <span className="text-4xl">🪞</span>
      </div>
      <div className="text-center">
        <p className="text-lg font-bold text-white/80">Mirror, Mirror...</p>
        <p className="text-xs text-white/40 mt-1">
          Start the camera to see your magical reflection!
        </p>
      </div>
      <button
        onClick={onStartCamera}
        className="px-6 py-3 rounded-full font-bold text-sm flex items-center gap-2 hover:scale-105 active:scale-95 transition-all"
        style={{
          backgroundColor: theme.accent,
          color: "white",
          boxShadow: `0 4px 16px ${theme.accent}66`,
        }}
      >
        <Camera className="w-4 h-4" /> Start Camera
      </button>
    </div>
  );
}

function CameraOverlay({ mediapipe, selectedEffect }) {
  const regionLabel = mediapipe.pointedRegion
    ? mediapipe.pointedRegion
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (s) => s.toUpperCase())
    : null;

  return (
    <div className="absolute top-3 left-3 right-3 flex justify-between items-start pointer-events-none z-10">
      <div className="flex flex-col gap-1.5">
        <div className="bg-black/50 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
          <div
            className={`w-1.5 h-1.5 rounded-full ${mediapipe.faceDetected ? "bg-green-400" : "bg-red-400"}`}
          />
          {mediapipe.faceDetected ? "Face detected" : "Looking for face..."}
        </div>
        {regionLabel && (
          <div className="bg-yellow-500/80 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
            <Wand2 className="w-3 h-3" /> Pointing at: {regionLabel}
          </div>
        )}
      </div>
      {selectedEffect && (
        <div className="bg-black/50 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
          <span>{selectedEffect.emoji}</span> {selectedEffect.label}
        </div>
      )}
    </div>
  );
}
