export function BrushSizeControl({ brushSize, onBrushSizeChange, theme }) {
  return (
    <div className="neu-pressed px-4 py-3 flex items-center gap-4 w-full">
      <span
        className="text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors duration-500"
        style={{ color: theme.primaryText }}
      >
        Brush Size
      </span>

      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ backgroundColor: theme.accent }}
        />

        <input
          type="range"
          min="1"
          max="30"
          value={brushSize}
          onChange={(e) => onBrushSizeChange(parseInt(e.target.value))}
          className="w-full h-2 bg-[#d8e4f0] rounded-lg appearance-none cursor-pointer"
          style={{ accentColor: theme.accent }}
          aria-label="Brush size"
        />

        <div
          className="w-8 h-8 rounded-full bg-white/90 shadow-[inset_2px_2px_4px_rgba(90,122,154,0.1),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] flex items-center justify-center text-xs font-bold transition-colors duration-500 flex-shrink-0"
          style={{ color: theme.primaryText }}
        >
          {brushSize}
        </div>
      </div>
    </div>
  );
}
