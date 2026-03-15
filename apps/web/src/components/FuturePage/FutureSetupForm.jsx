import { Briefcase } from "lucide-react";

function safeTrim(v) {
  return String(v || "").trim();
}

export function FutureSetupForm({
  theme,
  kidName,
  loveThing,
  setLoveThing,
  role,
  setRole,
  roleOptions,
  superpower,
  setSuperpower,
  superpowerOptions,
  setting,
  setSetting,
  settingOptions,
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
        Future setup
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            className="block text-sm font-bold mb-2"
            style={{ color: theme.primaryText }}
          >
            One thing they love (optional)
          </label>
          <input
            value={loveThing}
            onChange={(e) => setLoveThing(e.target.value)}
            placeholder='e.g., "dinosaurs" or "drawing"'
            className="neu-input"
          />
          <div className="mt-2 text-xs" style={{ color: theme.secondaryText }}>
            We'll sprinkle it in as a cute detail.
          </div>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white/60 p-4">
          <div
            className="text-sm font-bold"
            style={{ color: theme.primaryText }}
          >
            Hero name
          </div>
          <div
            className="text-xs opacity-70"
            style={{ color: theme.secondaryText }}
          >
            Pulled from Kid Profile automatically.
          </div>
          <div
            className="mt-2 text-lg font-bold"
            style={{ color: theme.primaryText }}
          >
            {kidName || "—"}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Future role
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roleOptions.map((opt) => {
            const isActive = opt.id === role;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRole(opt.id)}
                className="neu-flat rounded-2xl p-4 text-left border"
                style={{ borderColor, backgroundColor: bg }}
              >
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 opacity-70" />
                  <div
                    className="text-sm font-bold"
                    style={{ color: theme.primaryText }}
                  >
                    {opt.title}
                  </div>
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
          Future superpower
        </div>
        <div className="flex flex-wrap gap-2">
          {superpowerOptions.map((opt) => {
            const isActive = opt.id === superpower;
            const bg = isActive ? theme.accent : "rgba(255,255,255,0.75)";
            const fg = isActive ? "white" : theme.primaryText;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSuperpower(opt.id)}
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
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Setting
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {settingOptions.map((opt) => {
            const isActive = opt.id === setting;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSetting(opt.id)}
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
    </div>
  );
}
