"use client";
/**
 * B · Lights On. OneSpace's own black and gold. Brand-led: the logo opens the night, Navi Mumbai
 * switches on decade by decade seen from above, then the camera descends on the approach into
 * NMIA and the headline lands. The cursor is a lens that lifts the lights under it.
 */
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { deviceTier, finePointer, markIntroSeen, reducedMotion, shouldPlayIntro } from "@/shared/env";
import { useConceptTheme } from "@/shared/use-theme";
import { lockScroll } from "@/shared/smooth-scroll";
import { NODES } from "@/shared/nodes";
import type { LightsScene } from "./scene";
import { AskLine } from "./AskLine";
import { LightsMore } from "./LightsMore";

const INTRO_KEY = "os-lights-intro";
const ERAS = [
  { y: "1970s", n: "Vashi · Sanpada" },
  { y: "1980s", n: "Nerul · CBD Belapur · Turbhe" },
  { y: "1990s", n: "Kharghar · Airoli · Kopar Khairane" },
  { y: "2000s", n: "Kamothe · Kalamboli · New Panvel" },
  { y: "2010s", n: "Ulwe · Taloja · Dronagiri" },
  { y: "2025", n: "Navi Mumbai International Airport" },
];
const NAV = ["Buy", "Projects", "Commercial", "CIDCO", "Guides"];
const INDEX = ["kharghar", "ulwe", "panvel", "vashi", "nerul", "belapur", "kamothe", "taloja", "airoli"];

function istClock() {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date()).toUpperCase();
}

