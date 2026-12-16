"use client";
import { useCallback, useEffect, useState } from "react";
import { flag } from "./env";

export type Theme = "light" | "dark";

/** Per-concept theme: ?theme= wins, then the saved choice, then the concept's default. */
export function useConceptTheme(key: string, fallback: Theme) {
  const [theme, setTheme] = useState<Theme>(fallback);
  useEffect(() => {
    const q = flag("theme");
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch {}
    const next = (q === "light" || q === "dark" ? q : saved === "light" || saved === "dark" ? saved : fallback) as Theme;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from URL/storage after hydration
    setTheme(next);
  }, [key, fallback]);

  const toggle = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: Theme = theme === "light" ? "dark" : "light";
      try { localStorage.setItem(key, next); } catch {}
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
      if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTheme(next);
        return;
      }
      const x = origin?.x ?? innerWidth - 40, y = origin?.y ?? 40;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = doc.startViewTransition(() => setTheme(next));
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 700, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
        );
      });
    },
    [theme, key],
  );
  return { theme, toggle };
}
