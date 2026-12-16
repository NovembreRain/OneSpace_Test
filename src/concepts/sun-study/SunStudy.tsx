"use client";
/**
 * A · Sun Study. Search-led. The page opens as a survey drawing: hairlines and coordinates,
 * a plan of sectors drawn outward from Belapur, then the plan rises into a white model while
 * the sun crosses the day. After that the pointer is the sun.
 */
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { deviceTier, finePointer, markIntroSeen, reducedMotion, shouldPlayIntro } from "@/shared/env";
import { useConceptTheme } from "@/shared/use-theme";
import { lockScroll } from "@/shared/smooth-scroll";
import type { Readout, SunStudyScene } from "./scene";
import { SunCursor } from "./SunCursor";
import { SearchStrip } from "./SearchStrip";
import { SunMore } from "./SunMore";

const INTRO_KEY = "os-sun-intro";
const NAV = ["Buy", "Projects", "Commercial", "CIDCO", "Rates", "Guides"];

export default function SunStudy() {
  const { theme, toggle } = useConceptTheme("os-sun-theme", "light");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SunStudyScene | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const ro = useRef<Record<string, HTMLElement | null>>({});
  const [introOn, setIntroOn] = useState(false);
  const [poster, setPoster] = useState(false);
  const introTl = useRef<gsap.core.Timeline | null>(null);
  const playRef = useRef<(force: boolean) => void>(() => {});

  // theme → scene
  useEffect(() => { sceneRef.current?.setTheme(theme); }, [theme]);

  useEffect(() => {
    const el = root.current!;
    const tier = deviceTier();
    const fine = finePointer();
    let scene: SunStudyScene | null = null;
    let disposed = false;
    let visible = true;
    let pickQueued: { x: number; y: number } | null = null;
    const t0 = performance.now();

    const writeReadout = (r: Readout) => {
      const R = ro.current;
      if (R.time) R.time.textContent = r.time;
      if (R.date) R.date.textContent = r.date;
      if (R.az) R.az.textContent = `${r.az}°`;
      if (R.alt) R.alt.textContent = `${r.alt}°`;
      if (R.big) R.big.textContent = r.time;
      document.documentElement.style.setProperty("--ss-sun-time", `"${r.time}"`);
      const c = document.querySelector<HTMLElement>(".ss-cursor-time");
      if (c) c.textContent = `${r.time} · ${r.date}`;
    };

    const scrollProgress = () => {
      const s = stage.current;
      if (!s) return 0;
      const r = s.getBoundingClientRect();
      const total = s.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    };

    const tick = (_t: number, dtMs: number) => {
      if (!scene || !visible) return;
      const dt = Math.min(0.05, dtMs / 1000);
      const p = scrollProgress();
      scene.setScroll(p < 0.12 ? 0 : Math.min(1, (p - 0.12) / 0.5));
      el.style.setProperty("--ss-p", p.toFixed(4));
      el.classList.toggle("ss-hero-off", p > 0.25);
      if (!fine) scene.autoSun((performance.now() - t0) / 1000);
      if (pickQueued) {
        const pk = scene.pick(pickQueued.x, pickQueued.y);
        pickQueued = null;
        const c = callout.current!;
        if (pk) {
          c.style.opacity = "1";
          c.style.transform = `translate3d(${pk.x}px, ${pk.y}px, 0)`;
          c.querySelector(".ss-co-node")!.textContent = `${pk.node} · Sector ${pk.sector}`;
          c.querySelector(".ss-co-meta")!.textContent = pk.homes ? `${pk.homes} homes live · from ${pk.from}` : "Central park · no listings";
          document.documentElement.classList.add("ss-hovering");
        } else {
          c.style.opacity = "0";
          document.documentElement.classList.remove("ss-hovering");
        }
      }
      scene.frame(dt);
      // node labels in the map state
      const L = labelsRef.current;
      if (L && scene.scrollProgress > 0.02) {
        const labels = scene.labels();
        labels.forEach((l, i) => {
          const n = L.children[i] as HTMLElement | undefined;
          if (!n) return;
          n.textContent = l.name;
          n.style.transform = `translate3d(${l.x}px, ${l.y}px, 0) translate(-50%, -50%)`;
          n.style.opacity = l.visible ? "1" : "0";
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!scene) return;
      scene.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      const target = e.target as Element;
      if (target.closest(".ss-canvas-hit")) pickQueued = { x: e.clientX, y: e.clientY };
      else pickQueued = { x: -9999, y: -9999 };
    };

    const resize = () => {
      if (!scene || !canvas.current) return;
      const r = canvas.current.parentElement!.getBoundingClientRect();
      scene.resize(r.width, r.height);
    };

    const intro = (force: boolean) => {
      if (!scene) return;
      introTl.current?.kill();
      const play = force || shouldPlayIntro(INTRO_KEY);
      if (!play) {
        scene.skipIntro();
        gsap.set(el.querySelectorAll("[data-in]"), { clearProps: "all" });
        el.classList.add("ss-ready");
        return;
      }
      markIntroSeen(INTRO_KEY);
      setIntroOn(true);
      lockScroll(true);
      scrollTo(0, 0);
      el.classList.remove("ss-ready");
      scene.playIntro();
      const q = (s: string) => el.querySelectorAll(s);
      const tl = gsap.timeline({
        defaults: { ease: "expo.out" },
        onComplete: () => { setIntroOn(false); lockScroll(false); el.classList.add("ss-ready"); },
      });
      introTl.current = tl;
      tl.set(q(".ss-intro"), { autoAlpha: 1 })
        .fromTo(q(".ss-i-h"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "power4.inOut" }, 0)
        .fromTo(q(".ss-i-v"), { scaleY: 0 }, { scaleY: 1, duration: 1.1, ease: "power4.inOut" }, 0.08)
        .fromTo(q(".ss-i-corner"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06 }, 0.25)
        .fromTo(q(".ss-i-stage"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.35);
      const counter = { v: 0 };
      tl.to(counter, {
        v: 1, duration: 1.3, ease: "power2.out",
        onUpdate: () => { const n = el.querySelector(".ss-i-count"); if (n) n.textContent = String(Math.round(counter.v * 164)).padStart(3, "0"); },
      }, 0.3);
      tl.call(() => { const s = el.querySelector(".ss-i-stage-label"); if (s) s.textContent = "Axonometric"; }, [], 1.4)
        .to(q(".ss-i-h, .ss-i-v"), { autoAlpha: 0, duration: 0.6, ease: "power2.out" }, 2.65)
        .to(q(".ss-i-corner, .ss-i-stage"), { autoAlpha: 0, y: -6, duration: 0.45, stagger: 0.03, ease: "power2.in" }, 2.75)
        .set(q(".ss-intro"), { autoAlpha: 0 }, 3.35);
      // the page arrives
      tl.fromTo(q("[data-in='nav']"), { autoAlpha: 0, y: -14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.05 }, 2.7)
        .fromTo(q(".ss-h1 .ln > span"), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.09 }, 2.75)
        .fromTo(q(".ss-h1"), { "--wd": 70 }, { "--wd": 108, duration: 1.6, ease: "expo.out" }, 2.75)
        .fromTo(q("[data-in='copy']"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07 }, 3.05)
        .fromTo(q("[data-in='search']"), { autoAlpha: 0, y: 24, clipPath: "inset(0 100% 0 0)" }, { autoAlpha: 1, y: 0, clipPath: "inset(0 0% 0 0)", duration: 1.3, ease: "power4.inOut" }, 2.9)
        .fromTo(q("[data-in='block']"), { autoAlpha: 0, x: 12 }, { autoAlpha: 1, x: 0, duration: 1, stagger: 0.05 }, 3.2);
    };
    playRef.current = intro;

    const skip = () => {
      if (!introTl.current || !introTl.current.isActive()) return;
      introTl.current.progress(1);
      scene?.skipIntro();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };

    (async () => {
      if (tier === "none" || reducedMotion()) {
        // still a real render, but one frame, no loop and no intro
      }
      if (tier === "none") { setPoster(true); el.classList.add("ss-ready"); return; }
      const mod = await import("./scene");
      if (disposed || !canvas.current) return;
      scene = new mod.SunStudyScene(canvas.current, tier);
      sceneRef.current = scene;
      scene.setTheme((document.querySelector(".ss") as HTMLElement)?.dataset.theme === "dark" ? "dark" : "light");
      scene.onReadout = writeReadout;
      resize();
      intro(false);
      gsap.ticker.add(tick);
      if (reducedMotion()) { scene.frame(0.016); }
    })();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    if (stage.current) io.observe(stage.current);
    const vis = () => { visible = document.visibilityState === "visible"; };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("resize", resize);
    addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", vis);
    el.addEventListener("click", (e) => { if ((e.target as Element).closest(".ss-intro")) skip(); });
    el.addEventListener("wheel", () => skip(), { passive: true });

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      introTl.current?.kill();
      lockScroll(false);
      io.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", resize);
      removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", vis);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const R = (k: string) => (n: HTMLElement | null) => { ro.current[k] = n; };

  return (
    <div ref={root} className="ss" data-theme={theme}>
      <SunCursor />

      <header className="ss-nav">
        <a href="#" className="ss-logo" data-in="nav" aria-label="OneSpace Realty home">
          <span className="ss-mark" aria-hidden><i /></span>
          <span className="ss-word">ONESPACE<em>REALTY</em></span>
        </a>
        <nav className="ss-links" aria-label="Main">
          {NAV.map((n) => (
            <a key={n} href="#" data-in="nav" className="ss-link"><span data-t={n}>{n}</span></a>
          ))}
        </nav>
        <div className="ss-actions">
          <button className="ss-icon" data-in="nav" aria-label="Replay opening" onClick={() => playRef.current(true)}>
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><path d="M4 10a6 6 0 1 0 2-4.5M4 3.5V6h2.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
          </button>
          <button
            className="ss-icon" data-in="nav" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}
          >
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><circle cx="10" cy="10" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3M4 4l2 2M14 14l2 2M4 16l2-2M14 6l2-2" stroke="currentColor" strokeWidth="1.3" /></svg>
          </button>
          <a href="#" className="ss-advisor" data-in="nav" data-cursor="Call">Talk to an advisor</a>
        </div>
      </header>

      <div ref={stage} className="ss-stage">
        <div className="ss-sticky">
          <div className="ss-canvas-wrap ss-canvas-hit">
            <canvas ref={canvas} className="ss-canvas" aria-hidden />
            {poster && <div className="ss-poster" aria-hidden />}
          </div>
          <div className="ss-fade" aria-hidden />

          <div ref={callout} className="ss-callout" aria-hidden>
            <svg width="120" height="70" viewBox="0 0 120 70"><circle cx="2" cy="68" r="2.5" /><path d="M2 68 L36 22 H118" fill="none" /></svg>
            <div className="ss-co-box">
              <b className="ss-co-node">Kharghar · Sector 20</b>
              <span className="ss-co-meta">38 homes live</span>
              <span className="ss-co-tbc">Sample figures</span>
            </div>
          </div>

          <div ref={labelsRef} className="ss-labels" aria-hidden>
            {Array.from({ length: 10 }).map((_, i) => <span key={i} />)}
          </div>

          <section className="ss-hero" aria-labelledby="ss-h1">
            <div className="ss-copy">
              <p className="ss-eyebrow" data-in="copy">Navi Mumbai · 18 nodes · one property site</p>
              <h1 id="ss-h1" className="ss-h1">
                <span className="ln"><span>Navi Mumbai,</span></span>
                <span className="ln"><span>measured.</span></span>
              </h1>
              <p className="ss-sub" data-in="copy">
                Every node, project and home in Navi Mumbai, with carpet area, the all-in price and the MahaRERA number on every listing.
              </p>
            </div>

            <aside className="ss-block" aria-label="Sun study readout">
              <div className="ss-tb" data-in="block">
                <div className="ss-tb-row ss-tb-head"><span>Sun study</span><span>No. 01</span></div>
                <div className="ss-tb-row"><span>Date</span><b ref={R("date")}>27 Nov</b></div>
                <div className="ss-tb-row"><span>Time (IST)</span><b ref={R("time")}>15:40</b></div>
                <div className="ss-tb-row"><span>Azimuth</span><b ref={R("az")}>238°</b></div>
                <div className="ss-tb-row"><span>Altitude</span><b ref={R("alt")}>31°</b></div>
                <div className="ss-tb-row ss-tb-foot">
                  <svg className="ss-north" viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M12 2 L17 20 L12 16 L7 20 Z" /></svg>
                  <span className="ss-scale" aria-hidden><i /><i /><i /><i /></span>
                  <span className="ss-tb-km">0 — 1 km</span>
                </div>
              </div>
              <p className="ss-hint" data-in="block">{"Move the cursor. It's the sun: left to right is the day, top to bottom the year."}</p>
            </aside>

            <div className="ss-search-wrap" data-in="search">
              <SearchStrip />
            </div>
          </section>

          <section className="ss-map" aria-labelledby="ss-map-h">
            <p className="ss-eyebrow">02 · From model to map</p>
            <h2 id="ss-map-h" className="ss-h2">Seen from above, it becomes the map.</h2>
            <p className="ss-sub">
              In month three the model becomes the OneSpace 3D map: every listing building by building, with the walk to the metro, the drive to the airport, price per sq ft and CIDCO sectors.
            </p>
          </section>
        </div>
      </div>

      <section className="ss-next" aria-labelledby="ss-next-h">
        <div className="ss-next-head">
          <p className="ss-eyebrow">03 · Start with a node</p>
          <h2 id="ss-next-h" className="ss-h2">Eighteen nodes. One honest page each.</h2>
        </div>
        <div className="ss-cards">
          {[
            { n: "Kharghar", k: "Sector 1–40", r: "₹—/sq ft", l: "212" },
            { n: "Ulwe", k: "Nearest node to NMIA", r: "₹—/sq ft", l: "154" },
            { n: "New Panvel", k: "Rail, highway, airport", r: "₹—/sq ft", l: "168" },
          ].map((c, i) => (
            <a key={c.n} href="#" className="ss-card" data-cursor="Open">
              <span className="ss-card-no">0{i + 1}</span>
              <span className="ss-card-n">{c.n}</span>
              <span className="ss-card-k">{c.k}</span>
              <span className="ss-card-row"><span>Avg. rate</span><b>{c.r}</b></span>
              <span className="ss-card-row"><span>Live homes</span><b>{c.l}</b></span>
              <span className="ss-card-tbc">Sample figures</span>
            </a>
          ))}
        </div>
        <SunMore />
        <footer className="ss-foot">
          <span>OneSpace Realty · Navi Mumbai</span>
          <span>MahaRERA A51700038627 · Shreeji Plaza, Sector 25, Nerul</span>
          <span>Concept A · Sun Study · Novembre</span>
        </footer>
      </section>

      {/* Opening: survey drawing overlay */}
      <div className="ss-intro" aria-hidden={!introOn} style={{ visibility: introOn ? undefined : "hidden" }}>
        <i className="ss-i-h" />
        <i className="ss-i-v" />
        <span className="ss-i-corner tl">OneSpace — Sun Study No. 01</span>
        <span className="ss-i-corner tr">19.0330° N&nbsp;&nbsp;73.0297° E</span>
        <span className="ss-i-corner bl">Scale 1 : 2500 · Navi Mumbai</span>
        <span className="ss-i-corner br">Sectors <b className="ss-i-count">000</b></span>
        <div className="ss-i-stage">
          <span className="ss-i-stage-label">Plan</span>
          <b ref={R("big")} className="ss-i-clock">06:06</b>
        </div>
        <button className="ss-skip" onClick={() => { introTl.current?.progress(1); sceneRef.current?.skipIntro(); }}>Skip</button>
      </div>
    </div>
  );
}
