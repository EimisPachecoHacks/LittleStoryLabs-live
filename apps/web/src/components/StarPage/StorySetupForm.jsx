import { Smile, Shield, Heart } from "lucide-react";

const iconMap = {
  Shield,
  Smile,
  Heart,
};

export function StorySetupForm({
  theme,
  kidName,
  momentDetail,
  setMomentDetail,
  moodOptions,
  mood,
  setMood,
  adventureOptions,
  adventure,
  setAdventure,
  lessonOptions,
  lessonFocus,
  setLessonFocus,
}) {
  const heroName = kidName || "Your kid";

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
        Make the hero moment
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <div
            className="text-sm font-bold mb-2"
            style={{ color: theme.primaryText }}
          >
            Hero
          </div>
          <div className="neu-flat rounded-2xl px-4 py-3 bg-white/70 border border-black/5">
            <div
              className="text-base font-bold"
              style={{ color: theme.primaryText }}
            >
              {heroName}
            </div>
            <div
              className="text-xs opacity-70"
              style={{ color: theme.secondaryText }}
            >
              Pulled from Kid Profile
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <label
            className="block text-sm font-bold mb-2"
            style={{ color: theme.primaryText }}
          >
            A tiny real detail (optional)
          </label>
          <input
            value={momentDetail}
            onChange={(e) => setMomentDetail(e.target.value)}
            placeholder='e.g., "I tried the big slide"'
            className="neu-input"
          />
          <div className="mt-2 text-xs" style={{ color: theme.secondaryText }}>
            One short sentence is perfect.
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Story vibe
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {moodOptions.map((opt) => {
            const Icon = iconMap[opt.icon];
            const isActive = opt.id === mood;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMood(opt.id)}
                className="neu-flat rounded-2xl p-4 text-left border"
                style={{ borderColor, backgroundColor: bg }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: opt.bg }}
                  >
                    <Icon className="w-5 h-5" style={{ color: opt.color }} />
                  </div>
                  <div className="min-w-0">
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
                  </div>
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
          Adventure type
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {adventureOptions.map((opt) => {
            const isActive = opt.id === adventure;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAdventure(opt.id)}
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
          What are we practicing?
        </div>
        <div className="flex flex-wrap gap-2">
          {lessonOptions.map((opt) => {
            const isActive = opt.id === lessonFocus;
            const bg = isActive ? theme.accent : "rgba(255,255,255,0.75)";
            const fg = isActive ? "white" : theme.primaryText;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLessonFocus(opt.id)}
                className="px-4 py-2 rounded-full neu-flat font-bold text-sm"
                style={{ backgroundColor: bg, color: fg }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
