/* OneSpace · Sun Study Map. A transaction-first front end modelled on Zillow's structure:
   map + list search, hover cards, a property sheet over the map, a short Connect form and a site-visit
   booking, then the SEO layer (locality markets, guides, reports, stories, link graph) at the bottom.
   No server: leads are kept in this browser and appear in Admin. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const F = OS.fmt, A = OS.art, LIST = OS.L, RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const blank = () => ({ mode: "buy", nodes: [], min: 0, max: 0, bhk: [], types: [], status: [], verified: false, carpet: 0, feats: [], owner: false });
const S = { f: blank(), sort: "rec", page: 1, move: true, bounds: null, saved: new Set(store.get("os-saved", [])), seen: new Set(store.get("os-seen", [])), layers: store.get("os-layers2", { rail: true, metro: true, air: true, nodes: false }) };
const PER = 20;
const save = () => { store.set("os-saved", [...S.saved]); store.set("os-seen", [...S.seen].slice(-200)); badge(); };
const badge = () => { const n = $("#nSaved"); if (n) { n.textContent = S.saved.size; n.hidden = !S.saved.size; } };
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); };
const heart = (id) => `<button class="heart ${S.saved.has(id) ? "on" : ""}" data-save="${id}" aria-label="Save" aria-pressed="${S.saved.has(id)}"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.8c0 5.8-7.5 10.4-7.5 10.4z"/></svg></button>`;
const arrow = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BUDGETS = [[0, 5e6, "Under ₹50 L"], [5e6, 75e5, "₹50 L to 75 L"], [75e5, 1e7, "₹75 L to 1 Cr"], [1e7, 15e6, "₹1 Cr to 1.5 Cr"], [15e6, 25e6, "₹1.5 Cr to 2.5 Cr"], [25e6, 0, "Above ₹2.5 Cr"]];
const TYPES = ["Apartment", "Villa", "Plot", "Office", "Shop"];
const STAT = ["New launch", "Under construction", "Ready to move"];
const MODES = [["buy", "For sale"], ["new", "New projects"], ["rent", "For rent"], ["commercial", "Commercial"]];

/* ---------- pictures ---------- */
const asP = (l) => l.kind === "project" ? OS.PROJECT[l.project] : { seed: l.seed, type: l.type === "Villa" ? "Villa" : "Apartment", floors: l.floors || 14, towers: 1 + (l.seed % 2), name: l.name, nodeName: l.nodeName, sector: l.sector, acres: 1.2, am: [] };
const unitOf = (l) => l.kind === "project" ? OS.PROJECT[l.project].units[0] : { bhk: l.bhk[0], carpet: l.carpet, label: `${l.bhk[0]} BHK` };
const pics = (l) => { const p = asP(l); return [A.elevation(p), A.floorPlan(unitOf(l), p), A.elevation(p, { v: 2 }), A.sitePlan(p)]; };

/* ---------- filtering ---------- */
const inMode = (l, m) => m === "rent" ? l.kind === "rent" : m === "commercial" ? l.mode === "commercial" : m === "new" ? l.kind === "project" && l.mode === "buy" : l.kind !== "rent" && l.mode === "buy";
function match(l, f = S.f, useBounds = true) {
  if (!inMode(l, f.mode)) return false;
  if (f.nodes.length && !f.nodes.includes(l.node)) return false;
  if (f.min && (l.priceTo || l.price) < f.min) return false;
  if (f.max && l.price > f.max) return false;
  if (f.bhk.length && !l.bhk.some((b) => f.bhk.includes(Math.min(4, b)))) return false;
  if (f.types.length && !f.types.includes(l.type)) return false;
  if (f.status.length && !f.status.includes(l.status)) return false;
  if (f.verified && !l.verified) return false;
  if (f.carpet && (l.carpetTo || l.carpet) < f.carpet) return false;
  if (f.owner && l.kind === "project") return false;
  if (useBounds && S.move && S.bounds && !S.bounds.contains([l.lat, l.lon])) return false;
  return true;
}
const SORTS = { rec: ["Recommended", (a, b) => (b.verified - a.verified) || ((b.views / (b.added + 3)) - (a.views / (a.added + 3)))], new: ["Newest", (a, b) => a.added - b.added], lo: ["Price (low to high)", (a, b) => a.price - b.price], hi: ["Price (high to low)", (a, b) => b.price - a.price], psf: ["₹ per sq ft", (a, b) => a.psf - b.psf], size: ["Carpet area", (a, b) => b.carpet - a.carpet] };
const results = (useBounds = true) => LIST.filter((l) => match(l, S.f, useBounds)).sort(SORTS[S.sort][1]);

/* natural-language-ish search */
function parse(q) {
  const f = { ...blank(), mode: S.f.mode }, t = q.toLowerCase();
  const b = t.match(/(\d)\s*bhk/); if (b) f.bhk = [Math.min(4, +b[1])];
  OS.NODES.forEach((n) => { if (t.includes(n.name.toLowerCase()) || t.includes(n.id)) f.nodes.push(n.id); });
  const u = t.match(/(under|below|upto|up to|within)\s*₹?\s*([\d.]+)\s*(cr|crore|l|lakh|lac)/); if (u) f.max = +u[2] * (u[3].startsWith("c") ? 1e7 : 1e5);
  const o = t.match(/(above|over|from)\s*₹?\s*([\d.]+)\s*(cr|crore|l|lakh|lac)/); if (o) f.min = +o[2] * (o[3].startsWith("c") ? 1e7 : 1e5);
  if (/rent/.test(t)) f.mode = "rent"; if (/office|shop|commercial/.test(t)) f.mode = "commercial"; if (/new launch|new project/.test(t)) f.mode = "new";
  if (/ready/.test(t)) f.status = ["Ready to move"]; if (/villa/.test(t)) f.types = ["Villa"];
  return f;
}

/* ---------- header + filter bar ---------- */
function filterBar() {
  const f = S.f;
  const priceTxt = f.min || f.max ? `${f.min ? F.inr(f.min) : "Any"} to ${f.max ? F.inr(f.max) : "Any"}` : "Price";
  const bhkTxt = f.bhk.length ? f.bhk.map((b) => (b === 4 ? "4+" : b)).join(", ") + " BHK" : "BHK";
  const typeTxt = f.types.length ? (f.types.length === 1 ? f.types[0] : `${f.types.length} types`) : "Home type";
  const more = f.status.length + f.verified + !!f.carpet + f.owner;
  return `<form class="q" data-q role="search" autocomplete="off"><input name="q" placeholder="Node, sector, project or “2 BHK Kharghar under 1 Cr”" aria-label="Search homes" value="${esc(S.qtext || "")}"><button class="go" aria-label="Search"><svg width="16" height="16" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.8" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M13 13l4.5 4.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></button><div class="ac" data-ac></div></form>
  <div class="fb"><button type="button" data-drop="mode" class="set">${MODES.find((m) => m[0] === f.mode)[1]}</button><div class="drop" data-d="mode"><div class="chips">${MODES.map(([k, l]) => `<button class="chip ${f.mode === k ? "on" : ""}" data-mode="${k}">${l}</button>`).join("")}</div></div></div>
  <div class="fb"><button type="button" data-drop="price" class="${f.min || f.max ? "set" : ""}">${priceTxt}</button><div class="drop" data-d="price"><h4>${f.mode === "rent" ? "Monthly rent" : "Price"}</h4><div class="row"><select data-min>${priceOpts(f.min, "Min")}</select><span class="mute">to</span><select data-max>${priceOpts(f.max, "Max")}</select></div>${f.mode === "rent" ? "" : `<h4>Quick picks</h4><div class="chips">${BUDGETS.map(([a, b, l]) => `<button class="chip ${f.min === a && f.max === b ? "on" : ""}" data-budget="${a},${b}">${l}</button>`).join("")}</div>`}<div class="foot"><button class="link" data-reset="price">Reset</button><button class="btn sm dark" data-close-drop>Apply</button></div></div></div>
  <div class="fb"><button type="button" data-drop="bhk" class="${f.bhk.length ? "set" : ""}">${bhkTxt}</button><div class="drop" data-d="bhk"><h4>Bedrooms</h4><div class="chips">${[1, 2, 3, 4].map((b) => `<button class="chip ${f.bhk.includes(b) ? "on" : ""}" data-bhk="${b}">${b === 4 ? "4+ BHK" : b + " BHK"}</button>`).join("")}</div><div class="foot"><button class="link" data-reset="bhk">Reset</button><button class="btn sm dark" data-close-drop>Apply</button></div></div></div>
  <div class="fb hide-md"><button type="button" data-drop="type" class="${f.types.length ? "set" : ""}">${typeTxt}</button><div class="drop" data-d="type"><h4>Home type</h4>${TYPES.map((t) => `<label class="check"><input type="checkbox" data-type="${t}" ${f.types.includes(t) ? "checked" : ""}>${t}</label>`).join("")}<div class="foot"><button class="link" data-reset="type">Reset</button><button class="btn sm dark" data-close-drop>Apply</button></div></div></div>
  <div class="fb plain"><button type="button" data-drop="more" class="${more ? "set" : ""}">More filters${more ? ` (${more})` : ""}</button><div class="drop big-drop" data-d="more"><h4>Possession</h4><div class="chips">${STAT.map((s) => `<button class="chip ${f.status.includes(s) ? "on" : ""}" data-status="${s}">${s}</button>`).join("")}</div><h4>Minimum carpet area</h4><div class="chips">${[0, 450, 650, 900, 1200].map((c) => `<button class="chip ${f.carpet === c ? "on" : ""}" data-carpet="${c}">${c ? c + "+ sq ft" : "Any"}</button>`).join("")}</div><h4>Listing</h4><label class="check"><input type="checkbox" data-verified ${f.verified ? "checked" : ""}>OneSpace verified only</label><label class="check"><input type="checkbox" data-owner ${f.owner ? "checked" : ""}>Resale homes only</label><h4>Nodes</h4><div class="chips">${OS.NODES.map((n) => `<button class="chip ${f.nodes.includes(n.id) ? "on" : ""}" data-nodechip="${n.id}">${n.name}</button>`).join("")}</div><div class="foot"><button class="link" data-reset="all">Clear all filters</button><button class="btn sm dark" data-close-drop>Show ${F.n(results(false).length)} homes</button></div></div></div>
  <button class="btn sm pri save-s" data-act="save-search">Save search</button>`;
}
function priceOpts(v, lab) {
  const steps = S.f.mode === "rent" ? [0, 15000, 20000, 30000, 40000, 60000, 80000, 120000] : [0, 3e6, 5e6, 75e5, 1e7, 15e6, 2e7, 3e7, 5e7];
  return steps.map((s) => `<option value="${s}" ${v === s ? "selected" : ""}>${s ? (S.f.mode === "rent" ? `₹${s / 1000}k` : F.inr(s)) : lab}</option>`).join("");
}

