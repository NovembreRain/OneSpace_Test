"use client";
import { useEffect, useRef } from "react";
import { damp, finePointer } from "@/shared/env";

/** A drafting crosshair that carries the sun's time. Over links it becomes a bracket frame. */
export function SunCursor() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!finePointer()) return;
    const c = el.current!;
    document.documentElement.classList.add("has-cursor");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0, last = performance.now();
    let over: Element | null = null;
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; c.style.opacity = "1"; };
    const hover = (e: PointerEvent) => {
      const t = (e.target as Element).closest("a, button, [data-cursor], input, select, label");
      if (t === over) return;
      over = t;
      c.classList.toggle("is-link", !!t);
      const lab = c.querySelector(".ss-cursor-label");
      if (lab) lab.textContent = t?.getAttribute("data-cursor") ?? "";
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      rx = damp(rx, x, 22, dt); ry = damp(ry, y, 22, dt);
      c.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const leave = () => (c.style.opacity = "0");
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", hover, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("pointerover", hover);
      document.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);
  return (
    <div ref={el} className="ss-cursor" aria-hidden>
      <i className="h" /><i className="v" /><i className="o" />
      <b className="ss-cursor-frame" />
      <span className="ss-cursor-time">15:40 · 27 Nov</span>
      <span className="ss-cursor-label" />
    </div>
  );
}
