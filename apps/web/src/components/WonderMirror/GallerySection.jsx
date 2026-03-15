import { Loader2, Image as ImageIcon, Trash2 } from "lucide-react";

const TAB_META = {
  touchup: { emoji: "💄", label: "Touch Up" },
  background: { emoji: "🖼️", label: "Background" },
  scare: { emoji: "👻", label: "Scare" },
  entertain: { emoji: "🎭", label: "Entertain" },
};

export function GallerySection({
  snapshots,
  isLoading,
  error,
  onSnapshotClick,
  onDeleteSnapshot,
  theme,
}) {
  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center py-8 gap-2"
        style={{ color: theme.secondaryText }}
      >
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading your gallery...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-6 text-sm text-red-500">
        Could not load gallery. Please try again later.
      </div>
    );
  }

  if (snapshots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-3">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: theme.accent + "15" }}
        >
          <ImageIcon className="w-7 h-7" style={{ color: theme.accent }} />
        </div>
        <p
          className="text-sm font-medium"
          style={{ color: theme.secondaryText }}
        >
          No mirror snapshots yet!
        </p>
        <p className="text-xs" style={{ color: theme.secondaryText + "99" }}>
          Apply an effect and save it to start your collection ✨
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {snapshots.map((snap) => {
        const tabMeta = TAB_META[snap.tab_name] || {
          emoji: "✨",
          label: "Effect",
        };
        const dateStr = snap.created_at
          ? new Date(snap.created_at).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })
          : "";

        return (
          <div
            key={snap.id}
            className="group relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all hover:scale-[1.03] hover:shadow-lg"
            style={{
              borderColor: "rgba(0,0,0,0.06)",
              aspectRatio: "1",
            }}
            onClick={() => onSnapshotClick(snap)}
          >
            <img
              src={snap.image_url}
              alt={snap.effect_name || "Mirror snapshot"}
              className="w-full h-full object-cover"
              loading="lazy"
            />

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
              <span className="text-white text-[10px] font-bold truncate">
                {snap.effect_name || "Mirror Effect"}
              </span>
              <span className="text-white/60 text-[9px]">{dateStr}</span>
            </div>

            {/* Tab badge */}
            <div className="absolute top-1.5 left-1.5 bg-black/40 backdrop-blur-sm text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
              {tabMeta.emoji}
            </div>

            {/* Delete button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm("Delete this snapshot?")) {
                  onDeleteSnapshot(snap.id);
                }
              }}
              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
