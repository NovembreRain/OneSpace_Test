/* The rest of the Lights On home page, as the real site would run. Sample projects and figures. */
const FEATURED = [
  { name: "Aranya Heights", where: "Sector 35, Kharghar", what: "2 and 3 BHK", from: "₹1.18 Cr", tag: "Possession 2027", hue: 38 },
  { name: "Tidewater Residences", where: "Sector 19, Ulwe", what: "1 and 2 BHK", from: "₹68 L", tag: "New launch", hue: 200 },
  { name: "Palm Court", where: "Sector 17, Vashi", what: "3 BHK", from: "₹2.4 Cr", tag: "Ready to move", hue: 150 },
];
const STATS = [["602", "homes live, every one RERA-checked"], ["18", "nodes, each with its own guide"], ["11 min", "median time to a first call"], ["12 yrs", "selling in Navi Mumbai"]];
const QUOTES = [
  ["We saw nine projects in two Saturdays. The price we were told was the price we paid.", "Aparna and Kunal", "2 BHK, Kharghar"],
  ["Buying from Dubai felt safe. Video walk-throughs and RERA papers on WhatsApp, every step.", "Rizwan M.", "3 BHK, Nerul"],
  ["They knew which tower gets the evening sun. Nobody else did.", "Shalini P.", "2 BHK, Ulwe"],
];
const GUIDES = [["Locality guide", "Kharghar in 2027: prices, metro and the sectors worth a look", "8 min"], ["Market note", "What the new airport has done to Ulwe and Dronagiri", "6 min"], ["Buyer basics", "Carpet, built-up, super built-up: what you actually pay for", "5 min"]];
const FAQ = [
  ["Do I pay OneSpace anything as a buyer?", "No. On new projects the developer pays our fee. On resale we agree a fee in writing before your first visit."],
  ["How do you check a listing?", "We match the MahaRERA number and QR to the register, take carpet area from the RERA filing and get an all-in starting price before anything goes live."],
  ["Can I visit on a weekday evening?", "Yes. Slots run 10:30 am to 7 pm, Monday to Saturday, and Sundays by request, with pick-up if you need it."],
];

function Night({ hue, i }: { hue: number; i: number }) {
  return (
    <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="320" height="220" fill={`hsl(${hue} 25% 8%)`} />
      <circle cx={250 - i * 40} cy={50} r={22} fill="rgba(226,207,147,.18)" />
      {[0, 1, 2, 3, 4].map((k) => {
        const x = 14 + k * 62, h = 70 + ((k * 43 + i * 29) % 110);
        return (
          <g key={k}>
            <rect x={x} y={220 - h} width={48} height={h} rx={6} fill={`hsl(${hue} 15% ${14 + k * 2}%)`} />
            {Array.from({ length: Math.floor(h / 16) }, (_, r) => (
              <rect key={r} x={x + 8 + (r % 2) * 18} y={220 - h + 10 + r * 16} width={12} height={6} rx={2} fill="#e2cf93" opacity={(r + k + i) % 3 ? 0.18 : 0.85} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export function LightsMore() {
  return (
    <div className="lm">
      <section className="lm-band">
        <div className="lm-head"><p className="lm-eye">Lit this week</p><h2 className="lo-h2">Projects worth <em>the drive</em>.</h2></div>
        <div className="lm-grid3">
          {FEATURED.map((p, i) => (
            <a key={p.name} href="/open-house/index.html#search" className="lm-proj" data-cursor="View">
              <div className="lm-pic"><Night hue={p.hue} i={i} /><span className="lm-tag">{p.tag}</span></div>
              <b>{p.name}</b>
              <span>{p.where}</span>
              <span className="lm-price">{p.what} · from {p.from}</span>
            </a>
          ))}
        </div>
        <p className="lm-note">Sample projects for the mock.</p>
      </section>

      <section className="lm-band lm-stats">
        {STATS.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}
      </section>

      <section className="lm-band lm-split">
        <div><p className="lm-eye">The airport effect</p><h2 className="lo-h2">The map <em>moved</em> in 2025.</h2></div>
        <div className="lm-list">
          <p className="lm-body">Navi Mumbai International Airport opened in December 2025. Ulwe, Dronagiri and Panvel are now fifteen minutes from a terminal, and the launches followed. We track every one.</p>
          {[["Ulwe", "Closest to the terminal", "41 projects"], ["Dronagiri", "Port side, early stage", "18 projects"], ["New Panvel", "Rail hub, settled", "37 projects"]].map(([a, b, c]) => (
            <a key={a} href="/open-house/index.html#ulwe" className="lm-row" data-cursor="Explore"><b>{a}</b><span>{b}</span><span>{c}</span></a>
          ))}
        </div>
      </section>

      <section className="lm-band">
        <div className="lm-head"><p className="lm-eye">After the keys</p><h2 className="lo-h2">In their <em>words</em>.</h2></div>
        <div className="lm-grid3">
          {QUOTES.map(([q, who, what]) => (
            <figure key={who} className="lm-quote"><blockquote>{q}</blockquote><figcaption><b>{who}</b><span>{what}</span></figcaption></figure>
          ))}
        </div>
        <p className="lm-note">Sample testimonials for the mock.</p>
      </section>

      <section className="lm-band lm-split">
        <div><p className="lm-eye">Read before you buy</p><h2 className="lo-h2">Guides, <em>plainly</em>.</h2></div>
        <div className="lm-list">
          {GUIDES.map(([k, t, m]) => <a key={t} href="#" className="lm-row lm-guide" data-cursor="Read"><span>{k}</span><b>{t}</b><span>{m}</span></a>)}
        </div>
      </section>

      <section className="lm-band lm-split">
        <div><p className="lm-eye">Good to know</p><h2 className="lo-h2">Questions, <em>answered</em>.</h2></div>
        <div className="lm-faq">
          {FAQ.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>
    </div>
  );
}
