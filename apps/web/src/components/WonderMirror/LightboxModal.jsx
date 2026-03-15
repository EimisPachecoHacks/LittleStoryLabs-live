import { X, Download, Trash2 } from "lucide-react";

const TAB_META = {
  touchup: { emoji: "💄", label: "Touch Up" },
  background: { emoji: "🖼️", label: "Background" },
  scare: { emoji: "👻", label: "Scare" },
  entertain: { emoji: "🎭", label: "Entertain" },
};

export function LightboxModal({ snapshot, onClose, onDelete, theme }) {
  if (!snapshot) return null;

  const tabMeta = TAB_META[snapshot.tab_name] || {
    emoji: "✨",
    label: "Effect",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full neu-flat rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image */}
        <img
          src={snapshot.image_url}
          alt={snapshot.effect_name || "Mirror snapshot"}
          className="w-full max-h-[70vh] object-contain bg-black"
        />

        {/* Info bar */}
        <div
          className="p-4 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: "white" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-lg"
              style={{ backgroundColor: theme.accent + "18" }}
            >
              {tabMeta.emoji}
            </div>
            <div>
              <p
                className="text-sm font-bold"
                style={{ color: theme.primaryText }}
              >
                {snapshot.effect_name || "Mirror Effect"}
              </p>
              <p className="text-[11px]" style={{ color: theme.secondaryText }}>
                {tabMeta.label}
                {snapshot.created_at &&
                  ` • ${new Date(snapshot.created_at).toLocaleDateString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    },
                  )}`}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <a
              href={snapshot.image_url}
              download={`mirror-${(snapshot.effect_name || "effect").replace(/\s+/g, "-")}.png`}
              target="_blank"
              rel="noopener noreferrer"
              className="neu-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5"
              style={{ color: theme.primaryText }}
            >
              <Download className="w-3.5 h-3.5" /> Download
            </a>
            <button
              onClick={() => {
                if (window.confirm("Delete this snapshot?")) {
                  onDelete(snapshot.id);
                }
              }}
              className="neu-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5 text-red-500 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
