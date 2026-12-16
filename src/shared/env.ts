/** Small runtime helpers shared by both concepts. Client-only. */

export const isBrowser = typeof window !== "undefined";

export function reducedMotion() {
  return isBrowser && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer() {
  return isBrowser && matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function isSmallScreen() {
  return isBrowser && innerWidth < 760;
}

/** "high" gets the full scene, "low" a lighter one, "none" the static poster. */
export function deviceTier(): "high" | "low" | "none" {
  if (!isBrowser) return "high";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  let gl = false;
  try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch {}
  if (!gl) return "none";
  if (nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType ?? "")) return "none";
  if ((nav.deviceMemory ?? 8) < 4 || isSmallScreen() || (navigator.hardwareConcurrency ?? 8) <= 4) return "low";
  return "high";
}

export function flag(name: string): string | null {
  if (!isBrowser) return null;
  return new URLSearchParams(location.search).get(name);
}
export function hasFlag(name: string) {
  return isBrowser && new URLSearchParams(location.search).has(name);
}

/** First visit in this tab plays the intro; ?intro forces it, ?nointro skips it. */
export function shouldPlayIntro(key: string) {
  if (!isBrowser) return false;
  if (hasFlag("nointro") || reducedMotion()) return false;
  if (hasFlag("intro")) return true;
  // Demo: coming from the hub always plays the opening.
  if (document.referrer && new URL(document.referrer).pathname === "/") return true;
  try { return sessionStorage.getItem(key) !== "1"; } catch { return true; }
}
export function markIntroSeen(key: string) {
  try { sessionStorage.setItem(key, "1"); } catch {}
}

/** Frame-rate independent damping. */
export const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t: number, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);

/** Deterministic RNG so the city is the same on every load (and in screenshots). */
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
