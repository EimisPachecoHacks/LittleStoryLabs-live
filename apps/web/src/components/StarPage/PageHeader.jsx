import { Star } from "lucide-react";

export function PageHeader({ theme }) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="flex items-start gap-4">
        <div
          className="w-14 h-14 rounded-3xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "#FFF9D6" }}
        >
          <Star className="w-7 h-7" style={{ color: "#F59E0B" }} />
        </div>
        <div className="min-w-0">
          <h1
            className="text-3xl sm:text-4xl font-bold mb-2 font-fredoka"
            style={{ color: theme.primaryText }}
          >
            I’m the Star
          </h1>
          <p className="text-lg" style={{ color: theme.secondaryText }}>
            Your kid is the hero — and an AI Buddy helps along the way.
          </p>
        </div>
      </div>
    </div>
  );
}
