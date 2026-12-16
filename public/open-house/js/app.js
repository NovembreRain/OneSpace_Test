/* OneSpace aggregator mock: router, state, views. Vanilla JS, no framework, so the whole site is ~60 KB. */
{
const F = OS.fmt, A = OS.art, P = OS.PROJECTS;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const main = $("#main");

const BUDGETS = [["Under ₹60 L", 0, 6e6], ["₹60 L – 1 Cr", 6e6, 1e7], ["₹1 – 1.5 Cr", 1e7, 1.5e7], ["₹1.5 – 2.5 Cr", 1.5e7, 2.5e7], ["₹2.5 Cr +", 2.5e7, 0]];
const STATUS = ["Ready to move", "Under construction", "New launch"];
const TYPES = ["Apartment", "Villa", "Plot", "Office", "Shop"];
const SORTS = [["rel", "Recommended"], ["pa", "Price: low to high"], ["pd", "Price: high to low"], ["psf", "Price per sq ft"], ["poss", "Possession: soonest"], ["new", "Newest listed"]];
const blank = () => ({ mode: "buy", nodes: [], bhk: [], min: 0, max: 0, status: [], types: [], poss: 0, amin: 0, amax: 0, amen: [], verified: false, q: "" });
const S = { f: blank(), text: "", sort: "rel", view: "split", shown: 8, saved: new Set(store.get("os-saved", [])), cmp: store.get("os-cmp", []), move: false, bounds: null, enq: store.get("os-enq", []) };

/* ---------- matching ---------- */
const possYear = (p) => (p.poss === "Ready" ? 2026 : Number(p.poss.slice(-4)));
function units(p, f = S.f) {
  if (f.mode === "rent") return null;
  if (!f.types.length && (f.mode === "commercial") !== (p.type === "Office" || p.type === "Shop")) return null;
  if (f.types.length && !f.types.includes(p.type)) return null;
  if (f.nodes.length && !f.nodes.includes(p.node)) return null;
  if (f.status.length && !f.status.includes(p.status)) return null;
  if (f.poss && possYear(p) > f.poss) return null;
  if (f.verified && !p.verified) return null;
  if (f.amen.length && !f.amen.every((a) => p.am.includes(a))) return null;
  if (f.q) { const hay = `${p.name} ${p.dev} ${p.nodeName} ${p.tags.join(" ")} ${p.type}`.toLowerCase(); if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return null; }
  const u = p.units.filter((u) => (!f.bhk.length || f.bhk.some((b) => (b === 4 ? u.bhk >= 4 : u.bhk === b))) && u.price >= f.min && (!f.max || u.price <= f.max) && (!f.amin || u.carpet >= f.amin) && (!f.amax || u.carpet <= f.amax));
  return u.length ? u : null;
}
function results(f = S.f, useBounds = true) {
  let r = P.map((p) => ({ p, u: units(p, f) })).filter((x) => x.u);
  if (useBounds && S.move && S.bounds) { const [x0, y0, x1, y1] = S.bounds; r = r.filter(({ p }) => { const [x, y] = A.P(p.lat, p.lon); return x >= x0 && x <= x1 && y >= y0 && y <= y1; }); }
  const lo = (x) => Math.min(...x.u.map((u) => u.price));
  const s = { rel: (a, b) => b.p.verified - a.p.verified || a.p.added - b.p.added, pa: (a, b) => lo(a) - lo(b), pd: (a, b) => lo(b) - lo(a), psf: (a, b) => a.p.psf - b.p.psf, poss: (a, b) => possYear(a.p) - possYear(b.p), new: (a, b) => a.p.added - b.p.added }[S.sort];
  return r.sort(s);
}
const count = (f) => results(f, false).reduce((n, x) => n + x.u.reduce((m, u) => m + u.left, 0), 0);

/* ---------- natural-language query ---------- */
const ALIAS = { cbd: "belapur", belapur: "belapur", kopar: "koparkhairane", "kopar khairane": "koparkhairane", panvel: "panvel", "new panvel": "panvel", seawoods: "seawoods", "sea woods": "seawoods" };
function parse(text) {
  const t = ` ${text.toLowerCase().replace(/,/g, " ")} `, f = blank(), toks = [];
  const nodes = new Set();
  for (const n of OS.NODES) if (t.includes(n.name.toLowerCase()) || t.includes(` ${n.id} `)) nodes.add(n.id);
  for (const [k, v] of Object.entries(ALIAS)) if (t.includes(k)) nodes.add(v);
  f.nodes = [...nodes]; f.nodes.forEach((n) => toks.push(OS.NODE[n].name));
  for (const m of t.matchAll(/(\d)\s*(?:bhk|bed|bhks|rk)/g)) f.bhk.push(Math.min(4, Number(m[1])));
  if (/\bstudio\b/.test(t)) f.bhk.push(1);
  f.bhk = [...new Set(f.bhk)]; f.bhk.forEach((b) => toks.push(`${b}${b === 4 ? "+" : ""} BHK`));
  const amt = (n, u) => { n = parseFloat(n); u = (u || "").trim(); if (/^c/.test(u)) return n * 1e7; if (/^(l|lac|lakh)/.test(u)) return n * 1e5; return n < 20 ? n * 1e7 : n * 1e5; };
  let m = t.match(/between\s*₹?\s*([\d.]+)\s*(cr|crore|l|lac|lakhs?)?\s*(?:and|to|-)\s*₹?\s*([\d.]+)\s*(cr|crore|l|lac|lakhs?)?/);
  if (m) { f.min = amt(m[1], m[2] || m[4]); f.max = amt(m[3], m[4]); toks.push(`${F.inr(f.min)} – ${F.inr(f.max).replace("₹", "")}`); }
  else {
    m = t.match(/(?:under|below|less than|upto|up to|within|max|budget|<)\s*(?:of\s*)?₹?\s*([\d.]+)\s*(cr|crore|l|lac|lakhs?)?/); if (m) { f.max = amt(m[1], m[2]); toks.push(`Under ${F.inr(f.max)}`); }
    m = t.match(/(?:above|over|more than|min|starting|from)\s*₹?\s*([\d.]+)\s*(cr|crore|l|lac|lakhs?)/); if (m) { f.min = amt(m[1], m[2]); toks.push(`Over ${F.inr(f.min)}`); }
  }
  if (/ready|rtm|move in|immediate/.test(t)) f.status.push("Ready to move");
  if (/under construction|\buc\b|under-construction/.test(t)) f.status.push("Under construction");
  if (/new launch|launch|pre-launch|prelaunch/.test(t)) f.status.push("New launch");
  f.status.forEach((s) => toks.push(s));
  const ty = [["Villa", /villa|bungalow|row house/], ["Plot", /\bplots?\b|\bland\b/], ["Office", /office/], ["Shop", /\bshops?\b|retail|showroom/], ["Apartment", /flat|apartment/]];
  for (const [k, re] of ty) if (re.test(t)) f.types.push(k);
  f.types.forEach((x) => toks.push(x));
  if (f.types.some((x) => x === "Office" || x === "Shop") || /commercial/.test(t)) f.mode = "commercial";
  m = t.match(/(?:by|before|possession(?: in)?)\s*(20\d\d)/); if (m) { f.poss = Number(m[1]); toks.push(`Possession by ${m[1]}`); }
  const kw = ["metro", "creek", "lake", "hill", "golf", "airport", "nmia", "station", "garden", "bay"].filter((k) => t.includes(k));
  if (kw.length) { f.q = kw.map((k) => (k === "airport" ? "nmia" : k)).join(" "); kw.forEach((k) => toks.push(`Near ${k}`)); }
  return { f, toks };
}

/* ---------- small helpers ---------- */
let tok = 0;
function bar(on) { const b = $("#bar"); if (on) { b.className = ""; void b.offsetWidth; b.className = "go"; } else b.className = "done"; }
function toast(msg) { $(".toast")?.remove(); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function tween(el, to) { if (!el) return; const from = Number(el.dataset.v || 0); el.dataset.v = to; if (RM) { el.textContent = F.n(to); return; } const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 600), e = 1 - (1 - k) ** 4; el.textContent = F.n(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function saveState() { store.set("os-saved", [...S.saved]); store.set("os-cmp", S.cmp); updateNav(); }
function updateNav() {
  const h = location.hash.slice(1) || "home";
  $("#nSaved").textContent = S.saved.size || ""; $("#nSaved").hidden = !S.saved.size;
  $("#nCmp").textContent = S.cmp.length || ""; $("#nCmp").hidden = !S.cmp.length;
  $$(".links a").forEach((a) => a.classList.toggle("on", a.dataset.r === (h === "search" ? (S.f.mode === "commercial" ? "com" : "buy") : OS.NODE[h] || h === "localities" ? "loc" : "")));
  const cb = $(".cbar"); if (cb) cb.remove();
  if (S.cmp.length && h !== "compare") { const d = document.createElement("div"); d.className = "cbar"; d.innerHTML = `<span>${S.cmp.length} of 3 to compare</span><button class="btn sm" data-act="cmpclear">Clear</button><a class="btn sm pri" href="#compare">Compare →</a>`; document.body.append(d); }
}
const heart = (id) => `<button class="heart${S.saved.has(id) ? " on" : ""}" data-act="save" data-id="${id}" aria-label="Save to shortlist" aria-pressed="${S.saved.has(id)}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>`;
const arrow = `<svg viewBox="0 0 22 12" width="20" height="11" aria-hidden="true"><path d="M0 6h20M15 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
const chev = `<svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
const cfgText = (p) => (p.type === "Apartment" || p.type === "Villa" ? `${[...new Set(p.units.map((u) => u.bhk))].join(", ")} BHK` : p.type) + ` · ${F.n(Math.min(...p.units.map((u) => u.carpet)))}–${F.n(Math.max(...p.units.map((u) => u.carpet)))} sq ft carpet`;

/* ---------- listing card ---------- */
function card(p, u, opt = {}) {
  const match = u && S.f.bhk.length ? u.slice().sort((a, b) => a.price - b.price)[0] : null;
  const badge = p.status === "New launch" ? `<span class="badge new">New launch</span>` : `<span class="badge">${p.status === "Ready to move" ? "Ready" : p.poss}</span>`;
  return `<article class="card" data-id="${p.id}">
    <div class="pics"><div class="slides" data-slides>${[A.elevation(p), A.sitePlan(p), A.floorPlan(p.units[0], p)].map((s, i) => `<a href="#${p.id}" tabindex="${i ? -1 : 0}" aria-label="${p.name}">${s}</a>`).join("")}</div>
      ${badge}<span class="rera-tag">MahaRERA<br>${p.rera}</span>${heart(p.id)}
      <button class="pnav l" data-act="slide" data-d="-1" aria-label="Previous drawing">‹</button><button class="pnav r" data-act="slide" data-d="1" aria-label="Next drawing">›</button>
      <span class="dots"><i class="on"></i><i></i><i></i></span></div>
    <a href="#${p.id}" class="c-top"><span class="c-name">${p.name}</span><span class="c-psf">${F.psf(p.psf)}/sq ft</span></a>
    <div class="c-loc">Sector ${p.sector}, ${p.nodeName} · ${p.dev}</div>
    <div class="c-cfg">${cfgText(p)}</div>
    ${match ? `<div class="c-match">${match.label} from ${F.inr(match.price)} · ${F.n(match.carpet)} sq ft</div>` : ""}
    <div class="c-price"><b>${F.range(p.from, p.to)}</b><span>${p.status === "Ready to move" ? "Ready to move" : `Possession ${p.poss}`}</span></div>
    ${opt.noCmp ? "" : `<div class="c-act"><label class="cmp"><input type="checkbox" data-act="cmp" data-id="${p.id}" ${S.cmp.includes(p.id) ? "checked" : ""}> Compare</label><span>· ${p.tags[0]}</span></div>`}
  </article>`;
}
const skCards = (n) => Array.from({ length: n }, () => `<div><div class="sk sk-pic"></div><div class="sk sk-line w8"></div><div class="sk sk-line w6"></div><div class="sk sk-line w4"></div></div>`).join("");

/* ---------- map ---------- */
function makeMap(el, o = {}) {
  el.innerHTML = `<div class="map"><svg preserveAspectRatio="xMidYMid meet" aria-hidden="true">${A.mapBase()}</svg><div class="pins"></div>
    <div class="mtools"><button data-z="1.4" aria-label="Zoom in">+</button><button data-z="0.7" aria-label="Zoom out">−</button></div>
    ${o.move ? `<label class="mmove"><input type="checkbox" ${S.move ? "checked" : ""}> Search as I move the map</label>` : ""}
    <div class="mleg"><span><i></i>Rail</span><span><i class="m"></i>Metro Line 1</span><span>Sample pins</span></div></div>`;
  const m = $(".map", el), svg = $("svg", m), pins = $(".pins", m);
  let v = { cx: 560, cy: 520, z: 1.1 }, items = [], last = [], vb = [0, 0, 1, 1], card = null;
  const apply = () => {
    const W = m.clientWidth || 1, H = m.clientHeight || 1, vw = A.WW / v.z, vh = (vw * H) / W;
    vb = [v.cx - vw / 2, v.cy - vh / 2, vw, vh]; svg.setAttribute("viewBox", vb.join(" ")); svg.style.setProperty("--k", (vw / W).toFixed(4));
    for (const pin of pins.children) { const [x, y] = A.P(+pin.dataset.lat, +pin.dataset.lon); pin.style.transform = `translate(${((x - vb[0]) / vw) * W}px, ${((y - vb[1]) / vh) * H}px) translate(-50%, -100%)`; }
    if (card) place(card);
  };
  const place = (c) => { const pin = $(`.pin[data-id="${c.dataset.id}"]`, pins); if (!pin) return; const r = pin.getBoundingClientRect(), mr = m.getBoundingClientRect(); let x = r.left - mr.left + r.width / 2 - 130, y = r.top - mr.top - 12 - c.offsetHeight; if (y < 8) y = r.bottom - mr.top + 10; c.style.left = `${Math.max(8, Math.min(mr.width - 268, x))}px`; c.style.top = `${Math.max(8, Math.min(mr.height - c.offsetHeight - 8, y))}px`; };
  const bounds = () => [vb[0], vb[1], vb[0] + vb[2], vb[1] + vb[3]];
  const set = (list, label = (p) => F.inr(p.from)) => {
    items = list; last = list;
    pins.innerHTML = list.map((p, i) => `<button class="pin${S.saved.has(p.id) ? " saved" : ""}" data-id="${p.id}" data-lat="${p.lat}" data-lon="${p.lon}" style="animation-delay:${Math.min(i * 25, 400)}ms">${label(p)}</button>`).join("");
    apply();
  };
  const fit = (list, pad = 160) => {
    if (!list.length) return; const xy = list.map((p) => A.P(p.lat, p.lon)); const xs = xy.map((a) => a[0]), ys = xy.map((a) => a[1]);
    const W = m.clientWidth || 600, H = m.clientHeight || 600, bw = Math.max(...xs) - Math.min(...xs) + pad * 2, bh = Math.max(...ys) - Math.min(...ys) + pad * 2;
    v.cx = (Math.max(...xs) + Math.min(...xs)) / 2; v.cy = (Math.max(...ys) + Math.min(...ys)) / 2 - 10; v.z = Math.max(0.7, Math.min(4, Math.min(A.WW / bw, (A.WW * H) / W / bh))); apply();
  };
  const closeCard = () => { card?.remove(); card = null; $$(".pin.sel", pins).forEach((x) => x.classList.remove("sel")); };
  pins.addEventListener("click", (e) => {
    const pin = e.target.closest(".pin"); if (!pin) return; e.stopPropagation(); closeCard(); pin.classList.add("sel");
    if (o.onPin) return o.onPin(pin.dataset.id);
    const p = OS.PROJECT[pin.dataset.id]; card = document.createElement("div"); card.className = "mcard"; card.dataset.id = p.id;
    card.innerHTML = `<button class="xb" aria-label="Close">×</button><div class="pics"><div class="slides"><a href="#${p.id}">${A.elevation(p)}</a></div>${heart(p.id)}</div><a class="body" href="#${p.id}"><span class="c-name">${p.name}</span><span class="c-loc" style="margin:0">Sector ${p.sector}, ${p.nodeName}</span><span class="c-cfg">${cfgText(p)}</span><b>${F.range(p.from, p.to)}</b></a>`;
    m.append(card); $(".xb", card).onclick = closeCard; place(card);
  });
  pins.addEventListener("pointerover", (e) => { const pin = e.target.closest(".pin"); if (pin && o.onHover) o.onHover(pin.dataset.id, true); });
  pins.addEventListener("pointerout", (e) => { const pin = e.target.closest(".pin"); if (pin && o.onHover) o.onHover(pin.dataset.id, false); });
  $$(".mtools button", m).forEach((b) => (b.onclick = () => { v.z = Math.max(0.6, Math.min(8, v.z * +b.dataset.z)); apply(); o.onMove?.(bounds()); }));
  $(".mmove input", m)?.addEventListener("change", (e) => { S.move = e.target.checked; S.bounds = S.move ? bounds() : null; o.onMove?.(bounds(), true); });
  let drag = null;
  m.addEventListener("pointerdown", (e) => { if (e.target.closest(".pin,.mtools,.mmove,.mcard")) return; drag = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy, moved: false }; m.setPointerCapture(e.pointerId); });
  m.addEventListener("pointermove", (e) => { if (!drag) return; const k = vb[2] / m.clientWidth; v.cx = drag.cx - (e.clientX - drag.x) * k; v.cy = drag.cy - (e.clientY - drag.y) * k; if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) { drag.moved = true; m.classList.add("drag"); } apply(); });
  m.addEventListener("pointerup", () => { if (drag?.moved) o.onMove?.(bounds()); else if (drag) closeCard(); drag = null; m.classList.remove("drag"); });
  m.addEventListener("wheel", (e) => { e.preventDefault(); const r = m.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; const wx = vb[0] + fx * vb[2], wy = vb[1] + fy * vb[3]; const z2 = Math.max(0.8, Math.min(8, v.z * (e.deltaY < 0 ? 1.15 : 0.87))); const vw = A.WW / z2, vh = (vw * r.height) / r.width; v.cx = wx - (fx - 0.5) * vw; v.cy = wy - (fy - 0.5) * vh; v.z = z2; apply(); clearTimeout(m._t); m._t = setTimeout(() => o.onMove?.(bounds()), 250); }, { passive: false });
  const ro = new ResizeObserver(apply); ro.observe(m);
  return { set, fit, apply, bounds, refit() { fit(last.length ? last : P); }, hot(id, on) { $(`.pin[data-id="${id}"]`, pins)?.classList.toggle("hot", on); } };
}

/* ---------- popovers & sheets ---------- */
let popEl = null;
function closePop() { popEl?.remove(); popEl = null; $$(".pill.open,.cell.open").forEach((x) => x.classList.remove("open")); }
function pop(anchor, html, bind) {
  const same = anchor.classList.contains("open"); closePop(); if (same) return;
  anchor.classList.add("open"); popEl = document.createElement("div"); popEl.className = "pop"; popEl.style.position = "fixed"; popEl.innerHTML = html; document.body.append(popEl);
  const r = anchor.getBoundingClientRect(); popEl.style.top = `${r.bottom + 6}px`; popEl.style.left = `${Math.max(8, Math.min(innerWidth - popEl.offsetWidth - 8, r.left))}px`;
  if (r.bottom + popEl.offsetHeight > innerHeight - 8) popEl.style.top = `${Math.max(8, r.top - popEl.offsetHeight - 6)}px`;
  bind?.(popEl);
}
function sheet(html, bind) { const s = document.createElement("div"); s.className = "scrim"; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; document.body.append(s); document.body.style.overflow = "hidden"; const close = () => { s.remove(); document.body.style.overflow = ""; }; s.addEventListener("click", (e) => { if (e.target === s || e.target.closest("[data-close]")) close(); }); bind?.(s, close); $("input,button:not([data-close])", s)?.focus({ preventScroll: true }); return close; }
document.addEventListener("click", (e) => { if (popEl && !e.target.closest(".pop,.pill,.cell")) closePop(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePop(); $(".scrim")?.click(); $(".light [data-close]")?.click(); } });

// option pickers, shared by home strip and search pills
const pick = {
  nodes(f, multi = true) {
    const c = (id) => count({ ...f, nodes: [id] });
    return `<h4>Node</h4><input class="inp" placeholder="Find a node" data-filter style="margin-bottom:8px">${multi ? "" : `<button class="opt${!f.nodes.length ? " on" : ""}" data-v="">All of Navi Mumbai</button>`}<div data-list style="max-height:300px;overflow:auto">${OS.NODES.map((n) => `<button class="opt${f.nodes.includes(n.id) ? " on" : ""}" data-v="${n.id}" data-name="${n.name.toLowerCase()}">${multi ? `<span class="box"></span>` : ""}<span style="flex:1">${n.name}</span><span class="c">${F.n(c(n.id))}</span></button>`).join("")}</div>`;
  },
  budget(f) { return `<h4>Budget, all-in starting price</h4>${BUDGETS.map(([l, a, b], i) => `<button class="opt${f.min === a && f.max === b ? " on" : ""}" data-i="${i}">${l}<span class="c">${F.n(count({ ...f, min: a, max: b }))}</span></button>`).join("")}<div class="rng"><label>Min<select data-min>${[0, 3e6, 5e6, 7.5e6, 1e7, 1.5e7, 2e7, 3e7].map((v) => `<option value="${v}" ${f.min === v ? "selected" : ""}>${v ? F.inr(v) : "No min"}</option>`).join("")}</select></label><label>Max<select data-max>${[0, 5e6, 7.5e6, 1e7, 1.2e7, 1.5e7, 2e7, 3e7, 5e7].map((v) => `<option value="${v}" ${f.max === v ? "selected" : ""}>${v ? F.inr(v) : "No max"}</option>`).join("")}</select></label></div>`; },
  bhk(f) { return `<h4>Bedrooms</h4><div class="seg">${[1, 2, 3, 4].map((b) => `<button class="${f.bhk.includes(b) ? "on" : ""}" data-v="${b}">${b}${b === 4 ? "+" : ""} BHK</button>`).join("")}</div>`; },
  status(f) { return `<h4>Status</h4>${STATUS.map((s) => `<button class="opt${f.status.includes(s) ? " on" : ""}" data-v="${s}"><span class="box"></span><span style="flex:1">${s}</span><span class="c">${F.n(count({ ...f, status: [s] }))}</span></button>`).join("")}<h4 style="margin-top:14px">Possession by</h4><div class="seg">${[2027, 2028, 2029, 2030].map((y) => `<button class="${f.poss === y ? "on" : ""}" data-poss="${y}">${y}</button>`).join("")}</div>`; },
  type(f) { return `<h4>Property type</h4>${TYPES.map((t) => `<button class="opt${f.types.includes(t) ? " on" : ""}" data-v="${t}"><span class="box"></span><span style="flex:1">${t}</span><span class="c">${P.filter((p) => p.type === t).length} projects</span></button>`).join("")}`; },
};
function bindPick(el, kind, f, done, multi = true) {
  const tog = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (kind === "nodes") { const v = b.dataset.v; f.nodes = multi ? tog(f.nodes, v) : v ? [v] : []; }
    if (kind === "budget" && b.dataset.i) { const [, a, c] = BUDGETS[b.dataset.i]; [f.min, f.max] = f.min === a && f.max === c ? [0, 0] : [a, c]; }
    if (kind === "bhk") { const v = Number(b.dataset.v); f.bhk = multi ? tog(f.bhk, v) : f.bhk[0] === v ? [] : [v]; }
    if (kind === "status") { if (b.dataset.poss) { const y = Number(b.dataset.poss); f.poss = f.poss === y ? 0 : y; } else f.status = multi ? tog(f.status, b.dataset.v) : f.status[0] === b.dataset.v ? [] : [b.dataset.v]; }
    if (kind === "type") { f.types = tog(f.types, b.dataset.v); f.mode = f.types.length && f.types.every((t) => t === "Office" || t === "Shop") ? "commercial" : "buy"; }
    done(!multi);
  });
  $("[data-filter]", el)?.addEventListener("input", (e) => { const q = e.target.value.toLowerCase(); $$("[data-list] .opt", el).forEach((o) => (o.hidden = !o.dataset.name.includes(q))); });
  $("[data-min]", el)?.addEventListener("change", (e) => { f.min = Number(e.target.value); done(); });
  $("[data-max]", el)?.addEventListener("change", (e) => { f.max = Number(e.target.value); done(); });
}
const label = {
  nodes: (f) => (f.nodes.length ? (f.nodes.length === 1 ? OS.NODE[f.nodes[0]].name : `${f.nodes.length} nodes`) : "All 16 nodes"),
  budget: (f) => (f.min || f.max ? (f.max ? (f.min ? `${F.inr(f.min)} – ${F.inr(f.max).replace("₹", "")}` : `Under ${F.inr(f.max)}`) : `Over ${F.inr(f.min)}`) : "Any budget"),
  bhk: (f) => (f.bhk.length ? `${f.bhk.sort().join(", ")} BHK` : "Any size"),
  status: (f) => (f.status.length ? (f.status.length === 1 ? f.status[0] : `${f.status.length} statuses`) : f.poss ? `By ${f.poss}` : "Any status"),
  type: (f) => (f.types.length ? f.types.join(", ") : f.mode === "commercial" ? "Office, Shop" : "Homes"),
};

