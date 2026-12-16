"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";

const MODES = ["Buy", "Rent", "Commercial"] as const;
const NODES = ["All 18 nodes", "Kharghar", "Ulwe", "New Panvel", "Vashi", "Nerul", "CBD Belapur", "Kamothe", "Taloja"];
const HOMES = ["Any", "1 BHK", "2 BHK", "3 BHK", "4 BHK +"];
const BUDGETS = ["Any budget", "Under ₹60 L", "₹60 L – 1 Cr", "₹1 – 1.5 Cr", "₹1.5 – 2.5 Cr", "₹2.5 Cr +"];
const STATUS = ["Any status", "Ready to move", "Under construction", "New launch"];

/** Sample-only count so the number reacts like the real one will. */
function sampleCount(m: number, n: number, h: number, b: number, s: number) {
  const base = [1240, 410, 96][m];
  const k = (n ? 0.16 + ((n * 37) % 11) / 60 : 1) * (h ? [1, 0.32, 0.41, 0.2, 0.07][h] : 1) * (b ? [1, 0.22, 0.34, 0.24, 0.14, 0.06][b] : 1) * (s ? [1, 0.46, 0.41, 0.13][s] : 1);
  return Math.max(3, Math.round(base * k));
}

function Cell({ label, value, onNext, onPrev, wide }: { label: string; value: string; onNext: () => void; onPrev: () => void; wide?: boolean }) {
  const v = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (v.current) gsap.fromTo(v.current, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: "expo.out" });
  }, [value]);
  return (
    <button
      type="button"
      className={`ss-cell${wide ? " is-wide" : ""}`}
      onClick={onNext}
      onContextMenu={(e) => { e.preventDefault(); onPrev(); }}
      onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); onNext(); } if (e.key === "ArrowUp") { e.preventDefault(); onPrev(); } }}
      aria-label={`${label}: ${value}. Click to change.`}
      data-cursor="Change"
    >
      <span className="ss-cell-l">{label}</span>
      <span className="ss-cell-v"><span ref={v}>{value}</span><svg viewBox="0 0 10 6" width="10" height="6" aria-hidden><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg></span>
    </button>
  );
}

export function SearchStrip() {
  const [m, setM] = useState(0);
  const [n, setN] = useState(1);
  const [h, setH] = useState(2);
  const [b, setB] = useState(2);
  const [s, setS] = useState(0);
  const count = sampleCount(m, n, h, b, s);
  const num = useRef<HTMLSpanElement>(null);
  const shown = useRef(count);

  useEffect(() => {
    const o = { v: shown.current };
    const tw = gsap.to(o, { v: count, duration: 0.7, ease: "expo.out", onUpdate: () => { if (num.current) num.current.textContent = Math.round(o.v).toLocaleString("en-IN"); } });
    shown.current = count;
    return () => { tw.kill(); };
  }, [count]);

  const cyc = (len: number, set: (f: (x: number) => number) => void, d = 1) => () => set((x) => (x + d + len) % len);

  return (
    <form className="ss-search" role="search" aria-label="Search Navi Mumbai property" onSubmit={(e) => e.preventDefault()}>
      <div className="ss-modes" role="radiogroup" aria-label="Looking to">
        {MODES.map((label, i) => (
          <button key={label} type="button" role="radio" aria-checked={m === i} className={`ss-mode${m === i ? " is-on" : ""}`} onClick={() => setM(i)}>{label}</button>
        ))}
      </div>
      <Cell label="Node" value={NODES[n]} onNext={cyc(NODES.length, setN)} onPrev={cyc(NODES.length, setN, -1)} wide />
      <Cell label="Home" value={HOMES[h]} onNext={cyc(HOMES.length, setH)} onPrev={cyc(HOMES.length, setH, -1)} />
      <Cell label="Budget" value={BUDGETS[b]} onNext={cyc(BUDGETS.length, setB)} onPrev={cyc(BUDGETS.length, setB, -1)} wide />
      <Cell label="Status" value={STATUS[s]} onNext={cyc(STATUS.length, setS)} onPrev={cyc(STATUS.length, setS, -1)} />
      <button type="submit" className="ss-go" data-cursor="Search">
        <span className="ss-go-l">Show</span>
        <span className="ss-go-n"><span ref={num}>{count.toLocaleString("en-IN")}</span> homes</span>
        <svg viewBox="0 0 22 12" width="22" height="12" aria-hidden><path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      <span className="ss-search-tbc">Sample counts. RERA number, carpet area and all-in price on every result.</span>
    </form>
  );
}
