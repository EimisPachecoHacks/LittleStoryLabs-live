import { Loader } from "lucide-react";

export function BuddySelector({
  theme,
  charactersQuery,
  buddies,
  selectedBuddyId,
  onPickBuddy,
}) {
  const isLoading = charactersQuery.isLoading;
  const isError = charactersQuery.isError;
  const list = Array.isArray(buddies) ? buddies : [];
  const hasBuddies = list.length > 0;

  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="mb-4">
        <div
          className="text-sm font-bold uppercase tracking-wider"
          style={{ color: theme.secondaryText }}
        >
          Step 1
        </div>
        <div
          className="text-2xl font-bold"
          style={{ color: theme.primaryText }}
        >
          Pick your Story Buddy
        </div>
        <div
          className="text-xs opacity-70 mt-1"
          style={{ color: theme.secondaryText }}
        >
          This Buddy will be your story friend in every scene.
        </div>
      </div>

      {isLoading ? (
        <div
          className="flex items-center gap-3"
          style={{ color: theme.secondaryText }}
        >
          <Loader className="w-5 h-5 animate-spin" />
          Loading buddies…
        </div>
      ) : !hasBuddies ? (
        <div className="rounded-2xl border border-black/10 bg-white/70 p-5">
          <div className="font-bold" style={{ color: theme.primaryText }}>
            No buddies yet
          </div>
          <div className="text-sm mt-1" style={{ color: theme.secondaryText }}>
            Create a Buddy first in{" "}
            <a
              href="/create/character"
              className="underline font-semibold"
              style={{ color: theme.accent }}
            >
              Paint a Little Buddy
            </a>
            , then come back here.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {list.map((c) => {
            const isSelected = Number(selectedBuddyId) === Number(c.id);
            const borderColor = isSelected ? theme.accent : "rgba(0,0,0,0.08)";

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPickBuddy(c.id)}
                className="neu-flat rounded-2xl overflow-hidden text-left hover:scale-[1.01] transition-transform"
                style={{ border: `2px solid ${borderColor}` }}
              >
                <div className="aspect-square bg-white/60">
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <div
                    className="text-sm font-bold truncate"
                    style={{ color: theme.primaryText }}
                  >
                    {c.name}
                  </div>
                  <div
                    className="text-xs opacity-70 truncate"
                    style={{ color: theme.secondaryText }}
                  >
                    Tap to invite
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {isError ? (
        <div className="mt-4 text-sm text-red-700">
          Could not load buddies. Please refresh.
        </div>
      ) : null}
    </div>
  );
}
