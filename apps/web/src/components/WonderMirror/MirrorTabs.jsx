import { MIRROR_TABS } from "./mirrorData";

export function MirrorTabs({ activeTab, onTabChange, theme }) {
  return (
    <div className="neu-flat p-2">
      <div className="grid grid-cols-4 gap-1">
        {MIRROR_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="flex flex-col items-center gap-1 py-3 px-1 rounded-xl transition-all text-center"
              style={{
                backgroundColor: isActive ? theme.accent + "20" : "transparent",
                border: isActive
                  ? `2px solid ${theme.accent}`
                  : "2px solid transparent",
              }}
            >
              <span className="text-xl">{tab.emoji}</span>
              <span
                className="text-[10px] sm:text-xs font-bold leading-tight"
                style={{
                  color: isActive ? theme.primaryText : theme.secondaryText,
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
