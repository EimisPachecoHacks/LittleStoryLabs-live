/**
 * mirrorData.js — Static data for the Wonder Mirror On the Wall feature.
 */

export const MIRROR_TABS = [
  { id: "touchup", label: "Touch up my face", emoji: "💄" },
  { id: "background", label: "Background Replacer", emoji: "🖼️" },
  { id: "scare", label: "Scare me", emoji: "👻" },
  { id: "entertain", label: "Entertain me", emoji: "🎭" },
];

export const TOUCHUP_OPTIONS = [
  { id: "smooth_skin", emoji: "✨", label: "Smooth Skin" },
  { id: "brighten_eyes", emoji: "👁️", label: "Brighten Eyes" },
  { id: "rosy_cheeks", emoji: "🌸", label: "Rosy Cheeks" },
  { id: "sparkle_eyes", emoji: "💫", label: "Sparkle Eyes" },
  { id: "rainbow_hair", emoji: "🌈", label: "Rainbow Hair" },
  { id: "golden_crown", emoji: "👑", label: "Golden Crown" },
  { id: "butterfly_wings", emoji: "🦋", label: "Butterfly Wings" },
  { id: "freckles", emoji: "🧡", label: "Cute Freckles" },
  { id: "fairy_glow", emoji: "🧚", label: "Fairy Glow" },
  { id: "animal_ears", emoji: "🐱", label: "Animal Ears" },
  { id: "flower_crown", emoji: "🌺", label: "Flower Crown" },
  { id: "superhero_mask", emoji: "🦸", label: "Superhero Mask" },
  { id: "vampire_fangs", emoji: "🧛", label: "Vampire Fangs" },
  { id: "cat_eyes", emoji: "😼", label: "Cat Eyes" },
  { id: "elf_ears", emoji: "🧝", label: "Elf Ears" },
  { id: "glowing_eyes", emoji: "🔮", label: "Glowing Eyes" },
  { id: "purple_mohawk", emoji: "💜", label: "Purple Mohawk" },
  { id: "blue_buzz_cut", emoji: "💙", label: "Blue Buzz Cut" },
  { id: "pink_pixie_cut", emoji: "💗", label: "Pink Pixie Cut" },
  { id: "rainbow_highlights", emoji: "🌈", label: "Rainbow Highlights" },
];

export const BACKGROUND_OPTIONS = [
  { id: "bg_enchanted_forest", emoji: "🌳", label: "Enchanted Forest" },
  { id: "bg_underwater", emoji: "🐠", label: "Underwater Kingdom" },
  { id: "bg_outer_space", emoji: "🚀", label: "Outer Space" },
  { id: "bg_candy_land", emoji: "🍭", label: "Candy Land" },
  { id: "bg_castle", emoji: "🏰", label: "Fairy Tale Castle" },
  { id: "bg_sunset_beach", emoji: "🌅", label: "Sunset Beach" },
  { id: "bg_snowy_mountain", emoji: "🏔️", label: "Snowy Mountain" },
  { id: "bg_rainbow_sky", emoji: "🌈", label: "Rainbow Sky" },
  { id: "bg_dinosaur_land", emoji: "🦕", label: "Dinosaur Land" },
  { id: "bg_pirate_ship", emoji: "🏴‍☠️", label: "Pirate Ship" },
  { id: "bg_cloud_kingdom", emoji: "☁️", label: "Cloud Kingdom" },
  { id: "bg_jungle", emoji: "🌴", label: "Jungle Adventure" },
];

export const SCARE_OPTIONS = [
  { id: "scare_ghost", emoji: "👻", label: "Friendly Ghost" },
  { id: "scare_vampire", emoji: "🧛", label: "Silly Vampire" },
  { id: "scare_monster", emoji: "👹", label: "Goofy Monster" },
  { id: "scare_skeleton", emoji: "💀", label: "Dancing Skeleton" },
  { id: "scare_witch", emoji: "🧙", label: "Sparkle Witch" },
  { id: "scare_werewolf", emoji: "🐺", label: "Fluffy Werewolf" },
  { id: "scare_pumpkin", emoji: "🎃", label: "Pumpkin Head" },
  { id: "scare_zombie", emoji: "🧟", label: "Funny Zombie" },
  { id: "scare_spider", emoji: "🕷️", label: "Tiny Spider" },
  { id: "scare_mummy", emoji: "🫥", label: "Wrapped Mummy" },
  { id: "scare_bat", emoji: "🦇", label: "Baby Bat" },
  { id: "scare_alien", emoji: "👽", label: "Silly Alien" },
];

export const ENTERTAIN_OPTIONS = [
  { id: "ent_storyteller", emoji: "📖", label: "Story Scene" },
  { id: "ent_karaoke", emoji: "🎤", label: "Karaoke Star" },
  { id: "ent_dance_party", emoji: "💃", label: "Dance Party" },
  { id: "ent_comedian", emoji: "😂", label: "Stand-Up Show" },
  { id: "ent_magic_show", emoji: "🎩", label: "Magic Show" },
  { id: "ent_puppet_theater", emoji: "🎭", label: "Puppet Theater" },
  { id: "ent_cooking_show", emoji: "👨‍🍳", label: "Cooking Show" },
  { id: "ent_news_anchor", emoji: "📺", label: "News Reporter" },
  { id: "ent_fashion_show", emoji: "👗", label: "Fashion Show" },
  { id: "ent_explorer", emoji: "🧭", label: "Explorer" },
  { id: "ent_artist", emoji: "🎨", label: "Painting Show" },
  { id: "ent_superhero", emoji: "🦸‍♂️", label: "Hero Training" },
];

