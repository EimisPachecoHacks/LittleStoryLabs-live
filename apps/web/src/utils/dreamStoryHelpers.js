export const DRAFT_STORAGE_KEY = "littlestorylab:draftStory:v1";
export const VOICE_OPTIONS_KEY = "littlestorylab:voiceOptions:v1";

export function safeTrim(v) {
  return String(v || "").trim();
}

export function buildLessonTitle(includeKidFace, selectedTags) {
  const tagLine = selectedTags.length > 0 ? selectedTags[0] : "Dream";
  const prefix = includeKidFace ? "(Kid Hero) " : "";
  return `Dream-Inspired — ${prefix}${tagLine}`;
}

export function buildBaseLessonDescription({
  selectedTags,
  dreamDetail,
  includeKidFace,
  kidName,
  selectedVibe,
  selectedLesson,
}) {
  const tagText =
    selectedTags.length > 0 ? selectedTags.join(", ") : "(surprise me)";
  const detail = safeTrim(dreamDetail);
  const detailLine = detail
    ? `Include this dream detail: "${detail}".`
    : "Use 1-2 vivid, kid-friendly dream surprises.";

  const heroLine = includeKidFace
    ? `The hero is a child named ${kidName || "(use kid's name from Kid Profile)"}.`
    : "The hero is the Buddy character.";

  return [
    "Create an 8-scene children's story that feels like a gentle dream.",
    heroLine,
    `Dream elements to include: ${tagText}.`,
    `Vibe: ${selectedVibe.title}.`,
    detailLine,
    `Lesson to teach: ${selectedLesson.label}.`,
    "Make it magical, but never scary. End with a cozy, safe feeling.",
  ].join("\n");
}

export function buildFullLessonDescription({
  baseLessonDescription,
  includeKidFace,
  heroDetails,
  buddyDetails,
}) {
  return [
    baseLessonDescription,
    includeKidFace && heroDetails ? `\n\n${heroDetails}` : "",
    includeKidFace && buddyDetails
      ? `\n\nIMPORTANT: Include the sidekick Buddy in EVERY scene illustration, and keep the Buddy looking identical across all pages.\n${buddyDetails}`
      : "",
  ]
    .filter(Boolean)
    .join("");
}

export function buildBuddyDetails(selectedBuddy) {
  return [
    safeTrim(selectedBuddy?.description)
      ? `Buddy description: ${safeTrim(selectedBuddy.description)}`
      : "",
    safeTrim(selectedBuddy?.consistency_prompt)
      ? `Buddy visual consistency (follow in every illustration): ${safeTrim(selectedBuddy.consistency_prompt)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildHeroDetails(
  kidDescriptionFromPhoto,
  kidConsistencyFromPhoto,
) {
  return [
    kidDescriptionFromPhoto
      ? `Hero appearance: ${kidDescriptionFromPhoto}`
      : "",
    kidConsistencyFromPhoto
      ? `Hero visual consistency (follow in every illustration): ${kidConsistencyFromPhoto}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildDraftConsistency({
  includeKidFace,
  kidConsistencyFromPhoto,
  draftStoryConsistency,
  selectedBuddy,
}) {
  if (!includeKidFace) {
    return null;
  }

  return [
    kidConsistencyFromPhoto || safeTrim(draftStoryConsistency),
    safeTrim(selectedBuddy?.consistency_prompt)
      ? `Sidekick Buddy (must also stay consistent in every picture): ${safeTrim(selectedBuddy.consistency_prompt)}`
      : safeTrim(selectedBuddy?.description)
        ? `Sidekick Buddy (must also stay consistent in every picture): ${safeTrim(selectedBuddy.description)}`
        : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
