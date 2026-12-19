/* OneSpace map mock: the listing layer and the content layer. SAMPLE data only.
   Projects come from data.js (new launches and under-construction). Resale homes below are generated
   so the map feels like a live market; society names, prices and owners are invented. */
(() => {
const { rng } = OS;
const F = OS.fmt;
const h = (s) => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

// Small bounds per node so pins stay on land (approximate).
const SPREAD = { vashi: [.010, .008], sanpada: [.006, .006], turbhe: [.006, .006], nerul: [.010, .010], belapur: [.008, .010], koparkhairane: [.010, .008], airoli: [.010, .008], ghansoli: [.008, .006], kharghar: [.014, .016], seawoods: [.006, .008], kalamboli: [.008, .008], kamothe: [.008, .008], panvel: [.012, .012], taloja: [.010, .010], ulwe: [.012, .012], dronagiri: [.010, .010] };
const SOC = ["Shree Ganesh CHS", "Sai Krupa CHS", "Om Shanti Apartments", "Gokul Dham", "Mayuresh Residency", "Hiranandani Glades", "Neelkanth Heights", "Siddhivinayak Tower", "Sea Breeze CHS", "Green Acres", "Raj Legacy", "Kalpataru Enclave", "Mahavir Millennium", "Sector Garden CHS", "Silver Oak", "Akshar Elementa", "Paradise Heights", "Lotus Court", "Royal Palms", "Sunrise Enclave", "Tulsi Vihar", "Shubh Laxmi", "Krishna Kunj", "Navratna Apartments", "Dhruv Darshan", "Arihant Aura", "Bhoomi Classic", "Sanskruti CHS", "Ashok Garden", "Laxmi Niwas"];
const FEAT = ["East facing", "Corner flat", "Two balconies", "Modular kitchen", "Semi-furnished", "Fully furnished", "Higher floor", "Garden view", "Creek view", "Hill view", "Society pool", "Covered parking", "Close to station", "OC received", "Vastu compliant", "Newly painted", "Gas pipeline", "Lift and power backup", "Walk to market", "Near school"];
const OWN = ["Owner via OneSpace", "OneSpace exclusive", "Owner via OneSpace", "OneSpace verified"];

const out = [];
// 1) Every project unit type becomes a listing pin (new homes)
OS.PROJECTS.forEach((p) => {
  out.push({
    id: `p-${p.id}`, kind: "project", project: p.id, name: p.name, node: p.node, nodeName: p.nodeName, sector: p.sector,
    lat: p.lat, lon: p.lon, price: p.from, priceTo: p.to, type: p.type, status: p.status, poss: p.poss,
    bhk: p.units.map((u) => u.bhk).filter(Boolean), carpet: Math.min(...p.units.map((u) => u.carpet)), carpetTo: Math.max(...p.units.map((u) => u.carpet)),
    psf: p.psf, dev: p.dev, seed: p.seed, rera: p.rera, verified: p.verified, added: p.added, views: p.views, tags: p.tags,
    mode: p.type === "Office" || p.type === "Shop" ? "commercial" : "buy",
  });
});

// 2) Resale homes and rentals
const nodes = OS.NODES.filter((n) => SPREAD[n.id]);
for (let i = 0; i < 168; i++) {
  const r = rng(h("resale" + i));
  const n = nodes[Math.floor(r() * nodes.length)];
  const [dy, dx] = SPREAD[n.id];
  const bhk = r() < 0.18 ? 1 : r() < 0.62 ? 2 : r() < 0.9 ? 3 : 4;
  const carpet = Math.round(({ 1: 420, 2: 660, 3: 1010, 4: 1480 }[bhk] * (0.88 + r() * 0.3)) / 5) * 5;
  const rent = r() < 0.22;
  const psf = Math.round(n.psf * (0.82 + r() * 0.3));
  const price = rent ? Math.round((carpet * psf * 0.0028) / 500) * 500 : Math.round((carpet * psf) / 1e5) * 1e5;
  const age = 1 + Math.floor(r() * 22);
  const floors = 7 + Math.floor(r() * 24);
  const fl = 1 + Math.floor(r() * floors);
  const soc = SOC[Math.floor(r() * SOC.length)];
  const feats = [...FEAT].sort(() => r() - 0.5).slice(0, 4);
  const added = Math.floor(r() * 45);
  const cut = !rent && r() < 0.16 ? Math.round((price * (0.02 + r() * 0.04)) / 1e5) * 1e5 : 0;
  out.push({
    id: `r-${i + 101}`, kind: rent ? "rent" : "resale", name: soc, node: n.id, nodeName: n.name, sector: 1 + Math.floor(r() * 45),
    lat: n.lat + (r() - 0.5) * dy * 2, lon: n.lon + (r() - 0.5) * dx * 2,
    price, priceTo: price, type: r() < 0.06 ? "Villa" : "Apartment", status: "Ready to move", poss: "Ready",
    bhk: [bhk], carpet, carpetTo: carpet, psf, floor: fl, floors, age, feats, cut,
    furnishing: ["Unfurnished", "Semi-furnished", "Fully furnished"][Math.floor(r() * 3)],
    facing: ["East", "North-East", "West", "North", "South-East"][Math.floor(r() * 5)],
    seed: h(soc + i), verified: r() > 0.2, owner: OWN[Math.floor(r() * OWN.length)], added, views: 40 + Math.floor(r() * 700), saves: Math.floor(r() * 60),
    open: !rent && r() < 0.14 ? ["Sat 11 am to 1 pm", "Sun 4 to 6 pm", "Sat 5 to 7 pm"][Math.floor(r() * 3)] : "",
    video: r() < 0.3, mode: rent ? "rent" : "buy",
  });
}
OS.L = out;
OS.LID = Object.fromEntries(out.map((l) => [l.id, l]));

OS.badge = (l) => {
  if (l.kind === "project") return l.status === "New launch" ? ["New launch", "hot"] : l.status === "Ready to move" ? ["Ready to move", ""] : [`Possession ${l.poss}`, ""];
  if (l.cut) return [`Price cut ${F.inr(l.cut)}`, "cut"];
  if (l.open) return [`Site visits ${l.open.split(" ")[0]}`, "open"];
  if (l.added < 3) return [l.added === 0 ? "Listed today" : `${l.added} day${l.added > 1 ? "s" : ""} on OneSpace`, "new"];
  if (l.video) return ["Video tour", ""];
  return [l.feats ? l.feats[0] : "Verified", ""];
};
OS.priceLabel = (l) => (l.kind === "rent" ? `₹${Math.round(l.price / 1000)}k/mo` : F.inr(l.price).replace("₹", "₹").replace(" Cr", " Cr").replace(" L", " L"));
OS.pinLabel = (l) => { if (l.kind === "rent") return `₹${Math.round(l.price / 1000)}k`; const v = l.price; return v >= 1e7 ? `₹${(v / 1e7).toFixed(1)}Cr` : `₹${Math.round(v / 1e5)}L`; };

/* ---------- content layer (SEO / AEO) ---------- */
OS.ADVISORS = [
  { id: "riya", name: "Riya Kulkarni", area: ["kharghar", "taloja", "kamothe"], since: 2016, deals: 214, rating: 4.9, reviews: 86, langs: "English, Marathi, Hindi" },
  { id: "aditya", name: "Aditya Menon", area: ["ulwe", "dronagiri", "panvel"], since: 2018, deals: 168, rating: 4.8, reviews: 61, langs: "English, Hindi, Malayalam" },
  { id: "sana", name: "Sana Shaikh", area: ["vashi", "sanpada", "turbhe", "nerul"], since: 2014, deals: 302, rating: 4.9, reviews: 112, langs: "English, Hindi, Urdu" },
  { id: "mohit", name: "Mohit Shah", area: ["belapur", "seawoods", "kalamboli"], since: 2013, deals: 356, rating: 5.0, reviews: 140, langs: "English, Hindi, Gujarati" },
  { id: "pranav", name: "Pranav Deshmukh", area: ["airoli", "ghansoli", "koparkhairane"], since: 2019, deals: 121, rating: 4.7, reviews: 44, langs: "English, Marathi" },
];
OS.advisorFor = (node) => OS.ADVISORS.find((a) => a.area.includes(node)) || OS.ADVISORS[3];

OS.GUIDES = [
  { id: "kharghar-2027", cat: "Locality guide", node: "kharghar", t: "Kharghar in 2027: prices, the metro, and the sectors worth a look", m: 8, d: "Sector by sector: where the metro helps, where the hills cost you, and what ₹1 crore buys today." },
  { id: "airport-effect", cat: "Market note", node: "ulwe", t: "What the new airport has done to Ulwe, Dronagiri and Panvel", m: 6, d: "A year after NMIA opened: launches, rents, and which promises have actually arrived." },
  { id: "carpet-vs-builtup", cat: "Buyer basics", t: "Carpet, built-up and super built-up: what you actually pay for", m: 5, d: "Why two 2 BHKs at the same price can differ by 200 sq ft, and how RERA fixed the maths." },
  { id: "rera-check", cat: "Legal and RERA", t: "How to check a project on MahaRERA in five minutes", m: 5, d: "Registration, QR, quarterly progress, complaints: the four screens every buyer should look at." },
  { id: "nri-guide", cat: "NRI buyers", t: "Buying in Navi Mumbai from abroad: the NRI checklist", m: 9, d: "Power of attorney, NRE vs NRO, TDS on resale and how site visits work on video." },
  { id: "loan-eligibility", cat: "Home loans", t: "How much home loan can I get on my salary?", m: 4, d: "A quick rule of thumb, the FOIR banks use, and how a co-applicant changes it." },
  { id: "stamp-duty", cat: "Costs", t: "Stamp duty, registration and GST in Navi Mumbai, explained", m: 6, d: "The all-in cost beyond the agreement value, with a worked example for a ₹1.2 Cr flat." },
  { id: "cidco-lease", cat: "Legal and RERA", t: "CIDCO leasehold: what it means when you buy in Navi Mumbai", m: 7, d: "Transfer charges, NOCs and why almost every Navi Mumbai plot is a 60-year lease." },
  { id: "resale-checks", cat: "Buyer basics", t: "Buying a resale flat: the 12 papers to ask the seller for", m: 7, d: "OC, share certificate, society NOC, property tax receipts and the rest, in the order you need them." },
];
OS.REPORTS = [
  { id: "q4-2026", t: "Navi Mumbai housing market, Q4 2026", d: "Prices, supply and absorption across 16 nodes, with the airport belt broken out.", stat: "+7.4%", statL: "avg ₹/sq ft, year on year" },
  { id: "rental-2026", t: "Rental yields report 2026", d: "Which nodes pay landlords best, and where tenants are moving after the airport opened.", stat: "3.1%", statL: "median gross yield" },
  { id: "launches-2026", t: "New launches tracker, 2026", d: "Every RERA-registered launch this year, by node, developer and price band.", stat: "142", statL: "launches tracked" },
];
OS.CASES = [
  { id: "nri-kharghar", t: "An NRI family bought a 3 BHK in Kharghar without flying in", who: "The Iyers, Dubai", res: "Closed in 26 days", body: "Two video site visits, a POA executed at the consulate, and a home loan sanctioned in India. Possession handed to a relative with a snag list we prepared." },
  { id: "first-home-ulwe", t: "First home under ₹75 L, ten minutes from the airport", who: "Rohan and Sneha, first-time buyers", res: "Saved ₹4.2 L", body: "We compared four Ulwe projects on carpet area, not brochure size. The one they chose was ₹4.2 L cheaper for the same usable space." },
  { id: "upgrade-nerul", t: "Sold a 2 BHK in Vashi and bought a 3 BHK in Nerul the same month", who: "The Patils", res: "One move, no bridge loan", body: "We matched the sale and purchase timelines so the family moved once, with the sale money landing two days before the purchase payment." },
];
OS.FAQ = [
  ["Is OneSpace free for buyers?", "Yes for new projects: the developer pays our fee. For resale homes, the fee is agreed in writing before your first visit."],
  ["How are listings verified?", "Every project is matched to its MahaRERA registration and QR. Resale homes are visited by an advisor and the seller's papers are checked before the listing goes live."],
  ["What are the best areas in Navi Mumbai for families?", "Nerul, Seawoods, Vashi and Kharghar have the most schools, hospitals and parks. Ulwe and New Panvel offer more space for the money and sit close to the new airport."],
  ["What is the average price per sq ft in Navi Mumbai?", "In this mock, carpet rates run from about ₹7,000 in Taloja to ₹24,000 in Vashi. Each locality page shows its current sample rate and one-year change."],
  ["Can I book a site visit for the weekend?", "Yes. Pick a slot on any listing. Visits run 10:30 am to 7 pm, Monday to Saturday, and Sundays by request, with pick-up on request."],
];
})();
