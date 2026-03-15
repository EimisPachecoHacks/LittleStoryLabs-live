export function FamilyPresetPicker({
  theme,
  presets,
  selectedPreset,
  onSelect,
}) {
  return (
    <div className="mt-4">
      <div
        className="text-sm font-bold mb-2 ml-1"
        style={{ color: theme.secondaryText }}
      >
        Choose a family member
      </div>
      <div className="flex flex-wrap gap-2">
        {presets.map((label) => {
          const selected = selectedPreset === label;
          const bg = selected ? theme.accent + "22" : "rgba(255,255,255,0.65)";
          const border = selected ? theme.accent : "rgba(0,0,0,0.08)";

          return (
            <button
              key={label}
              type="button"
              onClick={() => onSelect(label)}
              className="px-4 py-2 rounded-full text-sm font-bold border transition-all"
              style={{
                color: theme.primaryText,
                backgroundColor: bg,
                borderColor: border,
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
