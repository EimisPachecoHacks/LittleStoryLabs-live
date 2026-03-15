import { User, AlertTriangle, Loader } from "lucide-react";

export function KidProfileSection({
  theme,
  charactersQuery,
  kidReady,
  kidName,
  kidPhotoUrl,
}) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div
            className="text-sm font-bold uppercase tracking-wider"
            style={{ color: theme.secondaryText }}
          >
            Your hero
          </div>
          <div
            className="text-2xl font-bold"
            style={{ color: theme.primaryText }}
          >
            Kid Profile (main character)
          </div>
          <div
            className="text-xs opacity-70 mt-1"
            style={{ color: theme.secondaryText }}
          >
            This mode needs your kid's photo to keep the hero consistent.
          </div>
        </div>

        <a
          href="/settings/kid-profile"
          className="neu-btn px-5 py-3 hover:opacity-80 font-bold inline-flex items-center gap-2"
          style={{ color: theme.secondaryText }}
        >
          <User className="w-4 h-4" />
          Edit Kid Profile
        </a>
      </div>

      {charactersQuery.isLoading ? (
        <div className="mt-4 text-sm" style={{ color: theme.secondaryText }}>
          Loading…
        </div>
      ) : kidReady ? (
        <div className="mt-5 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl overflow-hidden bg-white/70 border border-black/10"
            style={{ borderColor: theme.accent + "33" }}
          >
            <img
              src={kidPhotoUrl}
              alt={kidName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div
              className="text-lg font-bold truncate"
              style={{ color: theme.primaryText }}
            >
              {kidName}
            </div>
            <div
              className="text-xs opacity-70"
              style={{ color: theme.secondaryText }}
            >
              We'll use this photo for the hero in every page.
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="min-w-0">
              <div className="font-bold text-amber-900">
                Add your kid's name + photo first
              </div>
              <div className="text-sm text-amber-800 mt-1">
                Please upload a photo in Kid Profile so this mode works
                properly.
              </div>
              <div className="mt-3">
                <a
                  href="/settings/kid-profile"
                  className="underline font-semibold"
                  style={{ color: theme.accent }}
                >
                  Go to Kid Profile →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
