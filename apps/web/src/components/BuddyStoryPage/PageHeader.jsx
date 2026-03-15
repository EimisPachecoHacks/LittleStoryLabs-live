import { Users } from "lucide-react";

export function PageHeader({ theme }) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="flex items-start gap-4">
        <div
          className="w-14 h-14 rounded-3xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "#F3E8FF" }}
        >
          <Users className="w-7 h-7" style={{ color: "#7C3AED" }} />
        </div>
        <div className="min-w-0">
          <h1
            className="text-3xl sm:text-4xl font-bold mb-2 font-fredoka"
            style={{ color: theme.primaryText }}
          >
            Make a story with your Story Buddy
          </h1>
          <p className="text-lg" style={{ color: theme.secondaryText }}>
            Invite a Buddy to play — like a story friend sitting next to you.
          </p>
        </div>
      </div>
    </div>
  );
}
