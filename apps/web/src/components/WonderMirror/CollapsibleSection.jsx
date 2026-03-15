import { ChevronDown, ChevronUp } from "lucide-react";

export function CollapsibleSection({
  title,
  emoji,
  isOpen,
  onToggle,
  theme,
  children,
}) {
  return (
    <div className="neu-flat rounded-2xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3"
        style={{ color: theme.primaryText }}
      >
        <span className="flex items-center gap-2 text-sm font-bold">
          <span>{emoji}</span>
          {title}
        </span>
        {isOpen ? (
          <ChevronUp
            className="w-4 h-4"
            style={{ color: theme.secondaryText }}
          />
        ) : (
          <ChevronDown
            className="w-4 h-4"
            style={{ color: theme.secondaryText }}
          />
        )}
      </button>
      {isOpen && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}
