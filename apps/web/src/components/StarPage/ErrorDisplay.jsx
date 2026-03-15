export function ErrorDisplay({ error }) {
  if (!error) return null;

  return (
    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05)]">
      {error}
    </div>
  );
}
