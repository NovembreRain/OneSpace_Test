import "./hub.css";

const CONCEPTS = [
  { href: "/sun-study", no: "A", name: "Sun Study", tag: "Home page", line: "An architect's white model of Navi Mumbai. Your cursor is the sun and moves the shadows; hover a node to light it up. Search leads.", meta: "Drafting paper · Archivo + Plex Mono" },
  { href: "/lights-on", no: "B", name: "Lights On", tag: "Home page", line: "Navi Mumbai at night, on the approach into the new airport. Every light is a home. The brand leads.", meta: "Night · OneSpace gold" },
  { href: "/tower/index.html", no: "C", name: "The Tower", tag: "Home page", line: "Start at the rooftop and scroll down the tower, floor by floor, to the ground. Light and dark.", meta: "Three.js · Bricolage + Figtree" },
  { href: "/open-house/index.html", no: "D", name: "Open House", tag: "Full demo + Admin", line: "The Sun Study idea made friendlier, with the full booking flow and the Admin panel the sales team would use.", meta: "White · Figtree", extra: { href: "/open-house/index.html#admin", label: "Open Admin" } },
  { href: "/map/index.html", no: "E", name: "Sun Study Map", tag: "Zillow-style, map first", line: "The client's pick, rebuilt transaction first: a live map of Navi Mumbai with price pins, hover cards, a property sheet, a short Connect form and site visits that land in Admin. Guides, reports and stories sit at the bottom for SEO.", meta: "White · Figtree · Leaflet map", extra: { href: "/map/index.html#admin", label: "Open Admin" } },
];

export default function Directions() {
  return (
    <main className="hub">
      <p className="hub-eyebrow">OneSpace Realty · New website · Five directions</p>
      <h1 className="hub-h">Pick a direction, then try booking a visit.</h1>
      <div className="hub-grid">
        {CONCEPTS.map((c) => (
          <div key={c.no} className="hub-card">
            <a href={c.href} className="hub-main">
              <span className="hub-top"><span className="hub-no">{c.no}</span><span className="hub-tag">{c.tag}</span></span>
              <span className="hub-name">{c.name}</span>
              <span className="hub-line">{c.line}</span>
              <span className="hub-meta">{c.meta}</span>
            </a>
            {c.extra ? <a className="hub-extra" href={c.extra.href}>{c.extra.label}</a> : null}
          </div>
        ))}
      </div>
      <p className="hub-foot">Concept mocks by Novembre · listings, prices and leads are sample data · add ?intro to replay an opening</p>
    </main>
  );
}
