import { useEffect, useRef, useState } from "react";

export function ColorPalette({ colors, currentColor, onColorChange, theme }) {
  const gapPx = 6;

  // We want the crayons to feel "big" like before, but also use the available space
  // so we don't get an awkward empty strip at the end of the row.
  // Key rule: NEVER shrink below the original size (we'll wrap instead), and NEVER grow
  // so large that we'd need horizontal scrolling.
  const baseCrayonWidthPx = 28;
  const maxCrayonWidthPx = 34;
  const [crayonWidthPx, setCrayonWidthPx] = useState(baseCrayonWidthPx);
  const rowRef = useRef(null);

  // Preserve the original proportions
  const tipPx = crayonWidthPx; // tip is basically a square
  const bodyPx = Math.round((crayonWidthPx * 64) / 28);

  // Ensure we always have a selected color (helps show state on first load)
  useEffect(() => {
    if (!currentColor && colors?.length) {
      onColorChange(colors[0]);
    }
  }, [currentColor, colors, onColorChange]);

  // Grow the crayons *just enough* to reduce leftover space on each wrapped row.
  // We only ever increase size (never smaller than base), and we cap it.
  useEffect(() => {
    if (!rowRef.current) {
      return;
    }

    const el = rowRef.current;

    const recompute = () => {
      const rect = el.getBoundingClientRect();
      const rowWidth = rect.width;

      // `px-2` => 8px left + 8px right
      const usableWidth = Math.max(0, rowWidth - 16);

      // estimate how many crayons fit per row at the base size
      const approxPerRow = Math.max(
        1,
        Math.floor((usableWidth + gapPx) / (baseCrayonWidthPx + gapPx)),
      );

      // IMPORTANT: never assume more items per row than we actually have.
      // Otherwise we won't grow the crayons even when there's leftover space.
      const colorsCount = Array.isArray(colors) ? colors.length : 0;
      const perRow = Math.max(1, Math.min(colorsCount || 1, approxPerRow));

      // compute the width that would fill that row (no scroll); then clamp
      const idealWidth = Math.floor(
        (usableWidth - gapPx * (perRow - 1)) / perRow,
      );

      const nextWidth = Math.min(
        maxCrayonWidthPx,
        Math.max(baseCrayonWidthPx, idealWidth),
      );

      setCrayonWidthPx((prev) => {
        if (prev === nextWidth) {
          return prev;
        }
        return nextWidth;
      });
    };

    recompute();

    const ro = new ResizeObserver(() => {
      recompute();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [colors?.length]);

  return (
    <div className="neu-pressed p-6 relative flex-1">
      <div
        className="absolute -top-3 left-4 px-3 py-1 rounded-full text-sm font-bold"
        style={{
          backgroundColor: theme.cardBg,
          color: theme.primaryText,
          border: `1px solid ${theme.cardBorder}`,
        }}
      >
        Pick a Color
      </div>

      {/* Crayons: wrap (no scroll), but grow slightly on wide rows to reduce end-blank-space */}
      <div
        ref={rowRef}
        className="flex flex-wrap items-center justify-center px-2 py-2 overflow-x-hidden"
        style={{ gap: `${gapPx}px` }}
      >
        {colors.map((color) => {
          const isSelected = currentColor === color;
          const movementClass = isSelected
            ? "scale-[1.04] z-10"
            : "hover:scale-[1.03]";

          const selectionStyle = isSelected
            ? {
                boxShadow:
                  "0 0 0 3px rgba(255,255,255,0.75), 0 0 0 6px rgba(0,0,0,0.12)",
              }
            : undefined;

          return (
            <button
              key={color}
              onClick={() => onColorChange(color)}
              className={`group relative flex flex-col items-center transition-all duration-200 rounded-lg ${movementClass}`}
              style={selectionStyle}
              title={color}
              type="button"
            >
              <div
                className="bg-current shadow-sm"
                style={{
                  width: `${crayonWidthPx}px`,
                  height: `${tipPx}px`,
                  backgroundColor: color,
                  clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)",
                  borderRadius: "4px",
                }}
              />
              <div
                className="relative shadow-md rounded-b-md overflow-hidden"
                style={{
                  width: `${crayonWidthPx}px`,
                  height: `${bodyPx}px`,
                  backgroundColor: color,
                }}
              >
                <div className="absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-[1px]"></div>
                <div className="absolute inset-y-0 right-0 w-1/4 bg-black/10 blur-[1px]"></div>
                <div className="absolute top-3 bottom-3 left-0 right-0 bg-white/20 flex flex-col items-center justify-center">
                  <div className="w-full h-[1px] bg-black/10 absolute top-0"></div>
                  <div className="w-full h-[1px] bg-black/10 absolute bottom-0"></div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
