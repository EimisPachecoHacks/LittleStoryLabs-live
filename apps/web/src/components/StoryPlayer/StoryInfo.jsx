export function StoryInfo({ story, theme }) {
  if (!story) return null;

  return (
    <div
      className="mt-1 text-center hidden sm:block"
      style={{ color: theme.secondaryText }}
    >
      <p className="text-sm font-semibold">{story.title}</p>
      <p className="text-xs">
        Featuring {story.character_name} • Lesson: {story.lesson_title}
      </p>
    </div>
  );
}
