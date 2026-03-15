import { Sparkles } from "lucide-react";

export function EffectOptions({
  activeTab,
  options,
  selectedEffect,
  onSelectEffect,
  theme,
}) {
  const getTitle = () => {
    switch (activeTab) {
      case "touchup":
        return "Touch Up Options";
      case "background":
        return "Background Magic";
      case "scare":
        return "Spooky Transformations";
      case "entertain":
        return "Fun & Stories";
      default:
        return "Options";
    }
  };

  return (
    <div className="neu-flat p-4">
      <h3
        className="text-sm font-bold mb-3 flex items-center gap-2"
        style={{ color: theme.primaryText }}
      >
        <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
        {getTitle()}
      </h3>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
        {options.map((option) => {
          const isSelected = selectedEffect?.id === option.id;
          return (
            <button
              key={option.id}
              onClick={() => onSelectEffect(option)}
              className="flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all hover:scale-[1.03] active:scale-[0.97]"
              style={{
                backgroundColor: isSelected ? theme.accent + "18" : "white",
                borderColor: isSelected ? theme.accent : "rgba(0,0,0,0.06)",
              }}
            >
              <span className="text-xl sm:text-2xl">{option.emoji}</span>
              <span
                className="text-[10px] sm:text-xs font-bold leading-tight text-center"
                style={{
                  color: isSelected ? theme.primaryText : theme.secondaryText,
                }}
              >
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
