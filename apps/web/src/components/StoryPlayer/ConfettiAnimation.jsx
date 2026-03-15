import { useMemo } from "react";

export function ConfettiAnimation({ sceneId, confettiSceneId }) {
  const showConfetti = !!sceneId && confettiSceneId === sceneId;

  // Re-randomize the confetti burst each time we trigger it
  const confettiPieces = useMemo(() => {
    if (!showConfetti) {
      return [];
    }

    const colors = [
      "#F59E0B", // amber
      "#10B981", // emerald
      "#3B82F6", // blue
      "#EC4899", // pink
      "#A855F7", // purple
      "#F97316", // orange
      "#22C55E", // green
      "#06B6D4", // cyan
      "#EF4444", // red
      "#EAB308", // yellow
      "#14B8A6", // teal
      "#6366F1", // indigo
      "#D946EF", // fuchsia
      "#FB7185", // rose
      "#84CC16", // lime
      "#0EA5E9", // sky
    ];

    const pieces = [];
    const count = 45; // reduce piece count to reduce DOM/GPU memory

    for (let i = 0; i < count; i += 1) {
      const left = Math.random() * 100;

      // More stagger for a gentler cascade
      const delay = Math.floor(Math.random() * 600);

      // Very slow celebration (now 8s–12s)
      const duration = 8000 + Math.floor(Math.random() * 4000);

      const dx = -80 + Math.floor(Math.random() * 160);
      const rot = -360 + Math.floor(Math.random() * 720);
      const scale = 0.8 + Math.random() * 0.9;
      const w = 8 + Math.floor(Math.random() * 8);
      const h = 10 + Math.floor(Math.random() * 10);
      const color = colors[i % colors.length];

      pieces.push({
        id: i,
        left: `${left}%`,
        delay: `${delay}ms`,
        duration: `${duration}ms`,
        color,
        dx: `${dx}px`,
        rot: `${rot}deg`,
        scale,
        w,
        h,
      });
    }

    return pieces;
  }, [showConfetti]);

  return (
    <>
      {showConfetti ? (
        <div className="confetti-layer">
          {confettiPieces.map((p) => (
            <div
              key={p.id}
              className="confetti-piece"
              style={{
                left: p.left,
                backgroundColor: p.color,
                animationDelay: p.delay,
                animationDuration: p.duration,
                width: `${p.w}px`,
                height: `${p.h}px`,
                "--confetti-dx": p.dx,
                "--confetti-rot": p.rot,
                "--confetti-scale": p.scale,
              }}
            />
          ))}
        </div>
      ) : null}

      {/* Keep animation styles mounted so the first confetti burst always works */}
      <style jsx global>{`
        @keyframes confettiFallBig {
          0% {
            transform: translate3d(0px, -10px, 0px) rotate(0deg)
              scale(var(--confetti-scale, 1));
            opacity: 1;
          }
          100% {
            transform: translate3d(var(--confetti-dx), 115vh, 0px)
              rotate(var(--confetti-rot)) scale(var(--confetti-scale, 1));
            opacity: 0;
          }
        }

        .confetti-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 200;
          overflow: visible;
        }

        .confetti-piece {
          position: absolute;
          top: -12px;
          border-radius: 2px;
          animation-name: confettiFallBig;
          /* slower, floatier fall */
          animation-timing-function: cubic-bezier(0.12, 0.55, 0.2, 1);
          animation-fill-mode: forwards;
          will-change: transform, opacity;
          /* IMPORTANT (memory): avoid drop-shadow filters on many moving elements */
          filter: none;
        }
      `}</style>
    </>
  );
}
