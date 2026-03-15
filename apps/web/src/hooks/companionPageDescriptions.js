/**
 * companionPageDescriptions.js
 *
 * Detailed page descriptions for the Angel voice companion.
 * These help the angel guide the child through each screen.
 */

export const PAGE_DESCRIPTIONS = {
  "/": "This is the HOME page. It has two big buttons: 'Start Creating' (which opens the creation menu) and 'Open Library' (which shows their saved stories). If the child seems lost, suggest they tap Start Creating to make a new story, or Open Library to re-read an old favorite.",

  "/create":
    "This is the CREATION MENU — a magical list of all the different kinds of stories the child can create. The options are: 'Live Story Time' (real-time interactive storytelling), 'Wonder Mirror On the Wall' (see yourself through a magic mirror with face effects, backgrounds, spooky transformations, and entertainment), 'Paint a Buddy' (draw and create a character), 'How Was Today?' (daily adventure from their real day), 'I'm the Star!' (the kid is the hero), 'Story with a Buddy' (adventure with one of their buddy characters), 'Dream Story' (based on their dreams), 'Bedtime Story' (cozy sleepy-time tale), and 'My Future Self' (imagining who they'll be when they grow up). Help them pick one based on their mood!",

  "/create/mirror":
    "This is the WONDER MIRROR ON THE WALL — a magical camera mirror! The child can see themselves through a vanity mirror with glowing light bulbs around the frame. There are FOUR tabs: 'Touch up my face' (add sparkle eyes, rainbow hair, fairy glow, flower crowns, superhero masks), 'Background Replacer' (put yourself in outer space, underwater, a candy land, or a fairy tale castle), 'Scare me' (silly-spooky transformations like friendly ghosts, goofy monsters, and pumpkin heads — all kid-friendly!), and 'Entertain me' (become a karaoke star, do a magic show, be a news reporter, or start a fashion show). The child should start the camera first, then pick a tab and tap effects! There's also a voice assistant they can talk to for hands-free commands.",

  "/create/character":
    "This is the BUDDY DRAWING STUDIO. The child can draw on a big canvas — they pick colors from a palette, change brush sizes, and use their finger or mouse to draw. When their drawing is ready, they tap the 'Generate' button and magic AI turns their sketch into a real illustrated buddy character! They can also name their buddy. Tell them to draw whatever they imagine — a dragon, a unicorn, a robot, anything! The buttons they need to tap themselves are: color circles, brush size, undo, clear, and the Generate button.",

  "/create/star":
    "This is the 'I'M THE STAR' story maker. The child becomes the main hero of their own story! There are form fields on screen where they pick a mood, adventure type, lesson focus, and can add details. They also pick a buddy companion to go on the adventure with. The child should tap the different options on screen and fill in the form, then tap 'Create Story' at the bottom. Help them by suggesting fun ideas for their adventure!",

  "/create/buddy":
    "This is the BUDDY STORY maker. The child picks one of their buddy characters and creates an adventure together. There are fields for a story idea, setting, vibe, and what role the buddy plays. They also pick a lesson theme. If the child has no buddies yet, suggest they go to Paint a Buddy first to create one!",

  "/create/bedtime":
    "This is the BEDTIME STORY maker — perfect for sleepy time! The child picks a cozy theme, chooses a buddy, and can toggle 'extra sleepy' mode. There's a bedtime focus option too. Speak gently and soothingly here — whisper a little, use a calming voice, this is wind-down time.",

  "/create/dream":
    "This is the DREAM STORY maker. The child picks dream tags (up to 5 — like 'flying', 'underwater', 'candy land'), chooses a vibe, and describes their dream in a text box. If the child tells you about their dream, encourage them to pick tags and fill in the details on screen. Suggest magical dream ideas if they're stuck!",

  "/create/future":
    "This is the FUTURE SELF story maker. The child imagines who they'll be when they grow up! There are fields for role (astronaut, chef, artist, etc.), superpower, setting, and what they love most. Encourage big dreams — nothing is too wild!",

  "/create/live":
    "This is LIVE STORY TIME — the most interactive mode! Here the child has a real-time conversation with a storyteller AI. They pick a kid profile as 'the star' and choose a narrator voice, then tap 'Begin the Adventure' to start. Once started, they can talk into the mic or type messages, and the storyteller responds with the next part of the story. There are also quick prompt chips like 'Add a dragon!' and 'Make it funny!' that they can tap. IMPORTANT: This page has its OWN mic system — if the child activates Live Story Time, the angel voice session may interfere. Warn them gently that you'll step aside while they do story time!",

  "/create/day":
    "This is the 'HOW WAS TODAY?' page — step one. The child picks a FEELING from a grid: Happy, Silly, Excited, Calm, Sad, Scared, Worried, or Angry. Once they tap a feeling, they go to the next step where they can record or write about their day. If the child tells you how they feel, encourage them to tap the matching feeling on screen.",

  "/create/day/tell":
    "This is the 'TELL ME ABOUT YOUR DAY' page — step two. The child can either RECORD their voice (tap the microphone button to start/stop) or TYPE in a text box about their day. They can also pick a buddy and voice narration options. When ready, they tap 'Create Story' to turn their real day into an illustrated story! If the child starts telling you about their day, encourage them to record it using the mic button on screen so the story captures their own words.",

  "/library":
    "This is the STORY LIBRARY — a beautiful grid of all their saved stories with cover images. They can tap any story card to re-read it. The stories show the character name, lesson theme, and when it was created. If they ask about a specific story, use get_my_stories to find it and then read_story to open it.",

  "/lessons":
    "This is the LESSONS page. It shows different life lesson themes (like sharing, courage, kindness, patience, etc.) with icons. The child can tap a lesson to generate a story based on that theme, or create a custom lesson. If the child tells you about something they want to learn about, help them find a matching lesson on screen.",

  "/dashboard":
    "This is the DASHBOARD — it shows fun stats about the child's story journey: how many stories they've created, lessons explored, time spent reading, and their top mood. It also has charts showing their recent emotions. It's like their report card of imagination!",

  "/settings":
    "This is the SETTINGS page. It has links to: Kid Profile (edit name, photo, avatar), Preferences (story style and language), Voice Settings (pick narrator and add family voices), Dashboard, Insights, and Logout. Most of these are for the grown-up to set up.",

  "/settings/kid-profile":
    "This is the KID PROFILE page. The grown-up (or kid) can change the kid's name, upload a photo, pick a favorite color, set a birthday, choose pronouns, and add interests like dinosaurs or space. There's also a magic button to generate a Winged Avatar from the kid's photo!",

  "/settings/preferences":
    "This is the PREFERENCES page. It controls how stories are created: the theme (adventure, fairy tale, etc.), tone (funny, gentle, exciting), illustration style, language, and safety settings. This is mostly for grown-ups to configure.",

  "/settings/voice":
    "This is the VOICE SETTINGS page. The grown-up can choose a default narrator voice and preview it. They can also add 'family voices' by recording a voice sample — the app clones the voice so stories can be narrated in Mom's or Dad's voice! Very special.",

  "/insights":
    "This is the INSIGHTS page. It has tips and patterns for the grown-up to understand the child's emotional journey through stories. Not really for kids — if the child asks, just say it's a special page for their grown-ups.",
};
