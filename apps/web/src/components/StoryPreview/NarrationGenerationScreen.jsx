import { Loader } from "lucide-react";

export function NarrationGenerationScreen({
  theme,
  doneNarrations,
  totalPictures,
  narrationPrep,
  onRetry,
  onContinueWithoutNarration,
  message, // Optional custom message for script generation phase
}) {
  const currentItem = Math.min(doneNarrations + 1, totalPictures);

  // If custom message is provided (for script generation), use it
  const progressLine =
    message || `Creating storybook voices… ${doneNarrations}/${totalPictures}`;

  const subStatus =
    !narrationPrep?.error && doneNarrations < totalPictures && !message
      ? `Writing script and recording page ${currentItem}...`
      : message
        ? "This may take a moment..."
        : "Please wait — we'll start the story when the voices are ready.";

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
          {message ? "Preparing voices..." : "Creating voices…"}
        </div>
        <div
          className="text-base font-semibold"
          style={{ color: theme.secondaryText }}
        >
          {progressLine}
        </div>

        {narrationPrep?.error ? (
          <div className="mt-4 text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
            {narrationPrep.error}
          </div>
        ) : (
          <div
            className="text-xs mt-3 font-medium"
            style={{ color: theme.secondaryText }}
          >
            {subStatus}
          </div>
        )}

        {narrationPrep?.error ? (
          <div className="flex items-center justify-center gap-3 mt-5">
            <button
              type="button"
              onClick={onRetry}
              className="neu-btn px-5 py-2 rounded-xl font-semibold"
              style={{ backgroundColor: theme.accent, color: "white" }}
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onContinueWithoutNarration}
              className="neu-btn px-5 py-2 rounded-xl font-semibold"
              style={{ color: theme.secondaryText }}
            >
              Continue without audio
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
