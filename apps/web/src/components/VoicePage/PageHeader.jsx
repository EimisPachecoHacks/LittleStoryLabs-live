import { ArrowLeft } from "lucide-react";

export function PageHeader({ theme, onGoBack }) {
  return (
    <div className="flex items-center mb-10">
      <button
        onClick={onGoBack}
        className="p-3 rounded-full hover:bg-black/5 transition-colors -ml-3"
        style={{ color: theme.primaryText }}
        aria-label="Go back"
      >
        <ArrowLeft className="w-6 h-6" />
      </button>
      <h1
        className="text-2xl font-bold flex-1 text-center mr-9"
        style={{ color: theme.primaryText }}
      >
        Voice settings
      </h1>
    </div>
  );
}
