export function BulbRow({ count, active, color, position }) {
  return (
    <div
      className={`absolute left-0 right-0 z-20 flex justify-around px-4 pointer-events-none ${position === "top" ? "top-0 -translate-y-1/2" : "bottom-0 translate-y-1/2"}`}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full"
          style={{
            backgroundColor: active ? color : "rgba(255,255,255,0.4)",
            boxShadow: active
              ? `0 0 6px ${color}, 0 0 12px ${color}40`
              : "0 0 3px rgba(255,255,255,0.15)",
            border: "1px solid rgba(255,255,255,0.4)",
            transition: "all 0.5s ease",
          }}
        />
      ))}
    </div>
  );
}
