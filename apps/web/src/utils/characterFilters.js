function safeTrim(v) {
  return String(v || "").trim();
}

// NEW: Use the character_type field to identify kid profiles
export function isKidProfileCharacter(character) {
  return character?.character_type === "kid_profile";
}

// NEW: Use the character_type field to identify buddies
export function isAiBuddyCharacter(character) {
  return character?.character_type === "buddy";
}

// Extract toy and pet photo URLs from the kid profile's personality_traits field
export function getKidExtraPhotos(character) {
  if (!character?.personality_traits) {
    return { toyPhotoUrl: null, petPhotoUrl: null };
  }

  const traits = String(character.personality_traits);

  const toyMatch = traits.match(/^ToyPhoto:\s*(.*)$/im);
  const petMatch = traits.match(/^PetPhoto:\s*(.*)$/im);

  const toyPhotoUrl = toyMatch ? safeTrim(toyMatch[1]) : null;
  const petPhotoUrl = petMatch ? safeTrim(petMatch[1]) : null;

  return {
    toyPhotoUrl: toyPhotoUrl || null,
    petPhotoUrl: petPhotoUrl || null,
  };
}

export function getKidProfileFromCharacters(characters) {
  const list = Array.isArray(characters) ? characters : [];
  return list.find((c) => isKidProfileCharacter(c)) || null;
}

export function getAiBuddiesFromCharacters(characters) {
  const list = Array.isArray(characters) ? characters : [];
  return list.filter((c) => isAiBuddyCharacter(c));
}