/* ---------- enquiry flow ---------- */
function enquire(p, ctx = {}) {
  const u = p ? p.units[ctx.unit ?? 0] : null;
  const head = (n) => `<div class="sheet-h"><div><div class="steps"><span class="${n === 1 ? "on" : ""}">Details</span><span>·</span><span class="${n === 2 ? "on" : ""}">Verify</span><span>·</span><span class="${n === 3 ? "on" : ""}">Done</span></div><b>${p ? `Enquire about ${p.name}` : "Talk to an advisor"}</b></div><button class="xb" data-close aria-label="Close">×</button></div>`;
  const step1 = `${head(1)}<form class="sheet-b" novalidate>
    ${p ? `<div class="rera" style="justify-content:space-between"><div><div class="c-name">${p.name}</div><div class="c-loc" style="margin:0">Sector ${p.sector}, ${p.nodeName}</div>${ctx.day ? `<div class="c-match" style="margin-top:4px">Site visit: ${ctx.day}, ${ctx.slot}</div>` : ""}</div><dl><dt>MahaRERA</dt><dd>${p.rera}</dd></dl></div>` : ""}
    <label class="fld">Your name<input class="inp" name="n" autocomplete="name" required></label>
    <label class="fld">Mobile number <small>We call from one OneSpace number, never more than twice.</small><span class="phone"><span>+91</span><input class="inp" name="ph" inputmode="numeric" maxlength="10" autocomplete="tel-national" required></span></label>
    ${p ? `<label class="fld">Interested in<select name="u">${p.units.map((x, i) => `<option value="${i}" ${x === u ? "selected" : ""}>${x.label} · ${F.n(x.carpet)} sq ft · from ${F.inr(x.price)}</option>`).join("")}</select></label>` : `<label class="fld">Where are you looking?<select name="u"><option>Anywhere in Navi Mumbai</option>${OS.NODES.map((n) => `<option>${n.name}</option>`).join("")}</select></label>`}
    <div class="fld">When do you plan to buy?<div class="seg" data-when>${["This month", "1–3 months", "3–6 months", "Just exploring"].map((w, i) => `<button type="button" class="${i === 1 ? "on" : ""}">${w}</button>`).join("")}</div></div>
    <label class="consent"><input type="checkbox" name="c"><span>I agree that OneSpace Realty may use my name and number to contact me about ${p ? "this project" : "properties"} by call, SMS or WhatsApp. Purpose: this enquiry only. I can withdraw consent at any time from any message we send. <a class="link" href="#home" data-close>Privacy notice</a></span></label>
    <div class="err" aria-live="polite"></div></form>
    <div class="sheet-f"><span class="note">Mock: nothing is sent.</span><button class="btn pri" data-next>Send OTP ${arrow}</button></div>`;
  sheet(step1, (s, close) => {
    $("[data-when]", s).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("[data-when] button", s).forEach((x) => x.classList.toggle("on", x === b)); });
    $("[data-next]", s).onclick = () => {
      const fm = $("form", s), n = fm.n.value.trim(), ph = fm.ph.value.trim(), err = $(".err", s);
      if (n.length < 2) return (err.textContent = "Please add your name.", fm.n.focus());
      if (!/^[6-9]\d{9}$/.test(ph)) return (err.textContent = "Please enter a 10-digit Indian mobile number.", fm.ph.focus());
      if (!fm.c.checked) return (err.textContent = "We need your consent before we can call you.");
      const ui = fm.u.selectedIndex, sheetEl = $(".sheet", s);
      sheetEl.innerHTML = `${head(2)}<div class="sheet-b"><div><div class="h3">Enter the code we sent</div><p class="note" style="margin:6px 0 0">Sent to +91 ${esc(ph.slice(0, 5))} ${esc(ph.slice(5))}. Demo: any four digits.</p></div><div class="otp">${"<input inputmode='numeric' maxlength='1' aria-label='Digit'>".repeat(4)}</div><div class="err" aria-live="polite"></div></div><div class="sheet-f"><button class="link" data-resend>Resend in 0:30</button><button class="btn pri" data-ok>Verify ${arrow}</button></div>`;
      const ins = $$(".otp input", s); ins[0].focus();
      ins.forEach((x, i) => { x.oninput = () => { x.value = x.value.replace(/\D/g, ""); if (x.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every((y) => y.value)) $("[data-ok]", s).click(); }; x.onkeydown = (e) => { if (e.key === "Backspace" && !x.value && ins[i - 1]) ins[i - 1].focus(); }; });
      $("[data-ok]", s).onclick = () => {
        if (!ins.every((y) => y.value)) return ($(".err", s).textContent = "Enter all four digits.");
        const btn = $("[data-ok]", s); btn.disabled = true; btn.textContent = "Verifying…";
        setTimeout(() => {
          const ref = `OS-${new Date().getFullYear() % 100}${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(Math.floor(1000 + Math.random() * 9000))}`;
          S.enq.unshift({ ref, who: n, ph, when: ($("[data-when] .on", s)?.textContent || ""), kind: ctx.day ? "Site visit" : "Enquiry", id: p?.id || null, name: p?.name || "Advisor call", unit: p ? p.units[ui].label : fm.u.value, visit: ctx.day ? `${ctx.day}, ${ctx.slot}` : "", at: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) });
          store.set("os-enq", S.enq.slice(0, 20));
          sheetEl.innerHTML = `${head(3)}<div class="sheet-b"><div class="tick"><svg viewBox="0 0 32 32" width="32" height="32"><path d="M7 17l6 6 12-14"/></svg></div><div><div class="h2" style="font-size:30px">Thanks, ${esc(n.split(" ")[0])}. You're on our list.</div><p class="lede" style="margin-top:10px">An advisor for ${p ? p.nodeName : "Navi Mumbai"} will call you from our office line${ctx.day ? ` to confirm your site visit on ${ctx.day}, ${ctx.slot}` : " within working hours"}.</p></div>
            <div class="rera" style="display:grid;gap:6px"><div class="note">Reference ${ref}</div>${p ? `<div><b>${p.name}</b> · ${p.units[ui].label} · from ${F.inr(p.units[ui].price)}</div>` : ""}<div class="note">Your consent is logged against this reference. Reply STOP to any message to withdraw it.</div></div>
            <div><div class="h3" style="font-size:16px;margin-bottom:8px">What happens next</div><ol style="margin:0;padding-left:18px;color:var(--ink-2);display:grid;gap:4px"><li>We check today's availability and the final all-in price.</li><li>We send the RERA-registered plan and cost sheet on WhatsApp.</li><li>We arrange a visit, with pick-up if you need it.</li></ol></div></div>
            <div class="sheet-f"><a class="btn ghost" href="#saved" data-close>Your enquiries</a><button class="btn dark" data-close>Done</button></div>`;
          bar(false);
        }, 900); bar(true);
      };
    };
  });
}

