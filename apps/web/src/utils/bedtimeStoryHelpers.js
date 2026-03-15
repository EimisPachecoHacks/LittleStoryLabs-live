export function safeTrim(v) {
  return String(v || "").trim();
}

export function buildLessonTitle(includeKidFace, selectedTheme) {
  const prefix = includeKidFace ? "(Kid Hero) " : "";
  return `BedTime Magic Tale — ${prefix}${selectedTheme.title}`;
}

export function buildBaseLessonDescription({
  includeKidFace,
  kidName,
  selectedTheme,
  selectedFocus,
  extraSleepy,
  note,
}) {
  const noteText = String(note || "").trim();
  const noteLine = noteText
    ? `Include this bedtime note: "${noteText}".`
    : "Keep it gentle and cozy.";

  const sleepyLine = extraSleepy
    ? "Make it EXTRA sleepy: very calm, quiet, and comforting."
    : "Keep it calm and friendly, with a gentle ending.";

  const heroLine = includeKidFace
    ? `The hero is a child named ${kidName || "(use kid's name from Kid Profile)"}.`
    : "The hero is the Buddy character.";

  return [
    "Create an 8-scene bedtime story for kids ages 3-8.",
    heroLine,
    `Theme: ${selectedTheme.title}.`,
    `Focus: ${selectedFocus.label}.`,
    sleepyLine,
    noteLine,
    "End with a cozy wind-down and a safe bedtime feeling.",
  ].join("\n");
}
