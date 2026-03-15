import ToggleSwitch from "@/components/ToggleSwitch";
import { themeOptions, focusOptions } from "@/utils/bedtimeStoryOptions";

export function BedtimeRecipeForm({
  theme,
  extraSleepy,
  setExtraSleepy,
  themePick,
  setThemePick,
  bedtimeFocus,
  setBedtimeFocus,
  note,
  setNote,
}) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div
        className="text-sm font-bold uppercase tracking-wider"
        style={{ color: theme.secondaryText }}
      >
        Step 2
      </div>
      <div
        className="text-2xl font-bold mb-4"
        style={{ color: theme.primaryText }}
      >
        Bedtime recipe
      </div>

      <div>
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Extra sleepy
        </div>
        <div className="neu-flat rounded-2xl p-4 bg-white/70 flex items-center justify-between gap-4">
          <div>
            <div
              className="text-sm font-bold"
              style={{ color: theme.primaryText }}
            >
              Make it super calm
            </div>
            <div
              className="text-xs opacity-70"
              style={{ color: theme.secondaryText }}
            >
              Softer tone, gentler ending
            </div>
          </div>

          <div className="inline-flex items-center gap-2">
            <ToggleSwitch
              checked={!!extraSleepy}
              onChange={(next) => setExtraSleepy(next)}
              theme={theme}
              ariaLabel="Extra sleepy"
            />
            <span
              className="text-sm font-semibold"
              style={{ color: theme.primaryText }}
            >
              {extraSleepy ? "On" : "Off"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Setting
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {themeOptions.map((opt) => {
            const isActive = opt.id === themePick;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemePick(opt.id)}
                className="neu-flat rounded-2xl p-4 text-left border"
                style={{ borderColor, backgroundColor: bg }}
              >
                <div
                  className="text-sm font-bold"
                  style={{ color: theme.primaryText }}
                >
                  {opt.title}
                </div>
                <div
                  className="text-xs opacity-70"
                  style={{ color: theme.secondaryText }}
                >
                  {opt.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Bedtime focus
        </div>
        <div className="flex flex-wrap gap-2">
          {focusOptions.map((opt) => {
            const isActive = opt.id === bedtimeFocus;
            const bg = isActive ? theme.accent : "rgba(255,255,255,0.75)";
            const fg = isActive ? "white" : theme.primaryText;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBedtimeFocus(opt.id)}
                className="px-4 py-2 rounded-full neu-flat font-bold text-sm"
                style={{ backgroundColor: bg, color: fg }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        <label
          className="block text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Optional note
        </label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder='e.g., "We want to feel safe after a scary day"'
          className="neu-input"
        />
        <div className="mt-2 text-xs" style={{ color: theme.secondaryText }}>
          This helps the story feel personal.
        </div>
      </div>
    </div>
  );
}
