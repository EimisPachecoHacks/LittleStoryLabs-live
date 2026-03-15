import { Loader } from "lucide-react";

export function SceneImage({
  scene,
  theme,
  sceneNumber,
  isGeneratingImage,
  autoImageState,
  imageError,
  onGenerateImage,
}) {
  const hasSceneImage = !!scene?.image_url;

  const SceneNumberBadge = () =>
    sceneNumber != null ? (
      <div
        className="absolute top-4 left-4 z-50 w-14 h-14 flex items-center justify-center rounded-2xl font-black text-2xl shadow-xl border-4"
        style={{
          backgroundColor: theme.accent,
          color: "#FFFFFF",
          borderColor: "#FFFFFF",
        }}
      >
        {sceneNumber}
      </div>
    ) : null;

  const frameClassName = "relative w-full overflow-hidden rounded-3xl";
  // Use max-height so image shrinks on shorter screens instead of cutting off challenge
  const frameStyle = { aspectRatio: "16 / 9", maxHeight: "100%" };

  if (hasSceneImage) {
    const rawUrl = scene.image_url;

    // Reduce memory: request a smaller image for display when hosted on Uploadcare.
    const displayUrl =
      typeof rawUrl === "string" && rawUrl.includes("ucarecdn.com")
        ? rawUrl.replace(/\/$/, "") + "/-/resize/1600x/"
        : rawUrl;

    return (
      <div className="w-full relative">
        <SceneNumberBadge />
        <img
          src={displayUrl}
          alt={scene.title}
          className="w-full rounded-3xl object-cover"
          style={{ maxHeight: "40vh" }}
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  const total = autoImageState?.total || 0;
  const done = autoImageState?.done || 0;
  const progressText =
    total > 0
      ? `Creating your storybook pictures ${Math.min(done + 1, total)} of ${total}…`
      : "Creating your storybook pictures…";

  return (
    <div className="w-full">
      <div
        className={`${frameClassName} flex flex-col items-center justify-center neu-pressed p-6 text-center gap-3`}
        style={frameStyle}
      >
        <SceneNumberBadge />
        <Loader
          className="w-10 h-10 animate-spin"
          style={{ color: theme.accent }}
        />
        <div style={{ color: theme.secondaryText }}>
          <div className="font-semibold">Making the pictures…</div>
          <div className="text-sm">{progressText}</div>
        </div>
        {autoImageState?.lastError ? (
          <div className="text-xs text-red-600 max-w-[520px]">
            {autoImageState.lastError}
          </div>
        ) : null}
        {imageError ? (
          <div className="text-xs text-red-600 max-w-[520px]">{imageError}</div>
        ) : null}
      </div>
    </div>
  );
}
