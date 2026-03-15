/**
 * companionFunctionDeclarations.js
 *
 * Gemini function declarations (OpenAPI schema format) for the Angel voice companion.
 * These define the functions that the Gemini Live API can call based on what the child says.
 */

export const FUNCTION_DECLARATIONS = [
  {
    name: "navigate_to",
    description:
      "Navigate the app to a specific page or feature. Use this when the child wants to go somewhere, do something, create something, or explore a feature. ALWAYS use this proactively when the child expresses intent to do an activity — don't just talk about it, actually take them there! However, DO NOT navigate if the child is just chatting or asking a question about a feature without wanting to go there yet.",
    parameters: {
      type: "OBJECT",
      properties: {
        destination: {
          type: "STRING",
          description: "The destination to navigate to",
          enum: [
            "home",
            "create_menu",
            "paint_buddy",
            "bedtime_story",
            "star_story",
            "buddy_story",
            "dream_story",
            "future_story",
            "live_story",
            "wonder_mirror",
            "day_story",
            "library",
            "lessons",
            "dashboard",
            "settings",
          ],
        },
      },
      required: ["destination"],
    },
  },
  {
    name: "go_back",
    description:
      "Go back to the previous page. Use when the child says 'go back', 'back', 'never mind', 'I changed my mind', 'I don't want this', or wants to return to where they were before.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "get_my_buddies",
    description:
      "Fetch the list of buddy characters the child has created. Use when the child asks about their buddies, friends, characters, or wants to know who they can play with. Returns a list of buddy names and descriptions. Also use this BEFORE navigating to buddy_story to check if they have buddies — if they have none, suggest paint_buddy instead.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "get_my_stories",
    description:
      "Fetch the list of saved stories the child has. Use when the child asks about their stories, wants to read or re-read something, or asks 'what stories do I have?'. Returns a list of story titles with their characters and themes. Also useful when the child says a vague story reference like 'the dragon one' — fetch the list, find a match, then open it.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "read_story",
    description:
      "Open a specific story so the child can read/listen to it. Use after you've fetched the stories list with get_my_stories and the child picks one, or if they mention a specific story by name or topic and you've already fetched the list. NEVER guess a story_id — always use get_my_stories first to find the correct ID.",
    parameters: {
      type: "OBJECT",
      properties: {
        story_id: {
          type: "NUMBER",
          description: "The ID of the story to open and read",
        },
      },
      required: ["story_id"],
    },
  },
  {
    name: "describe_current_page",
    description:
      "Describe what the child can do on the current page and help them understand the buttons and options visible on screen. Use when the child asks 'what can I do?', 'help me', 'what is this?', 'what do I tap?', seems confused, asks about a button, or needs guidance. Also use proactively after navigating to a new page to help orient the child.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
];