/* ---------- the list ---------- */
function card(l) {
  const [bt, bc] = OS.badge(l), p = l.kind === "project";
  const ps = pics(l).slice(0, 3);
  const spec = p ? [`<span><b>${l.bhk.length ? l.bhk.join(", ") : "-"}</b> ${l.type === "Office" || l.type === "Shop" ? l.type.toLowerCase() : l.type === "Plot" ? "plots" : "BHK"}</span>`, `<span><b>${F.n(l.carpet)}${l.carpetTo > l.carpet ? "-" + F.n(l.carpetTo) : ""}</b> sq ft</span>`, `<span>${l.status}</span>`] : [`<span><b>${l.bhk[0]}</b> BHK</span>`, `<span><b>${F.n(l.carpet)}</b> sq ft</span>`, `<span>Floor ${l.floor} of ${l.floors}</span>`];
  return `<article class="card" data-id="${l.id}" tabindex="0" aria-label="${esc(l.name)}, ${OS.priceLabel(l)}">
    <div class="pic"><div class="slides">${ps.map((s) => `<div>${s}</div>`).join("")}</div><span class="badge ${bc}">${esc(bt)}</span>${heart(l.id)}<button class="pnav l" data-slide="-1" aria-label="Previous photo">‹</button><button class="pnav r" data-slide="1" aria-label="Next photo">›</button><div class="dots">${ps.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div></div>
    <div class="c-b"><div class="c-price"><b class="tnum">${p ? F.inr(l.price) + "+" : OS.priceLabel(l)}</b><span class="more">···</span></div>
      <div class="c-spec">${spec.join("")}</div>
      <div class="c-addr">${esc(l.name)}, Sector ${l.sector}, ${esc(l.nodeName)}</div>
      <div class="c-by"><span>${p ? esc(l.dev) : esc(l.owner)}</span>${l.verified ? `<span class="ver"><svg width="13" height="13" viewBox="0 0 16 16"><path d="M8 1l2 1.6 2.5-.2.6 2.4 2 1.6-1 2.3.4 2.5-2.4.8-1.4 2.1L8 13.9 5.3 14.1 3.9 12l-2.4-.8.4-2.5-1-2.3 2-1.6.6-2.4 2.5.2z" fill="currentColor"/><path d="M5.3 8.2l1.8 1.8 3.6-3.8" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>Verified</span>` : ""}</div>
      <div class="c-act"><button class="btn sm ghost" data-connect="${l.id}">Connect</button><button class="btn sm pri" data-visit="${l.id}">Book a visit</button></div>
    </div></article>`;
}
function promo(k) {
  if (k === 0) return `<div class="promo dark"><h3>Not sure where to start?</h3><p>Tell us your budget and commute. An advisor who lives in Navi Mumbai shortlists five homes for you, free.</p><button class="btn sm" data-connect="advisor" style="align-self:flex-start">Talk to an advisor</button></div>`;
  const n = OS.NODE[S.f.nodes[0] || "kharghar"];
  return `<div class="promo"><span class="eyebrow" style="margin:0">Market snapshot</span><h3>${n.name}, this quarter</h3><div class="mini-stats"><div><b>${F.psf(n.psf)}</b><span>avg per sq ft</span></div><div><b style="color:var(--ok)">+${n.yoy}%</b><span>in one year</span></div></div><a class="link" href="#/market/${n.id}">See the ${n.name} market ${arrow.replace('width="16"', 'width="13" style="display:inline;vertical-align:-2px"')}</a></div>`;
}
function listHTML() {
  const all = results(), total = results(false).length, pages = Math.max(1, Math.ceil(all.length / PER));
  S.page = Math.min(S.page, pages);
  const slice = all.slice((S.page - 1) * PER, S.page * PER);
  const where = S.f.nodes.length === 1 ? OS.NODE[S.f.nodes[0]].name : "Navi Mumbai";
  const what = { buy: "Real Estate & Homes for Sale", new: "New Projects & Launches", rent: "Flats & Homes for Rent", commercial: "Offices, Shops & Commercial Property" }[S.f.mode];
  const chips = activeChips();
  let cards = slice.map(card);
  if (cards.length > 5) cards.splice(5, 0, promo(0));
  if (cards.length > 12) cards.splice(12, 0, promo(1));
  return `<div class="res-h"><h1>${where} ${what}</h1></div>
    <div class="res-bar"><span><b class="tnum">${F.n(all.length)}</b> ${all.length === 1 ? "result" : "results"}${S.move && S.bounds && all.length !== total ? ` in this map area · <button class="link" data-act="all-area">see all ${F.n(total)}</button>` : ""}</span><label style="display:flex;gap:6px;align-items:center">Sort: <select class="sort" data-sort>${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}" ${S.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
    ${chips ? `<div class="active-f">${chips}</div>` : ""}
    ${slice.length ? `<div class="grid">${cards.join("")}</div>` : `<div class="empty"><h3>No homes match all of that</h3><p class="mute">Try ${S.f.max ? "a higher budget" : S.f.bhk.length ? "another BHK" : "zooming the map out"}, or clear a filter.</p><button class="btn sm" data-reset="all" style="margin-top:12px">Clear filters</button></div>`}
    ${pages > 1 ? `<nav class="pager" aria-label="Pages"><button data-page="${S.page - 1}" ${S.page === 1 ? "disabled" : ""} aria-label="Previous page">‹</button>${Array.from({ length: pages }, (_, i) => `<button data-page="${i + 1}" class="${S.page === i + 1 ? "on" : ""}">${i + 1}</button>`).join("")}<button data-page="${S.page + 1}" ${S.page === pages ? "disabled" : ""} aria-label="Next page">›</button></nav>` : ""}
    <p class="alert-cta"><button class="link" data-act="save-search">Save this search</button> to get new matches on WhatsApp the day they list.</p>
    <p class="legal-s">Listings, prices, developers and RERA numbers on this mock are samples. On the live site every project shows its MahaRERA registration and QR, and every resale home is visited by a OneSpace advisor before it goes live.</p>`;
}
function activeChips() {
  const f = S.f, c = [];
  f.nodes.forEach((n) => c.push(`<button data-rm="node:${n}">${OS.NODE[n].name}</button>`));
  if (f.min || f.max) c.push(`<button data-rm="price">${f.min ? F.inr(f.min) : "Any"} to ${f.max ? F.inr(f.max) : "Any"}</button>`);
  f.bhk.forEach((b) => c.push(`<button data-rm="bhk:${b}">${b === 4 ? "4+" : b} BHK</button>`));
  f.types.forEach((t) => c.push(`<button data-rm="type:${t}">${t}</button>`));
  f.status.forEach((t) => c.push(`<button data-rm="status:${t}">${t}</button>`));
  if (f.verified) c.push(`<button data-rm="verified">Verified only</button>`);
  if (f.carpet) c.push(`<button data-rm="carpet">${f.carpet}+ sq ft</button>`);
  if (f.owner) c.push(`<button data-rm="owner">Resale only</button>`);
  return c.join("");
}

/* ---------- map ---------- */
const HARBOUR = [[19.063, 72.998], [19.062, 73.011], [19.047, 73.017], [19.033, 73.018], [19.022, 73.019], [19.019, 73.039], [19.026, 73.059], [19.017, 73.077], [19.008, 73.095], [18.991, 73.121]];
const TRANS = [[19.063, 72.998], [19.076, 73.017], [19.103, 73.011], [19.117, 73.003], [19.158, 72.999]];
const METRO = [[19.019, 73.039], [19.03, 73.055], [19.04, 73.068], [19.047, 73.085], [19.06, 73.105]];
const ATAL = [[18.982, 73.003], [18.99, 72.93]];
const STN = [["Vashi", 19.063, 72.998], ["Sanpada", 19.062, 73.011], ["Nerul", 19.033, 73.018], ["Seawoods", 19.022, 73.019], ["Belapur", 19.019, 73.039], ["Kharghar", 19.026, 73.059], ["Mansarovar", 19.017, 73.077], ["Khandeshwar", 19.008, 73.095], ["Panvel", 18.991, 73.121], ["Turbhe", 19.076, 73.017], ["Kopar Khairane", 19.103, 73.011], ["Ghansoli", 19.117, 73.003], ["Airoli", 19.158, 72.999]];
const MSTN = [["Central Park", 19.03, 73.055], ["Kharghar sec 34", 19.04, 73.068], ["Pethpada", 19.047, 73.085], ["Pendhar", 19.06, 73.105]];
const AIRPORT = [18.992, 73.071];
let map, pinsReady = false, popEl, popTimer, hlId = null, mapType = store.get("os-maptype", "map");
async function initMap() {
  if (map) return;
  const el = $("#map"); if (!el) return;
  map = await OS.mapkit.create(el, { center: [19.05, 73.035], zoom: 12, minZoom: 10, maxZoom: 19, type: mapType, fullscreen: true });
  $(".mapcol").dataset.engine = map.engine;
  // context layers
  map.group("rail", [{ line: HARBOUR, color: "#2b5fae", opacity: .55 }, { line: TRANS, color: "#2b5fae", opacity: .55 }, ...STN.map(([n, a, b]) => ({ at: [a, b], html: `<div class="stn" title="${n} station"></div>` }))]);
  map.group("metro", [{ line: METRO, color: "#0f9d76", weight: 5, opacity: .7 }, ...MSTN.map(([n, a, b]) => ({ at: [a, b], html: `<div class="stn metro" title="${n} metro"></div>` }))]);
  map.group("air", [{ line: ATAL, color: "#6b7283", opacity: .6, dash: true }, { at: AIRPORT, html: `<div class="air">✈ NMIA airport</div>` }]);
  map.group("nodes", OS.NODES.map((n) => ({ at: [n.lat + 0.006, n.lon], html: `<div class="node-lbl">${n.name}</div>` })));
  Object.entries(S.layers).forEach(([k, on]) => map.toggle(k, on));
  // listing pins
  LIST.forEach((l) => map.pin(l.id, l.lat, l.lon, pinHTML(l), { enter: () => showPop(l), leave: hidePopSoon, click: () => go(`/home/${l.id}`) }));
  pinsReady = true;
  let lastDot = dotMode();
  map.on("zoomend", () => { const d = dotMode(); if (d !== lastDot) { lastDot = d; LIST.forEach((l) => map.setPin(l.id, pinHTML(l))); } });
  map.on("moveend", () => { if (S.move) { S.bounds = map.bounds(); S.page = 1; renderList(); } updateCount(); });
  map.on("movestart", hidePop);
  popEl = document.createElement("div"); popEl.className = "mpop"; popEl.hidden = true; $(".mapcol").append(popEl);
  popEl.addEventListener("mouseenter", () => clearTimeout(popTimer)); popEl.addEventListener("mouseleave", hidePopSoon);
  syncPins(true); renderEngine();
}
const dotMode = () => !!map && map.getZoom() < 13;
function pinHTML(l) {
  const cls = `${l.kind === "project" ? "project" : l.kind === "rent" ? "rent" : ""} ${S.seen.has(l.id) && l.kind !== "project" ? "seen" : ""} ${S.saved.has(l.id) ? "saved" : ""} ${hlId === l.id ? "hl" : ""}`;
  if (dotMode() && l.kind !== "project" && hlId !== l.id) return `<div class="dot-pin ${cls}"></div>`;
  return `<div class="pin ${cls}">${OS.pinLabel(l)}</div>`;
}
function syncPins(fit) {
  if (!map || !pinsReady) return;
  const vis = LIST.filter((l) => match(l, S.f, false)), ids = new Set(vis.map((l) => l.id));
  LIST.forEach((l) => map.showPin(l.id, ids.has(l.id)));
  if (fit && vis.length) {
    const was = S.move; S.move = false;
    if (JSON.stringify(S.f) === JSON.stringify(blank())) map.setView([19.05, 73.035], 12); else map.fit(vis.map((l) => [l.lat, l.lon]), { maxZoom: 15 });
    setTimeout(() => { S.move = was; S.bounds = was ? map.bounds() : null; renderList(); updateCount(); }, 450);
  }
  updateCount();
}
function updateCount() {
  const c = $(".m-count"), b = map?.bounds(); if (!c || !b) return;
  const all = LIST.filter((l) => match(l, S.f, false)), inView = all.filter((l) => b.contains([l.lat, l.lon])).length;
  c.textContent = `${F.n(inView)} of ${F.n(all.length)} homes in view`;
}
function setHL(id) {
  const prev = hlId; hlId = id; if (!map) return;
  [prev, id].forEach((k) => { if (k && OS.LID[k]) map.setPin(k, pinHTML(OS.LID[k]), k === id ? 1000 : 0); });
}
function showPop(l) {
  clearTimeout(popTimer); setHL(l.id);
  const pt = map.toPoint(l.lat, l.lon), W = $(".mapcol").clientWidth, H = $(".mapcol").clientHeight;
  const [bt, bc] = OS.badge(l);
  popEl.innerHTML = `<a href="#/home/${l.id}" class="pic" style="display:block">${pics(l)[0]}<span class="badge ${bc}">${esc(bt)}</span></a>${heart(l.id)}<div class="c-b"><div class="c-price"><b>${l.kind === "project" ? F.inr(l.price) + "+" : OS.priceLabel(l)}</b></div><div class="c-spec"><span><b>${l.bhk.join(", ") || "-"}</b> BHK</span><span><b>${F.n(l.carpet)}</b> sq ft</span></div><div class="c-addr">${esc(l.name)}, ${esc(l.nodeName)}</div><div class="c-act"><button class="btn sm ghost" data-connect="${l.id}">Connect</button><button class="btn sm pri" data-visit="${l.id}">Book a visit</button></div></div>`;
  popEl.hidden = false;
  const pw = 280, ph = popEl.offsetHeight || 300;
  let x = pt.x - pw / 2, y = pt.y - ph - 34;
  if (y < 56) y = pt.y + 14; x = Math.max(8, Math.min(W - pw - 8, x)); y = Math.max(8, Math.min(H - ph - 8, y));
  popEl.style.left = x + "px"; popEl.style.top = y + "px";
  $(`.card[data-id="${l.id}"]`)?.classList.add("hl");
}
function hidePopSoon() { clearTimeout(popTimer); popTimer = setTimeout(hidePop, 220); }
function hidePop() { if (!popEl) return; popEl.hidden = true; $$(".card.hl").forEach((c) => c.classList.remove("hl")); if (hlId) setHL(null); }
const MAPTYPES = [["map", "Map"], ["satellite", "Satellite"], ["terrain", "Terrain"]];
const typeSeg = (cur, attr = "data-maptype") => `<div class="m-type" role="group" aria-label="Map type">${MAPTYPES.map(([k, l]) => `<button ${attr}="${k}" class="${cur === k ? "on" : ""}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
function renderEngine() { const e = $(".m-engine"); if (!e || !map) return; e.textContent = map.engine === "google" ? "Google Maps" : OS.mapkit.config.googleMapsKey ? "Free map (Google key failed)" : "Free map · add a Google key to switch"; e.dataset.engine = map.engine; }
function mapUI() {
  return `<div class="map-ui"><div class="m-count">Loading map…</div>
    <div class="m-tools">${[["rail", "Rail", "#2b5fae"], ["metro", "Metro", "#0f9d76"], ["air", "Airport", "#6b7283"], ["nodes", "Nodes", "#0f172a"]].map(([k, l, c]) => `<button class="m-tool ${S.layers[k] ? "on" : ""}" data-layer="${k}"><i style="background:${c}"></i>${l}</button>`).join("")}</div>
    <div class="m-left">${typeSeg(mapType)}<span class="m-engine"></span></div>
    <label class="m-move"><input type="checkbox" data-move ${S.move ? "checked" : ""}> Search as I move the map</label>
    <div class="m-legend"><span><i style="background:var(--accent)"></i>New project</span><span><i style="background:var(--ink)"></i>Resale</span><span><i style="background:#fff;box-shadow:0 0 0 1.5px var(--ink)"></i>Rent</span></div>
    <div class="m-zoom"><button data-zoom="1" aria-label="Zoom in">+</button><button data-zoom="-1" aria-label="Zoom out">−</button></div></div>`;
}

