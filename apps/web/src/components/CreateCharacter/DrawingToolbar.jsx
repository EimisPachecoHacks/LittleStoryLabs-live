import { Undo, Trash2, Upload } from "lucide-react";

export function DrawingToolbar({
  onUndo,
  onClear,
  onImageUpload,
  canUndo,
  theme,
}) {
  return (
    <div className="flex items-center justify-end gap-3 flex-wrap">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className={`neu-btn px-6 py-4 hover:opacity-80 gap-2 flex items-center text-lg font-semibold ${!canUndo ? "opacity-50 cursor-not-allowed" : ""}`}
        style={{ color: theme.secondaryText }}
        type="button"
        title="Undo last stroke"
      >
        <Undo className="w-6 h-6" />
        Undo
      </button>

      <button
        onClick={onClear}
        className="neu-btn px-6 py-4 hover:opacity-80 gap-2 flex items-center text-lg font-semibold"
        style={{ color: theme.secondaryText }}
        type="button"
      >
        <Trash2 className="w-6 h-6" />
        Clear
      </button>

      <label
        className="neu-btn px-6 py-4 hover:opacity-80 gap-2 cursor-pointer flex items-center text-lg font-semibold"
        style={{ color: theme.secondaryText }}
      >
        <Upload className="w-6 h-6" />
        Upload
        <input
          type="file"
          accept="image/*"
          onChange={onImageUpload}
          className="hidden"
        />
      </label>
    </div>
  );
}
