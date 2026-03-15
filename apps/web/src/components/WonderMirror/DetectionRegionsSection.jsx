import { DETECTION_REGIONS } from "./mirrorData";

export function DetectionRegionsSection({ theme }) {
  return (
    <>
      <p className="text-xs mb-3" style={{ color: theme.secondaryText }}>
        Point your index finger at different parts of your face — it becomes a
        magic wand! ✨
      </p>
      <div className="grid grid-cols-3 gap-2">
        {DETECTION_REGIONS.map((region, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border"
            style={{ borderColor: "rgba(0,0,0,0.06)" }}
          >
            <span className="text-lg">{region.emoji}</span>
            <div>
              <span
                className="text-xs font-bold"
                style={{ color: theme.primaryText }}
              >
                {region.label}
              </span>
              <div
                className="text-[10px]"
                style={{ color: theme.secondaryText }}
              >
                {region.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
