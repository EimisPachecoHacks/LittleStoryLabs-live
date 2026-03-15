const vibeOptions = [
  {
    id: "funny",
    title: "Funny",
    subtitle: "Silly surprises",
  },
  {
    id: "brave",
    title: "Brave",
    subtitle: "Try something new",
  },
  {
    id: "cozy",
    title: "Cozy",
    subtitle: "Warm and calm",
  },
];

const buddyRoleOptions = [
  { id: "cheerleader", label: "Cheerleader" },
  { id: "helper", label: "Helper" },
  { id: "jokester", label: "Joke-teller" },
];

export function StoryFriendForm({
  theme,
  buddyName,
  storyIdea,
  setStoryIdea,
  setting,
  setSetting,
  vibe,
  setVibe,
  buddyRole,
  setBuddyRole,
}) {
  const buddyLine = `${buddyName} says:`;

  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="mb-4">
        <div
          className="text-sm font-bold uppercase tracking-wider"
          style={{ color: theme.secondaryText }}
        >
          Step 2
        </div>
        <div
          className="text-2xl font-bold"
          style={{ color: theme.primaryText }}
        >
          Plan your play story
        </div>
        <div
          className="text-xs opacity-70 mt-1"
          style={{ color: theme.secondaryText }}
        >
          Think of your Buddy like a friend helping you tell the story.
        </div>
      </div>

      <div
        className="rounded-2xl p-4 mb-5"
        style={{ backgroundColor: theme.accent + "12" }}
      >
        <div
          className="text-xs font-bold"
          style={{ color: theme.secondaryText }}
        >
          {buddyLine}
        </div>
        <div className="text-sm mt-1" style={{ color: theme.primaryText }}>
          “What should we do today? Tell me the fun part!”
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            className="block text-sm font-bold mb-2"
            style={{ color: theme.primaryText }}
          >
            What should happen? (1–2 sentences)
          </label>
          <textarea
            value={storyIdea}
            onChange={(e) => setStoryIdea(e.target.value)}
            placeholder="Example: We build a rocket out of pillows and blast off to a candy planet…"
            className="neu-input w-full p-4 text-base"
            rows={4}
          />
        </div>

        <div>
          <label
            className="block text-sm font-bold mb-2"
            style={{ color: theme.primaryText }}
          >
            Where should it happen?
          </label>
          <input
            type="text"
            value={setting}
            onChange={(e) => setSetting(e.target.value)}
            placeholder="Example: in the backyard, a castle, underwater…"
            className="neu-input w-full p-4 text-base"
          />

          <div className="mt-5">
            <div
              className="text-sm font-bold mb-2"
              style={{ color: theme.primaryText }}
            >
              Your Buddy's role
            </div>
            <div className="grid grid-cols-3 gap-2">
              {buddyRoleOptions.map((opt) => {
                const isSelected = opt.id === buddyRole;
                const borderColor = isSelected
                  ? theme.accent
                  : "rgba(0,0,0,0.08)";
                const bg = isSelected
                  ? theme.accent + "12"
                  : "rgba(255,255,255,0.7)";

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBuddyRole(opt.id)}
                    className="neu-flat rounded-xl p-3 text-center border"
                    style={{ borderColor, backgroundColor: bg }}
                  >
                    <div
                      className="text-xs font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      {opt.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-3"
          style={{ color: theme.primaryText }}
        >
          Vibe
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {vibeOptions.map((opt) => {
            const isSelected = opt.id === vibe;
            const borderColor = isSelected ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isSelected
              ? theme.accent + "12"
              : "rgba(255,255,255,0.7)";

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVibe(opt.id)}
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