/* ---------- views ---------- */
const V = {};
const foot = () => `<footer class="foot"><div class="wrap"><div class="foot-g">
  <div><a href="#home" class="logo" style="padding:0"><span class="mark"><i></i></span><span class="word">OneSpace<em>Realty</em></span></a><p class="note" style="margin-top:14px;max-width:34ch">Shreeji Plaza, Plot 24, Sector 25, Nerul, Navi Mumbai 400706<br>MahaRERA agent A51700038627</p></div>
  <div><h5>Buy</h5><a href="#search" data-q="2 BHK in Kharghar under 1.2 Cr">2 BHK in Kharghar</a><a href="#search" data-q="ready to move in Ulwe">Ready to move in Ulwe</a><a href="#search" data-q="new launch">New launches</a><a href="#search" data-q="villa">Villas</a></div>
  <div><h5>Localities</h5>${["kharghar", "ulwe", "vashi", "panvel", "nerul"].map((n) => `<a href="#${n}">${OS.NODE[n].name}</a>`).join("")}<a href="#localities">All 16 nodes</a></div>
  <div><h5>OneSpace</h5><a href="#search" data-q="office">Commercial</a><a href="#saved">Shortlist</a><a href="#compare">Compare</a><a href="#home" data-act="advisor">Talk to an advisor</a></div></div>
  <div class="foot-b"><span>© 2026 OneSpace Realty · Design mock by Novembre</span><span>Every listing shows its MahaRERA number and QR. Prices are carpet-area based.</span></div></div></footer>`;

