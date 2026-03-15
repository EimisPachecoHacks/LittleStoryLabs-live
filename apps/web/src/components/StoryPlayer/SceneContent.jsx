import { SceneImage } from "./SceneImage";
import { SceneChallenge } from "./SceneChallenge";

export function SceneContent({
  scene,
  theme,
  sceneNumber,
  challenge,
  answerState,
  isGeneratingImage,
  autoImageState,
  imageError,
  onGenerateImage,
  onChallengeAnswer,
}) {
  const cleanText = (text) => {
    if (!text) return "";

    let cleaned = String(text || "");

    // Remove "Setting: ..." and "Emotion: ..." patterns if they slipped into the text
    cleaned = cleaned.replace(/Setting:.*$/gim, "");
    cleaned = cleaned.replace(/Emotion:.*$/gim, "");

    // Some older stories accidentally started with a standalone emotion word (e.g. "happy")
    cleaned = cleaned.replace(
      /^(happy|curious|worried|brave|kind|proud|thankful|loving)\s*\n+/i,
      "",
    );

    // Also strip "Scene 1:" style prefixes if they appear
    cleaned = cleaned.replace(/^Scene\s*\d+\s*[:\-]\s*/i, "");

    return cleaned.trim();
  };

  const storyText = cleanText(scene?.text);

  // Aggressive line clamping to ensure challenge answers always fit
  const titleClampStyle = {
    display: "-webkit-box",
    WebkitLineClamp: 1,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };

  const textClampStyle = {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };

  return (
    <div className="flex flex-col p-3 sm:p-4 gap-2">
      {/* Image section */}
      <div>
        <SceneImage
          scene={scene}
          theme={theme}
          sceneNumber={sceneNumber}
          isGeneratingImage={isGeneratingImage}
          autoImageState={autoImageState}
          imageError={imageError}
          onGenerateImage={onGenerateImage}
        />
      </div>

      {/* Text section with aggressive line clamping */}
      <div>
        <h2
          className="text-base sm:text-lg font-bold mb-1"
          style={{ color: theme.primaryText, ...titleClampStyle }}
        >
          {scene?.title}
        </h2>

        <p
          className="text-sm sm:text-base leading-snug"
          style={{ color: theme.primaryText, ...textClampStyle }}
        >
          {storyText}
        </p>
      </div>

      {/* Challenge section */}
      <div>
        <SceneChallenge
          challenge={challenge}
          sceneId={scene?.id}
          answerState={answerState}
          theme={theme}
          onAnswer={onChallengeAnswer}
        />
      </div>
    </div>
  );
}
