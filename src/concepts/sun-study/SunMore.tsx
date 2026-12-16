/* The rest of the Sun Study home page, drawn in the same drafting-sheet language. Sample data. */
const PROJECTS = [
  ["Aranya Heights", "Kharghar · Sector 35", "2, 3 BHK", "₹1.18 Cr", "Dec 2027", "P51700041213"],
  ["Tidewater Residences", "Ulwe · Sector 19", "1, 2 BHK", "₹68 L", "Jun 2028", "P51700042877"],
  ["Palm Court", "Vashi · Sector 17", "3 BHK", "₹2.4 Cr", "Ready", "P51700031904"],
  ["Hillview Crest", "CBD Belapur · Sector 11", "2 BHK", "₹1.32 Cr", "Mar 2027", "P51700039556"],
  ["Runway Residences", "Ulwe · Sector 23", "2, 3 BHK", "₹77 L", "Sep 2028", "P51700043320"],
];
const CHECKS = [
  ["MahaRERA number and QR", "Matched to the register and shown at the top of every listing, as the April 2025 circular requires."],
  ["Carpet area, not super built-up", "We list RERA carpet area, so ₹ per sq ft compares like with like across developers."],
  ["All-in starting price", "Floor rise and parking included where charged. No \"onwards\" surprises."],
  ["Possession tracked", "The RERA possession date sits beside the developer's, and we flag any project that has slipped."],
];
const BUDGETS = [["Under 60 L", "1 BHK in Panvel, Taloja, Ulwe", "118 homes"], ["60 L to 1 Cr", "2 BHK in Ulwe, Kamothe, Kharghar", "204 homes"], ["1 to 1.8 Cr", "2 and 3 BHK in Kharghar, Nerul, Belapur", "176 homes"], ["Above 1.8 Cr", "3 and 4 BHK in Vashi, Nerul, Seawoods", "104 homes"]];
const NOTES = [
  ["We saw nine projects in two Saturdays. The price we were told was the price we paid.", "Aparna and Kunal · 2 BHK, Kharghar"],
  ["They told us which tower gets the evening sun. Nobody else knew.", "Shalini P. · 2 BHK, Ulwe"],
  ["Buying from Dubai felt safe: video walk-throughs and RERA papers on WhatsApp.", "Rizwan M. · 3 BHK, Nerul"],
];
const FAQ = [
  ["Do I pay OneSpace anything as a buyer?", "No. On new projects the developer pays our fee. On resale we agree a fee in writing before your first visit."],
  ["Which nodes suit families?", "Nerul, Seawoods and Kharghar have the most schools, parks and hospitals. Ulwe and Panvel give more space for the money."],
  ["Can I book a visit on a weekday evening?", "Yes. Slots run 10:30 am to 7 pm, Monday to Saturday, with pick-up if you need it."],
];

export function SunMore() {
  return (
    <div className="sm">
      <section className="sm-band">
        <p className="ss-eyebrow">04 · Checked and listed this week</p>
        <h2 className="ss-h2">The sheet, not the brochure.</h2>
        <div className="sm-table" role="table">
          <div className="sm-tr sm-th" role="row"><span>Project</span><span>Location</span><span>Homes</span><span>From</span><span>Possession</span><span>MahaRERA</span></div>
          {PROJECTS.map((p) => (
            <a key={p[0]} href="/open-house/index.html#search" className="sm-tr" role="row" data-cursor="Open">
              <b>{p[0]}</b><span>{p[1]}</span><span>{p[2]}</span><span className="sm-num">{p[3]}</span><span className="sm-num">{p[4]}</span><span className="sm-num sm-mute">{p[5]}</span>
            </a>
          ))}
        </div>
        <p className="sm-tbc">Sample projects and RERA numbers</p>
      </section>

      <section className="sm-band">
        <p className="ss-eyebrow">05 · How a listing gets here</p>
        <h2 className="ss-h2">Four checks before anything goes live.</h2>
        <div className="sm-grid4">
          {CHECKS.map(([t, d], i) => (
            <div key={t} className="sm-cell"><span className="sm-no">Check {i + 1}</span><b>{t}</b><p>{d}</p></div>
          ))}
        </div>
      </section>

      <section className="sm-band">
        <p className="ss-eyebrow">06 · Shop by budget</p>
        <h2 className="ss-h2">What your budget buys.</h2>
        <div className="sm-grid4">
          {BUDGETS.map(([b, w, n]) => (
            <a key={b} href="/open-house/index.html#search" className="sm-cell sm-budget" data-cursor="Show"><b>{b}</b><p>{w}</p><span className="sm-num">{n}</span></a>
          ))}
        </div>
        <p className="sm-tbc">Sample counts</p>
      </section>

      <section className="sm-band sm-split">
        <div>
          <p className="ss-eyebrow">07 · Field notes</p>
          <h2 className="ss-h2">From people who moved in.</h2>
        </div>
        <div className="sm-notes">
          {NOTES.map(([q, w]) => <figure key={w}><blockquote>{q}</blockquote><figcaption>{w}</figcaption></figure>)}
          <p className="sm-tbc">Sample testimonials</p>
        </div>
      </section>

      <section className="sm-band sm-split">
        <div>
          <p className="ss-eyebrow">08 · Questions</p>
          <h2 className="ss-h2">Good to know.</h2>
        </div>
        <div className="sm-faq">
          {FAQ.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="sm-band">
        <div className="sm-cta">
          <div><h2 className="ss-h2">Talk to someone who lives here.</h2><p>OneSpace advisors work out of Nerul. One call, one person, until you have the keys.</p></div>
          <a href="/open-house/index.html#home" className="sm-btn" data-cursor="Call">Talk to an advisor</a>
        </div>
      </section>
    </div>
  );
}
