"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "./env";

gsap.registerPlugin(ScrollTrigger);

/** One RAF for everything: the GSAP ticker drives Lenis, ScrollTrigger reads it. */
export function SmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);
  return null;
}

export function lockScroll(lock: boolean) {
  const l = (window as unknown as { __lenis?: Lenis }).__lenis;
  if (lock) { l?.stop(); document.documentElement.style.overflow = "hidden"; }
  else { l?.start(); document.documentElement.style.overflow = ""; }
}
