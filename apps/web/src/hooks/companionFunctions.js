/**
 * companionFunctions.js
 *
 * Main entry point for the Angel voice companion functionality.
 * Re-exports all companion-related constants and functions.
 */

export { DESTINATION_MAP, DESTINATION_LABELS } from "./companionConstants";
export { PAGE_DESCRIPTIONS } from "./companionPageDescriptions";
export { FUNCTION_DECLARATIONS } from "./companionFunctionDeclarations";
export { buildSystemPrompt } from "./companionPromptBuilder";
