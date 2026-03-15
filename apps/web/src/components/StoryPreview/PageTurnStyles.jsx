export function PageTurnStyles() {
  return (
    <style jsx global>{`
      /* Single source of truth for page turn duration */
      .page-turn-stage {
        --page-turn-ms: 1850ms;

        position: relative;
        perspective: 2500px;
        perspective-origin: center center;
      }

      .page-turn-page {
        position: relative;
        /* Keep 3D layout working like before; avoid always-on will-change (memory) */
        transform-style: preserve-3d;
      }

      /* --- Real "storybook" flip layering --- */
      .page-turn-under {
        position: relative;
        z-index: 1;
      }

      .page-turn-flip {
        pointer-events: none;
        position: absolute;
        inset: 0;
        z-index: 10;
        transform-style: preserve-3d;
        /* Only the animating element gets will-change */
        will-change: transform;
      }

      .page-turn-face {
        position: absolute;
        inset: 0;
        backface-visibility: hidden;
        transform-style: preserve-3d;
      }

      .page-turn-front-face {
        transform: rotateY(0deg);
      }

      .page-turn-back-face {
        transform: rotateY(180deg);
      }

      .page-turn-back-paper {
        position: absolute;
        inset: 0;
        border-radius: 24px;
        background: linear-gradient(
          90deg,
          rgba(0, 0, 0, 0.06) 0%,
          rgba(0, 0, 0, 0.03) 14%,
          rgba(255, 255, 255, 0) 45%
        );
      }

      /* Shadows + highlight during flip */
      .page-turn-shadow {
        pointer-events: none;
        position: absolute;
        inset: 0;
        border-radius: 24px;
        z-index: 20;
        opacity: 0;
        background: linear-gradient(
          90deg,
          rgba(0, 0, 0, 0.24) 0%,
          rgba(0, 0, 0, 0.12) 18%,
          rgba(0, 0, 0, 0.04) 38%,
          rgba(0, 0, 0, 0) 60%
        );
      }

      @keyframes flipShadowNext {
        0% {
          opacity: 0.05;
          transform: translateX(8%);
        }
        45% {
          opacity: 0.45;
        }
        100% {
          opacity: 0;
          transform: translateX(-6%);
        }
      }

      @keyframes flipShadowPrev {
        0% {
          opacity: 0.05;
          transform: translateX(-8%);
        }
        45% {
          opacity: 0.45;
        }
        100% {
          opacity: 0;
          transform: translateX(6%);
        }
      }

      .page-turn-shadow-next {
        animation: flipShadowNext var(--page-turn-ms) ease-in-out;
      }

      .page-turn-shadow-prev {
        animation: flipShadowPrev var(--page-turn-ms) ease-in-out;
      }

      .page-turn-paper-shimmer {
        pointer-events: none;
        position: absolute;
        inset: 0;
        border-radius: 24px;
        opacity: 0;
        z-index: 30;
        background-image: linear-gradient(
          90deg,
          rgba(255, 255, 255, 0) 0%,
          rgba(255, 255, 255, 0.55) 45%,
          rgba(255, 255, 255, 0) 78%
        );
        background-size: 180% 100%;
        background-repeat: no-repeat;
      }

      @keyframes flipShimmerNext {
        0% {
          opacity: 0;
          background-position: 110% 0;
        }
        30% {
          opacity: 0.35;
        }
        70% {
          opacity: 0.15;
        }
        100% {
          opacity: 0;
          background-position: -20% 0;
        }
      }

      @keyframes flipShimmerPrev {
        0% {
          opacity: 0;
          background-position: -20% 0;
        }
        30% {
          opacity: 0.35;
        }
        70% {
          opacity: 0.15;
        }
        100% {
          opacity: 0;
          background-position: 110% 0;
        }
      }

      .page-turn-paper-shimmer-next {
        animation: flipShimmerNext var(--page-turn-ms) ease-in-out;
      }

      .page-turn-paper-shimmer-prev {
        animation: flipShimmerPrev var(--page-turn-ms) ease-in-out;
      }

      @keyframes pageFlipNextOut {
        0% {
          transform: perspective(2500px) rotateY(0deg);
          transform-origin: left center;
        }
        50% {
          transform: perspective(2500px) rotateY(-92deg);
          transform-origin: left center;
        }
        100% {
          transform: perspective(2500px) rotateY(-180deg);
          transform-origin: left center;
        }
      }

      @keyframes pageFlipPrevOut {
        0% {
          transform: perspective(2500px) rotateY(0deg);
          transform-origin: right center;
        }
        50% {
          transform: perspective(2500px) rotateY(92deg);
          transform-origin: right center;
        }
        100% {
          transform: perspective(2500px) rotateY(180deg);
          transform-origin: right center;
        }
      }

      .page-turn-flip-next {
        animation: pageFlipNextOut var(--page-turn-ms)
          cubic-bezier(0.4, 0.0, 0.2, 1) forwards;
        transform-origin: left center;
      }

      .page-turn-flip-prev {
        animation: pageFlipPrevOut var(--page-turn-ms)
          cubic-bezier(0.4, 0.0, 0.2, 1) forwards;
        transform-origin: right center;
      }

      /* Always-on paper texture (subtle) */
      .page-turn-paper-texture {
        pointer-events: none;
        position: absolute;
        inset: 0;
        border-radius: 24px;
        z-index: 12;
        opacity: 0.12;

        background-image:
          radial-gradient(
            130% 110% at 18% 10%,
            rgba(255, 250, 235, 0.9) 0%,
            rgba(255, 250, 235, 0) 62%
          ),
          radial-gradient(
            120% 120% at 80% 30%,
            rgba(0, 0, 0, 0.05) 0%,
            rgba(0, 0, 0, 0) 58%
          ),
          repeating-linear-gradient(
            0deg,
            rgba(0, 0, 0, 0.06) 0px,
            rgba(0, 0, 0, 0.06) 1px,
            rgba(255, 255, 255, 0) 5px,
            rgba(255, 255, 255, 0) 9px
          ),
          repeating-linear-gradient(
            90deg,
            rgba(0, 0, 0, 0.03) 0px,
            rgba(0, 0, 0, 0.03) 1px,
            rgba(255, 255, 255, 0) 9px,
            rgba(255, 255, 255, 0) 15px
          );

        background-size: 100% 100%, 100% 100%, 100% 100%, 100% 100%;
        background-repeat: no-repeat;
        mix-blend-mode: multiply;
      }

      /* Keep these for compatibility with any older callers */
      .page-turn-next,
      .page-turn-prev {
        animation-duration: var(--page-turn-ms);
      }

      @media (prefers-reduced-motion: reduce) {
        .page-turn-next,
        .page-turn-prev,
        .page-turn-flip-next,
        .page-turn-flip-prev,
        .page-turn-shadow-next,
        .page-turn-shadow-prev,
        .page-turn-paper-shimmer-next,
        .page-turn-paper-shimmer-prev {
          animation: none !important;
        }
      }
    `}</style>
  );
}
