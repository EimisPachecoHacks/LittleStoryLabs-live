import { useCallback, useEffect, useRef, useState } from "react";

const PAGE_TURN_MS = 1850; // keep in sync with CSS (PageTurnStyles)

export function usePageTurn() {
  const [pageTurnDirection, setPageTurnDirection] = useState(null);
  const [pageTurnToken, setPageTurnToken] = useState(0);
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  const triggerPageTurn = useCallback(
    (direction) => {
      // If already turning, ignore re-triggers.
      // This avoids random/stale animation state when users click quickly.
      if (pageTurnDirection) {
        return;
      }

      // If the user clicks quickly, cancel any previous timeout.
      // Otherwise an old timeout can clear a new flip mid-animation.
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      setPageTurnDirection(direction);
      setPageTurnToken((t) => t + 1);

      timeoutRef.current = setTimeout(() => {
        setPageTurnDirection(null);
        timeoutRef.current = null;
      }, PAGE_TURN_MS);
    },
    [pageTurnDirection],
  );

  const pageTurnClass =
    pageTurnDirection === "next"
      ? "page-turn-next"
      : pageTurnDirection === "prev"
        ? "page-turn-prev"
        : "";

  const pageTurnShadowClass =
    pageTurnDirection === "next"
      ? "page-turn-shadow page-turn-shadow-next"
      : pageTurnDirection === "prev"
        ? "page-turn-shadow page-turn-shadow-prev"
        : "page-turn-shadow";

  const pageTurnShimmerClass =
    pageTurnDirection === "next"
      ? "page-turn-paper-shimmer page-turn-paper-shimmer-next"
      : pageTurnDirection === "prev"
        ? "page-turn-paper-shimmer page-turn-paper-shimmer-prev"
        : "page-turn-paper-shimmer";

  return {
    pageTurnDirection,
    pageTurnToken,
    pageTurnClass,
    pageTurnShadowClass,
    pageTurnShimmerClass,
    triggerPageTurn,
  };
}