/* ---------- SRP shell + bottom content ---------- */
function srpShell() {
  return `<div class="fbar" data-fbar>${filterBar()}</div>
  <div class="srp"><div class="mapcol"><div id="map" aria-label="Map of Navi Mumbai listings"></div>${mapUI()}</div><div class="listcol" data-list></div></div>
  <div class="below">${belowHTML()}</div>`;
}
function thumb(seed, kind) { const p = { seed, type: kind === "o" ? "Office" : "Apartment", floors: 18 + (seed % 14), towers: 1 + (seed % 3), name: "", nodeName: "", sector: 1, acres: 2, am: [] }; return seed % 2 ? A.elevation(p) : A.sitePlan(p); }
function belowHTML() {
  const top = OS.NODES.filter((n) => ["kharghar", "ulwe", "vashi", "nerul", "panvel", "belapur", "seawoods", "airoli"].includes(n.id));
  return `<section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Navi Mumbai housing market</p><h2 class="h2">What homes cost, node by node</h2></div><a class="btn ghost" href="#/reports">Market reports</a></div>
      <div class="nodecards">${top.map((n) => `<a class="nodecard" href="#/market/${n.id}"><b>${n.name}</b><span>${F.psf(n.psf)} / sq ft · <span class="up">+${n.yoy}%</span></span><span>${LIST.filter((l) => l.node === n.id && l.kind !== "rent").length} homes for sale</span></a>`).join("")}</div>
      <p class="legal-s">Sample rates for the mock, carpet area basis.</p></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Guides</p><h2 class="h2">Read before you buy</h2></div><a class="btn ghost" href="#/guides">All guides</a></div>
      <div class="g3">${OS.GUIDES.slice(0, 3).map(postCard).join("")}</div></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Research</p><h2 class="h2">Market reports</h2></div><a class="btn ghost" href="#/reports">All reports</a></div>
      <div class="g3">${OS.REPORTS.map(reportCard).join("")}</div></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Case studies</p><h2 class="h2">How buyers closed with OneSpace</h2></div><a class="btn ghost" href="#/stories">All stories</a></div>
      <div class="g3">${OS.CASES.map(caseCard).join("")}</div></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Questions buyers ask</p><h2 class="h2">Navi Mumbai real estate FAQ</h2></div></div>${faqHTML(OS.FAQ)}</div></section>
    ${seoGraph()}${footer()}`;
}
const postCard = (g, i = 0) => `<a class="post" href="#/guide/${g.id}"><div class="thumb">${thumb(1000 + g.id.length * 7 + i)}</div><span class="cat">${g.cat}</span><b>${esc(g.t)}</b><p>${esc(g.d)}</p><small>${g.m} min read</small></a>`;
const reportCard = (r) => `<a class="report" href="#/report/${r.id}"><span class="stat">${r.stat}</span><span class="statl">${r.statL}</span><b>${esc(r.t)}</b><p>${esc(r.d)}</p><span class="link">Read the report</span></a>`;
const caseCard = (c) => `<a class="case" href="#/stories"><span class="res">${esc(c.res)}</span><b class="h3">${esc(c.t)}</b><p>${esc(c.body)}</p><small>${esc(c.who)}</small></a>`;
const faqHTML = (list) => `<div class="faq">${list.map(([q, a], i) => `<details ${i ? "" : "open"}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
let seoTab = "buy";
function seoGraph() {
  const N = OS.NODES, top = ["kharghar", "ulwe", "vashi", "nerul", "panvel", "belapur"];
  const col = (h, links) => `<section><h5>${h}</h5>${links.map(([t, href, s]) => `<a href="${href}">${t}${s ? `<small>${s}</small>` : ""}</a>`).join("")}</section>`;
  const tabs = {
    buy: [col("Search by BHK", [1, 2, 3, 4].map((b) => [`${b === 4 ? "4+" : b} BHK flats for sale in Navi Mumbai`, `#/search/bhk-${b}`])), col("Homes by price", BUDGETS.map(([a, b, l]) => [`Flats ${/^(Under|Above)/.test(l) ? l[0].toLowerCase() + l.slice(1) : "from " + l} in Navi Mumbai`, `#/search/price-${a}-${b}`])), col("Property type", TYPES.map((t) => [`${t === "Plot" ? "Plots" : t === "Office" ? "Office space" : t === "Shop" ? "Shops" : t + "s"} for sale in Navi Mumbai`, `#/search/type-${t}`])), col("Popular searches", [["Ready to move flats in Navi Mumbai", "#/search/ready"], ["New launches near the airport", "#/search/airport"], ["2 BHK in Kharghar under ₹1 Cr", "#/search/2bhk-kharghar"], ["Flats near Kharghar metro", "#/homes/kharghar"], ["Sea and creek view homes", "#/search/view"], ["Resale flats with OC", "#/search/oc"]]), col("Homes for sale by node", N.map((n) => [`${n.name} homes for sale`, `#/homes/${n.id}`, F.psf(n.psf) + "/sq ft"])), col("Navi Mumbai housing market", top.map((id) => [`${OS.NODE[id].name} property prices`, `#/market/${id}`, "+" + OS.NODE[id].yoy + "%"])), col("New projects by developer", [...new Set(OS.PROJECTS.map((p) => p.dev))].map((d) => [`${d} projects`, `#/search/dev-${encodeURIComponent(d)}`]))],
    rent: [col("Rent by node", N.slice(0, 12).map((n) => [`Flats for rent in ${n.name}`, `#/rent/${n.id}`])), col("Rent by BHK", [1, 2, 3].map((b) => [`${b} BHK for rent in Navi Mumbai`, "#/rent"])), col("Popular", [["Furnished flats for rent", "#/rent"], ["Rentals near Kharghar metro", "#/rent/kharghar"], ["Rentals near the airport", "#/rent/ulwe"]])],
    new: [col("New projects by node", N.map((n) => [`New projects in ${n.name}`, `#/new-projects/${n.id}`])), col("By possession", [["New launches 2026", "#/new-projects"], ["Possession in 2027", "#/new-projects"], ["Ready to move projects", "#/search/ready"]]), col("All projects", OS.PROJECTS.slice(0, 14).map((p) => [p.name, `#/home/p-${p.id}`, p.nodeName]))],
    loans: [col("Home loans", [["Home loan EMI calculator", "#/loans"], ["How much loan can I get?", "#/guide/loan-eligibility"], ["Stamp duty in Navi Mumbai", "#/guide/stamp-duty"]]), col("Selling", [["Sell my flat in Navi Mumbai", "#/sell"], ["What is my home worth?", "#/sell"], ["List with OneSpace", "#/sell"]]), col("Learn", OS.GUIDES.map((g) => [g.t.split(":")[0], `#/guide/${g.id}`]))],
  };
  return `<section class="seo"><div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/">India</a><span>›</span><a href="#/">Maharashtra</a><span>›</span><a href="#/">Navi Mumbai</a>${S.f.nodes.length === 1 ? `<span>›</span><span style="color:var(--ink)">${OS.NODE[S.f.nodes[0]].name}</span>` : ""}</nav>
    <div class="seo-tabs" role="tablist">${[["buy", "Real estate"], ["rent", "Rentals"], ["new", "New projects"], ["loans", "Loans and selling"]].map(([k, l]) => `<button role="tab" class="${seoTab === k ? "on" : ""}" data-seotab="${k}">${l}</button>`).join("")}</div>
    <div class="seo-cols" data-seocols>${tabs[seoTab].join("")}</div></div></section>`;
}
function footer() {
  return `<footer class="foot"><div class="wrap"><div class="foot-g"><div><a class="logo" href="#/" style="display:flex;padding:0"><span class="mark"><i></i></span><span class="word">OneSpace<em>Realty</em></span></a><p class="mute" style="margin:12px 0 0;font-size:13.5px;line-height:1.6">Shreeji Plaza, Plot 24, Sector 25, Nerul, Navi Mumbai 400706<br>MahaRERA agent registration A51700038627<br>Mon to Sat, 10 am to 7 pm</p></div>
    <div><h5>Buy</h5><a href="#/">Homes for sale</a><a href="#/new-projects">New projects</a><a href="#/search/ready">Ready to move</a><a href="#/commercial">Commercial</a></div>
    <div><h5>Rent and sell</h5><a href="#/rent">Homes for rent</a><a href="#/sell">Sell your home</a><a href="#/loans">Home loans</a><a href="#/advisors">Find an advisor</a></div>
    <div><h5>Learn</h5><a href="#/guides">Guides</a><a href="#/reports">Market reports</a><a href="#/stories">Buyer stories</a><a href="#/market/kharghar">Locality markets</a></div>
    <div><h5>Company</h5><a href="#/">About OneSpace</a><a href="#/advisors">Careers</a><a href="#/">Privacy notice (DPDP)</a><a href="#admin">Admin</a></div></div>
    <div class="foot-b"><span>© 2026 OneSpace Realty · Design mock by Novembre · all listings and figures are samples</span><span>Map tiles © Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors</span></div></div></footer>`;
}

function renderList() { const el = $("[data-list]"); if (!el) return; el.innerHTML = listHTML(); }
function renderBar() { const el = $("[data-fbar]"); if (el) el.innerHTML = filterBar(); }
function refresh(fit = true) { S.page = 1; renderBar(); if (fit) { S.bounds = null; } renderList(); syncPins(fit); $(".seo") && ($(".seo").outerHTML = seoGraph()); }

