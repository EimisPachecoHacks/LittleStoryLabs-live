import ThemeDecoration from "@/components/ThemeDecoration";

export function PageBackground({ theme }) {
  return (
    <>
      {/* Watercolor Background */}
      <div
        className="absolute inset-0 z-0 transition-opacity duration-1000"
        style={{
          backgroundImage: `url('${theme.bg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.6,
        }}
      />
      {/* Soft Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/40 to-white/60 z-0" />

      {/* Decorative Illustration (Changes with Theme) */}
      <div className="absolute top-10 right-10 w-32 md:w-48 opacity-80 pointer-events-none z-0">
        <ThemeDecoration
          src={theme.decoration}
          alt="Theme decoration"
          className="w-full h-auto"
        />
      </div>
    </>
  );
}
