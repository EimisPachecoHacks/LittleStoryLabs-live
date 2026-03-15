import { Home, Loader } from "lucide-react";

export function StoryHeader({
  currentScene,
  showHeartLesson,
  scenes,
  theme,
  autoImageState,
}) {
  const totalPictures = Array.isArray(scenes) ? scenes.length : 0;
  const donePictures = Array.isArray(scenes)
    ? scenes.filter((s) => !!s?.image_url).length
    : 0;

  const isStillMakingPictures =
    totalPictures > 0 && donePictures < totalPictures;

  return (
    <>
      <div className="flex items-center justify-between mb-2">
        <a
          href="/"
          className="flex items-center gap-2 font-semibold hover:underline"
          style={{ color: theme.secondaryText }}
        >
          <Home className="w-5 h-5" />
          Home
        </a>
        <div style={{ color: theme.secondaryText }}>
          Scene {showHeartLesson ? scenes.length + 1 : currentScene + 1} of{" "}
          {scenes.length + 1}
        </div>
      </div>

      {isStillMakingPictures ? (
        <div
          className="mb-2 text-sm font-semibold flex items-center justify-center gap-2"
          style={{ color: theme.secondaryText }}
        >
          <Loader
            className="w-4 h-4 animate-spin"
            style={{ color: theme.accent }}
          />
          Creating story pictures… {donePictures}/{totalPictures}
        </div>
      ) : null}
    </>
  );
}