V.home = {
  sk: () => `<div class="wrap"><div class="hero"><div><div class="sk sk-h"></div><div class="sk sk-line w8"></div><div class="sk sk-line w6"></div><div class="sk" style="height:64px;margin-top:28px"></div><div class="sk" style="height:64px;margin-top:14px"></div></div><div class="sk" style="aspect-ratio:1.1"></div></div><div class="grid">${skCards(4)}</div></div>`,
  html() {
    const feat = P.filter((p) => p.verified && p.type === "Apartment").sort((a, b) => a.added - b.added).slice(0, 8);
    const hf = S.f;
    return `<div class="wrap"><section class="hero">
      <div><p class="eyebrow">Navi Mumbai · 16 nodes · RERA-checked listings</p>
        <h1 class="h1">Navi Mumbai,<br><span class="dot">measured</span></h1>
        <p class="lede">Every home here shows its carpet area, its all-in starting price and its MahaRERA number. Ask the way you'd ask a friend, or set the four dials.</p>
        <form class="ask" data-ask role="search"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.5"/></svg><input name="q" placeholder="Try “2 BHK in Kharghar under 1.2 Cr”" aria-label="Describe the home you want" autocomplete="off"><button class="btn pri" type="submit">Search</button></form>
        <div class="parsed" aria-live="polite"><span class="lbl">Popular:</span>${["2 BHK in Kharghar under 1.2 Cr", "Ready to move in Ulwe", "3 BHK near metro", "Office in Belapur"].map((q) => `<button class="chip" style="min-height:32px;font-size:13px" data-q="${q}">${q}</button>`).join("")}</div>
        <div class="strip" data-strip>
          ${["nodes", "bhk", "budget", "status"].map((k) => `<button type="button" class="cell" data-k="${k}"><span class="cell-l">${{ nodes: "Node", bhk: "Home", budget: "Budget", status: "Status" }[k]}</span><span class="cell-v"><span>${label[k](hf)}</span></span></button>`).join("")}
          <button class="go" data-act="strip-go"><span><small>Show</small><br><span class="tnum" data-count>${F.n(count(hf))}</span> homes</span>${arrow}</button>
        </div></div>
      <div class="hero-pic" data-hero><svg viewBox="0 0 660 560" aria-label="White model of a Navi Mumbai sector, lit by the sun"></svg>
        <div class="tblock"><div><span>Sun study</span><span>No. 02</span></div><div><span>Time (IST)</span><b data-time>15:40</b></div><div><span>Azimuth</span><b data-az>238°</b></div><div><span>Sector</span><b>Kharghar 20</b></div></div>
        <div class="callout"><b>Kesar Crest · Sector 20</b><span class="mono" style="font-size:12px">West light after 3 pm</span><small>Move across the model to move the sun</small></div></div>
    </section></div>
    <div class="wrap"><div class="chips" style="padding-bottom:28px">${OS.NODES.slice(0, 12).map((n) => `<a class="chip" href="#${n.id}">${n.name} <span class="mono" style="font-size:11px;color:var(--mute)">${F.psf(n.psf)}</span></a>`).join("")}</div></div>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Fresh this week</p><h2 class="h2">Checked and listed</h2></div><div class="railnav"><button data-act="rail" data-d="-1" aria-label="Previous">‹</button><button data-act="rail" data-d="1" aria-label="Next">›</button></div></div>
      <div class="rail" data-rail>${feat.map((p) => card(p, null, { noCmp: true })).join("")}</div><p class="note" style="margin-top:18px">All listings, developers, prices and RERA numbers on this mock are samples.</p></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Start with a node</p><h2 class="h2">Sixteen nodes, one honest page each</h2></div><a class="btn" href="#localities">All localities ${arrow}</a></div>
      <div class="nodes">${["kharghar", "ulwe", "panvel", "vashi", "nerul", "belapur", "kamothe", "taloja"].map((id) => { const n = OS.NODE[id], live = P.filter((p) => p.node === id).length; return `<a class="ncard" href="#${id}"><span class="mono" style="font-size:11px;color:var(--accent-ink)">${n.yoy > 7.5 ? "Fastest-growing" : n.psf > 20000 ? "Premium" : "Value"}</span><span class="ncard-n">${n.name}</span>${spark(OS.trend(id))}<span class="ncard-r"><span>Avg. ₹/sq ft</span><b>${F.n(n.psf)}</b></span><span class="ncard-r"><span>1-yr change</span><b class="up">+${n.yoy}%</b></span><span class="ncard-r"><span>Projects</span><b>${live}</b></span></a>`; }).join("")}</div>
      <p class="note" style="margin-top:12px">Locality rates are sample figures for the mock.</p></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">Shop by budget</p><h2 class="h2">What your budget buys</h2></div></div>
      <div class="budgets">${BUDGETS.map(([l, a, b]) => { const f = { ...blank(), min: a, max: b }; return `<a href="#search" data-budget="${a},${b}"><b>${l}</b><span>${F.n(count(f))} homes · ${results(f, false).length} projects</span></a>`; }).join("")}</div></div></section>
    <section class="band"><div class="wrap"><div class="band-h"><div><p class="eyebrow">How a listing gets here</p><h2 class="h2">Four checks before anything goes live</h2></div></div>
      <div class="steps4"><div><em>Check 1</em><b>MahaRERA number and QR</b><p>Matched to the MahaRERA register and shown at the top of every listing, as the April 2025 circular requires.</p></div><div><em>Check 2</em><b>Carpet area, not super built-up</b><p>We list the RERA carpet area, so ₹ per sq ft compares like with like across developers.</p></div><div><em>Check 3</em><b>All-in starting price</b><p>The starting price includes floor rise and parking where the developer charges them. No “onwards” surprises.</p></div><div><em>Check 4</em><b>Possession tracked</b><p>We show the RERA possession date beside the developer's and flag any project that has slipped.</p></div></div></div></section>
    ${window.OS_EXTRA_HOME ? OS_EXTRA_HOME() : ""}<section class="band" style="border:0;padding-top:0"><div class="wrap"><div class="cta"><div><h2 class="h2">Talk to someone who lives here</h2><p>OneSpace advisors work out of Nerul. One call, one person, until you have the keys.</p></div><button class="btn pri" data-act="advisor">Talk to an advisor ${arrow}</button></div></div></section>${foot()}`;
  },
  mount() {
    const svg = $("[data-hero] svg"), pic = $("[data-hero]");
    let want = 0.62, cur = RM ? 0.62 : 0.08, raf = 0;
    const draw = () => { if (!svg.isConnected) { raf = 0; return; } cur += (want - cur) * 0.12; svg.innerHTML = A.heroModel(cur); const mins = 6 * 60 + cur * 13 * 60; $("[data-time]").textContent = `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(Math.floor(mins % 60)).padStart(2, "0")}`; $("[data-az]").textContent = `${Math.round(100 + cur * 160)}°`; if (Math.abs(want - cur) > 0.002) raf = requestAnimationFrame(draw); else raf = 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    pic.addEventListener("pointermove", (e) => { const r = pic.getBoundingClientRect(); want = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); kick(); });
    draw(); kick();
    const ask = $("[data-ask]"), parsed = $(".parsed"), orig = parsed.innerHTML;
    ask.q.addEventListener("input", () => { const v = ask.q.value.trim(); if (!v) { parsed.innerHTML = orig; return; } const { f, toks } = parse(v); parsed.innerHTML = toks.length ? `<span class="lbl">Understood as</span>${toks.map((t) => `<span class="tok">${esc(t)}</span>`).join("")}<span class="lbl">· ${F.n(count(f))} homes</span>` : `<span class="lbl">Keep typing: a node, a size or a budget</span>`; });
    ask.addEventListener("submit", (e) => { e.preventDefault(); runQuery(ask.q.value); });
    $("[data-strip]").addEventListener("click", (e) => {
      const c = e.target.closest(".cell"); if (!c) return; const k = c.dataset.k;
      pop(c, pick[k](S.f, false), (el) => bindPick(el, k, S.f, (close) => { $("span span", c).textContent = label[k](S.f); tween($("[data-count]"), count(S.f)); if (close) closePop(); else { el.innerHTML = pick[k](S.f, false); } }, false));
    });
    tween($("[data-count]"), count(S.f));
  },
};
function spark(a) { const lo = Math.min(...a), hi = Math.max(...a), w = 200, h = 34; const pts = a.map((v, i) => [(i / (a.length - 1)) * w, h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 8)]); return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map((p) => p.map((x) => x.toFixed(1)).join(" ")).join(" L")}" vector-effect="non-scaling-stroke"/></svg>`; }
function runQuery(text) { const { f } = parse(text || ""); S.f = f; S.text = text; S.shown = 8; S.bounds = null; go("search"); }

