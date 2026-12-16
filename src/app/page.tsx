import "./hub.css";

const CONCEPTS = [
  { href: "/sun-study-app/index.html", no: "A", name: "Sun Study", tag: "Full working demo", line: "The complete mini aggregator: search, results, project pages, site-visit booking, enquiries, and the Admin panel your sales team would use.", meta: "Warm paper · Fraunces + Figtree", extra: { href: "/sun-study", label: "Original 3D hero" }, cls: "a" },
  { href: "/lights-on", no: "B", name: "Lights On", tag: "First page", line: "Navi Mumbai at night, on the approach into the new airport. Every light is a home. The brand leads.", meta: "Night · OneSpace gold", cls: "b" },
  { href: "/tower/index.html", no: "C", name: "The Tower", tag: "First page · new", line: "Start at the rooftop with the city below you. Scroll down the tower, floor by floor, to the ground. Light and dark.", meta: "Three.js · Bricolage + Figtree", cls: "c" },
];

export default function Directions() {
  return (
    <main className="hub">
      <p className="hub-eyebrow">OneSpace Realty · New website · Three directions</p>
      <h1 className="hub-h">Pick a direction. Then try booking a visit.</h1>
      <div className="hub-grid">
        {CONCEPTS.map((c) => (
          <div key={c.no} className={`hub-card hub-${c.cls}`}>
            <a href={c.href} className="hub-main">
              <span className="hub-no">{c.no}</span>
              <span className="hub-tag">{c.tag}</span>
              <span className="hub-name">{c.name}</span>
              <span className="hub-line">{c.line}</span>
              <span className="hub-meta">{c.meta}</span>
            </a>
            {c.extra ? <a className="hub-extra" href={c.extra.href}>{c.extra.label}</a> : null}
          </div>
        ))}
      </div>
      <p className="hub-foot">Concept mocks by Novembre · all listings, prices and leads are sample data · add ?intro to replay an opening</p>
    </main>
  );
}