/* ---------- property sheet (HDP) ---------- */
const DEST = [["NMIA airport", 18.992, 73.071], ["Vashi station", 19.063, 72.998], ["BKC, Mumbai", 19.066, 72.865], ["CBD Belapur", 19.019, 73.039], ["Panvel junction", 18.991, 73.121], ["Thane station", 19.186, 72.976]];
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180, s = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
const mins = (d) => Math.round(6 + d * 1.35 / 28 * 60);
const emi = (P, r, n) => { const m = r / 1200, k = n * 12; return P * m * (1 + m) ** k / ((1 + m) ** k - 1); };
function hdpHTML(l) {
  const p = l.kind === "project" ? OS.PROJECT[l.project] : null, n = OS.NODE[l.node], ad = OS.advisorFor(l.node);
  const ps = pics(l), [bt, bc] = OS.badge(l);
  const nearStn = STN.map(([nm, a, b]) => [nm, km(l.lat, l.lon, a, b)]).sort((x, y) => x[1] - y[1])[0];
  const walk = Math.max(18, Math.round(92 - nearStn[1] * 28)), transit = Math.max(22, Math.round(88 - nearStn[1] * 18));
  const price = l.price, loan = l.kind === "rent" ? 0 : price * 0.8, e = l.kind === "rent" ? 0 : emi(loan, 8.5, 20);
  const title = l.kind === "project" ? `${l.name}` : `${l.bhk[0]} BHK in ${l.name}`;
  const specs = p ? [[p.units.map((u) => u.label).join(", "), "configurations"], [`${F.n(l.carpet)}-${F.n(l.carpetTo)}`, "sq ft carpet"], [p.poss, "possession"]] : [[l.bhk[0], "BHK"], [F.n(l.carpet), "sq ft carpet"], [`${l.floor}/${l.floors}`, "floor"]];
  const tiles = p ? [["Ty", p.type, "Home type"], ["₹", F.psf(p.psf) + "/sq ft", "Carpet rate"], ["Tw", `${p.towers} towers · ${p.floors} floors`, "Project"], ["Ac", `${p.acres} acres`, "Land parcel"], ["Fc", p.facing, "Main facing"], ["RE", p.rera, "MahaRERA"]] : [["Ty", l.type, "Home type"], l.kind === "rent" ? ["₹", `₹${Math.round(l.price / l.carpet)} per sq ft a month`, "Rent rate"] : ["₹", F.psf(l.psf) + "/sq ft", "Carpet rate"], ["Ag", `${l.age} years old`, "Building age"], ["Fu", l.furnishing, "Furnishing"], ["Fc", l.facing, "Facing"], ["Pk", l.seed % 3 ? "1 covered" : "1 covered + 1 open", "Parking"]];
  const special = p ? [...p.tags, ...p.am.slice(0, 5)] : [l.furnishing, ...l.feats.filter((x) => !/furnished/i.test(x))];
  const desc = p ? `${p.name} is a ${p.status.toLowerCase()} ${p.type.toLowerCase()} project by ${p.dev} in Sector ${p.sector}, ${p.nodeName}, spread over ${p.acres} acres with ${p.towers} tower${p.towers > 1 ? "s" : ""} of ${p.floors} floors. Homes range from ${F.n(l.carpet)} to ${F.n(l.carpetTo)} sq ft of RERA carpet area, priced from ${F.inr(p.from)} all-in. ${n.blurb} The nearest station is ${nearStn[0]}, about ${nearStn[1].toFixed(1)} km away, and the new airport is roughly ${mins(km(l.lat, l.lon, ...AIRPORT))} minutes by car.` : `A ${l.furnishing.toLowerCase()} ${l.bhk[0]} BHK on the ${l.floor}${["th", "st", "nd", "rd"][l.floor % 10 > 3 || [11, 12, 13].includes(l.floor % 100) ? 0 : l.floor % 10]} floor of ${l.name}, a ${l.age}-year-old society in Sector ${l.sector}, ${l.nodeName}. ${F.n(l.carpet)} sq ft of carpet area, ${l.facing.toLowerCase()} facing, with ${l.feats.filter((x) => !/furnished/i.test(x)).slice(0, 3).map((x) => x.toLowerCase()).join(", ")}. ${n.blurb} ${nearStn[0]} station is ${nearStn[1].toFixed(1)} km away. A OneSpace advisor has visited the home and checked the share certificate, OC and society NOC.`;
  const ph = p ? [["Launch", "2024", Math.round(p.psf * 0.86)], ["Pre-launch phase 2", "2025", Math.round(p.psf * 0.93)], ["Current", "Dec 2026", p.psf]] : [[l.cut ? "Price cut" : "Listed", `${l.added || 1} day${l.added === 1 ? "" : "s"} ago`, l.price], ...(l.cut ? [["Listed", `${l.added + 18} days ago`, l.price + l.cut]] : []), ["Last sold", `${2026 - Math.max(2, Math.floor(l.age / 2))}`, Math.round(l.price * 0.78 / 1e5) * 1e5]];
  const trend = OS.trend(l.node);
  const sim = LIST.filter((x) => x.id !== l.id && x.node === l.node && x.kind === l.kind).slice(0, 4);
  const near = LIST.filter((x) => x.id !== l.id && x.node !== l.node && km(l.lat, l.lon, x.lat, x.lon) < 6 && x.kind !== "rent").slice(0, 4);
  return `<div class="hdp-scrim" data-close-hdp></div><div class="hdp" role="dialog" aria-label="${esc(title)}">
  <div class="hdp-top"><button class="round" data-close-hdp aria-label="Back to the map">‹</button><div class="mini"><b>${l.kind === "project" ? F.inr(l.price) + "+" : OS.priceLabel(l)}</b><span>${esc(title)} · ${esc(l.nodeName)}</span></div>
    <div class="acts"><button class="tbtn ${S.saved.has(l.id) ? "on" : ""}" data-save="${l.id}">${S.saved.has(l.id) ? "♥ Saved" : "♡ Save"}</button><button class="tbtn" data-act="share">Share</button><button class="tbtn" data-act="hide">Hide</button></div></div>
  <div class="media">${ps.slice(0, 5).map((s, i) => `<div data-light="${i}">${s}${i === 0 ? `<span class="tag">${esc(bt)}</span>` : ["", "Floor plan", "Elevation", "Site plan"][i] ? `<span class="tag">${["", "Floor plan", "Elevation", "Site plan"][i]}</span>` : ""}</div>`).join("")}<div data-light="4" style="cursor:crosshair">${sunSVG(l, 0.62)}<span class="tag">Sun study</span></div><button class="all" data-light="0">See all ${ps.length + 1} drawings</button></div>
  <div class="hdp-body"><div>
    <div class="status"><span class="badge live">${l.kind === "rent" ? "For rent" : l.kind === "project" ? l.status : "For sale"}</span>${bt !== l.status ? `<span class="badge ${bc}">${esc(bt)}</span>` : ""}${l.verified ? `<span class="badge new">OneSpace verified</span>` : ""}</div>
    <div class="sum"><div><div class="price tnum">${l.kind === "project" ? F.range(p.from, p.to) : OS.priceLabel(l)}</div><div class="addr">${esc(title)}, Sector ${l.sector}, ${esc(l.nodeName)}, Navi Mumbai</div></div>
      <div class="k">${specs.map(([v, k]) => `<div><b class="tnum">${v}</b><span>${k}</span></div>`).join("")}</div></div>
    ${e ? `<div class="emi-line">Est. EMI <b class="tnum">₹${F.n(e)}/mo</b><a href="#calc" data-scroll="calc">Check loan eligibility</a></div>` : `<div class="emi-line">Deposit about <b>₹${F.n(l.price * 3)}</b><span class="mute">3 months, sample</span></div>`}
    <div class="tiles">${tiles.map(([i, v, k]) => `<div class="tile"><span class="ic">${i}</span><div><small>${k}</small>${esc(v)}</div></div>`).join("")}</div>
    <section class="sec"><h2>What's special</h2><div class="tags">${special.map((s) => `<span>${esc(s)}</span>`).join("")}</div><p class="desc" style="margin-top:16px">${esc(desc)}</p>
      <div class="meta3"><div><b>${l.added || 1} days</b><span>on OneSpace</span></div><div><b>${F.n(l.views)}</b><span>views</span></div><div><b>${l.saves ?? Math.round(l.views / 9)}</b><span>saves</span></div><div><b>${2 + (l.seed % 6)}</b><span>visits this week</span></div></div></section>
    ${p ? unitsHTML(p) : ""}
    <section class="sec"><h2>Facts and features</h2><div class="ff">${factsHTML(l, p)}</div></section>
    ${p || l.kind !== "rent" ? `<section class="sec"><h2>MahaRERA</h2><div class="rera-box">${A.qr(l.seed, 92)}<div><b>${p ? p.rera : "Resale · society registered"}</b><small>${p ? "Scan to open the project on the MahaRERA site. Shown on every OneSpace project page, as the April 2025 circular requires." : "Share certificate, OC and society NOC checked by OneSpace. Papers shared on request."}</small>${p ? `<div style="margin-top:10px;font-size:14px">Construction ${p.progress}% complete<div class="prog"><i style="width:${p.progress}%"></i></div><span class="mute" style="font-size:12.5px">Last RERA quarterly update: Sep 2026 (sample)</span></div>` : ""}</div></div></section>` : ""}
    <section class="sec"><h2>Price history</h2><table class="tbl"><thead><tr><th>Event</th><th>Date</th><th class="r">${p ? "₹ / sq ft" : "Price"}</th></tr></thead><tbody>${ph.map(([ev, d, v]) => `<tr><td>${ev}</td><td>${d}</td><td class="r tnum">${p ? F.psf(v) : l.kind === "rent" ? "₹" + F.n(v) + "/mo" : F.inr(v)}</td></tr>`).join("")}</tbody></table>
      <div class="chart" style="margin-top:18px"><div style="display:flex;justify-content:space-between;font-size:14px"><b>${esc(l.nodeName)} average ₹ / sq ft</b><span class="mute">last 8 quarters · sample</span></div>${lineChart(trend)}</div></section>
    <section class="sec" id="calc"><h2>Monthly cost</h2>${l.kind === "rent" ? `<p class="desc">Rent ₹${F.n(l.price)} a month, maintenance about ₹${F.n(Math.round(l.carpet * 3.2))} a month (sample). Lock-in 11 months, deposit three months.</p>` : calcHTML(price)}</section>
    <section class="sec"><h2>Light and sun</h2><p class="desc" style="margin:0 0 12px">Move across the model: left to right is the day. Your home is the vermilion block. ${l.facing || p?.facing || "East"}-facing homes here get ${/(East)/.test(l.facing || p?.facing || "East") ? "morning sun and cool evenings" : "warm afternoon light"}.</p><div class="sunwrap" data-sun>${sunSVG(l, 0.62)}<div class="sunread"><span>Sun study · 19°N</span><b data-suntime>15:40</b><span data-sunaz>Azimuth 238°</span></div></div></section>
    <section class="sec"><h2>Getting around</h2><div class="two"><div class="travel">${DEST.map(([nm, a, b]) => { const d = km(l.lat, l.lon, a, b); return `<div><span>${nm}</span><b>${mins(d)} min · ${d.toFixed(1)} km</b></div>`; }).join("")}<span class="mute" style="font-size:12.5px">Car, off-peak, estimated</span></div>
      <div><div class="scores"><div class="score"><b>${walk}<small> /100</small></b><span>Walk score · ${walk > 70 ? "Very walkable" : walk > 50 ? "Somewhat walkable" : "Car-dependent"}</span></div><div class="score"><b>${transit}<small> /100</small></b><span>Transit · ${nearStn[0]} ${nearStn[1].toFixed(1)} km</span></div></div>
        <div class="near" style="margin-top:14px">${[["9", "Sunrise International School", "CBSE · Grades 1 to 12", 0.6], ["8", "Greenfield Public School", "SSC · Grades 1 to 10", 1.1], ["9", "Lifeline Multispeciality Hospital", "Hospital · 24×7", 1.4]].map(([r, nm, s, d]) => `<div><span class="rate">${r}</span><span>${nm}<small>${s}</small></span><span class="mute">${(d + (l.seed % 7) / 10).toFixed(1)} km</span></div>`).join("")}<span class="mute" style="font-size:12.5px;padding-top:6px">Sample places and ratings</span></div></div></div></section>
    <section class="sec"><h2>On the map</h2><div class="hmap-wrap"><div id="hdpMap" class="hmap" aria-label="Map of ${esc(l.name)}"></div><div class="hmap-ui">${typeSeg("satellite", "data-hmaptype")}<button class="m-tool" data-act="streetview">Street View</button></div></div><p class="mute" style="font-size:12.5px;margin:8px 0 0">Pin shows the approximate location (sample). Satellite and Street View come from Google on the staging build.</p></section>
    <section class="sec"><h2>About ${esc(n.name)}</h2><p class="desc">${esc(n.blurb)}</p><div class="two" style="margin-top:14px"><div><b style="font-size:14px">Good for</b><div class="tags" style="margin-top:8px">${n.good.map((g) => `<span style="background:var(--ok-soft);color:var(--ok)">${esc(g)}</span>`).join("")}</div></div><div><b style="font-size:14px">Worth checking</b><div class="tags" style="margin-top:8px">${n.watch.map((g) => `<span style="background:var(--cut-soft);color:var(--cut)">${esc(g)}</span>`).join("")}</div></div></div><a class="link" href="#/market/${n.id}" style="display:inline-block;margin-top:14px">${esc(n.name)} housing market</a></section>
    ${sim.length ? `<section class="sec"><h2>Similar homes in ${esc(n.name)}</h2><div class="grid">${sim.map(card).join("")}</div></section>` : ""}
    ${near.length ? `<section class="sec"><h2>Nearby homes</h2><div class="grid">${near.map(card).join("")}</div></section>` : ""}
    <section class="sec"><h2>Questions about this home</h2>${faqHTML([[`Is ${l.name} RERA registered?`, p ? `Yes. ${p.name} is registered with MahaRERA as ${p.rera} (sample number). The QR on this page opens the registration.` : `Resale homes are in completed, registered societies. OneSpace checks the OC and the share certificate before listing.`], [`What is the price per sq ft at ${l.name}?`, `About ${F.psf(l.psf)} per sq ft of carpet area (sample), against a ${n.name} average of ${F.psf(n.psf)}.`], [`How far is ${l.name} from the airport?`, `About ${mins(km(l.lat, l.lon, ...AIRPORT))} minutes by car, ${km(l.lat, l.lon, ...AIRPORT).toFixed(1)} km to Navi Mumbai International Airport.`]])}</section>
    <nav class="crumbs" style="margin-top:20px"><a href="#/">Navi Mumbai</a><span>›</span><a href="#/homes/${n.id}">${esc(n.name)}</a><span>›</span><a href="#/homes/${n.id}">Sector ${l.sector}</a><span>›</span><span style="color:var(--ink)">${esc(l.name)}</span></nav>
  </div>
  <aside class="side"><div class="agent"><span class="av">${ad.name[0]}</span><div><div class="nm">${ad.name}</div><div class="ar">OneSpace advisor for ${esc(n.name)}</div><div class="stars">★★★★★<small>${ad.reviews} reviews</small></div></div><button class="btn ghost wide" data-connect="${l.id}">Connect with ${ad.name.split(" ")[0]}</button></div>
    <div class="tour"><button class="btn pri wide" data-visit="${l.id}">Book a site visit<small>as early as tomorrow, 11:00 am</small></button></div>
    <p class="note">Free for buyers on new projects. We call from one number, never more than twice.</p></aside></div><div class="mcta"><button class="btn ghost" data-connect="${l.id}">Connect</button><button class="btn pri" data-visit="${l.id}">Book a visit</button></div></div>`;
}
function unitsHTML(p) {
  return `<section class="sec"><h2>Floor plans and prices</h2><div class="unit-tabs">${p.units.map((u, i) => `<button class="chip ${i ? "" : "on"}" data-unit="${i}">${u.label}</button>`).join("")}</div>
    <div class="two"><div class="plan-box" data-planbox>${A.floorPlan(p.units[0], p)}</div><table class="tbl"><thead><tr><th>Home</th><th>Carpet</th><th class="r">All-in price</th></tr></thead><tbody>${p.units.map((u, i) => `<tr class="click" data-unit="${i}"><td><b>${u.label}</b><div class="mute" style="font-size:12.5px">${u.left} left</div></td><td class="tnum">${F.n(u.carpet)} sq ft</td><td class="r tnum">${F.range(u.price, u.priceTo)}</td></tr>`).join("")}</tbody></table></div></section>`;
}
function factsHTML(l, p) {
  const row = (k, v) => `<div><span>${k}</span><b>${esc(v)}</b></div>`;
  if (p) return `<h4>Project</h4>${row("Developer", p.dev)}${row("Status", p.status)}${row("Possession (RERA)", p.poss)}${row("Towers", p.towers)}${row("Floors", p.floors)}${row("Total homes", F.n(p.total))}${row("Land parcel", p.acres + " acres")}${row("Parking", p.parking)}<h4>Amenities</h4>${p.am.map((a) => row(a, "Yes")).join("")}<h4>Financial</h4>${row("Starting price (all-in)", F.inr(p.from))}${row("Carpet rate", F.psf(p.psf) + "/sq ft")}${row("Stamp duty + registration", "about 7% (estimate)")}${row("GST", p.status === "Ready to move" ? "Not applicable (OC received)" : "5% on under-construction")}`;
  return `<h4>Interior</h4>${row("Bedrooms", l.bhk[0])}${row("Bathrooms", Math.max(1, l.bhk[0]))}${row("Carpet area", F.n(l.carpet) + " sq ft")}${row("Furnishing", l.furnishing)}${row("Balconies", 1 + (l.seed % 2))}<h4>Building</h4>${row("Society", l.name)}${row("Floor", `${l.floor} of ${l.floors}`)}${row("Building age", l.age + " years")}${row("Lift", "Yes")}${row("Power backup", l.seed % 3 ? "Common areas" : "Full")}${row("Facing", l.facing)}<h4>Papers</h4>${row("OC", "Received")}${row("Share certificate", "Checked by OneSpace")}${row("Society NOC", "Available on request")}${row("CIDCO transfer", "Leasehold, 60 years")}<h4>Financial</h4>${l.kind === "rent" ? row("Monthly rent", "₹" + F.n(l.price)) + row("Deposit", "3 months") : row("Price", F.inr(l.price)) + row("Carpet rate", F.psf(l.psf) + "/sq ft") + row("Maintenance", "₹" + F.n(Math.round(l.carpet * 3.2)) + "/mo") + row("Property tax", "₹" + F.n(Math.round(l.carpet * 9.5)) + "/yr")}`;
}
function lineChart(d) {
  const W = 640, H = 170, mn = Math.min(...d) * 0.97, mx = Math.max(...d) * 1.02, x = (i) => 30 + i * (W - 50) / (d.length - 1), y = (v) => H - 24 - (v - mn) / (mx - mn) * (H - 44);
  const q = ["Q1 25", "Q2 25", "Q3 25", "Q4 25", "Q1 26", "Q2 26", "Q3 26", "Q4 26"];
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price trend"><path d="M${x(0)} ${H - 24} ${d.map((v, i) => `L${x(i)} ${y(v)}`).join(" ")} L${x(d.length - 1)} ${H - 24}Z" fill="rgba(228,71,43,.09)"/><path d="M${d.map((v, i) => `${x(i)} ${y(v)}`).join(" L")}" fill="none" stroke="#e4472b" stroke-width="2.5" stroke-linejoin="round"/>${d.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="#e4472b" stroke-width="2"/><text x="${x(i)}" y="${H - 6}" font-size="11" fill="#7d8392" text-anchor="middle">${q[i]}</text>`).join("")}<text x="${x(7)}" y="${y(d[7]) - 10}" font-size="12" font-weight="700" fill="#0f172a" text-anchor="end">${F.psf(d[7])}</text></svg>`;
}
function calcHTML(price) {
  return `<div class="two"><div class="calc" data-calc data-price="${price}"><label><span>Home price <b data-o="p">${F.inr(price)}</b></span><input type="range" data-i="p" min="${Math.round(price * 0.6)}" max="${Math.round(price * 1.4)}" step="100000" value="${price}"></label><label><span>Down payment <b data-o="d">20%</b></span><input type="range" data-i="d" min="10" max="60" step="5" value="20"></label><label><span>Interest rate <b data-o="r">8.5%</b></span><input type="range" data-i="r" min="7" max="11" step="0.05" value="8.5"></label><label><span>Tenure <b data-o="n">20 years</b></span><input type="range" data-i="n" min="5" max="30" step="1" value="20"></label></div>
    <div><div class="calc-out"><svg class="donut" viewBox="0 0 42 42" data-donut></svg><div><span class="mute" style="font-size:13.5px">Monthly EMI</span><div class="big tnum" data-emi>₹0</div><span class="mute" style="font-size:13px" data-emi2></span></div></div><button class="btn pri wide" style="margin-top:12px" data-connect="loan">Get pre-approved</button><p class="mute" style="font-size:12.5px">Indicative only. Rates from partner banks vary with your profile.</p></div></div>`;
}
function calcUpdate(root) {
  const c = $("[data-calc]", root); if (!c) return; const v = (k) => +$(`[data-i=${k}]`, c).value;
  const P = v("p"), d = v("d"), r = v("r"), n = v("n"), loan = P * (1 - d / 100), m = emi(loan, r, n), tot = m * n * 12, int = tot - loan;
  $("[data-o=p]", c).textContent = F.inr(P); $("[data-o=d]", c).textContent = `${d}% · ${F.inr(P * d / 100)}`; $("[data-o=r]", c).textContent = `${r.toFixed(2)}%`; $("[data-o=n]", c).textContent = `${n} years`;
  $("[data-emi]", root).textContent = `₹${F.n(m)}`; $("[data-emi2]", root).textContent = `Loan ${F.inr(loan)} · interest ${F.inr(int)} over ${n} years`;
  const f = loan / tot, C = 2 * Math.PI * 15.9;
  $("[data-donut]", root).innerHTML = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="#f3d0c6" stroke-width="6"/><circle cx="21" cy="21" r="15.9" fill="none" stroke="#e4472b" stroke-width="6" stroke-dasharray="${f * C} ${C}" transform="rotate(-90 21 21)"/>`;
}
function sunSVG(l, x) { return `<svg viewBox="0 0 660 470" preserveAspectRatio="xMidYMid meet" aria-label="Sun study model">${A.heroModel(x)}</svg>`; }

/* ---------- connect + site visit ---------- */
const REF = () => `OS-${String(new Date().getFullYear() % 100)}${String(new Date().getMonth() + 1).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
function logLead(o) { const L = store.get("os-enq", []); L.unshift({ ...o, at: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) }); store.set("os-enq", L.slice(0, 30)); dispatchEvent(new Event("storage")); }
function modal(html, bind) {
  const s = document.createElement("div"); s.className = "modal-scrim"; s.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(s); const close = () => s.remove();
  s.addEventListener("click", (e) => { if (e.target === s || e.target.closest("[data-x]")) close(); });
  const k = (e) => { if (e.key === "Escape") { close(); removeEventListener("keydown", k); } }; addEventListener("keydown", k);
  bind?.($(".modal", s), close); $("input", s)?.focus(); return s;
}
const xBtn = `<button class="round" data-x aria-label="Close" style="width:36px;height:36px">×</button>`;
const consent = (what) => `<label class="consent"><input type="checkbox" name="c" checked><span>OneSpace may call, SMS or WhatsApp me about ${what}. Purpose: this enquiry only. I can withdraw consent any time.</span></label>`;
const validPh = (v) => /^[6-9]\d{9}$/.test(v.replace(/\D/g, ""));
function connect(id) {
  const l = OS.LID[id], ad = l ? OS.advisorFor(l.node) : OS.ADVISORS[3];
  const loan = id === "loan", gen = id === "advisor" || !l && !loan;
  const what = loan ? "a home loan" : l ? (l.kind === "project" ? l.name : `${l.bhk[0]} BHK in ${l.name}, ${l.nodeName}`) : "homes in Navi Mumbai";
  const msg = loan ? "I'd like to know how much home loan I can get and the best rate for me." : l ? `I'm interested in ${what}. Please share the latest price and availability.` : "I'm looking for a home in Navi Mumbai. Please call me.";
  modal(`<div class="modal-h"><div><h3>${loan ? "Get pre-approved" : gen ? "Talk to an advisor" : `Connect with ${ad.name.split(" ")[0]}`}</h3><p>${loan ? "Partner banks, one call, no spam." : `${ad.name} · OneSpace advisor${l ? ` for ${esc(l.nodeName)}` : ""} · replies in about 10 min`}</p></div>${xBtn}</div>
    <form class="modal-b" novalidate><label class="fld">Name<input class="inp" name="n" autocomplete="name" placeholder="Your full name"></label>
    <label class="fld">Mobile<span class="phone"><span>+91</span><input class="inp" name="ph" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit mobile"></span></label>
    <label class="fld">Email (optional)<input class="inp" name="em" type="email" autocomplete="email" placeholder="you@example.com"></label>
    <label class="fld">Message<textarea class="inp" name="m" rows="2">${esc(msg)}</textarea></label>
    ${loan ? "" : `<label class="check" style="font-size:14px;padding:0"><input type="checkbox" name="lo"> I'd also like home loan help</label>`}
    ${consent(loan ? "loan offers" : "this home")}<div class="err" aria-live="polite"></div></form>
    <div class="modal-f"><button class="btn pri wide" data-send>${loan ? "Get pre-approved" : "Connect"}</button><p class="fine">Mock: nothing leaves your browser. On the live site this goes to the sales team in under a minute.</p></div>`, (m, close) => {
    $("[data-send]", m).onclick = () => {
      const f = $("form", m), err = $(".err", m), n = f.n.value.trim(), ph = f.ph.value.replace(/\D/g, "");
      if (n.length < 2) return (err.textContent = "Please add your name.", f.n.focus());
      if (!validPh(ph)) return (err.textContent = "Please enter a 10-digit Indian mobile number.", f.ph.focus());
      if (!f.c.checked) return (err.textContent = "We need your consent before we can call.");
      const ref = REF();
      logLead({ ref, who: n, ph, kind: loan ? "Home loan" : "Enquiry", id: l?.project || null, name: l ? l.name : loan ? "Home loan" : "Advisor call", unit: l ? (l.kind === "project" ? OS.PROJECT[l.project].units[0].label : `${l.bhk[0]} BHK · ${l.nodeName}`) : "", visit: "", when: f.lo?.checked ? "Wants loan help" : "" });
      m.innerHTML = `<div class="done"><div class="tick"><svg width="30" height="30" viewBox="0 0 30 30"><path d="M7 15.5l5.5 5.5L23 10"/></svg></div><h3>Sent. ${esc(ad.name.split(" ")[0])} will call you shortly.</h3><p>Usually within 10 minutes, from our office number ending 4410. You'll also get the details on WhatsApp.</p>
        <div class="receipt"><div><span>Reference</span><b>${ref}</b></div><div><span>About</span><b>${esc(what)}</b></div><div><span>Mobile</span><b>+91 ${ph.slice(0, 5)} ${ph.slice(5)}</b></div></div></div>
        <div class="modal-f">${l ? `<button class="btn pri wide" data-visit="${l.id}">Also book a site visit</button>` : ""}<button class="btn ghost wide" data-x>Done</button><a class="link" href="#admin" style="text-align:center;font-size:14px" data-x>See how this lands in Admin</a></div>`;
    };
  });
}
function visit(id) {
  const l = OS.LID[id]; if (!l) return; const p = l.kind === "project" ? OS.PROJECT[l.project] : null;
  const days = Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; });
  const slots = ["10:30 am", "11:30 am", "12:30 pm", "3:00 pm", "4:30 pm", "6:00 pm"];
  const off = (i) => (l.seed + i) % 5 === 0; let st = { d: 0, s: [1, 2, 3, 0].find((i) => !off(i)), how: "In person", u: 0 };
  const dayStr = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  modal(`<div class="modal-h"><div><div class="steps"><span class="on">1 · Pick a time</span><span>2 · Your details</span><span>3 · Done</span></div><h3 style="margin-top:6px">Book a site visit</h3><p>${esc(p ? p.name : `${l.bhk[0]} BHK in ${l.name}`)}, ${esc(l.nodeName)}</p></div>${xBtn}</div>
    <div class="modal-b" data-step>
      <div class="seg" style="justify-self:start">${["In person", "Video call"].map((h, i) => `<button class="${i ? "" : "on"}" data-how="${h}">${h}</button>`).join("")}</div>
      <div class="days">${days.map((d, i) => `<button class="${i ? "" : "on"}" data-day="${i}"><small>${d.toLocaleDateString("en-IN", { weekday: "short" })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("en-IN", { month: "short" })}</small></button>`).join("")}</div>
      <div class="slots">${slots.map((s, i) => `<button class="${i === st.s ? "on" : ""}" data-slot="${i}" ${off(i) ? "disabled" : ""}>${s}</button>`).join("")}</div>
      ${p ? `<label class="fld">Home you want to see<select class="inp" data-u>${p.units.map((u, i) => `<option value="${i}">${u.label} · ${F.n(u.carpet)} sq ft · from ${F.inr(u.price)}</option>`).join("")}</select></label>` : ""}
      <label class="check" style="font-size:14px;padding:0"><input type="checkbox" data-pick> Pick me up (free within Navi Mumbai)</label></div>
    <div class="modal-f"><button class="btn pri wide" data-next>Continue</button><p class="fine" style="text-align:center">Free, and you can reschedule on WhatsApp.</p></div>`, (m, close) => {
    m.addEventListener("click", (e) => {
      const d = e.target.closest("[data-day]"), s = e.target.closest("[data-slot]"), h = e.target.closest("[data-how]");
      if (d) { st.d = +d.dataset.day; $$("[data-day]", m).forEach((x) => x.classList.toggle("on", x === d)); }
      if (s) { st.s = +s.dataset.slot; $$("[data-slot]", m).forEach((x) => x.classList.toggle("on", x === s)); }
      if (h) { st.how = h.dataset.how; $$("[data-how]", m).forEach((x) => x.classList.toggle("on", x === h)); }
    });
    $("[data-next]", m).onclick = () => {
      st.u = +($("[data-u]", m)?.value || 0); st.pick = $("[data-pick]", m)?.checked;
      const when = `${dayStr(days[st.d])}, ${slots[st.s]}`;
      $(".steps", m).innerHTML = `<span>1 · Pick a time</span><span class="on">2 · Your details</span><span>3 · Done</span>`;
      $("[data-step]", m).innerHTML = `<div class="receipt"><div><span>When</span><b>${when}</b></div><div><span>How</span><b>${st.how}${st.pick ? " · with pick-up" : ""}</b></div></div>
        <label class="fld">Name<input class="inp" name="n" autocomplete="name"></label><label class="fld">Mobile<span class="phone"><span>+91</span><input class="inp" name="ph" inputmode="numeric" maxlength="10" autocomplete="tel-national"></span></label>${consent("this visit")}<div class="err" aria-live="polite"></div>`;
      $("[data-step]", m).querySelector("input").focus();
      const b = $("[data-next]", m); b.textContent = "Confirm visit";
      b.onclick = () => {
        const sc = $("[data-step]", m), n = $("[name=n]", sc).value.trim(), ph = $("[name=ph]", sc).value.replace(/\D/g, ""), err = $(".err", sc);
        if (n.length < 2) return (err.textContent = "Please add your name.");
        if (!validPh(ph)) return (err.textContent = "Please enter a 10-digit Indian mobile number.");
        if (!$("[name=c]", sc).checked) return (err.textContent = "We need your consent to confirm the visit.");
        const ref = REF(), ad = OS.advisorFor(l.node);
        logLead({ ref, who: n, ph, kind: "Site visit", id: p?.id || null, name: l.name, unit: p ? p.units[st.u].label : `${l.bhk[0]} BHK · ${l.nodeName}`, visit: `${days[st.d].getDate()} ${days[st.d].toLocaleDateString("en-IN", { month: "short" })}, ${slots[st.s]}`, when: st.how + (st.pick ? ", pick-up" : "") });
        m.innerHTML = `<div class="done"><div class="tick"><svg width="30" height="30" viewBox="0 0 30 30"><path d="M7 15.5l5.5 5.5L23 10"/></svg></div><div class="steps"><span>1 · Pick a time</span><span>2 · Your details</span><span class="on">3 · Done</span></div><h3>Your visit is booked, ${esc(n.split(" ")[0])}</h3><p>${esc(ad.name)} will meet you${st.how === "Video call" ? " on a video call" : " at the site"} and confirm on WhatsApp an hour before.</p>
          <div class="receipt"><div><span>Reference</span><b>${ref}</b></div><div><span>Home</span><b>${esc(p ? p.name + " · " + p.units[st.u].label : l.name)}</b></div><div><span>When</span><b>${when}</b></div><div><span>Advisor</span><b>${esc(ad.name)}</b></div></div></div>
          <div class="modal-f"><button class="btn ghost wide" data-act="ics">Add to calendar</button><button class="btn dark wide" data-x>Done</button><a class="link" href="#admin" style="text-align:center;font-size:14px" data-x>See how this lands in Admin</a></div>`;
      };
    };
  });
}

/* ---------- content pages ---------- */
const P = {};
P.market = (id) => {
  const n = OS.NODE[id]; if (!n) return P.missing();
  const t = OS.trend(id), sale = LIST.filter((l) => l.node === id && l.kind !== "rent"), byB = [1, 2, 3, 4].map((b) => [b, sale.filter((l) => l.kind === "resale" && l.bhk[0] === b)]).filter(([, x]) => x.length);
  const nb = OS.NODES.filter((x) => x.id !== id).map((x) => [x, km(n.lat, n.lon, x.lat, x.lon)]).sort((a, b) => a[1] - b[1]).slice(0, 6);
  setMeta(`${n.name} Property Prices & Housing Market, Dec 2026 | OneSpace`, `Average ${n.name} property price is ${F.psf(n.psf)} per sq ft, up ${n.yoy}% in a year. Trends, prices by BHK and homes for sale.`, { "@type": "Place", name: `${n.name}, Navi Mumbai` });
  return `<div class="wrap page"><nav class="crumbs"><a href="#/">Navi Mumbai</a><span>›</span><span>${n.name}</span><span>›</span><span style="color:var(--ink)">Housing market</span></nav><h1>${n.name} housing market</h1>
    <div class="kpis"><div class="kpi"><span>Average price</span><b>${F.psf(n.psf)}</b><small>per sq ft carpet</small></div><div class="kpi"><span>One-year change</span><b style="color:var(--ok)">+${n.yoy}%</b><small>Dec 2025 to Dec 2026</small></div><div class="kpi"><span>Homes for sale</span><b>${sale.length}</b><small><a class="link" href="#/homes/${id}">See them on the map</a></small></div><div class="kpi"><span>Days to sell</span><b>${38 + (n.psf % 30)}</b><small>median, resale</small></div></div>
    <div class="two"><div class="panel"><b>Average ₹ / sq ft, last 8 quarters</b>${lineChart(t)}</div><div class="panel"><b>Prices by size</b><table class="tbl" style="margin-top:10px"><thead><tr><th>Home</th><th>Typical carpet</th><th class="r">Typical resale price</th></tr></thead><tbody>${byB.map(([b, x]) => { const a = x.reduce((s, l) => s + l.price, 0) / x.length, c = x.reduce((s, l) => s + l.carpet, 0) / x.length; return `<tr class="click" data-goto="#/homes/${id}"><td><b>${b === 4 ? "4+" : b} BHK</b></td><td>${F.n(c)} sq ft</td><td class="r">${F.inr(a)}</td></tr>`; }).join("")}</tbody></table></div></div>
    <section class="sec" style="margin-top:28px"><h2>Living in ${n.name}</h2><p class="desc">${esc(n.blurb)}</p><div class="two" style="margin-top:14px"><div class="travel">${n.near.map(([a, b]) => `<div><span>${esc(a)}</span><b style="font-weight:500;color:var(--ink-2)">${esc(b)}</b></div>`).join("")}</div><div><b>Good for</b><div class="tags" style="margin:8px 0 14px">${n.good.map((g) => `<span>${esc(g)}</span>`).join("")}</div><b>Worth checking</b><div class="tags" style="margin-top:8px">${n.watch.map((g) => `<span>${esc(g)}</span>`).join("")}</div></div></div></section>
    <section class="sec"><h2>Homes for sale in ${n.name}</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${sale.slice(0, 6).map(card).join("")}</div><a class="btn" href="#/homes/${id}" style="margin-top:18px">See all ${sale.length} on the map</a></section>
    <section class="sec"><h2>Nearby markets</h2><div class="nodecards">${nb.map(([x, d]) => `<a class="nodecard" href="#/market/${x.id}"><b>${x.name}</b><span>${F.psf(x.psf)} / sq ft · <span class="up">+${x.yoy}%</span></span><span>${d.toFixed(1)} km away</span></a>`).join("")}</div></section>
    <section class="sec"><h2>${n.name} property FAQ</h2>${faqHTML([[`What is the property rate in ${n.name}?`, `About ${F.psf(n.psf)} per sq ft of carpet area in this mock, up ${n.yoy}% over the last year.`], [`Is ${n.name} a good place to buy?`, `${n.good.join(", ")}. Worth checking: ${n.watch.join(", ").toLowerCase()}.`], [`How many homes are for sale in ${n.name}?`, `${sale.length} on OneSpace right now (sample), across new projects and resale.`]])}</section>
    <p class="legal-s">Sample figures for the mock.</p></div>${footer()}`;
};
P.guides = () => { setMeta("Guides for Navi Mumbai home buyers | OneSpace", "Locality guides, buyer basics, RERA and legal, NRI and home loan guides for Navi Mumbai."); const cats = [...new Set(OS.GUIDES.map((g) => g.cat))]; return `<div class="wrap page"><p class="eyebrow">Learning centre</p><h1>Resources for every step of buying in Navi Mumbai</h1><div class="chips" style="margin:22px 0 30px">${cats.map((c) => `<span class="chip" style="display:inline-flex;align-items:center">${c}</span>`).join("")}</div><div class="g3">${OS.GUIDES.map(postCard).join("")}</div></div>${footer()}`; };
P.guide = (id) => {
  const g = OS.GUIDES.find((x) => x.id === id); if (!g) return P.missing();
  const rel = g.node ? LIST.filter((l) => l.node === g.node && l.kind !== "rent").slice(0, 3) : LIST.filter((l) => l.kind === "project").slice(0, 3);
  const H = ["The short answer", "What to look at first", "Prices and what they include", "Common mistakes", "How OneSpace helps"];
  setMeta(`${g.t} | OneSpace guides`, g.d, { "@type": "Article", headline: g.t, author: { "@type": "Organization", name: "OneSpace Realty" }, datePublished: "2026-12-10" });
  return `<div class="wrap page"><nav class="crumbs"><a href="#/guides">Guides</a><span>›</span><span>${g.cat}</span></nav><h1>${esc(g.t)}</h1><div class="byline"><span class="av">S</span><span>Sana Shaikh, OneSpace advisor · Updated 10 Dec 2026 · ${g.m} min read</span></div>
  <div class="article"><nav class="toc"><b>On this page</b>${H.map((h, i) => `<a href="#/guide/${id}" data-scroll="h${i}">${h}</a>`).join("")}</nav><div class="prose">
    <div class="tldr" id="h0"><b>The short answer</b>${esc(g.d)} This summary sits at the top of every guide so search engines and AI assistants can quote it directly.</div>
    ${H.slice(1).map((h, i) => `<h2 id="h${i + 1}">${h}</h2><p>${["Start with the carpet area and the all-in price, not the brochure. Ask for the RERA registration and check the possession date against the developer's promise. In Navi Mumbai, check the CIDCO lease status too.", "Prices on OneSpace are all-in starting prices: floor rise and parking are included where a developer charges them. Stamp duty, registration and GST are extra and shown separately on every project page.", "Buyers most often compare super built-up areas across projects, skip the society papers on resale, and underestimate the time a home loan takes. Each of these costs money later.", "An advisor who works one node shortlists homes against your commute, budget and school needs, books the visits, and stays with you until possession. For new projects it costs you nothing."][i]}</p>`).join("")}
    <h2>Homes to look at</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr));font-size:15px">${rel.map(card).join("")}</div>
    <h2>Questions</h2>${faqHTML(OS.FAQ.slice(0, 3))}</div></div></div>${footer()}`;
};
P.reports = () => { setMeta("Navi Mumbai real estate market reports | OneSpace", "Quarterly housing market reports, rental yields and new launch trackers for Navi Mumbai."); return `<div class="wrap page"><p class="eyebrow">Research</p><h1>Navi Mumbai market reports</h1><p class="lede">Built from OneSpace listings, MahaRERA filings and closed deals. Published every quarter.</p><div class="g3" style="margin-top:32px">${OS.REPORTS.map(reportCard).join("")}</div></div>${footer()}`; };
P.report = (id) => {
  const r = OS.REPORTS.find((x) => x.id === id) || OS.REPORTS[0], ns = [...OS.NODES].sort((a, b) => b.psf - a.psf), mx = ns[0].psf;
  setMeta(`${r.t} | OneSpace research`, r.d, { "@type": "Report", name: r.t });
  return `<div class="wrap page"><nav class="crumbs"><a href="#/reports">Reports</a><span>›</span><span style="color:var(--ink)">${esc(r.t)}</span></nav><h1>${esc(r.t)}</h1><p class="lede">${esc(r.d)}</p>
    <div class="kpis"><div class="kpi"><span>Average carpet rate</span><b>₹15,400</b><small>+7.4% year on year</small></div><div class="kpi"><span>New launches</span><b>142</b><small>+18% on 2025</small></div><div class="kpi"><span>Unsold inventory</span><b>14 months</b><small>down from 17</small></div><div class="kpi"><span>Airport belt share</span><b>38%</b><small>of all launches</small></div></div>
    <div class="panel"><b>Average ₹ / sq ft by node</b><div style="display:grid;gap:8px;margin-top:14px">${ns.map((n) => `<a href="#/market/${n.id}" style="display:grid;grid-template-columns:140px 1fr 90px;gap:12px;align-items:center;font-size:14px"><span>${n.name}</span><span style="height:12px;border-radius:99px;background:var(--paper-2);overflow:hidden"><i style="display:block;height:100%;width:${n.psf / mx * 100}%;background:linear-gradient(90deg,#f29a7f,#e4472b);border-radius:99px"></i></span><b class="tnum" style="text-align:right">${F.psf(n.psf)}</b></a>`).join("")}</div></div>
    <div style="display:flex;gap:10px;margin-top:22px"><button class="btn pri" data-connect="advisor">Talk to the research team</button><button class="btn ghost" data-act="pdf">Download PDF</button></div><p class="legal-s">Sample figures for the mock.</p></div>${footer()}`;
};
P.stories = () => { setMeta("Buyer stories and case studies | OneSpace", "How Navi Mumbai buyers and sellers closed with OneSpace."); return `<div class="wrap page"><p class="eyebrow">Case studies</p><h1>How buyers closed with OneSpace</h1><div class="g3" style="margin-top:32px">${OS.CASES.map(caseCard).join("")}</div></div>${footer()}`; };
P.advisors = () => { setMeta("Find a OneSpace advisor in Navi Mumbai", "Local advisors for every node, with ratings and languages."); return `<div class="wrap page"><p class="eyebrow">Find an advisor</p><h1>One person who knows the node, from search to keys</h1><div class="advisors">${OS.ADVISORS.map((a) => `<div class="adv"><div class="top"><span class="av">${a.name[0]}</span><div><b>${a.name}</b><br><span class="stars">★★★★★<small>${a.rating} · ${a.reviews} reviews</small></span></div></div><small>${a.area.map((x) => OS.NODE[x].name).join(", ")} · since ${a.since} · ${a.deals} homes closed</small><small>Speaks ${a.langs}</small><button class="btn ghost sm" data-connect="advisor">Connect</button></div>`).join("")}</div><p class="legal-s">Sample advisors for the mock.</p></div>${footer()}`; };
P.loans = () => { setMeta("Home loan EMI calculator for Navi Mumbai | OneSpace", "Work out your EMI and loan eligibility, then get pre-approved by partner banks."); return `<div class="wrap page"><p class="eyebrow">Home loans</p><h1>Know your EMI before you visit</h1><p class="lede">Most buyers in Navi Mumbai borrow 75 to 80% of the price. Here's what that costs each month.</p><div class="panel" style="margin-top:28px" data-calcroot>${calcHTML(1e7)}</div></div>${footer()}`; };
P.sell = () => { setMeta("Sell your flat in Navi Mumbai | OneSpace", "List your Navi Mumbai home with OneSpace: verified buyers, visits booked into your calendar."); return `<div class="wrap page"><p class="eyebrow">Sell or rent out</p><h1>List your Navi Mumbai home with OneSpace</h1><p class="lede">An advisor visits, checks the papers, photographs and draws the home, and brings you buyers who have already been verified.</p><div class="g3" style="margin-top:28px">${[["Free valuation", "Your home's likely price from closed deals in your sector, within 24 hours."], ["Verified buyers only", "Every buyer has passed an OTP and a short call before they see your home."], ["Visits on your calendar", "You choose the slots. We bring the buyers and stay through the visit."]].map(([a, b]) => `<div class="report"><b style="margin:0">${a}</b><p>${b}</p></div>`).join("")}</div><button class="btn pri" style="margin-top:24px" data-connect="advisor">Get a free valuation</button></div>${footer()}`; };
P.saved = () => { const s = LIST.filter((l) => S.saved.has(l.id)); setMeta("Saved homes | OneSpace", ""); return `<div class="wrap page"><p class="eyebrow">Saved homes</p><h1>${s.length ? `You've saved ${s.length} home${s.length > 1 ? "s" : ""}` : "Nothing saved yet"}</h1>${s.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr));margin-top:28px">${s.map(card).join("")}</div>` : `<p class="lede">Tap the heart on any home and it lands here.</p><a class="btn pri" href="#/" style="margin-top:20px">Search the map</a>`}</div>${footer()}`; };
P.missing = () => `<div class="wrap page"><h1>That page has moved</h1><p class="lede">Try the map instead.</p><a class="btn pri" href="#/" style="margin-top:20px">Search homes</a></div>${footer()}`;

/* ---------- meta / schema (SEO groundwork) ---------- */
function setMeta(title, desc, extra) {
  document.title = title; $("meta[name=description]")?.setAttribute("content", desc || "");
  let s = $("#ld"); if (!s) { s = document.createElement("script"); s.type = "application/ld+json"; s.id = "ld"; document.head.append(s); }
  s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "RealEstateAgent", name: "OneSpace Realty", address: "Shreeji Plaza, Plot 24, Sector 25, Nerul, Navi Mumbai 400706", identifier: "MahaRERA A51700038627" }, ...(extra ? [extra] : [])] });
}

