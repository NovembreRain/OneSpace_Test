"use client";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/shared/env";

const ASKS = [
  "2 BHK near Ulwe metro under ₹90 L",
  "Ready-to-move 3 BHK in Kharghar with a park view",
  "Pre-leased office in Vashi, what yield?",
  "Is Kamothe or New Panvel better for a young family?",
  "Missed the CIDCO lottery: ready flats in Taloja",
];

/** Plain-language search, the AI search planned for v1. It types real buyer questions until you type your own. */
export function AskLine() {
  const [val, setVal] = useState("");
  const [ph, setPh] = useState("");
  const typing = useRef(true);

  useEffect(() => {
    if (reducedMotion()) { setPh(ASKS[0]); return; }
    let i = 0, c = 0, dir = 1, timer = 0;
    const step = () => {
      if (!typing.current) return;
      const s = ASKS[i];
      c += dir;
      setPh(s.slice(0, c));
      let wait = dir > 0 ? 34 + Math.random() * 40 : 14;
      if (dir > 0 && c >= s.length) { dir = -1; wait = 2200; }
      else if (dir < 0 && c <= 0) { dir = 1; i = (i + 1) % ASKS.length; wait = 380; }
      timer = window.setTimeout(step, wait);
    };
    timer = window.setTimeout(step, 4200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <form className="lo-ask" role="search" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="lo-q" className="lo-ask-l">Ask OneSpace</label>
      <div className="lo-ask-row">
        <input
          id="lo-q" value={val} onChange={(e) => setVal(e.target.value)}
          onFocus={() => { typing.current = false; }}
          placeholder={ph || " "} autoComplete="off" spellCheck={false}
        />
        <span className="lo-caret" aria-hidden />
        <button type="submit" aria-label="Search" data-cursor="Ask">
          <svg viewBox="0 0 22 12" width="20" height="11" aria-hidden><path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
      </div>
      <span className="lo-ask-note">Answers come only from live OneSpace listings and an approved FAQ.</span>
    </form>
  );
}
