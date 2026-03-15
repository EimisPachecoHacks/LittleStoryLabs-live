function safeTrim(v) {
  return String(v || "").trim();
}

export function generateLessonTitle(kidName, selectedRole) {
  const hero = kidName || "My Kid";
  return `My Future Self — ${hero} the ${selectedRole.title}`;
}

export function generateLessonDescription({
  kidName,
  loveThing,
  selectedPower,
  selectedRole,
  selectedSetting,
}) {
  const love = safeTrim(loveThing);
  const loveLine = love
    ? `The child loves: ${love}. Add it as a cute detail.`
    : "Add one adorable kid-specific detail.";

  return [
    "Create an 8-scene story about imagining a bright future self.",
    `The hero is a child named ${kidName || "(use kid's name from Kid Profile)"}.`,
    `Future role: ${selectedRole.title}.`,
    `Setting: ${selectedSetting.title}.`,
    loveLine,
    `Lesson to teach: ${selectedPower.label}.`,
    "Make it optimistic, warm, and encouraging. Show that small choices today help us grow.",
  ].join("\n");
}
