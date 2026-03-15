import { Loader } from "lucide-react";

export function PictureGenerationScreen({
  theme,
  donePictures,
  totalPictures,
  autoImageState,
  isInterleaved,
}) {
  const progressLine = isInterleaved
    ? `Crafting page ${donePictures + 1} of ${totalPictures}… (text + picture together)`
    : `Creating your storybook pictures… ${donePictures}/${totalPictures}`;

  const headingText = isInterleaved
    ? "Creating your storybook…"
    : "Making your storybook…";

  const subText = isInterleaved
    ? "Each page is being written and illustrated together by the same AI — this takes a bit longer but the result is magical! ✨"
    : "Please wait — we'll start the story when all pictures are ready.";

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      <div className="neu-flat rounded-3xl p-8 shadow-xl text-center max-w-md bg-white/90 relative z-10">
        <Loader
          className="w-12 h-12 animate-spin mx-auto mb-4"
          style={{ color: theme.accent }}
        />
        <div
          className="text-2xl font-extrabold mb-2"
          style={{ color: theme.primaryText }}
        >
          {headingText}
        </div>
        <div
          className="text-base font-semibold"
          style={{ color: theme.secondaryText }}
        >
          {progressLine}
        </div>
        {autoImageState?.lastError ? (
          <div className="text-xs text-red-600 mt-4">
            {autoImageState.lastError}
          </div>
        ) : null}
        <div className="text-xs mt-3" style={{ color: theme.secondaryText }}>
          {subText}
        </div>
      </div>
    </div>
  );
}
