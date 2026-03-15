import { VOICE_COMMANDS } from "./mirrorData";

export function VoiceCommandsSection({ theme }) {
  return (
    <div className="space-y-1">
      {VOICE_COMMANDS.map((cmd, i) => (
        <div
          key={i}
          className="flex items-start gap-2 px-3 py-1.5 rounded-lg"
          style={{
            backgroundColor: i % 2 === 0 ? "rgba(0,0,0,0.02)" : "transparent",
          }}
        >
          <span className="text-sm">{cmd.emoji}</span>
          <div>
            <span
              className="text-xs font-bold"
              style={{ color: theme.primaryText }}
            >
              "{cmd.command}"
            </span>
            <span
              className="text-xs ml-1"
              style={{ color: theme.secondaryText }}
            >
              — {cmd.description}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
