import { Image as ImageIcon } from "lucide-react";
import ToggleSwitch from "@/components/ToggleSwitch";

export function PhotoOptionsPanel({
  theme,
  toyPhotoUrl,
  petPhotoUrl,
  includeToyPhoto,
  setIncludeToyPhoto,
  includePetPhoto,
  setIncludePetPhoto,
}) {
  const hasToyPhoto = !!toyPhotoUrl;
  const hasPetPhoto = !!petPhotoUrl;

  const canToggleToy = hasToyPhoto;
  const canTogglePet = hasPetPhoto;

  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="mb-5">
        <div
          className="text-xl font-bold flex items-center gap-2"
          style={{ color: theme.primaryText }}
        >
          <ImageIcon className="w-5 h-5" />
          Picture Options
        </div>
        <div
          className="text-sm opacity-75 mt-1"
          style={{ color: theme.secondaryText }}
        >
          Choose which pictures to include in the story
        </div>
      </div>

      <div className="space-y-4">
        <div
          className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-black/5 bg-white/50"
          style={{ opacity: canToggleToy ? 1 : 0.6 }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-14 h-14 rounded-xl overflow-hidden bg-white/70 border border-black/10 flex items-center justify-center"
              style={{ borderColor: theme.accent + "33" }}
            >
              {hasToyPhoto ? (
                <img
                  src={toyPhotoUrl}
                  alt="Favorite toy picture"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="text-xs font-bold opacity-60"
                  style={{ color: theme.secondaryText }}
                >
                  No picture
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div
                className="text-sm font-bold"
                style={{ color: theme.primaryText }}
              >
                Include favorite toy picture
              </div>
              <div
                className="text-xs opacity-70"
                style={{ color: theme.secondaryText }}
              >
                {hasToyPhoto
                  ? "Use this picture as inspiration (optional)"
                  : "Add it in Kid Profile to enable this."}
              </div>
            </div>
          </div>

          <ToggleSwitch
            checked={canToggleToy ? includeToyPhoto : false}
            onChange={canToggleToy ? setIncludeToyPhoto : undefined}
            theme={theme}
            ariaLabel="Include favorite toy picture"
          />
        </div>

        <div
          className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-black/5 bg-white/50"
          style={{ opacity: canTogglePet ? 1 : 0.6 }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-14 h-14 rounded-xl overflow-hidden bg-white/70 border border-black/10 flex items-center justify-center"
              style={{ borderColor: theme.accent + "33" }}
            >
              {hasPetPhoto ? (
                <img
                  src={petPhotoUrl}
                  alt="Pet picture"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="text-xs font-bold opacity-60"
                  style={{ color: theme.secondaryText }}
                >
                  No picture
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div
                className="text-sm font-bold"
                style={{ color: theme.primaryText }}
              >
                Include pet picture
              </div>
              <div
                className="text-xs opacity-70"
                style={{ color: theme.secondaryText }}
              >
                {hasPetPhoto
                  ? "Use this picture as inspiration (optional)"
                  : "Add it in Kid Profile to enable this."}
              </div>
            </div>
          </div>

          <ToggleSwitch
            checked={canTogglePet ? includePetPhoto : false}
            onChange={canTogglePet ? setIncludePetPhoto : undefined}
            theme={theme}
            ariaLabel="Include pet picture"
          />
        </div>

        {!hasToyPhoto && !hasPetPhoto ? (
          <div className="text-sm" style={{ color: theme.secondaryText }}>
            No pictures saved yet. Add them in{" "}
            <a
              href="/settings/kid-profile"
              className="underline font-semibold"
              style={{ color: theme.accent }}
            >
              Kid Profile
            </a>
            .
          </div>
        ) : null}
      </div>
    </div>
  );
}