export const VOICE_COMMANDS = [
  {
    emoji: "👑",
    command: "Make me a princess",
    description: "Adds crown and fairy glow effects",
  },
  {
    emoji: "🚀",
    command: "Take me to space",
    description: "Changes background to outer space",
  },
  {
    emoji: "👻",
    command: "Make me spooky",
    description: "Switches to the Scare tab",
  },
  {
    emoji: "🌈",
    command: "Give me rainbow hair",
    description: "Applies rainbow hair effect",
  },
  {
    emoji: "🐱",
    command: "Give me cat ears",
    description: "Adds cute animal ears",
  },
  {
    emoji: "🏰",
    command: "Put me in a castle",
    description: "Castle background with sparkles",
  },
  {
    emoji: "📸",
    command: "Take a picture",
    description: "Saves a snapshot to your device",
  },
  {
    emoji: "🔄",
    command: "Start over",
    description: "Clears all effects and filters",
  },
];

export const DETECTION_REGIONS = [
  { emoji: "👤", label: "Face", detail: "Shape, eyes, nose, mouth" },
  { emoji: "💇", label: "Hair", detail: "Style, color, accessories" },
  { emoji: "🎨", label: "Skin", detail: "Tone, texture, glow" },
  { emoji: "🖼️", label: "Background", detail: "Scene behind you" },
  { emoji: "👕", label: "Clothing", detail: "Outfit and costume" },
  { emoji: "🖐️", label: "Hands", detail: "Gestures and poses" },
];

export const WORKFLOW_STEPS = [
  {
    title: "Start Camera",
    description: "Tap the camera button to see yourself in the magic mirror",
  },
  {
    title: "Pick a Tab",
    description: "Choose from Touch Up, Backgrounds, Scare, or Entertain modes",
  },
  {
    title: "Select an Effect",
    description: "Tap any option then apply magic to generate your look!",
  },
  {
    title: "Save & Share",
    description: "Love the look? Save to your collection or download!",
  },
];

/** Build the effect prompt for Gemini based on the selected effect and tab */
export function buildEffectPrompt(effect, tabId) {
  const baseRules =
    "Keep the face natural, recognizable, and child-friendly. The result must be safe and age-appropriate for children ages 3-8. Do NOT alter the child's identity. Output ONLY the edited face image, no text.";

  const tabContext = {
    touchup:
      "Apply a fun facial/cosmetic transformation to this child's photo.",
    background:
      "Replace the background behind this child with the described scene. Keep the child exactly the same.",
    scare:
      "Apply a silly, NON-scary, kid-friendly Halloween-costume-style transformation. Keep it fun and playful, NOT frightening.",
    entertain:
      "Transform this child's photo into the described entertaining scenario. Keep it fun and whimsical.",
  };

  return `${tabContext[tabId] || tabContext.touchup} Effect to apply: "${effect.label}". ${baseRules}`;
}

/** Frame style configs per tab */
export const FRAME_STYLES = {
  touchup: {
    border: "6px solid",
    borderImage: "linear-gradient(135deg, #FFD700, #FFC0CB, #FFD700) 1",
    boxShadow:
      "0 0 30px rgba(255, 215, 0, 0.3), inset 0 0 20px rgba(255, 192, 203, 0.15)",
    bulbColor: "hsl(45, 95%, 70%)",
    label: "✨ Glamour Mirror",
  },
  background: {
    border: "8px solid",
    borderImage:
      "linear-gradient(135deg, #B8860B, #DAA520, #FFD700, #DAA520, #B8860B) 1",
    boxShadow:
      "0 0 25px rgba(184, 134, 11, 0.3), inset 0 0 15px rgba(218, 165, 32, 0.1)",
    bulbColor: "hsl(43, 80%, 55%)",
    label: "🖼️ Gallery Frame",
  },
  scare: {
    border: "6px solid",
    borderImage:
      "linear-gradient(135deg, #2D1B69, #7B2FBE, #1A0A30, #7B2FBE, #2D1B69) 1",
    boxShadow:
      "0 0 35px rgba(123, 47, 190, 0.4), inset 0 0 25px rgba(0, 255, 100, 0.05)",
    bulbColor: "hsl(140, 90%, 60%)",
    label: "👻 Spooky Portal",
  },
  entertain: {
    border: "6px solid",
    borderImage:
      "linear-gradient(135deg, #8B0000, #FF0000, #FFD700, #FF0000, #8B0000) 1",
    boxShadow:
      "0 0 30px rgba(255, 0, 0, 0.2), inset 0 0 20px rgba(255, 215, 0, 0.1)",
    bulbColor: "hsl(0, 90%, 65%)",
    label: "🎭 Stage Lights",
  },
};
