export function ErrorScreen({ theme, message }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: "var(--bg-color)" }}
    >
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      <div className="neu-flat rounded-3xl p-8 shadow-xl text-center max-w-md bg-white/80 relative z-10">
        <p className="text-red-600 mb-4">{message}</p>
        <a
          href="/create"
          className="inline-block px-6 py-3 rounded-xl font-semibold hover:opacity-80 transition-all neu-btn"
          style={{ backgroundColor: theme.accent, color: "white" }}
        >
          Create a Story
        </a>
      </div>
    </div>
  );
}