V.search = {
  sk: () => `<div class="fbar"><div class="fbar-in">${'<div class="sk" style="height:40px;width:120px;flex:none"></div>'.repeat(6)}</div></div><div class="res"><div class="listcol"><div class="sk sk-line w6" style="height:26px"></div><div class="grid" style="margin-top:24px">${skCards(6)}</div></div><div class="mapcol sk"></div></div>`,
  html() {
    return `<div class="fbar"><div class="fbar-in">
      <form class="q" data-q-form role="search"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.5"/></svg><input name="q" value="${esc(S.text)}" placeholder="2 BHK in Kharghar under 1.2 Cr" aria-label="Search"></form>
      ${["nodes", "budget", "bhk", "status", "type"].map((k) => `<button class="pill" data-k="${k}"><span data-l>${label[k](S.f)}</span>${chev}</button>`).join("")}
      <button class="pill" data-act="more"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 6h14M6 10h8M8 14h4" stroke="currentColor" stroke-width="1.5"/></svg>More filters<span class="cnt" data-more hidden></span></button>
      <button class="pill" data-k="sort"><span data-l>${SORTS.find((s) => s[0] === S.sort)[1]}</span>${chev}</button>
      <div class="vt" role="group" aria-label="View">${["list", "split", "map"].map((v) => `<button class="${S.view === v ? "on" : ""}" data-view="${v}">${v}</button>`).join("")}</div></div>
      <div class="active" data-active></div></div>
      <div class="res ${S.view}" data-res><div class="listcol"><div class="res-h"><div><h1 data-h1></h1><p data-sub></p></div></div><div class="grid" data-grid></div><div class="more" data-morebtn></div></div><div class="mapcol" data-map></div></div>
      <button class="fab" data-act="fab">${S.view === "map" ? "List" : "Map"}</button>`;
  },
  mount() {
    const map = makeMap($("[data-map]"), { move: true, onHover: (id, on) => $(`.card[data-id="${id}"]`)?.classList.toggle("hot", on), onMove: (b, toggled) => { if (S.move) { S.bounds = b; refresh(); } else if (toggled) refresh(); } });
    V.search.map = map;
    $("[data-q-form]").addEventListener("submit", (e) => { e.preventDefault(); const t = e.target.q.value; const { f } = parse(t); S.f = f; S.text = t; S.shown = 8; refresh(true); });
    $(".fbar-in").addEventListener("click", (e) => {
      const p = e.target.closest(".pill[data-k]"); if (!p) return; const k = p.dataset.k;
      if (k === "sort") return pop(p, `<h4>Sort by</h4>${SORTS.map(([v, l]) => `<button class="opt${S.sort === v ? " on" : ""}" data-v="${v}">${l}</button>`).join("")}`, (el) => el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.sort = b.dataset.v; $("[data-l]", p).textContent = SORTS.find((s) => s[0] === S.sort)[1]; closePop(); refresh(); }));
      pop(p, pick[k](S.f) + `<div class="pop-f"><button class="link" data-clear>Clear</button><button class="btn sm dark" data-done>Show <span data-c>${F.n(results().length)}</span> projects</button></div>`, (el) => {
        bindPick(el, k, S.f, () => { el.querySelector("[data-list]") ? $$("[data-list] .opt", el).forEach((o) => o.classList.toggle("on", S.f.nodes.includes(o.dataset.v))) : (el.innerHTML = pick[k](S.f) + el.querySelector(".pop-f").outerHTML); S.text = ""; refresh(); $("[data-c]", el).textContent = results().length; });
        el.addEventListener("click", (e) => { if (e.target.closest("[data-done]")) closePop(); if (e.target.closest("[data-clear]")) { if (k === "nodes") S.f.nodes = []; if (k === "budget") S.f.min = S.f.max = 0; if (k === "bhk") S.f.bhk = []; if (k === "status") { S.f.status = []; S.f.poss = 0; } if (k === "type") { S.f.types = []; S.f.mode = "buy"; } closePop(); refresh(); } });
      });
    });
    $(".vt").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.view = b.dataset.view; $$(".vt button").forEach((x) => x.classList.toggle("on", x === b)); $("[data-res]").className = `res ${S.view}`; requestAnimationFrame(() => map.refit()); });
    refresh(true, true);
  },
};
let rtok = 0;
function refresh(fit = false, first = false) {
  const my = ++rtok, grid = $("[data-grid]"); if (!grid) return;
  const r = results(), all = results(S.f, false), f = S.f;
  $$(".pill[data-k]").forEach((p) => { const k = p.dataset.k; if (k === "sort") return; $("[data-l]", p).textContent = label[k](f); p.classList.toggle("on", { nodes: f.nodes.length, budget: f.min || f.max, bhk: f.bhk.length, status: f.status.length || f.poss, type: f.types.length }[k] > 0); });
  const nm = (f.amin || f.amax ? 1 : 0) + f.amen.length + (f.verified ? 1 : 0); const mb = $("[data-more]"); mb.hidden = !nm; mb.textContent = nm;
  const chips = [...f.nodes.map((n) => [OS.NODE[n].name, () => (f.nodes = f.nodes.filter((x) => x !== n))]), ...f.bhk.map((b) => [`${b} BHK`, () => (f.bhk = f.bhk.filter((x) => x !== b))]), ...(f.min || f.max ? [[label.budget(f), () => (f.min = f.max = 0)]] : []), ...f.status.map((s) => [s, () => (f.status = f.status.filter((x) => x !== s))]), ...(f.poss ? [[`By ${f.poss}`, () => (f.poss = 0)]] : []), ...f.types.map((t) => [t, () => (f.types = f.types.filter((x) => x !== t))]), ...(f.q ? [[`“${f.q}”`, () => (f.q = "")]] : []), ...f.amen.map((a) => [a, () => (f.amen = f.amen.filter((x) => x !== a))]), ...(f.verified ? [["Verified only", () => (f.verified = false)]] : []), ...(f.amin || f.amax ? [[`${f.amin || 0}–${f.amax || "∞"} sq ft`, () => (f.amin = f.amax = 0)]] : [])];
  const act = $("[data-active]"); act.innerHTML = chips.map((c, i) => `<button class="chip" data-chip="${i}" style="min-height:32px;font-size:13px">${esc(c[0])} <span class="x">×</span></button>`).join("") + (chips.length ? `<button class="link" data-chip="all">Clear all</button>` : "");
  act.onclick = (e) => { const b = e.target.closest("[data-chip]"); if (!b) return; if (b.dataset.chip === "all") { const m = f.mode; S.f = blank(); S.f.mode = m === "commercial" ? "commercial" : "buy"; } else chips[b.dataset.chip][1](); S.text = ""; const q = $("[data-q-form] input"); if (q) q.value = ""; refresh(true); };
  const homes = r.reduce((n, x) => n + x.u.reduce((m, u) => m + u.left, 0), 0);
  const where = f.nodes.length === 1 ? OS.NODE[f.nodes[0]].name : f.nodes.length ? `${f.nodes.length} nodes` : "Navi Mumbai";
  $("[data-h1]").textContent = f.mode === "rent" ? "Rentals are coming soon" : `${r.length} ${r.length === 1 ? "project" : "projects"} · ${f.bhk.length ? `${f.bhk.join(", ")} BHK ` : f.mode === "commercial" ? "commercial " : "homes "}in ${where}${f.max ? ` under ${F.inr(f.max)}` : ""}`;
  $("[data-sub]").textContent = `${F.n(homes)} units available · sorted by ${SORTS.find((s) => s[0] === S.sort)[1].toLowerCase()}${S.move && S.bounds ? " · inside the map area" : ""} · sample data`;
  grid.innerHTML = skCards(Math.min(6, Math.max(2, r.length))); $("[data-morebtn]").innerHTML = ""; bar(true);
  setTimeout(() => {
    if (my !== rtok) return; bar(false);
    if (!r.length) {
      const tries = [["nodes", "Any node", { nodes: [] }], ["max", "Any budget", { min: 0, max: 0 }], ["bhk", "Any size", { bhk: [] }], ["status", "Any status", { status: [], poss: 0 }], ["types", "Any type", { types: [], mode: "buy" }], ["q", "Drop keywords", { q: "" }]].map(([k, l, patch]) => [l, patch, results({ ...f, ...patch }, false).length]).filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 3);
      if (!tries.length) { const keep = [...f.nodes.length ? [[`Just ${label.nodes(f)}`, { ...blank(), nodes: f.nodes }]] : [], ...f.bhk.length ? [[`Just ${label.bhk(f)}`, { ...blank(), bhk: f.bhk }]] : [], ...f.max ? [[`Just ${label.budget(f).replace(/^(Under|Over)/, (m) => m.toLowerCase())}`, { ...blank(), min: f.min, max: f.max }]] : [], ...f.types.length ? [[`Just ${f.types.join(", ").toLowerCase()}`, { ...blank(), types: f.types, mode: f.types.every((t) => t === "Office" || t === "Shop") ? "commercial" : "buy" }]] : []]; for (const [l, nf] of keep) { const c = results(nf, false).length; if (c) tries.push([l, nf, c, true]); } }
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="h3">${f.mode === "rent" ? "Rentals launch after the buy side." : "Nothing matches all of that yet."}</div><p style="margin:0;color:var(--ink-2)">${S.move && S.bounds ? "Try zooming out, or turn off search-as-I-move." : "Loosen one filter and you'll see these:"}</p><div class="chips" style="flex-wrap:wrap">${tries.map((t, i) => `<button class="chip" data-relax="${i}">${t[0]} → ${t[2]} ${t[2] === 1 ? "project" : "projects"}</button>`).join("")}</div><button class="btn" data-act="advisor">Or ask an advisor to look for you</button></div>`;
      grid.onclick = (e) => { const b = e.target.closest("[data-relax]"); if (b) { const t = tries[b.dataset.relax]; if (t[3]) S.f = t[1]; else Object.assign(S.f, t[1]); S.text = ""; refresh(true); } };
    } else {
      grid.onclick = null;
      grid.innerHTML = r.slice(0, S.shown).map((x) => card(x.p, x.u)).join("");
      $("[data-morebtn]").innerHTML = r.length > S.shown ? `<button class="btn" data-act="showmore">Show ${Math.min(8, r.length - S.shown)} more of ${r.length - S.shown}</button>` : `<span class="note">That's everything for this search. Save it and we'll tell you when something new fits.</span>`;
    }
    $$(".card", grid).forEach((c) => { c.onmouseenter = () => V.search.map?.hot(c.dataset.id, true); c.onmouseleave = () => V.search.map?.hot(c.dataset.id, false); });
    V.search.map?.set(S.move && S.bounds ? r.map((x) => x.p) : all.map((x) => x.p));
    if (fit && !(S.move && S.bounds)) V.search.map?.fit(all.length ? all.map((x) => x.p) : P);
  }, first ? 120 : RM ? 0 : 320);
}
function moreFilters() {
  const f = S.f, tmp = JSON.parse(JSON.stringify(f));
  const body = () => `<div class="sheet-h"><b>More filters</b><button class="xb" data-close aria-label="Close">×</button></div><div class="sheet-b">
    <div class="fs"><h4>Carpet area (sq ft)</h4><div class="rng" style="margin:0"><label>Min<select data-amin>${[0, 400, 600, 800, 1000, 1400].map((v) => `<option value="${v}" ${tmp.amin === v ? "selected" : ""}>${v || "No min"}</option>`).join("")}</select></label><label>Max<select data-amax>${[0, 600, 800, 1000, 1400, 2000].map((v) => `<option value="${v}" ${tmp.amax === v ? "selected" : ""}>${v || "No max"}</option>`).join("")}</select></label></div></div>
    <div class="fs"><h4>Amenities</h4><div class="seg" data-am>${["Swimming pool", "Gym", "Clubhouse", "EV charging", "Co-working lounge", "Pet park", "Kids' play area", "Jogging track"].map((a) => `<button class="${tmp.amen.includes(a) ? "on" : ""}" data-v="${a}">${a}</button>`).join("")}</div></div>
    <div class="fs"><h4>Trust</h4><label class="consent" style="background:none"><input type="checkbox" data-ver ${tmp.verified ? "checked" : ""}><span><b>Verified by OneSpace only.</b> Our team has visited the site and matched the RERA record this quarter.</span></label></div>
    <div class="fs"><h4>Looking to</h4><div class="seg" data-mode>${[["buy", "Buy a home"], ["commercial", "Commercial"], ["rent", "Rent · soon"]].map(([v, l]) => `<button class="${tmp.mode === v ? "on" : ""}" data-v="${v}">${l}</button>`).join("")}</div></div></div>
    <div class="sheet-f"><button class="link" data-reset>Clear these</button><button class="btn pri" data-apply>Show <span data-c>${results(tmp, false).length}</span> projects</button></div>`;
  sheet(body(), (s, close) => {
    const upd = () => { $("[data-c]", s).textContent = results(tmp, false).length; };
    s.addEventListener("change", (e) => { if (e.target.matches("[data-amin]")) tmp.amin = +e.target.value; if (e.target.matches("[data-amax]")) tmp.amax = +e.target.value; if (e.target.matches("[data-ver]")) tmp.verified = e.target.checked; upd(); });
    s.addEventListener("click", (e) => {
      const a = e.target.closest("[data-am] button"); if (a) { tmp.amen = tmp.amen.includes(a.dataset.v) ? tmp.amen.filter((x) => x !== a.dataset.v) : [...tmp.amen, a.dataset.v]; a.classList.toggle("on"); upd(); }
      const m = e.target.closest("[data-mode] button"); if (m) { tmp.mode = m.dataset.v; tmp.types = []; $$("[data-mode] button", s).forEach((x) => x.classList.toggle("on", x === m)); upd(); }
      if (e.target.closest("[data-reset]")) { Object.assign(tmp, { amin: 0, amax: 0, amen: [], verified: false }); $(".sheet", s).innerHTML = body(); }
      if (e.target.closest("[data-apply]")) { S.f = tmp; close(); refresh(true); }
    });
  });
}

/* project detail */
V.project = {
  sk: () => `<div class="wrap"><div class="sk sk-line w4" style="margin-top:22px"></div><div class="sk sk-h"></div><div class="sk sk-block"></div><div class="p-body" style="margin-top:28px"><div>${'<div class="sk sk-line w8"></div><div class="sk sk-line w6"></div>'.repeat(4)}</div><div class="sk" style="height:420px"></div></div></div>`,
  html(p) {
    const n = OS.NODE[p.node], views = [A.elevation(p), A.sitePlan(p), ...p.units.slice(0, 2).map((u) => A.floorPlan(u, p)), A.elevation(p, { v: 3 })];
    const today = new Date(), days = Array.from({ length: 10 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() + i + 1); return d; });
    const sim = P.filter((q) => q.id !== p.id && (q.node === p.node || Math.abs(q.from - p.from) < 2.5e6) && q.type === p.type).slice(0, 4);
    const nodeMax = Math.max(n.psf, p.psf) * 1.15;
    const ms = ["Excavation", "Foundation", "Structure", "Finishing", "Possession"], done = Math.floor((p.progress / 100) * 5);
    return `<div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="#home">Home</a>/<a href="#search" data-node="${p.node}">${p.nodeName}</a>/<span>${p.name}</span></nav>
      <header class="p-head"><div><h1>${p.name}</h1><div class="p-sub"><span>Sector ${p.sector}, ${p.nodeName}, Navi Mumbai</span><span>by <b>${p.dev}</b></span><span class="mono" style="font-size:13px">${p.verified ? "✓ Verified by OneSpace, Q4 2026" : "Verification pending"}</span></div>
        <div class="chips" style="margin-top:14px">${p.tags.map((t) => `<span class="chip" style="min-height:30px;font-size:13px">${t}</span>`).join("")}</div></div>
        <div class="rera">${A.qr(p.seed)}<dl><dt>MahaRERA reg. no.</dt><dd>${p.rera}</dd><dt>Registered possession</dt><dd>${p.poss === "Ready" ? "OC received" : p.poss}</dd><dt>maharera.maharashtra.gov.in</dt></dl></div></header>
      <div class="gal">${views.map((v, i) => `<button data-act="light" data-i="${i}" aria-label="Open drawing ${i + 1}">${v}</button>`).join("")}<button class="btn sm dark all" data-act="light" data-i="0">All ${views.length} drawings</button></div>
      <div class="facts"><div><span>Price</span><b>${F.range(p.from, p.to)}</b></div><div><span>₹ / sq ft</span><b>${F.n(p.psf)}</b></div><div><span>Status</span><b>${p.status === "Ready to move" ? "Ready" : p.status}</b></div><div><span>Possession</span><b>${p.poss}</b></div><div><span>${p.type === "Plot" ? "Plots" : "Towers"}</span><b>${p.type === "Plot" ? 18 : `${p.towers} · G+${p.floors}`}</b></div><div><span>Land</span><b>${p.acres} acres</b></div></div>
      <div class="p-body"><div>
        <section class="sec"><h2 class="h3">About ${p.name}</h2><p style="margin:0;max-width:68ch;color:var(--ink-2)">${p.name} is a ${p.status.toLowerCase()} ${p.type.toLowerCase()} project by ${p.dev} in Sector ${p.sector}, ${p.nodeName}. ${p.type === "Plot" ? `It offers CIDCO-layout plots on ${p.acres} acres with clear title.` : `${p.towers} ${p.towers > 1 ? "towers" : "tower"} of G+${p.floors} sit on ${p.acres} acres, with about ${F.n(p.total)} ${p.type === "Office" || p.type === "Shop" ? "units" : "homes"} in all.`} Most units face ${p.facing.toLowerCase()}, and parking is ${p.parking}. ${n.blurb.split(".")[0]}.</p></section>
        <section class="sec"><h2 class="h3">Prices and plans</h2><div class="tabs" data-units>${p.units.map((u, i) => `<button class="chip${i === 0 ? " on" : ""}" data-i="${i}">${u.label}</button>`).join("")}</div>
          <div class="plan" data-plan>${A.floorPlan(p.units[0], p)}</div>
          <table class="stack" style="margin-top:18px"><thead><tr><th>Type</th><th class="r">Carpet area</th><th class="r">All-in from</th><th class="r">₹ / sq ft</th><th class="r">Units left</th></tr></thead><tbody>${p.units.map((u, i) => `<tr data-row="${i}" class="${i === 0 ? "hl" : ""}"><td><b>${u.label}</b></td><td class="r">${F.n(u.carpet)} sq ft</td><td class="r">${F.inr(u.price)} – ${F.inr(u.priceTo).replace("₹", "")}</td><td class="r">${F.n(p.psf)}</td><td class="r">${u.left}</td></tr>`).join("")}</tbody></table>
          <p class="note">Prices are samples. Live prices come from the developer's RERA-registered cost sheet.</p></section>
        <section class="sec"><h2 class="h3">How it compares in ${p.nodeName}</h2><div class="cmpbar"><div><span>${p.name}</span><span class="b"><i class="a" style="width:${(p.psf / nodeMax) * 100}%"></i></span><b class="mono">${F.psf(p.psf)}</b></div><div><span>${p.nodeName} average</span><span class="b"><i style="width:${(n.psf / nodeMax) * 100}%"></i></span><b class="mono">${F.psf(n.psf)}</b></div></div>
          <p style="color:var(--ink-2)">${p.psf > n.psf ? `${Math.round((p.psf / n.psf - 1) * 100)}% above` : `${Math.round((1 - p.psf / n.psf) * 100)}% below`} the ${p.nodeName} average per sq ft of carpet, which rose ${n.yoy}% over the last year (sample).</p></section>
        ${p.type !== "Plot" ? `<section class="sec"><h2 class="h3">Construction</h2><div style="display:flex;justify-content:space-between;font-size:14.5px"><span>${p.progress}% complete</span><span class="mono" style="font-size:12.5px;color:var(--mute)">RERA date ${p.poss === "Ready" ? "met" : p.poss} · last site visit Nov 2026</span></div><div class="prog"><i style="width:${p.progress}%"></i></div><div class="miles">${ms.map((m, i) => `<div class="${i < done || p.progress === 100 ? "d" : ""}">${m}</div>`).join("")}</div></section>` : ""}
        <section class="sec"><h2 class="h3">Amenities</h2><div class="am">${p.am.map((a) => `<div>${a}</div>`).join("")}</div></section>
        <section class="sec"><h2 class="h3">Location</h2><div class="nearby"><div class="minimap" data-mini></div><div class="nl">${n.near.map(([a, b]) => `<div><b style="font-weight:600">${a}</b><span>${b}</span></div>`).join("")}<a class="link" href="#${p.node}" style="margin-top:14px">Read the ${p.nodeName} guide →</a></div></div></section>
        <section class="sec"><h2 class="h3">What will it cost each month?</h2><div class="emi" data-emi><div><label>Loan amount <output data-o="a"></output><input type="range" min="1000000" max="${Math.max(2e7, Math.round(p.to / 1e5) * 1e5)}" step="100000" value="${Math.round(p.from * 0.8 / 1e5) * 1e5}" data-in="a"></label><label>Interest rate <output data-o="r"></output><input type="range" min="7" max="11" step="0.05" value="8.5" data-in="r"></label><label>Tenure <output data-o="t"></output><input type="range" min="5" max="30" step="1" value="20" data-in="t"></label></div><div><div class="note">Estimated EMI</div><div class="big tnum" data-emi-v>-</div><div class="note">Illustration only. Your bank sets the rate.</div><button class="btn sm" style="margin-top:12px" data-act="advisor">Get loan offers</button></div></div></section>
        <section class="sec faq"><h2 class="h3">Questions buyers ask</h2>${[[`What is the price of a ${p.units[0].label} in ${p.name}?`, `A ${p.units[0].label} with ${F.n(p.units[0].carpet)} sq ft of carpet area starts at ${F.inr(p.units[0].price)}, about ${F.psf(p.psf)} per sq ft (sample figures).`], [`Is ${p.name} RERA registered?`, `Yes. Its MahaRERA registration number is ${p.rera}. Scan the QR at the top of this page to open the record.`], [`When is possession?`, p.poss === "Ready" ? "The project is ready to move in and has its occupation certificate." : `The registered possession date is ${p.poss}. Construction is about ${p.progress}% complete.`], [`How far is ${p.name} from ${n.near[0][0]}?`, `It is in Sector ${p.sector}, ${p.nodeName}. ${n.near[0][0]}: ${n.near[0][1]}.`], [`Who is the developer?`, `${p.dev}, with ${P.filter((q) => q.dev === p.dev).length} projects listed on OneSpace.`]].map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
      </div>
      <aside class="side" aria-label="Enquire"><div class="pr">${F.inr(p.from)}<small>all-in, onwards</small></div>
        <label class="fld" style="font-weight:500">Home<select data-side-u>${p.units.map((u, i) => `<option value="${i}">${u.label} · ${F.n(u.carpet)} sq ft · ${F.inr(u.price)}</option>`).join("")}</select></label>
        <div class="fld" style="font-weight:500">Book a site visit<div class="days" data-days>${days.map((d, i) => `<button class="${i === 1 ? "on" : ""}" data-d="${d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}">${d.toLocaleDateString("en-IN", { weekday: "short" })}<b>${d.getDate()}</b>${d.toLocaleDateString("en-IN", { month: "short" })}</button>`).join("")}</div></div>
        <div class="slots" data-slots>${["10:00", "11:30", "13:00", "15:00", "16:30", "18:00"].map((t, i) => `<button class="${i === 3 ? "on" : ""}">${t}</button>`).join("")}</div>
        <button class="btn pri wide" data-act="enquire" data-id="${p.id}">Request a site visit ${arrow}</button>
        <div class="side-row"><button class="btn ghost sm" data-act="save" data-id="${p.id}" data-label>${S.saved.has(p.id) ? "Saved ♥" : "Save"}</button><button class="btn ghost sm" data-act="cmp-btn" data-id="${p.id}">${S.cmp.includes(p.id) ? "In compare" : "Compare"}</button><button class="btn ghost sm" data-act="share">Share</button></div>
        <div class="contact-alt">Or call +91 00000 00000 · WhatsApp same number (sample)</div></aside></div>
      ${sim.length ? `<section class="band" style="margin-top:40px"><div class="band-h"><div><p class="eyebrow">Similar</p><h2 class="h2">Also worth a look</h2></div></div><div class="grid">${sim.map((q) => card(q, null, { noCmp: true })).join("")}</div></section>` : ""}
      </div><div class="mbar"><div><b>${F.inr(p.from)}</b><small>${p.units.map((u) => u.label).join(" · ")}</small></div><button class="btn pri" data-act="enquire" data-id="${p.id}">Enquire</button></div>${foot()}`;
  },
  mount(p) {
    const plan = $("[data-plan]");
    $("[data-units]").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("[data-units] button").forEach((x) => x.classList.toggle("on", x === b)); $$("[data-row]").forEach((r) => r.classList.toggle("hl", r.dataset.row === b.dataset.i)); plan.innerHTML = A.floorPlan(p.units[b.dataset.i], p); $("[data-side-u]").value = b.dataset.i; });
    const pickOne = (sel) => $(sel).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$(`${sel} button`).forEach((x) => x.classList.toggle("on", x === b)); });
    pickOne("[data-days]"); pickOne("[data-slots]");
    const emi = $("[data-emi]"), calc = () => { const a = +$("[data-in=a]", emi).value, r = +$("[data-in=r]", emi).value / 1200, t = +$("[data-in=t]", emi).value * 12; $("[data-o=a]", emi).textContent = F.inr(a); $("[data-o=r]", emi).textContent = `${(+$("[data-in=r]", emi).value).toFixed(2)}%`; $("[data-o=t]", emi).textContent = `${t / 12} years`; $("[data-emi-v]", emi).textContent = `₹${F.n((a * r * (1 + r) ** t) / ((1 + r) ** t - 1))}`; };
    emi.addEventListener("input", calc); calc();
    const mm = makeMap($("[data-mini]"), { onPin: (id) => id !== p.id && go(id) }); mm.set([p, ...P.filter((q) => q.node === p.node && q.id !== p.id)], (q) => (q.id === p.id ? "● " + q.name : F.inr(q.from))); mm.fit([p], 220);
    V.project.cur = p;
  },
};

/* locality guide */
V.locality = {
  sk: () => `<div class="wrap"><div class="l-hero" style="padding-top:28px"><div><div class="sk sk-line w4"></div><div class="sk sk-h"></div><div class="sk sk-line w8"></div><div class="sk sk-line w6"></div><div class="sk" style="height:180px;margin-top:28px"></div></div><div class="sk" style="min-height:420px"></div></div></div>`,
  html(n) {
    const list = P.filter((p) => p.node === n.id), tr = OS.trend(n.id);
    const near = OS.NODES.filter((x) => x.id !== n.id).map((x) => [x, Math.hypot(x.lat - n.lat, x.lon - n.lon)]).sort((a, b) => a[1] - b[1]).slice(0, 5).map((x) => x[0]);
    const bhkRow = (b) => { const us = list.flatMap((p) => p.units.filter((u) => u.bhk === b)); const typ = { 1: 430, 2: 680, 3: 1050, 4: 1560 }[b]; return us.length ? [b, Math.min(...us.map((u) => u.price)), us.reduce((s, u) => s + u.price, 0) / us.length, us.length, true] : [b, typ * n.psf * 0.92, typ * n.psf, 0, false]; };
    return `<div class="wrap"><nav class="crumbs"><a href="#home">Home</a>/<a href="#localities">Localities</a>/<span>${n.name}</span></nav>
      <section class="l-hero"><div><p class="eyebrow">Locality guide · Navi Mumbai</p><h1 class="h1"><span class="dot">${n.name}</span></h1><p class="lede">${n.blurb}</p>
        <div class="l-stats"><div><span>Avg. ₹ / sq ft carpet</span><b>${F.n(n.psf)}</b></div><div><span>1-year change</span><b class="up">+${n.yoy}%</b></div><div><span>Projects on OneSpace</span><b>${list.length}</b></div><div><span>Homes from</span><b>${list.length ? F.inr(Math.min(...list.map((p) => p.from))) : "-"}</b></div></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><a class="btn pri" href="#search" data-node="${n.id}">See all ${n.name} listings ${arrow}</a><button class="btn" data-act="advisor">Ask a ${n.name} advisor</button></div><p class="note" style="margin-top:12px">Rates and change are sample figures for the mock.</p></div>
        <div class="minimap" data-mini style="aspect-ratio:auto;min-height:420px"></div></section>
      <section class="sec"><div class="two"><div><h2 class="h3" style="margin-bottom:12px">Price trend, ₹ per sq ft</h2><div class="chart" data-chart></div><p class="note">Eight quarters to Q4 2026. Sample series.</p></div>
        <div><h2 class="h3" style="margin-bottom:12px">Prices by size</h2><table class="stack"><thead><tr><th>Size</th><th class="r">From</th><th class="r">Average</th><th class="r">Listings</th></tr></thead><tbody>${[1, 2, 3, 4].map(bhkRow).map(([b, lo, avg, c, real]) => `<tr><td><b>${b}${b === 4 ? "+" : ""} BHK</b></td><td class="r">${F.inr(lo)}</td><td class="r">${F.inr(avg)}</td><td class="r">${real ? `<a class="link" href="#search" data-node="${n.id}" data-bhk="${b}">${c}</a>` : "-"}</td></tr>`).join("")}</tbody></table><p class="note">Rows without listings are estimated from the locality rate.</p></div></div></section>
      <section class="sec"><div class="two"><div><h2 class="h3" style="margin-bottom:8px">Why people choose ${n.name}</h2><ul class="list-plain">${n.good.map((g) => `<li>${g}</li>`).join("")}</ul></div><div><h2 class="h3" style="margin-bottom:8px">Worth checking</h2><ul class="list-plain w">${n.watch.map((g) => `<li>${g}</li>`).join("")}</ul></div></div></section>
      <section class="sec"><h2 class="h3">Getting around</h2><div class="nl" style="max-width:720px">${n.near.map(([a, b]) => `<div><b style="font-weight:600">${a}</b><span>${b}</span></div>`).join("")}</div><p class="note">Locality facts to be checked before launch.</p></section>
      <section class="sec"><div class="band-h" style="margin-bottom:20px"><h2 class="h3">Projects in ${n.name}</h2>${list.length ? `<a class="link" href="#search" data-node="${n.id}">Open in search →</a>` : ""}</div>${list.length ? `<div class="grid">${list.map((p) => card(p, null, { noCmp: true })).join("")}</div>` : `<div class="empty"><div class="h3">No live listings in ${n.name} yet.</div><button class="btn" data-act="advisor">Tell me when one is listed</button></div>`}</section>
      <section class="sec faq"><h2 class="h3">${n.name}: questions buyers ask</h2>${[[`What is the average property rate in ${n.name}?`, `About ${F.psf(n.psf)} per sq ft of carpet area in Q4 2026 (sample), up ${n.yoy}% on a year earlier.`], [`Is ${n.name} good for families?`, `${n.good.join(". ")}. Worth checking: ${n.watch.join("; ").toLowerCase()}.`], [`How is ${n.name} connected?`, n.near.map(([a, b]) => `${a} (${b.toLowerCase()})`).join(", ") + "."]].map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
      <section class="sec"><h2 class="h3" style="margin-bottom:14px">Nearby nodes</h2><div class="chips" style="flex-wrap:wrap">${near.map((x) => `<a class="chip" href="#${x.id}">${x.name} <span class="mono" style="font-size:11px;color:var(--mute)">${F.psf(x.psf)}</span></a>`).join("")}</div></section></div>${foot()}`;
  },
  mount(n) {
    const list = P.filter((p) => p.node === n.id), mm = makeMap($("[data-mini]")); mm.set(list); mm.fit(list.length ? list : [{ lat: n.lat, lon: n.lon }], 200);
    const el = $("[data-chart]"), tr = OS.trend(n.id), qs = ["Q1 25", "Q2 25", "Q3 25", "Q4 25", "Q1 26", "Q2 26", "Q3 26", "Q4 26"];
    const draw = () => { const W = el.clientWidth, H = el.clientHeight, l = 54, r = 20, t = 24, b = 30, lo = Math.min(...tr) * 0.97, hi = Math.max(...tr) * 1.02; const x = (i) => l + (i / (tr.length - 1)) * (W - l - r), y = (v) => t + (1 - (v - lo) / (hi - lo)) * (H - t - b); const ticks = [lo, (lo + hi) / 2, hi]; const narrow = W < 420; el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${ticks.map((v) => `<line class="ch-g" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="ch-t" x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${(v / 1000).toFixed(1)}k</text>`).join("")}<path class="ch-a" d="M${x(0)} ${H - b} ${tr.map((v, i) => `L${x(i)} ${y(v)}`).join(" ")} L${x(tr.length - 1)} ${H - b}Z"/><path class="ch-l" d="M${tr.map((v, i) => `${x(i)} ${y(v)}`).join(" L")}"/>${qs.map((q, i) => (narrow && i % 2 ? "" : `<text class="ch-t" x="${x(i)}" y="${H - 10}" text-anchor="middle">${q}</text>`)).join("")}<circle class="ch-p" cx="${x(7)}" cy="${y(tr[7])}" r="5"/><text class="ch-v" x="${x(7) - 10}" y="${y(tr[7]) - 12}" text-anchor="end">${F.psf(tr[7])}</text></svg>`; };
    const ro = new ResizeObserver(draw); ro.observe(el);
  },
};

V.localities = {
  sk: () => `<div class="wrap"><div class="sk sk-h"></div>${'<div class="sk sk-line w8" style="height:30px"></div>'.repeat(8)}</div>`,
  html() {
    const key = V.localities.key || "psf", rows = OS.NODES.map((n) => ({ n, c: P.filter((p) => p.node === n.id).length })).sort((a, b) => (key === "name" ? a.n.name.localeCompare(b.n.name) : key === "c" ? b.c - a.c : b.n[key] - a.n[key]));
    const hi = Math.max(...OS.NODES.map((n) => n.psf));
    return `<div class="wrap" style="padding-top:36px"><p class="eyebrow">Localities</p><h1 class="h1" style="font-size:clamp(40px,5.4vw,80px)">Sixteen nodes, <span class="dot">side by side</span></h1><p class="lede">Average rates per sq ft of carpet area and the last year's change, for every node CIDCO planned. Tap a node for its full guide.</p>
      <div class="chips" style="margin:28px 0 14px">${[["psf", "Price"], ["yoy", "Growth"], ["c", "Listings"], ["name", "A–Z"]].map(([k, l]) => `<button class="chip${key === k ? " on" : ""}" data-lsort="${k}">Sort: ${l}</button>`).join("")}</div>
      <table class="idx stack"><thead><tr><th>Node</th><th class="barc">Avg. ₹ / sq ft</th><th class="r">1-yr change</th><th class="r">Projects</th><th class="r"></th></tr></thead><tbody>${rows.map(({ n, c }) => `<tr><td><a href="#${n.id}"><b>${n.name}</b></a></td><td class="barc"><div style="display:flex;gap:10px;align-items:center"><span class="bar" style="width:${(n.psf / hi) * 70}%"></span><span class="mono nowrap" style="font-size:13px">${F.psf(n.psf)}</span></div></td><td class="r up">+${n.yoy}%</td><td class="r">${c}</td><td class="r"><a class="link" href="#${n.id}">Guide →</a></td></tr>`).join("")}</tbody></table><p class="note">Sample rates for the mock.</p></div>${foot()}`;
  },
  mount() { $$("[data-lsort]").forEach((b) => (b.onclick = () => { V.localities.key = b.dataset.lsort; main.innerHTML = `<div class="view">${V.localities.html()}</div>`; V.localities.mount(); })); },
};

V.saved = {
  sk: () => `<div class="wrap"><div class="sk sk-h"></div><div class="grid">${skCards(3)}</div></div>`,
  html() {
    const list = [...S.saved].map((id) => OS.PROJECT[id]).filter(Boolean);
    return `<div class="wrap" style="padding-top:36px"><p class="eyebrow">Your shortlist</p><h1 class="h1" style="font-size:clamp(40px,5vw,72px)">${list.length ? `${list.length} saved` : "Nothing saved yet"}</h1>
      <p class="lede">Saved on this device. Sign in with your mobile number on the live site to keep it on every device.</p>
      <div style="margin-top:28px">${list.length ? `<div class="grid">${list.map((p) => card(p, p.units)).join("")}</div>` : `<div class="empty"><div class="h3">Tap the heart on any listing to keep it here.</div><a class="btn pri" href="#search">Start browsing ${arrow}</a></div>`}</div>
      ${S.enq.length ? `<section class="sec" style="margin-top:40px"><h2 class="h3">Your enquiries</h2><table class="stack" style="margin-top:12px"><thead><tr><th>Reference</th><th>Project</th><th>Home</th><th>Site visit</th><th class="r">Sent</th></tr></thead><tbody>${S.enq.map((q) => `<tr><td class="mono">${esc(q.ref)}</td><td>${q.id ? `<a class="link" href="#${esc(q.id)}">${esc(q.name)}</a>` : esc(q.name)}</td><td>${esc(q.unit)}</td><td>${esc(q.visit || "-")}</td><td class="r">${esc(q.at)}</td></tr>`).join("")}</tbody></table></section>` : ""}</div>${foot()}`;
  },
};

V.compare = {
  sk: () => `<div class="wrap"><div class="sk sk-h"></div><div class="sk sk-block"></div></div>`,
  html() {
    const ps = S.cmp.map((id) => OS.PROJECT[id]).filter(Boolean);
    if (!ps.length) return `<div class="wrap" style="padding-top:36px"><p class="eyebrow">Compare</p><h1 class="h1" style="font-size:clamp(40px,5vw,72px)">Pick up to three</h1><div class="empty" style="margin-top:28px"><div class="h3">Tick “Compare” on any listing in search.</div><a class="btn pri" href="#search">Go to search ${arrow}</a></div></div>${foot()}`;
    const lo = (k) => Math.min(...ps.map(k)), hi = (k) => Math.max(...ps.map(k));
    const rows = [["Drawing", (p) => `<a href="#${p.id}" style="display:block;border:1px solid var(--line);aspect-ratio:1.5;overflow:hidden">${A.elevation(p)}</a>`], ["Project", (p) => `<a class="link" href="#${p.id}"><b>${p.name}</b></a><div class="note">${p.dev}</div>`], ["Location", (p) => `Sector ${p.sector}, ${p.nodeName}`], ["Starting price", (p) => `<span class="${p.from === lo((q) => q.from) && ps.length > 1 ? "best" : ""}">${F.inr(p.from)}</span>`], ["₹ / sq ft", (p) => `<span class="${p.psf === lo((q) => q.psf) && ps.length > 1 ? "best" : ""}">${F.psf(p.psf)}</span>`], ["vs node average", (p) => `${p.psf > OS.NODE[p.node].psf ? "+" : "−"}${Math.abs(Math.round((p.psf / OS.NODE[p.node].psf - 1) * 100))}%`], ["Homes", (p) => p.units.map((u) => `${u.label} · ${F.n(u.carpet)} sq ft`).join("<br>")], ["Status", (p) => p.status], ["Possession", (p) => p.poss], ["Construction", (p) => `${p.progress}%`], ["Towers / floors", (p) => (p.type === "Plot" ? "-" : `${p.towers} · G+${p.floors}`)], ["Land", (p) => `<span class="${p.acres === hi((q) => q.acres) && ps.length > 1 ? "best" : ""}">${p.acres} acres</span>`], ["Amenities", (p) => `${p.am.length}: ${p.am.slice(0, 4).join(", ")}…`], ["MahaRERA", (p) => `<span class="mono">${p.rera}</span>`], ["", (p) => `<div style="display:grid;gap:6px"><button class="btn sm pri" data-act="enquire" data-id="${p.id}">Enquire</button><button class="btn sm ghost" data-act="cmprm" data-id="${p.id}">Remove</button></div>`]];
    return `<div class="wrap" style="padding-top:36px"><p class="eyebrow">Compare</p><h1 class="h1" style="font-size:clamp(40px,5vw,72px)">${ps.length} side by side</h1><p class="lede">Green marks the best value in each row.</p><div class="ctab" style="margin-top:28px"><table><tbody>${rows.map(([l, f]) => `<tr><td>${l}</td>${ps.map((p) => `<td>${f(p)}</td>`).join("")}${ps.length < 3 ? `<td>${l === "Project" ? `<a class="link" href="#search">+ Add a project</a>` : ""}</td>` : ""}</tr>`).join("")}</tbody></table></div></div>${foot()}`;
  },
};

V.missing = { sk: () => "", html: () => `<div class="wrap" style="padding:80px var(--pad)"><p class="eyebrow">404</p><h1 class="h1" style="font-size:clamp(40px,5vw,72px)">This sheet isn't in <span class="dot">the set</span></h1><p class="lede">The listing may have sold out or been taken down. Here's where to look instead.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:24px"><a class="btn pri" href="#search">Search all homes ${arrow}</a><a class="btn" href="#localities">Browse localities</a></div></div>${foot()}` };

/* ---------- router ---------- */
function go(name) { if (location.hash.slice(1) === name) route(); else location.hash = name; }
let first = true;
function route() {
  closePop(); $(".scrim")?.remove(); $(".light")?.remove(); document.body.style.overflow = "";
  const h = location.hash.slice(1) || "home";
  const [view, arg] = h === "home" ? [V.home] : h === "search" ? [V.search] : h === "localities" ? [V.localities] : h === "saved" ? [V.saved] : h === "compare" ? [V.compare] : h === "admin" ? [V.home] : OS.PROJECT[h] ? [V.project, OS.PROJECT[h]] : OS.NODE[h] ? [V.locality, OS.NODE[h]] : [V.missing];
  const my = ++tok; bar(true);
  main.innerHTML = view.sk(arg); window.scrollTo(0, 0); updateNav();
  document.title = view === V.project ? `${arg.name}, ${arg.nodeName} · OneSpace Realty` : view === V.locality ? `${arg.name} property guide · OneSpace Realty` : view === V.search ? "Search homes in Navi Mumbai · OneSpace Realty" : "OneSpace Realty · Navi Mumbai homes, measured";
  setTimeout(() => { if (my !== tok) return; main.innerHTML = `<div class="view">${view.html(arg)}</div>`; view.mount?.(arg); bar(false); updateNav(); }, RM ? 0 : first ? 650 : 380 + Math.random() * 180);
  first = false;
}
addEventListener("hashchange", route);

/* ---------- global clicks ---------- */
document.addEventListener("click", (e) => {
  const q = e.target.closest("[data-q]"); if (q && !q.closest(".pop")) { e.preventDefault(); return runQuery(q.dataset.q); }
  const nd = e.target.closest("[data-node]"); if (nd) { e.preventDefault(); S.f = blank(); S.f.nodes = [nd.dataset.node]; if (nd.dataset.bhk) S.f.bhk = [+nd.dataset.bhk]; S.text = ""; S.bounds = null; return go("search"); }
  const bd = e.target.closest("[data-budget]"); if (bd) { e.preventDefault(); const [a, b] = bd.dataset.budget.split(",").map(Number); S.f = { ...blank(), min: a, max: b }; S.text = ""; return go("search"); }
  const md = e.target.closest("[data-mode-link]"); if (md) { e.preventDefault(); S.f = blank(); S.f.mode = md.dataset.modeLink; S.text = ""; return go("search"); }
  const a = e.target.closest("[data-act]"); if (!a) return; const act = a.dataset.act, id = a.dataset.id;
  if (act === "save") { e.preventDefault(); S.saved.has(id) ? S.saved.delete(id) : S.saved.add(id); saveState(); $$(`.heart[data-id="${id}"]`).forEach((h) => { h.classList.toggle("on", S.saved.has(id)); h.setAttribute("aria-pressed", S.saved.has(id)); }); if (a.dataset.label !== undefined) a.textContent = S.saved.has(id) ? "Saved ♥" : "Save"; $(`.pin[data-id="${id}"]`)?.classList.toggle("saved", S.saved.has(id)); toast(S.saved.has(id) ? `${OS.PROJECT[id].name} saved to your shortlist` : "Removed from your shortlist"); }
  if (act === "cmp" || act === "cmp-btn") { const on = !S.cmp.includes(id); if (on && S.cmp.length >= 3) { e.preventDefault(); return toast("You can compare three at a time. Remove one first."); } S.cmp = on ? [...S.cmp, id] : S.cmp.filter((x) => x !== id); saveState(); if (act === "cmp-btn") a.textContent = on ? "In compare" : "Compare"; }
  if (act === "cmprm") { S.cmp = S.cmp.filter((x) => x !== id); saveState(); route(); }
  if (act === "cmpclear") { S.cmp = []; saveState(); $$("[data-act=cmp]").forEach((c) => (c.checked = false)); }
  if (act === "enquire") { const sd = $("[data-days] .on"), sl = $("[data-slots] .on"); enquire(OS.PROJECT[id], { unit: +($("[data-side-u]")?.value || 0), day: a.closest(".side") ? sd?.dataset.d : "", slot: sl?.textContent }); }
  if (act === "advisor") { e.preventDefault(); enquire(null); }
  if (act === "strip-go") { S.text = ""; S.shown = 8; go("search"); }
  if (act === "more") moreFilters();
  if (act === "showmore") { S.shown += 8; refresh(); }
  if (act === "fab") { S.view = S.view === "map" ? "split" : "map"; $("[data-res]").className = `res ${S.view}`; a.textContent = S.view === "map" ? "List" : "Map"; scrollTo(0, 0); requestAnimationFrame(() => V.search.map?.refit()); }
  if (act === "share") { const url = location.href; (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => toast("Link copied"), () => toast(url)); }
  if (act === "rail") { const r = $("[data-rail]"); r.scrollBy({ left: +a.dataset.d * r.clientWidth * 0.8, behavior: RM ? "auto" : "smooth" }); }
  if (act === "slide") { e.preventDefault(); const s = a.closest(".pics").querySelector("[data-slides]"); s.scrollBy({ left: +a.dataset.d * s.clientWidth, behavior: RM ? "auto" : "smooth" }); }
  if (act === "light") {
    const p = V.project.cur, views = [A.elevation(p), A.sitePlan(p), ...p.units.slice(0, 2).map((u) => A.floorPlan(u, p)), A.elevation(p, { v: 3 })];
    const l = document.createElement("div"); l.className = "light"; l.innerHTML = `<div class="light-h"><b>${p.name} · drawings</b><div style="display:flex;gap:6px"><button class="btn sm" data-d="-1">‹ Prev</button><button class="btn sm" data-d="1">Next ›</button><button class="btn sm dark" data-close>Close</button></div></div><div class="slides">${views.map((v) => `<div>${v}</div>`).join("")}</div>`;
    document.body.append(l); const sl = $(".slides", l); requestAnimationFrame(() => (sl.scrollLeft = sl.clientWidth * +a.dataset.i));
    l.addEventListener("click", (ev) => { if (ev.target.closest("[data-close]")) l.remove(); const d = ev.target.closest("[data-d]"); if (d) sl.scrollBy({ left: +d.dataset.d * sl.clientWidth, behavior: "smooth" }); });
  }
});
document.addEventListener("scroll", (e) => { const s = e.target; if (!s.matches?.("[data-slides]")) return; const i = Math.round(s.scrollLeft / s.clientWidth); s.parentElement.querySelectorAll(".dots i").forEach((d, k) => d.classList.toggle("on", k === i)); }, true);
addEventListener("keydown", (e) => { const l = $(".light .slides"); if (l && (e.key === "ArrowRight" || e.key === "ArrowLeft")) l.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * l.clientWidth, behavior: "smooth" }); });

route();
}