export default function LightsOn() {
  const { theme, toggle } = useConceptTheme("os-lights-theme", "dark");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<LightsScene | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const playRef = useRef<(force: boolean) => void>(() => {});
  const [introOn, setIntroOn] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => { sceneRef.current?.setTheme(theme); }, [theme]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client clock
    setClock(istClock());
    const id = setInterval(() => setClock(istClock()), 20000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = root.current!;
    const tier = deviceTier();
    const fine = finePointer();
    let scene: LightsScene | null = null;
    let disposed = false;
    let visible = true;

    const progress = () => {
      const s = stage.current;
      if (!s) return 0;
      const r = s.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, s.offsetHeight - innerHeight)));
    };

    const tick = (_t: number, dtMs: number) => {
      if (!scene || !visible) return;
      const dt = Math.min(0.05, dtMs / 1000);
      const p = progress();
      el.style.setProperty("--lo-p", p.toFixed(4));
      el.classList.toggle("lo-idx-on", p > 0.42);
      el.classList.toggle("lo-hero-off", p > 0.22);
      el.classList.toggle("lo-scrolled", scrollY > 40);
      scene.setScroll(p < 0.1 ? 0 : Math.min(1, (p - 0.1) / 0.45));
      scene.frame(dt);
      const info = scene.lensInfo();
      const L = lens.current;
      if (L) {
        if (info && fine) {
          L.style.opacity = "1";
          L.style.transform = `translate3d(${info.x}px, ${info.y}px, 0)`;
          L.querySelector(".lo-lens-n")!.textContent = info.name;
          L.querySelector(".lo-lens-m")!.textContent = info.homes ? `${info.era} · ${info.homes} homes live` : info.era;
        } else L.style.opacity = "0";
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!scene) return;
      const over = !!(e.target as Element).closest(".lo-stage") && !(e.target as Element).closest("a, button, .lo-ask, .lo-index");
      scene.setPointer(e.clientX, e.clientY, over);
    };
    const onLeave = () => scene?.setPointer(-1, -1, false);

    const resize = () => {
      if (!scene || !canvas.current) return;
      const r = canvas.current.parentElement!.getBoundingClientRect();
      scene.resize(r.width, r.height);
    };

    const setEra = (i: number) => {
      const y = el.querySelector(".lo-era-y"), n = el.querySelector(".lo-era-n");
      if (!y || !n) return;
      if (i < 0) return;
      gsap.fromTo([y, n], { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: "expo.out", stagger: 0.04 });
      y.textContent = ERAS[i].y;
      n.textContent = ERAS[i].n;
    };

    const intro = (force: boolean) => {
      if (!scene) return;
      tlRef.current?.kill();
      if (!(force || shouldPlayIntro(INTRO_KEY))) {
        scene.skipIntro();
        el.classList.add("lo-ready");
        return;
      }
      markIntroSeen(INTRO_KEY);
      setIntroOn(true);
      lockScroll(true);
      scrollTo(0, 0);
      el.classList.remove("lo-ready");
      scene.playIntro();
      const q = (s: string) => el.querySelectorAll(s);
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onComplete: () => { setIntroOn(false); lockScroll(false); el.classList.add("lo-ready"); } });
      tlRef.current = tl;
      tl.set(q(".lo-intro"), { autoAlpha: 1 })
        .fromTo(q(".lo-i-mark"), { autoAlpha: 0, scale: 0.86, filter: "blur(10px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 0.9 }, 0)
        .fromTo(q(".lo-i-rule"), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "power4.inOut" }, 0.1)
        .to(q(".lo-i-mark"), { autoAlpha: 0, y: -16, duration: 0.5, ease: "power2.in" }, 0.75)
        .fromTo(q(".lo-era"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.6)
        .to(q(".lo-era, .lo-i-rule, .lo-i-foot"), { autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 2.75)
        .fromTo(q(".lo-i-foot"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.3)
        .set(q(".lo-intro"), { autoAlpha: 0 }, 3.3);
      tl.fromTo(q(".lo-h1 .ln > span"), { yPercent: 105, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.4, stagger: 0.12 }, 3.0)
        .fromTo(q(".lo-h1 em"), { "--glow": 0 }, { "--glow": 1, duration: 2, ease: "power2.out" }, 3.4)
        .fromTo(q("[data-in='nav']"), { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.05 }, 3.2)
        .fromTo(q("[data-in='copy']"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 3.4)
        .fromTo(q("[data-in='hud']"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 3.6);
    };
    playRef.current = intro;

    const skip = () => { if (tlRef.current?.isActive()) { tlRef.current.progress(1); scene?.skipIntro(); } };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };

    (async () => {
      if (tier === "none") { el.classList.add("lo-ready", "lo-poster"); return; }
      const mod = await import("./scene");
      if (disposed || !canvas.current) return;
      scene = new mod.LightsScene(canvas.current, tier);
      sceneRef.current = scene;
      scene.setTheme(el.dataset.theme === "light" ? "light" : "dark");
      scene.onEra = setEra;
      resize();
      intro(false);
      gsap.ticker.add(tick);
      if (reducedMotion()) scene.frame(0.016);
    })();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (stage.current) io.observe(stage.current);
    const vis = () => { visible = document.visibilityState === "visible"; };
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    addEventListener("resize", resize);
    addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", vis);
    el.addEventListener("wheel", skip, { passive: true });
    el.addEventListener("click", (e) => { if ((e.target as Element).closest(".lo-intro")) skip(); });

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      tlRef.current?.kill();
      lockScroll(false);
      io.disconnect();
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      removeEventListener("resize", resize);
      removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", vis);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div ref={root} className="lo" data-theme={theme}>
      <LensCursor />
      <header className="lo-nav">
        <a href="#" className="lo-logo" data-in="nav" aria-label="OneSpace Realty home">
          <img src="/brand/onespace-logo.png" alt="OneSpace Realty" width={171} height={36} />
        </a>
        <nav className="lo-links" aria-label="Main">
          {NAV.map((n) => <a key={n} href="#" data-in="nav">{n}</a>)}
        </nav>
        <div className="lo-actions">
          <button className="lo-icon" data-in="nav" aria-label="Replay opening" onClick={() => playRef.current(true)}>
            <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden><path d="M4 10a6 6 0 1 0 2-4.5M4 3.5V6h2.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
          </button>
          <button className="lo-icon" data-in="nav" aria-label={theme === "dark" ? "Switch to dawn" : "Switch to night"}
            onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}>
            {theme === "dark"
              ? <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden><path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
              : <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M10 2v2.5M10 15.5V18M2 10h2.5M15.5 10H18" stroke="currentColor" strokeWidth="1.3" /></svg>}
          </button>
          <a href="#" className="lo-enquire" data-in="nav" data-cursor="Enquire">Enquire now</a>
        </div>
      </header>

      <div ref={stage} className="lo-stage">
        <div className="lo-sticky">
          <div className="lo-sky" aria-hidden />
          <div className="lo-canvas-wrap"><canvas ref={canvas} className="lo-canvas" aria-hidden /></div>
          <div className="lo-vignette" aria-hidden />

          <section className="lo-hero" aria-labelledby="lo-h1">
            <p className="lo-eyebrow" data-in="copy">OneSpace Realty · Navi Mumbai</p>
            <h1 id="lo-h1" className="lo-h1">
              <span className="ln"><span>Every light</span></span>
              <span className="ln"><span>is a <em>home</em>.</span></span>
              <span className="ln lo-h1-small"><span>in Navi Mumbai. We know which one is yours.</span></span>
            </h1>
            <div className="lo-side" data-in="copy">
              <p className="lo-sub">Homes, projects and commercial space across all eighteen nodes, from Vashi to the new airport. Every listing carries its MahaRERA number, carpet area and all-in price.</p>
              <AskLine />
            </div>
          </section>

          <div className="lo-hud" data-in="hud" aria-hidden>
            <span>Navi Mumbai · {clock || "-"} IST</span>
            <span className="lo-hud-r">Move across the city · each light is a listing</span>
          </div>

          <section className="lo-index" aria-labelledby="lo-idx-h">
            <p className="lo-eyebrow">From above</p>
            <h2 id="lo-idx-h" className="lo-h2">Eighteen nodes. <em>One</em> space.</h2>
            <ul>
              {INDEX.map((id) => {
                const i = NODES.findIndex((n) => n.id === id);
                const n = NODES[i];
                return (
                  <li key={id}>
                    <a href="#" onPointerEnter={() => sceneRef.current?.focus(i)} onPointerLeave={() => sceneRef.current?.focus(-1)} onFocus={() => sceneRef.current?.focus(i)} onBlur={() => sceneRef.current?.focus(-1)} data-cursor="Explore">
                      <span className="lo-idx-n">{n.name}</span>
                      <span className="lo-idx-m">{n.homes} homes</span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <p className="lo-tbc">Home counts are sample figures for the mock.</p>
          </section>

          <div ref={lens} className="lo-lens" aria-hidden>
            <i className="lo-lens-ring" />
            <span className="lo-lens-n">Kharghar</span>
            <span className="lo-lens-m">1990s · 212 homes live</span>
          </div>
        </div>
      </div>

      <LightsMore />

      <section className="lo-close" aria-labelledby="lo-close-h">
        <h2 id="lo-close-h" className="lo-h2">Tell us the life you want. <em>We&apos;ll find the light.</em></h2>
        <div className="lo-close-row">
          <a href="#" className="lo-enquire lo-big" data-cursor="WhatsApp">Talk to an advisor</a>
          <p className="lo-assoc"><span>In association with</span> Greenscape · Delta · Adani Realty · Kamdhenu · Raheja Universal · Gami</p>
        </div>
        <footer className="lo-foot">
          <span>Shreeji Plaza, Sector 25, Plot 24, Nerul, Navi Mumbai 400706</span>
          <span>MahaRERA A51700038627</span>
          <span>Concept B · Lights On · Novembre</span>
        </footer>
      </section>

      <div className="lo-intro" aria-hidden={!introOn} style={{ visibility: introOn ? undefined : "hidden" }}>
        <img className="lo-i-mark" src="/brand/onespace-mark.png" alt="" width={64} height={71} />
        <i className="lo-i-rule" />
        <div className="lo-era"><b className="lo-era-y">1970s</b><span className="lo-era-n">Vashi · Sanpada</span></div>
        <span className="lo-i-foot">Navi Mumbai, switching on</span>
        <button className="lo-skip" onClick={() => { tlRef.current?.progress(1); sceneRef.current?.skipIntro(); }}>Skip</button>
      </div>
    </div>
  );
}

function LensCursor() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!finePointer()) return;
    const c = el.current!;
    document.documentElement.classList.add("has-cursor");
    let x = -100, y = -100, rx = x, ry = y, raf = 0;
    let over: Element | null = null;
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; c.style.opacity = "1"; };
    const hover = (e: PointerEvent) => {
      const t = (e.target as Element).closest("a, button, [data-cursor]");
      if (t === over) return;
      over = t;
      c.classList.toggle("is-link", !!t);
      c.querySelector("span")!.textContent = t?.getAttribute("data-cursor") ?? "";
    };
    const loop = () => {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      c.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerover", hover, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", move); removeEventListener("pointerover", hover); document.documentElement.classList.remove("has-cursor"); };
  }, []);
  return <div ref={el} className="lo-cursor" aria-hidden><i /><span /></div>;
}