/* ---------- router ---------- */
let curHdp = null;
function go(path) { location.hash = path.startsWith("#") ? path : "#" + path; }
function applyRoute(seg) {
  const [a, b] = seg; const f = blank();
  if (a === "homes" && OS.NODE[b]) f.nodes = [b];
  else if (a === "rent") { f.mode = "rent"; if (OS.NODE[b]) f.nodes = [b]; }
  else if (a === "new-projects") { f.mode = "new"; if (OS.NODE[b]) f.nodes = [b]; }
  else if (a === "commercial") f.mode = "commercial";
  else if (a === "search" && b) {
    if (b.startsWith("bhk-")) f.bhk = [+b[4]];
    else if (b.startsWith("price-")) { const [, x, y] = b.split("-"); f.min = +x; f.max = +y; }
    else if (b.startsWith("type-")) { f.types = [b.slice(5)]; if (["Office", "Shop"].includes(f.types[0])) f.mode = "commercial"; }
    else if (b === "ready") f.status = ["Ready to move"];
    else if (b === "airport") { f.nodes = ["ulwe", "dronagiri", "panvel"]; f.mode = "new"; }
    else if (b === "2bhk-kharghar") { f.bhk = [2]; f.nodes = ["kharghar"]; f.max = 1e7; }
    else if (b === "view" || b === "oc") f.owner = true;
    else if (b.startsWith("dev-")) { f.mode = "new"; }
  } else return false;
  return f;
}
function route() {
  const raw = location.hash.replace(/^#\/?/, "");
  $$(".hdp, .hdp-scrim").forEach((e) => e.remove()); document.body.style.overflow = ""; curHdp = null;
  if (raw === "admin") return; // admin.js draws its own overlay
  const seg = raw.split("/").filter(Boolean);
  const srp = $("#srpView"), page = $("#pageView");
  $$(".hdr .nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#/" + seg.slice(0, 1).join("/") || (!seg.length && a.getAttribute("href") === "#/")));
  if (seg[0] === "home" && OS.LID[seg[1]]) {
    showSrp(); const l = OS.LID[seg[1]]; S.seen.add(l.id); save();
    document.body.insertAdjacentHTML("beforeend", hdpHTML(l)); document.body.style.overflow = "hidden"; mountHdp(l); curHdp = l.id;
    setMeta(`${l.kind === "project" ? l.name : `${l.bhk[0]} BHK in ${l.name}`}, Sector ${l.sector}, ${l.nodeName} | ${OS.priceLabel(l)} | OneSpace`, `${l.kind === "project" ? OS.PROJECT[l.project].units.map((u) => u.label).join(", ") : l.bhk[0] + " BHK"} in ${l.nodeName}, Navi Mumbai. ${F.n(l.carpet)} sq ft carpet, ${OS.priceLabel(l)}. RERA-checked, book a site visit online.`, { "@type": "RealEstateListing", name: l.name, url: location.href, offers: { "@type": "Offer", price: l.price, priceCurrency: "INR" }, address: { "@type": "PostalAddress", addressLocality: l.nodeName, addressRegion: "Maharashtra", addressCountry: "IN" }, geo: { "@type": "GeoCoordinates", latitude: +l.lat.toFixed(4), longitude: +l.lon.toFixed(4) } });
    return;
  }
  const f = seg.length ? applyRoute(seg) : blank();
  if (f) { const same = JSON.stringify(f) === JSON.stringify(S.f) && srp.dataset.on === "1"; if (!same) S.f = f; showSrp(); if (!same) { S.qtext = ""; refresh(true); } const nm = f.nodes.length === 1 ? OS.NODE[f.nodes[0]].name : "Navi Mumbai"; setMeta(`${nm} Real Estate & Homes for Sale | OneSpace Realty`, `Browse ${results(false).length} RERA-checked homes in ${nm}: map search, verified resale flats and new projects. Book a site visit online.`, { "@type": "WebSite", name: "OneSpace Realty", potentialAction: { "@type": "SearchAction", target: "https://onespacerealty.in/search?q={q}", "query-input": "required name=q" } }); return; }
  const view = { market: () => P.market(seg[1]), guides: P.guides, guide: () => P.guide(seg[1]), reports: P.reports, report: () => P.report(seg[1]), stories: P.stories, advisors: P.advisors, loans: P.loans, sell: P.sell, saved: P.saved }[seg[0]] || P.missing;
  srp.hidden = true; srp.dataset.on = "0"; page.hidden = false; page.innerHTML = view(); window.scrollTo(0, 0);
  if ($("[data-calcroot]")) calcUpdate($("[data-calcroot]"));
}
function showSrp() { const srp = $("#srpView"), page = $("#pageView"); if (srp.hidden || srp.dataset.on !== "1") { srp.hidden = false; srp.dataset.on = "1"; page.hidden = true; page.innerHTML = ""; setTimeout(() => map?.invalidate(), 30); } }
let hmap = null;
async function mountHdpMap(l) {
  const el = $("#hdpMap"); if (!el) return;
  hmap = await OS.mapkit.create(el, { center: [l.lat, l.lon], zoom: 16, minZoom: 11, maxZoom: 20, type: "satellite", gesture: "cooperative", fullscreen: true });
  if (!el.isConnected) return;
  hmap.pin("me", l.lat, l.lon, `<div class="pin ${l.kind === "project" ? "project" : ""} hl">${OS.pinLabel(l)}</div>`); hmap.showPin("me", true);
  hmap.group("stn", STN.map(([n, a, b]) => ({ at: [a, b], html: `<div class="stn" title="${n} station"></div>` }))); hmap.toggle("stn", true);
  hmap.group("air", [{ at: AIRPORT, html: `<div class="air">✈ NMIA airport</div>` }]); hmap.toggle("air", true);
}
function mountHdp(l) {
  hmap = null; mountHdpMap(l);
  const h = $(".hdp"); calcUpdate(h);
  h.addEventListener("scroll", () => $(".hdp-top", h).classList.toggle("stuck", h.scrollTop > 300), { passive: true });
  h.addEventListener("input", (e) => { if (e.target.matches("[data-calc] input")) calcUpdate(h); });
  const sun = $("[data-sun]", h);
  sun?.addEventListener("pointermove", (e) => { const r = sun.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); $("svg", sun).outerHTML = sunSVG(l, x); const m = 6 * 60 + x * 13 * 60; $("[data-suntime]", sun).textContent = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`; $("[data-sunaz]", sun).textContent = `Azimuth ${Math.round(100 + x * 160)}°`; });
  h.focus?.();
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target;
  const sv = t.closest("[data-save]"); if (sv) { e.preventDefault(); e.stopPropagation(); const id = sv.dataset.save; S.saved.has(id) ? S.saved.delete(id) : S.saved.add(id); save(); $$(`[data-save="${id}"]`).forEach((b) => { b.classList.toggle("on", S.saved.has(id)); if (b.classList.contains("tbtn")) b.textContent = S.saved.has(id) ? "♥ Saved" : "♡ Save"; }); map?.setPin(id, pinHTML(OS.LID[id])); return toast(S.saved.has(id) ? "Saved. We'll tell you if the price changes." : "Removed from saved homes"); }
  const cn = t.closest("[data-connect]"); if (cn) { e.preventDefault(); e.stopPropagation(); $$(".modal-scrim").forEach((m) => m.remove()); return connect(cn.dataset.connect); }
  const vi = t.closest("[data-visit]"); if (vi) { e.preventDefault(); e.stopPropagation(); $$(".modal-scrim").forEach((m) => m.remove()); return visit(vi.dataset.visit); }
  const sl = t.closest("[data-slide]"); if (sl) { e.preventDefault(); e.stopPropagation(); const s = sl.closest(".pic").querySelector(".slides"); s.scrollBy({ left: +sl.dataset.slide * s.clientWidth, behavior: RM ? "auto" : "smooth" }); return; }
  if (t.closest("[data-close-hdp]")) { e.preventDefault(); history.length > 1 && curHdp ? history.back() : go("/"); curHdp = null; return; }
  const lt = t.closest("[data-light]"); if (lt && curHdp) { const l = OS.LID[curHdp], ps = [...pics(l), sunSVG(l, 0.3)]; const lb = document.createElement("div"); lb.className = "lightbox"; lb.innerHTML = `<div class="lb-h"><b>${esc(l.name)} · drawings</b><button class="btn sm" style="border-color:#fff;color:#fff" data-lbx>Close</button></div><div class="lb-s">${ps.map((s) => `<div>${s}</div>`).join("")}</div>`; document.body.append(lb); const s = $(".lb-s", lb); requestAnimationFrame(() => (s.scrollLeft = s.clientWidth * +lt.dataset.light)); lb.addEventListener("click", (ev) => { if (ev.target.closest("[data-lbx]") || ev.target === lb) lb.remove(); }); return; }
  const un = t.closest("[data-unit]"); if (un && curHdp) { const p = OS.PROJECT[OS.LID[curHdp].project], i = +un.dataset.unit; $("[data-planbox]").innerHTML = A.floorPlan(p.units[i], p); $$(".unit-tabs .chip").forEach((c, k) => c.classList.toggle("on", k === i)); return; }
  const sc = t.closest("[data-scroll]"); if (sc) { e.preventDefault(); const el = document.getElementById(sc.dataset.scroll); el?.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" }); return; }
  const gt = t.closest("[data-goto]"); if (gt) return go(gt.dataset.goto);
  const cardEl = t.closest(".card"); if (cardEl && !t.closest("a,button")) { $$(".modal-scrim").forEach((m) => m.remove()); return go(`/home/${cardEl.dataset.id}`); }
  // filter bar
  const dr = t.closest("[data-drop]"); if (dr) { const d = $(`[data-d="${dr.dataset.drop}"]`); const on = d.classList.contains("on"); $$(".drop.on").forEach((x) => x.classList.remove("on")); if (!on) d.classList.add("on"); return; }
  if (t.closest("[data-close-drop]")) { $$(".drop.on").forEach((x) => x.classList.remove("on")); return; }
  const md = t.closest("[data-mode]"); if (md) { S.f.mode = md.dataset.mode; S.f.min = S.f.max = 0; return refresh(true); }
  const bu = t.closest("[data-budget]"); if (bu) { const [a, b] = bu.dataset.budget.split(","); S.f.min = +a; S.f.max = +b; return refreshKeep("price"); }
  const bh = t.closest("[data-bhk]"); if (bh) { const b = +bh.dataset.bhk; S.f.bhk = S.f.bhk.includes(b) ? S.f.bhk.filter((x) => x !== b) : [...S.f.bhk, b]; return refreshKeep("bhk"); }
  const stt = t.closest("[data-status]"); if (stt) { const v = stt.dataset.status; S.f.status = S.f.status.includes(v) ? S.f.status.filter((x) => x !== v) : [...S.f.status, v]; return refreshKeep("more"); }
  const ca = t.closest("[data-carpet]"); if (ca) { S.f.carpet = +ca.dataset.carpet; return refreshKeep("more"); }
  const nc = t.closest("[data-nodechip]"); if (nc) { const v = nc.dataset.nodechip; S.f.nodes = S.f.nodes.includes(v) ? S.f.nodes.filter((x) => x !== v) : [...S.f.nodes, v]; return refreshKeep("more", true); }
  const rs = t.closest("[data-reset]"); if (rs) { const k = rs.dataset.reset; if (k === "price") { S.f.min = S.f.max = 0; } else if (k === "bhk") S.f.bhk = []; else if (k === "type") S.f.types = []; else { const m = S.f.mode; S.f = blank(); S.f.mode = m; } $$(".drop.on").forEach((x) => x.classList.remove("on")); return refresh(k === "all"); }
  const rm = t.closest("[data-rm]"); if (rm) { const [k, v] = rm.dataset.rm.split(":"); if (k === "node") S.f.nodes = S.f.nodes.filter((x) => x !== v); else if (k === "price") S.f.min = S.f.max = 0; else if (k === "bhk") S.f.bhk = S.f.bhk.filter((x) => x !== +v); else if (k === "type") S.f.types = S.f.types.filter((x) => x !== v); else if (k === "status") S.f.status = S.f.status.filter((x) => x !== v); else S.f[k] = k === "carpet" ? 0 : false; return refresh(k === "node"); }
  const pg = t.closest("[data-page]"); if (pg) { S.page = +pg.dataset.page; renderList(); $(".listcol").scrollIntoView({ behavior: RM ? "auto" : "smooth" }); return; }
  const ly = t.closest("[data-layer]"); if (ly) { const k = ly.dataset.layer; S.layers[k] = !S.layers[k]; store.set("os-layers2", S.layers); ly.classList.toggle("on", S.layers[k]); map?.toggle(k, S.layers[k]); return; }
  const zm = t.closest("[data-zoom]"); if (zm) return map?.setZoom(map.getZoom() + +zm.dataset.zoom);
  const mt = t.closest("[data-maptype]"); if (mt) { mapType = mt.dataset.maptype; store.set("os-maptype", mapType); map?.setType(mapType); $$("[data-maptype]").forEach((b) => { b.classList.toggle("on", b === mt); b.setAttribute("aria-pressed", b === mt); }); return; }
  const st = t.closest("[data-seotab]"); if (st) { seoTab = st.dataset.seotab; $(".seo").outerHTML = seoGraph(); return; }
  const ac = t.closest("[data-acgo]"); if (ac) { e.preventDefault(); const [k, v] = ac.dataset.acgo.split(":"); $(".ac")?.classList.remove("on"); if (k === "node") { go(`/homes/${v}`); } else if (k === "home") go(`/home/${v}`); return; }
  const act = t.closest("[data-act]")?.dataset.act;
  if (act === "save-search") { const ss = store.get("os-searches", []); ss.unshift({ f: S.f, at: Date.now() }); store.set("os-searches", ss.slice(0, 10)); return toast("Search saved. New matches will come to you on WhatsApp."); }
  if (act === "all-area") { syncPins(true); return; }
  if (act === "share") { (navigator.clipboard?.writeText(location.href) || Promise.reject()).then(() => toast("Link copied"), () => toast(location.href)); return; }
  if (act === "streetview" && curHdp && hmap) { const l = OS.LID[curHdp]; hmap.streetView(l.lat, l.lon).then((r) => toast(r === "external" ? "Opened Street View in Google Maps" : r ? "Street View: drag to look around, Esc or the back arrow to return" : "No Street View imagery within 400 m of this home")); return; }
  const hmt = t.closest("[data-hmaptype]"); if (hmt && hmap) { hmap.setType(hmt.dataset.hmaptype); $$("[data-hmaptype]").forEach((b) => b.classList.toggle("on", b === hmt)); return; }
  if (act === "hide") { toast("We won't show you this home again (mock)"); return; }
  if (act === "ics") return toast("Calendar invite downloaded (mock)");
  if (act === "pdf") return toast("The PDF report would download here (mock)");
  if (!t.closest(".fb") && !t.closest(".q")) { $$(".drop.on").forEach((x) => x.classList.remove("on")); $(".ac")?.classList.remove("on"); }
});
function refreshKeep(which, fit) { renderList(); syncPins(!!fit); const was = which; renderBar(); $(`[data-d="${was}"]`)?.classList.add("on"); }
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches("[data-sort]")) { S.sort = t.value; S.page = 1; renderList(); }
  if (t.matches("[data-min],[data-max]")) { S.f.min = +$("[data-min]").value; S.f.max = +$("[data-max]").value; refreshKeep("price"); }
  if (t.matches("[data-type]")) { const v = t.dataset.type; S.f.types = t.checked ? [...S.f.types, v] : S.f.types.filter((x) => x !== v); refreshKeep("type"); }
  if (t.matches("[data-verified]")) { S.f.verified = t.checked; refreshKeep("more"); }
  if (t.matches("[data-owner]")) { S.f.owner = t.checked; refreshKeep("more"); }
  if (t.matches("[data-move]")) { S.move = t.checked; S.bounds = S.move ? map?.bounds() : null; renderList(); }
});
document.addEventListener("input", (e) => {
  if (!e.target.matches("[data-q] input")) return;
  const v = e.target.value.trim().toLowerCase(), ac = $("[data-ac]"); if (!v) { ac.classList.remove("on"); return; }
  const nodes = OS.NODES.filter((n) => n.name.toLowerCase().includes(v)).slice(0, 5), projs = OS.PROJECTS.filter((p) => p.name.toLowerCase().includes(v) || p.dev.toLowerCase().includes(v)).slice(0, 5);
  const pf = parse(v), hit = pf.bhk.length || pf.max || pf.min;
  ac.innerHTML = `${hit ? `<div class="grp">Search</div><button data-acq><span>${esc(e.target.value)}</span><small>${results(false).filter((l) => match(l, pf, false)).length} homes</small></button>` : ""}${nodes.length ? `<div class="grp">Nodes</div>${nodes.map((n) => `<button data-acgo="node:${n.id}"><span>${n.name}, Navi Mumbai</span><small>${LIST.filter((l) => l.node === n.id).length} homes</small></button>`).join("")}` : ""}${projs.length ? `<div class="grp">Projects</div>${projs.map((p) => `<button data-acgo="home:p-${p.id}"><span>${p.name}</span><small>${p.nodeName}</small></button>`).join("")}` : ""}`;
  ac.classList.toggle("on", !!ac.innerHTML);
});
document.addEventListener("submit", (e) => {
  if (!e.target.matches("[data-q]")) return; e.preventDefault();
  const q = e.target.q.value.trim(); S.qtext = q; $(".ac")?.classList.remove("on"); if (!q) return;
  const f = parse(q); S.f = f; if (location.hash.replace(/^#\/?/, "")) { history.replaceState(null, "", "#/"); } showSrp(); refresh(true); toast(`Showing ${F.n(results(false).length)} homes for “${q}”`);
});
document.addEventListener("pointerover", (e) => { const c = e.target.closest?.(".listcol .card"); if (!c || c.dataset.id === hlId) return; setHL(c.dataset.id); }, { passive: true });
document.addEventListener("pointerout", (e) => { const c = e.target.closest?.(".listcol .card"); if (c && !c.contains(e.relatedTarget)) setHL(null); }, { passive: true });
document.addEventListener("scroll", (e) => { const s = e.target; if (!s.classList?.contains("slides")) return; const i = Math.round(s.scrollLeft / s.clientWidth); s.parentElement.querySelectorAll(".dots i").forEach((d, k) => d.classList.toggle("on", k === i)); }, true);
addEventListener("keydown", (e) => { if (e.key === "Escape" && curHdp && !$(".modal-scrim") && !$(".lightbox")) { history.back(); curHdp = null; } if (e.key === "Enter" && e.target.matches?.(".card")) go(`/home/${e.target.dataset.id}`); });
addEventListener("hashchange", route);

/* ---------- boot ---------- */
$("#srpView").innerHTML = srpShell(); $("#srpView").dataset.on = "1"; badge();
addEventListener("os-map-authfail", async () => { if (!map || map.engine !== "google") return; map.destroy(); map = null; pinsReady = false; popEl?.remove(); await initMap(); toast("Google Maps key was refused, showing the free map"); });
initMap(); route(); if (!location.hash.replace(/^#\/?/, "")) { renderList(); }
})();
