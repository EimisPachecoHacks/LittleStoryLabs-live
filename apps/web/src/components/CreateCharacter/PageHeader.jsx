import { ArrowLeft, Home } from "lucide-react";

export function PageHeader({ theme }) {
  return (
    <div className="mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-4 w-full md:w-auto">
        <a
          href="/create"
          className="neu-btn px-6 py-3 hover:opacity-80 gap-2 inline-flex items-center"
          style={{ color: theme.secondaryText }}
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Menu
        </a>

        <a
          href="/"
          className="neu-flat p-3 rounded-full hover:scale-105 transition-transform bg-white/60 backdrop-blur-sm"
          style={{ color: theme.secondaryText }}
          aria-label="Home"
        >
          <Home className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
}
