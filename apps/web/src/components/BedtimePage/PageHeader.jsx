import { Moon } from "lucide-react";

export function PageHeader({ theme }) {
  return (
    <div className="neu-flat p-5 sm:p-8 bg-white/80 backdrop-blur-sm mb-6">
      <div className="flex items-start gap-4">
        <div
          className="w-14 h-14 rounded-3xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: "#EBEFF9" }}
        >
          <Moon className="w-7 h-7" style={{ color: "#6366F1" }} />
        </div>
        <div className="min-w-0">
          <h1
            className="text-3xl sm:text-4xl font-bold mb-2 font-fredoka"
            style={{ color: theme.primaryText }}
          >
            BedTime Magic Tale
          </h1>
          <p className="text-lg" style={{ color: theme.secondaryText }}>
            A calm story that helps the night feel safe and cozy.
          </p>
        </div>
      </div>
    </div>
  );
}
