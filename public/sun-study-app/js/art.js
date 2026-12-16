/* Drawings in the Sun Study hand: elevations, site plans, floor plans, QR, the city map and the hero model.
   Every picture is generated SVG, so the mock ships no photos and stays light. */
(() => {
const { rng } = OS;
const R = (v) => Math.round(v * 10) / 10;

const paper = (W, H) => `<rect x="-600" y="-400" width="${W + 1200}" height="${H + 800}" class="a-paper"/><g class="a-grid">${Array.from({ length: 30 }, (_, i) => `<line x1="${(i - 10) * 64}" y1="-400" x2="${(i - 10) * 64}" y2="${H + 400}"/>`).join("")}${Array.from({ length: 20 }, (_, i) => `<line x1="-600" y1="${(i - 6) * 64}" x2="${W + 600}" y2="${(i - 6) * 64}"/>`).join("")}</g>`;
/* Front elevation of a project, with its shadow cast to the right like a late-afternoon sun study. */
function elevation(p, opt = {}) {
  const W = 640, H = 420, G = 336, r = rng(p.seed + (opt.v || 0));
  let back = "", body = "", shade = "", trees = "", dims = "";
  const sky = paper(W, H);
  const sh = 0.55 + r() * 0.35; // shadow length per height
  const box = (x, w, h, kind) => {
    const y = G - h;
    shade += `<polygon class="a-shadow" points="${R(x + w)},${G} ${R(x + w + h * sh * 0.5)},${G} ${R(x + w + h * sh * 0.5 - 0)},${R(G - 0)} ${R(x + w)},${R(y + h * 0.08)}"/>`;
    shade += `<polygon class="a-shadow" points="${R(x + w)},${R(y)} ${R(x + w + Math.min(26, w * 0.18))},${R(y + 10)} ${R(x + w + Math.min(26, w * 0.18))},${G} ${R(x + w)},${G}"/>`;
    let s = `<rect class="a-body drw" pathLength="1" x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}"/>`;
    if (kind === "tower") {
      const fl = Math.max(6, Math.min(40, Math.round(h / 8)));
      const fh = h / fl;
      for (let k = 1; k < fl; k++) s += `<line class="a-fine" x1="${R(x)}" y1="${R(y + k * fh)}" x2="${R(x + w)}" y2="${R(y + k * fh)}"/>`;
      const cols = Math.max(3, Math.round(w / 18));
      for (let k = 1; k < cols; k++) if (k % 2) s += `<line class="a-fine" x1="${R(x + (k * w) / cols)}" y1="${R(y)}" x2="${R(x + (k * w) / cols)}" y2="${G}"/>`;
      s += `<rect class="a-crown" x="${R(x - 3)}" y="${R(y - 6)}" width="${R(w + 6)}" height="6"/>`;
    } else if (kind === "glass") {
      for (let k = 1; k < 12; k++) s += `<line class="a-fine" x1="${R(x + (k * w) / 12)}" y1="${R(y)}" x2="${R(x + (k * w) / 12)}" y2="${G}"/>`;
      for (let k = 1; k < h / 22; k++) s += `<line class="a-fine" x1="${R(x)}" y1="${R(y + k * 22)}" x2="${R(x + w)}" y2="${R(y + k * 22)}"/>`;
    } else if (kind === "villa") {
      s += `<polyline class="a-body" points="${R(x - 4)},${R(y)} ${R(x + w / 2)},${R(y - 26)} ${R(x + w + 4)},${R(y)}"/>`;
      s += `<rect class="a-fine" x="${R(x + w * 0.15)}" y="${R(y + h * 0.18)}" width="${R(w * 0.3)}" height="${R(h * 0.3)}"/><rect class="a-fine" x="${R(x + w * 0.55)}" y="${R(y + h * 0.18)}" width="${R(w * 0.3)}" height="${R(h * 0.3)}"/><rect class="a-fine" x="${R(x + w * 0.38)}" y="${R(G - h * 0.42)}" width="${R(w * 0.24)}" height="${R(h * 0.42)}"/>`;
    } else if (kind === "shop") {
      for (let k = 0; k < 5; k++) s += `<rect class="a-fine" x="${R(x + 10 + k * ((w - 20) / 5))}" y="${R(G - h * 0.55)}" width="${R((w - 20) / 5 - 8)}" height="${R(h * 0.55)}"/>`;
      s += `<rect class="a-accentfill" x="${R(x + 10)}" y="${R(G - h * 0.72)}" width="${R(w - 20)}" height="7"/>`;
    }
    return s;
  };
  if (p.type === "Plot") return sitePlan(p, opt);
  if (p.type === "Villa") {
    for (let k = 0; k < 5; k++) body += box(48 + k * 108, 84, 96 + (k % 2) * 8, "villa");
  } else if (p.type === "Shop") {
    body += box(70, 500, 118, "shop");
    back += `<rect class="a-back" x="120" y="${G - 220}" width="160" height="220"/><rect class="a-back" x="340" y="${G - 260}" width="140" height="260"/>`;
  } else if (p.type === "Office") {
    body += box(210, 170, 250, "glass");
    back += `<rect class="a-back" x="90" y="${G - 140}" width="100" height="140"/><rect class="a-back" x="420" y="${G - 170}" width="110" height="170"/>`;
  } else {
    const n = Math.max(1, Math.min(4, p.towers));
    const tw = Math.min(118, 420 / n);
    const gap = (W - 120 - n * tw) / Math.max(1, n - 1);
    for (let k = 0; k < n; k++) {
      const h = Math.min(286, 70 + p.floors * 6.6) * (0.84 + r() * 0.16);
      body += box(n === 1 ? 260 : 60 + k * (tw + gap), tw, h, "tower");
    }
    back += `<rect class="a-back" x="${W - 70}" y="${G - 110}" width="60" height="110"/>`;
  }
  for (let k = 0; k < 9; k++) {
    const x = 20 + r() * (W - 40), rr = 8 + r() * 10;
    trees += `<circle class="a-tree" cx="${R(x)}" cy="${R(G - rr)}" r="${R(rr)}"/><line class="a-fine" x1="${R(x)}" y1="${R(G - rr)}" x2="${R(x)}" y2="${G}"/>`;
  }
  const label = p.type === "Apartment" ? `G+${p.floors}` : p.type === "Office" ? `G+${p.floors}` : p.type === "Villa" ? "G+2" : "G+3";
  dims = `<g class="a-dim"><line x1="26" y1="${G}" x2="26" y2="${G - 240}"/><line x1="20" y1="${G - 240}" x2="32" y2="${G - 240}"/><text x="34" y="${G - 246}">${label}</text></g>`;
  const mark = `<rect class="a-accentfill" x="${W - 40}" y="22" width="10" height="10"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Elevation drawing of ${p.name}">${sky}${back}${shade}${body}${trees}<line class="a-ground" x1="0" y1="${G}" x2="${W}" y2="${G}"/>${dims}${mark}<text class="a-cap" x="20" y="${H - 22}">ELEVATION · ${p.name.toUpperCase()}</text><text class="a-cap" x="${W - 20}" y="${H - 22}" text-anchor="end">1:500</text></svg>`;
}

/* Site plan from above, buildings with shadows falling north-east. */
function sitePlan(p, opt = {}) {
  const W = 640, H = 420, r = rng(p.seed + 7 + (opt.v || 0));
  let s = paper(W, H);
  s += `<rect class="a-road" x="-600" y="${H - 78}" width="${W + 1200}" height="38"/><rect class="a-road" x="0" y="${H - 78}" width="${W}" height="38"/><line class="a-dash" x1="0" y1="${H - 59}" x2="${W}" y2="${H - 59}"/>`;
  s += `<rect class="a-site drw" pathLength="1" x="60" y="40" width="${W - 120}" height="${H - 150}"/>`;
  if (p.type === "Plot") {
    const cols = 6, rows = 3, cw = (W - 140) / cols, ch = (H - 170) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const hl = i === 2 && j === 1;
      s += `<rect class="${hl ? "a-hl" : "a-fine"}" x="${R(70 + i * cw)}" y="${R(50 + j * ch)}" width="${R(cw - 8)}" height="${R(ch - 8)}"/>`;
      s += `<text class="a-tiny" x="${R(74 + i * cw)}" y="${R(64 + j * ch)}">${String(i * rows + j + 1).padStart(2, "0")}</text>`;
    }
  } else {
    const n = p.type === "Villa" ? 8 : Math.max(1, Math.min(5, p.towers));
    for (let k = 0; k < n; k++) {
      const w = p.type === "Villa" ? 46 : 84, h = p.type === "Villa" ? 60 : 84;
      const x = 90 + (k % 4) * ((W - 220) / Math.max(1, Math.min(n, 4) - 0.6)) * (n === 1 ? 0 : 1) + (n === 1 ? 180 : 0);
      const y = 70 + Math.floor(k / 4) * 120 + r() * 20;
      const L = (p.type === "Villa" ? 18 : 30 + p.floors * 1.2);
      s += `<polygon class="a-shadow" points="${R(x + w)},${R(y)} ${R(x + w + L)},${R(y - L * 0.5)} ${R(x + w + L)},${R(y + h - L * 0.5)} ${R(x + w)},${R(y + h)}"/><polygon class="a-shadow" points="${R(x)},${R(y)} ${R(x + L)},${R(y - L * 0.5)} ${R(x + w + L)},${R(y - L * 0.5)} ${R(x + w)},${R(y)}"/>`;
      s += `<rect class="a-roof" x="${R(x)}" y="${R(y)}" width="${w}" height="${h}"/><line class="a-fine" x1="${R(x)}" y1="${R(y)}" x2="${R(x + w)}" y2="${R(y + h)}"/><line class="a-fine" x1="${R(x + w)}" y1="${R(y)}" x2="${R(x)}" y2="${R(y + h)}"/>`;
      s += `<text class="a-tiny" x="${R(x + 4)}" y="${R(y + h + 12)}">${p.type === "Villa" ? "V" : "T"}${k + 1}</text>`;
    }
    for (let k = 0; k < 14; k++) s += `<circle class="a-tree" cx="${R(80 + r() * (W - 160))}" cy="${R(60 + r() * (H - 190))}" r="${R(6 + r() * 6)}"/>`;
    if (p.am.includes("Swimming pool")) s += `<rect class="a-water" x="${W - 190}" y="${H - 150}" width="90" height="30"/>`;
  }
  s += `<g class="a-dim"><path d="M${W - 50} 60 l8 22 l-8 -6 l-8 6 z" class="a-north"/><text x="${W - 54}" y="100">N</text></g>`;
  s += `<text class="a-cap" x="20" y="${H - 14}">SITE PLAN · ${p.acres} ACRES</text><text class="a-cap" x="${W - 20}" y="${H - 14}" text-anchor="end">SECTOR ${p.sector}, ${p.nodeName.toUpperCase()}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Site plan of ${p.name}">${s}</svg>`;
}

/* Floor plan per unit type, rooms labelled with approximate dimensions. */
const PLANS = {
  1: [[0, 0, .56, .78, "Living / dining"], [.56, 0, .44, .5, "Bedroom"], [.56, .5, .26, .28, "Kitchen"], [.82, .5, .18, .28, "Bath"], [0, .78, 1, .22, "Balcony"]],
  2: [[0, 0, .34, .52, "Bedroom 2"], [0, .52, .18, .26, "Bath"], [.18, .52, .16, .26, "Utility"], [.34, 0, .36, .78, "Living / dining"], [.7, 0, .3, .5, "Master bed"], [.7, .5, .3, .28, "Kitchen"], [0, .78, 1, .22, "Balcony"]],
  3: [[0, 0, .3, .45, "Bedroom 3"], [0, .45, .3, .33, "Bedroom 2"], [.3, 0, .38, .78, "Living / dining"], [.68, 0, .32, .42, "Master bed"], [.68, .42, .16, .36, "Bath"], [.84, .42, .16, .36, "Kitchen"], [0, .78, .6, .22, "Deck"], [.6, .78, .4, .22, "Balcony"]],
  4: [[0, 0, .25, .4, "Bedroom 4"], [0, .4, .25, .38, "Bedroom 3"], [.25, 0, .4, .78, "Living / dining"], [.65, 0, .35, .3, "Master bed"], [.65, .3, .2, .48, "Bedroom 2"], [.85, .3, .15, .48, "Kitchen"], [0, .78, 1, .22, "Wraparound deck"]],
  0: [[0, 0, .18, 1, "Core"], [.18, 0, .82, .84, "Open floor"], [.18, .84, .82, .16, "Frontage / glazing"]],
};
function floorPlan(u, p) {
  const W = 640, H = 420, x0 = 70, y0 = 46, w = 500, h = 300;
  const key = p.type === "Plot" || p.type === "Office" || p.type === "Shop" ? 0 : Math.min(4, u.bhk || 2);
  const side = Math.sqrt(u.carpet * (w / h)); // ft
  const ftW = side, ftH = u.carpet / side;
  let s = paper(W, H);
  if (p.type === "Plot") {
    s += `<rect class="a-site drw" pathLength="1" x="${x0}" y="${y0}" width="${w}" height="${h}"/><rect class="a-dash" x="${x0 + 30}" y="${y0 + 30}" width="${w - 60}" height="${h - 60}"/><text class="a-room" x="${x0 + w / 2}" y="${y0 + h / 2}" text-anchor="middle">Buildable area (setbacks dashed)</text>`;
  } else for (const [a, b, c, d, label] of PLANS[key]) {
    const X = x0 + a * w, Y = y0 + b * h, CW = c * w, CH = d * h;
    s += `<rect class="${label.startsWith("Balcony") || label.includes("deck") || label === "Deck" ? "a-balc" : "a-wall"}" x="${R(X)}" y="${R(Y)}" width="${R(CW)}" height="${R(CH)}"/>`;
    s += `<text class="a-room" x="${R(X + CW / 2)}" y="${R(Y + CH / 2)}" text-anchor="middle">${label}</text>`;
    if (CW > 70 && CH > 50) s += `<text class="a-tiny" x="${R(X + CW / 2)}" y="${R(Y + CH / 2 + 15)}" text-anchor="middle">${Math.round(c * ftW)}′ × ${Math.round(d * ftH)}′</text>`;
  }
  s += `<g class="a-dim"><line x1="${x0}" y1="${y0 + h + 22}" x2="${x0 + w}" y2="${y0 + h + 22}"/><line x1="${x0}" y1="${y0 + h + 16}" x2="${x0}" y2="${y0 + h + 28}"/><line x1="${x0 + w}" y1="${y0 + h + 16}" x2="${x0 + w}" y2="${y0 + h + 28}"/><text x="${x0 + w / 2}" y="${y0 + h + 40}" text-anchor="middle">${OS.fmt.n(u.carpet)} sq ft carpet (RERA)</text></g>`;
  s += `<text class="a-cap" x="20" y="${H - 14}">TYPICAL PLAN · ${u.label.toUpperCase()}</text><text class="a-cap" x="${W - 20}" y="${H - 14}" text-anchor="end">INDICATIVE</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Floor plan, ${u.label}">${s}</svg>`;
}

/* A QR-shaped placeholder. The live site renders the MahaRERA QR for the project. */
function qr(seed, size = 84) {
  const N = 25, r = rng(seed), m = size / N; let s = "";
  const finder = (x, y) => `<rect x="${x * m}" y="${y * m}" width="${7 * m}" height="${7 * m}" class="q-on"/><rect x="${(x + 1) * m}" y="${(y + 1) * m}" width="${5 * m}" height="${5 * m}" class="q-off"/><rect x="${(x + 2) * m}" y="${(y + 2) * m}" width="${3 * m}" height="${3 * m}" class="q-on"/>`;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if ((i < 8 && j < 8) || (i > 16 && j < 8) || (i < 8 && j > 16)) continue;
    if (r() > 0.52) s += `<rect x="${R(i * m)}" y="${R(j * m)}" width="${R(m + 0.2)}" height="${R(m + 0.2)}" class="q-on"/>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="MahaRERA QR code (sample)"><rect width="${size}" height="${size}" class="q-off"/>${s}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</svg>`;
}

/* ---- the city map: world coords 1000 wide ---- */
const B = { lon0: 72.93, lon1: 73.15, lat0: 18.88, lat1: 19.19 };
const WW = 1000, WH = Math.round(1000 * ((B.lat1 - B.lat0) / ((B.lon1 - B.lon0) * 0.945)));
const P = (lat, lon) => [R(((lon - B.lon0) / (B.lon1 - B.lon0)) * WW), R(((B.lat1 - lat) / (B.lat1 - B.lat0)) * WH)];
const pts = (a) => a.map(([la, lo]) => P(la, lo).join(",")).join(" ");
const WATER = [[19.19, 72.93], [19.19, 72.985], [19.14, 72.983], [19.1, 72.99], [19.07, 72.988], [19.045, 72.997], [19.02, 73.0], [19.0, 73.006], [18.985, 73.01], [18.975, 73.0], [18.955, 72.985], [18.94, 72.97], [18.925, 72.955], [18.91, 72.94], [18.88, 72.935], [18.88, 72.93]];
const CREEK2 = [[19.0, 73.006], [18.99, 73.03], [18.985, 73.06], [18.975, 73.1], [18.968, 73.15], [18.955, 73.15], [18.962, 73.1], [18.972, 73.06], [18.978, 73.03], [18.985, 73.01]];
const HARBOUR = [[19.063, 72.998], [19.062, 73.011], [19.047, 73.017], [19.033, 73.018], [19.022, 73.019], [19.019, 73.039], [19.026, 73.059], [19.017, 73.08], [19.007, 73.095], [18.991, 73.121]];
const TRANS = [[19.063, 72.998], [19.076, 73.017], [19.103, 73.011], [19.117, 73.003], [19.158, 72.999]];
const METRO = [[19.019, 73.039], [19.03, 73.055], [19.04, 73.068], [19.047, 73.085], [19.06, 73.105]];
const ATAL = [[18.982, 73.003], [18.99, 72.93]];
function mapBase() {
  const ring = (lat, lon, rx, ry) => { const [x, y] = P(lat, lon); return `<ellipse class="m-hill" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="m-hill" cx="${x}" cy="${y}" rx="${rx * 0.62}" ry="${ry * 0.62}"/><ellipse class="m-hill" cx="${x}" cy="${y}" rx="${rx * 0.28}" ry="${ry * 0.28}"/>`; };
  const [ax, ay] = P(18.99, 73.065);
  const labels = OS.NODES.map((n) => { const [x, y] = P(n.lat, n.lon); return `<text class="m-node" x="${x}" y="${y - 34}" text-anchor="middle">${n.name.toUpperCase()}</text>`; }).join("");
  return `<rect x="-2000" y="-2000" width="${WW + 4000}" height="${WH + 4000}" class="m-land"/>
  <g class="m-grid">${Array.from({ length: 26 }, (_, i) => `<line x1="${i * 40}" y1="0" x2="${i * 40}" y2="${WH}"/>`).join("")}${Array.from({ length: Math.ceil(WH / 40) }, (_, i) => `<line x1="0" y1="${i * 40}" x2="${WW}" y2="${i * 40}"/>`).join("")}</g>
  <polygon class="m-water" points="${pts(WATER)} ${P(18.88, 72.0).join(",")} ${P(19.19, 72.0).join(",")}"/><polygon class="m-water" points="${pts(CREEK2)}"/>
  ${ring(19.02, 73.052, 60, 46)}${ring(19.055, 73.04, 44, 70)}${ring(18.93, 73.0, 70, 50)}
  <g transform="translate(${ax} ${ay}) rotate(-12)"><rect class="m-air" x="-110" y="-40" width="220" height="80"/><line class="m-run" x1="-96" y1="-14" x2="96" y2="-14"/><line class="m-run" x1="-96" y1="16" x2="96" y2="16"/><text class="m-small" x="0" y="64" text-anchor="middle">NMIA</text></g>
  <polyline class="m-atal" points="${pts(ATAL)}"/><text class="m-small" x="${P(18.993, 72.95)[0]}" y="${P(18.993, 72.95)[1]}">ATAL SETU</text>
  <polyline class="m-rail" points="${pts(HARBOUR)}"/><polyline class="m-rail" points="${pts(TRANS)}"/><polyline class="m-metro" points="${pts(METRO)}"/>
  ${labels}`;
}

/* Hero picture: an axonometric white model; shadows follow the cursor (the sun). */
function heroModel(sunX = 0.62) {
  const r = rng(19033), S = 38, N = 8, cos = 0.866, sin = 0.5, ox = 330, oy = 196;
  const iso = (i, j, z = 0) => [ox + (i - j) * cos * S, oy + (i + j) * sin * S - z];
  const az = -Math.PI * 0.15 - sunX * Math.PI * 0.7; // sun moves across the day
  const L = 0.55 + Math.abs(sunX - 0.5) * 1.6;     // long shadows morning and evening
  const sd = [Math.cos(az) * L, Math.sin(az) * L];
  const blocks = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const v = r(); if ((i + j) % 4 === 3) continue; // roads
    blocks.push({ i: i + 0.12, j: j + 0.12, w: 0.76, d: 0.76, h: v < 0.18 ? 0 : (v < 0.72 ? 14 + r() * 30 : 46 + r() * 70), hl: i === 5 && j === 2 });
  }
  let shadows = "", bodies = "", trees = "";
  const hull = (ps) => { ps.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const p of ps) { while (lo.length > 1 && c(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of ps.slice().reverse()) { while (up.length > 1 && c(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  for (const b of blocks) {
    if (!b.h) { const [x, y] = iso(b.i + 0.38, b.j + 0.38); trees += `<circle class="h-tree" cx="${R(x)}" cy="${R(y - 8)}" r="9"/>`; continue; }
    const k = b.h / S; const base = [[b.i, b.j], [b.i + b.w, b.j], [b.i + b.w, b.j + b.d], [b.i, b.j + b.d]];
    const all = base.concat(base.map(([a, c]) => [a + sd[0] * k, c + sd[1] * k]));
    shadows += `<polygon class="h-shadow" points="${hull(all).map(([a, c]) => iso(a, c).map(R).join(",")).join(" ")}"/>`;
  }
  blocks.filter((b) => b.h).sort((a, b) => a.i + a.j - (b.i + b.j)).forEach((b) => {
    const t = [iso(b.i, b.j, b.h), iso(b.i + b.w, b.j, b.h), iso(b.i + b.w, b.j + b.d, b.h), iso(b.i, b.j + b.d, b.h)];
    const g = [iso(b.i + b.w, b.j), iso(b.i + b.w, b.j + b.d), iso(b.i, b.j + b.d)];
    const f = (a) => a.map((p) => p.map(R).join(",")).join(" ");
    const lit = Math.cos(az - 0.5) > 0;
    bodies += `<polygon class="${lit ? "h-r" : "h-l"}" points="${f([t[1], t[2], g[1], g[0]])}"/><polygon class="${lit ? "h-l" : "h-r"}" points="${f([t[2], t[3], g[2], g[1]])}"/><polygon class="${b.hl ? "h-hl" : "h-top"}" points="${f(t)}"/>`;
  });
  const ground = [iso(0, 0), iso(N, 0), iso(N, N), iso(0, N)].map((p) => p.map(R).join(",")).join(" ");
  return `<polygon class="h-plinth" points="${ground}"/><g class="h-roads">${Array.from({ length: N + 1 }, (_, i) => `<line x1="${R(iso(i, 0)[0])}" y1="${R(iso(i, 0)[1])}" x2="${R(iso(i, N)[0])}" y2="${R(iso(i, N)[1])}"/><line x1="${R(iso(0, i)[0])}" y1="${R(iso(0, i)[1])}" x2="${R(iso(N, i)[0])}" y2="${R(iso(N, i)[1])}"/>`).join("")}</g>${shadows}${trees}${bodies}`;
}

OS.art = { elevation, sitePlan, floorPlan, qr, mapBase, heroModel, P, WW, WH };
})();
