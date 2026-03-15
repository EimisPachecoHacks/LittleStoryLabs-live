export function DreamBuilderForm({
  theme,
  dreamTags,
  selectedTags,
  toggleTag,
  selectedTagsText,
  vibeOptions,
  vibe,
  setVibe,
  lessonOptions,
  lessonFocus,
  setLessonFocus,
  dreamDetail,
  setDreamDetail,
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
        Build your dream
      </div>

      <div className="neu-pressed p-4 rounded-2xl bg-white/40 mb-5">
        <div
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: theme.secondaryText }}
        >
          Selected dream pieces (up to 5)
        </div>
        <div
          className="text-sm font-bold mt-1"
          style={{ color: theme.primaryText }}
        >
          {selectedTagsText}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {dreamTags.map((tag) => {
          const isActive = selectedTags.includes(tag);
          const bg = isActive ? theme.accent : "rgba(255,255,255,0.75)";
          const fg = isActive ? "white" : theme.primaryText;

          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className="px-4 py-2 rounded-full neu-flat font-bold text-sm"
              style={{ backgroundColor: bg, color: fg }}
            >
              {tag}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Dream vibe
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {vibeOptions.map((opt) => {
            const isActive = opt.id === vibe;
            const borderColor = isActive ? theme.accent : "rgba(0,0,0,0.08)";
            const bg = isActive
              ? theme.accent + "12"
              : "rgba(255,255,255,0.75)";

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

      <div className="mt-6">
        <div
          className="text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          What do you want the dream to help with?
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

      <div className="mt-6">
        <label
          className="block text-sm font-bold mb-2"
          style={{ color: theme.primaryText }}
        >
          Optional dream detail
        </label>
        <textarea
          value={dreamDetail}
          onChange={(e) => setDreamDetail(e.target.value)}
          placeholder="e.g., We saw a rainbow whale that could talk"
          rows={3}
          className="neu-input"
        />
        <div className="mt-2 text-xs" style={{ color: theme.secondaryText }}>
          Keep it short — 1-2 lines.
        </div>
      </div>
    </div>
  );
}
