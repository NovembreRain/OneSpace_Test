/* OneSpace aggregator mock: SAMPLE data only.
   Project names, developers, prices, RERA numbers and counts are invented for the mock.
   Locality facts (stations, malls, roads) are general knowledge and must be checked before launch. */
window.OS = window.OS || {};

OS.NODES = [
  { id: "vashi", name: "Vashi", lat: 19.075, lon: 73.0, psf: 23800, yoy: 6.1,
    blurb: "Navi Mumbai's oldest and most connected node. The Vashi bridge puts South and Central Mumbai within reach, and the sector grid is mature, walkable and fully built out. Expect redevelopment more than fresh launches.",
    near: [["Vashi station", "Harbour + Trans-Harbour line"], ["Vashi bridge", "Road link to Mankhurd and Sion"], ["Inorbit and Raghuleela malls", "Retail and cinemas"], ["APMC market", "Wholesale hub, Turbhe side"]],
    good: ["Fully built social infrastructure", "Short drive to BKC and Chembur", "Strong resale and rental demand"], watch: ["Older stock; check OC and society records", "Few large new projects"] },
  { id: "sanpada", name: "Sanpada", lat: 19.06, lon: 73.01, psf: 22100, yoy: 5.4,
    blurb: "A compact, quiet node between Vashi and Nerul, with its own station and short hops to Palm Beach Road.",
    near: [["Sanpada station", "Harbour + Trans-Harbour line"], ["Palm Beach Road", "Arterial road to Belapur"], ["Vashi", "Next node, 5 minutes"]],
    good: ["Central location", "Calm residential sectors"], watch: ["Limited inventory", "Premium per sq ft"] },
  { id: "turbhe", name: "Turbhe", lat: 19.075, lon: 73.03, psf: 14100, yoy: 4.2,
    blurb: "An industrial and wholesale node beside the Thane–Belapur road, more about work than homes.",
    near: [["Turbhe station", "Trans-Harbour line"], ["TTC MIDC", "Industrial belt"]], good: ["Close to jobs"], watch: ["Mostly industrial"] },
  { id: "nerul", name: "Nerul", lat: 19.035, lon: 73.02, psf: 20600, yoy: 5.8,
    blurb: "Green, settled and family-first: lakes, schools and colleges, with Palm Beach Road on one side and the hills on the other.",
    near: [["Nerul station", "Harbour line + Uran line"], ["DY Patil Stadium", "Sports and events"], ["Palm Beach Road", "Arterial road"], ["Wonders Park", "Large public park"]],
    good: ["Schools and colleges", "Lakes and parks", "Good resale liquidity"], watch: ["Few new launches"] },
  { id: "belapur", name: "CBD Belapur", lat: 19.015, lon: 73.04, psf: 17300, yoy: 6.9,
    blurb: "Navi Mumbai's administrative centre: CIDCO Bhavan, offices and the first station of Metro Line 1.",
    near: [["Belapur station", "Harbour line"], ["Metro Line 1", "Belapur to Pendhar"], ["CIDCO Bhavan", "Planning authority"], ["Belapur fort", "Heritage walk"]],
    good: ["Offices within walking distance", "Metro and rail"], watch: ["Hilly sectors; check access roads"] },
  { id: "koparkhairane", name: "Kopar Khairane", lat: 19.105, lon: 73.01, psf: 16200, yoy: 5.1,
    blurb: "A mid-market node on the Thane–Belapur corridor, close to the large office campuses.",
    near: [["Kopar Khairane station", "Trans-Harbour line"], ["Thane–Belapur road", "Corridor to Thane"], ["DAKC", "Large office campus"]],
    good: ["Close to offices", "Value per sq ft"], watch: ["Traffic on the corridor"] },
  { id: "airoli", name: "Airoli", lat: 19.155, lon: 72.995, psf: 17600, yoy: 6.4,
    blurb: "The northern gateway, with the Airoli bridge to Mulund and IT parks on the doorstep.",
    near: [["Airoli station", "Trans-Harbour line"], ["Airoli bridge", "Road link to Mulund"], ["IT parks", "Mindspace and others"]],
    good: ["Short commute to Thane and Central suburbs", "Creek views"], watch: ["Bridge traffic at peak hours"] },
  { id: "ghansoli", name: "Ghansoli", lat: 19.125, lon: 73.005, psf: 15400, yoy: 5.6,
    blurb: "A fast-growing node between Airoli and Kopar Khairane, popular with people who work on the corridor.",
    near: [["Ghansoli station", "Trans-Harbour line"], ["Palm Beach extension", "Planned road"]], good: ["Newer stock", "Office proximity"], watch: ["Some sectors still building out"] },
  { id: "kharghar", name: "Kharghar", lat: 19.035, lon: 73.07, psf: 13600, yoy: 7.8,
    blurb: "Navi Mumbai's best-loved family node: wide roads, Central Park, the hills and a golf course, with Metro Line 1 running through it and the airport a short drive away.",
    near: [["Kharghar station", "Harbour line"], ["Metro Line 1", "Stations across the node"], ["Central Park", "One of the city's largest parks"], ["Utsav Chowk", "Shops and food"], ["Golf course", "Sector 23"], ["NMIA", "About 20 minutes by road"]],
    good: ["Planned sectors and open space", "Metro + rail", "Many schools and colleges", "Strong new supply"], watch: ["Prices vary a lot by sector", "Check possession history of the developer"] },
  { id: "seawoods", name: "Seawoods", lat: 19.015, lon: 73.015, psf: 23200, yoy: 6.0,
    blurb: "Premium, compact and close to the water, anchored by Seawoods Grand Central station and mall.",
    near: [["Seawoods station", "Harbour line + Uran line"], ["Seawoods Grand Central", "Mall above the station"], ["Palm Beach Road", "Arterial road"]],
    good: ["Premium address", "Mall and station in one"], watch: ["High per sq ft"] },
  { id: "kalamboli", name: "Kalamboli", lat: 19.03, lon: 73.1, psf: 10500, yoy: 5.2,
    blurb: "Where the Mumbai–Pune Expressway meets the Sion–Panvel highway: a value node for road commuters.",
    near: [["Mumbai–Pune Expressway", "Starts close by"], ["Sion–Panvel highway", "Arterial road"], ["Steel market", "Wholesale hub"]],
    good: ["Value per sq ft", "Expressway access"], watch: ["Industrial neighbours"] },
  { id: "kamothe", name: "Kamothe", lat: 19.015, lon: 73.095, psf: 11200, yoy: 6.6,
    blurb: "A dense, affordable node across the highway from Kharghar, with Mansarovar and Khandeshwar stations on its edge.",
    near: [["Mansarovar station", "Harbour line"], ["Sion–Panvel highway", "Arterial road"], ["Kharghar", "5 minutes"]],
    good: ["Value next to Kharghar", "Rail access"], watch: ["Dense sectors"] },
  { id: "panvel", name: "New Panvel", lat: 18.995, lon: 73.12, psf: 10100, yoy: 8.4,
    blurb: "The junction node: Central, Harbour and Konkan lines meet at Panvel, and the airport belt starts here. Most supply is new and under construction.",
    near: [["Panvel junction", "Central, Harbour and Konkan lines"], ["NMIA", "About 15 minutes"], ["Mumbai–Pune Expressway", "Close by"]],
    good: ["Rail junction", "Airport-led growth", "Lots of new supply"], watch: ["Many projects under construction; check RERA timelines"] },
  { id: "taloja", name: "Taloja", lat: 19.065, lon: 73.115, psf: 7200, yoy: 7.1,
    blurb: "The entry-price node at the end of Metro Line 1, next to the Taloja industrial area.",
    near: [["Metro Line 1", "Pendhar terminus"], ["Taloja MIDC", "Industrial area"], ["Kharghar", "10 minutes"]],
    good: ["Lowest prices on the metro", "New sectors"], watch: ["Industrial air quality on some days", "Social infra still growing"] },
  { id: "ulwe", name: "Ulwe", lat: 18.97, lon: 73.025, psf: 10600, yoy: 9.2,
    blurb: "The airport node. Ulwe sits beside Navi Mumbai International Airport and near the Atal Setu landing, so it is where most new supply and most new buyers are heading.",
    near: [["NMIA", "Next door"], ["Atal Setu", "Sea link to Sewri"], ["Bamandongri / Kharkopar stations", "Uran line"]],
    good: ["Airport and sea link", "Fast price growth", "New planned sectors"], watch: ["Construction everywhere for some years", "Flight paths over some sectors"] },
  { id: "dronagiri", name: "Dronagiri", lat: 18.9, lon: 72.96, psf: 7800, yoy: 6.3,
    blurb: "A planned node near JNPA port and Uran, with large CIDCO plots and early-stage housing.",
    near: [["JNPA port", "Major container port"], ["Uran line", "Rail to Nerul / Belapur"]], good: ["Low entry price", "Plots available"], watch: ["Early stage; long horizon"] },
];
OS.NODE = Object.fromEntries(OS.NODES.map((n) => [n.id, n]));

OS.AMEN = ["Clubhouse", "Swimming pool", "Gym", "Kids' play area", "Jogging track", "Co-working lounge", "EV charging", "Rainwater harvesting", "Solar common lighting", "Indoor games", "Senior citizens' corner", "Party lawn", "Yoga deck", "Covered parking", "24×7 security", "Power backup", "Pet park", "Library", "Multipurpose court", "Sky garden"];

// [id, name, node, sector, developer, type, status, possession, psf, sizes, towers, floors, acres, tags]
const ROWS = [
  ["aranya-heights", "Aranya Heights", "kharghar", 35, "Tarang Habitat", "Apartment", "Under construction", "Jun 2028", 15800, [2, 3], 3, 32, 4.2, ["Hill view", "Near golf course", "Metro 900 m"]],
  ["kesar-crest", "Kesar Crest", "kharghar", 20, "Kesar Lines Realty", "Apartment", "Ready to move", "Ready", 13200, [1, 2], 2, 22, 1.8, ["OC received", "Near Central Park"]],
  ["meridian-park", "Meridian Park", "kharghar", 18, "Marigold Infra", "Apartment", "Under construction", "Dec 2027", 13900, [2, 3], 4, 28, 5.5, ["Metro 400 m", "Corner plot"]],
  ["utsav-residency", "Utsav Residency", "kharghar", 12, "Aakar Estates", "Apartment", "New launch", "Mar 2030", 12800, [1, 2, 3], 2, 25, 2.1, ["Launch offer", "Near Utsav Chowk"]],
  ["skyline-one", "Skyline One", "kharghar", 15, "Marigold Infra", "Office", "Ready to move", "Ready", 16500, ["o1", "o2", "o3"], 1, 18, 1.2, ["Grade A", "Metro 300 m"]],
  ["coastline-ulwe", "Coastline Ulwe", "ulwe", 19, "Saptarshi Developers", "Apartment", "Under construction", "Dec 2027", 10400, [1, 2], 3, 24, 3.4, ["Near NMIA", "Atal Setu 10 min"]],
  ["runway-residences", "Runway Residences", "ulwe", 17, "Tarang Habitat", "Apartment", "New launch", "Dec 2029", 11200, [2, 3], 4, 30, 6.0, ["Launch offer", "Airport-facing"]],
  ["ulwe-greens", "Ulwe Greens", "ulwe", 9, "Aakar Estates", "Apartment", "Ready to move", "Ready", 9800, [1, 2], 2, 14, 1.5, ["OC received", "Garden-facing"]],
  ["palm-beach-reserve", "Palm Beach Reserve", "vashi", 17, "Kesar Lines Realty", "Apartment", "Under construction", "Jun 2028", 26500, [3, 4], 2, 40, 2.6, ["Creek view", "Palm Beach Road"]],
  ["vashi-central", "Vashi Central Homes", "vashi", 9, "Saptarshi Developers", "Apartment", "Ready to move", "Ready", 22800, [1, 2], 1, 16, 0.6, ["Redevelopment", "Station 600 m"]],
  ["trade-tower-retail", "Trade Tower Retail", "vashi", 30, "Marigold Infra", "Shop", "Ready to move", "Ready", 32000, ["s1", "s2"], 1, 4, 0.8, ["High street", "Lease-ready"]],
  ["lakeside-nerul", "Lakeside Nerul", "nerul", 19, "Aakar Estates", "Apartment", "Ready to move", "Ready", 20500, [2, 3], 2, 20, 1.9, ["Lake view", "Near schools"]],
  ["seawoods-bay", "Seawoods Bay", "seawoods", 40, "Tarang Habitat", "Apartment", "Under construction", "Dec 2027", 23500, [2, 3], 2, 34, 2.2, ["Station 700 m", "Bay view"]],
  ["fort-view", "Fort View Residences", "belapur", 15, "Saptarshi Developers", "Apartment", "Under construction", "Sep 2028", 17200, [2, 3], 3, 26, 2.8, ["Metro 500 m", "Hill view"]],
  ["belapur-business-bay", "Belapur Business Bay", "belapur", 11, "Kesar Lines Realty", "Office", "Ready to move", "Ready", 15500, ["o1", "o2", "o3"], 1, 14, 1.0, ["Near CIDCO Bhavan"]],
  ["kamothe-courtyard", "Kamothe Courtyard", "kamothe", 21, "Marigold Infra", "Apartment", "Ready to move", "Ready", 11200, [1, 2], 3, 15, 2.0, ["OC received", "Mansarovar station 1 km"]],
  ["panvel-pinnacle", "Panvel Pinnacle", "panvel", 7, "Aakar Estates", "Apartment", "Under construction", "Dec 2028", 10200, [1, 2, 3], 4, 27, 4.8, ["Panvel junction 2 km", "Airport belt"]],
  ["karanjade-row-villas", "Karanjade Row Villas", "panvel", 3, "Tarang Habitat", "Villa", "Under construction", "Mar 2028", 9600, ["v3", "v4"], 18, 3, 3.1, ["Private garden", "Gated"]],
  ["taloja-meadows", "Taloja Meadows", "taloja", 26, "Saptarshi Developers", "Apartment", "New launch", "Jun 2030", 7300, [1, 2], 5, 22, 6.5, ["Launch offer", "Metro 1.2 km"]],
  ["taloja-first", "Taloja First", "taloja", 11, "Kesar Lines Realty", "Apartment", "Ready to move", "Ready", 6900, [1, 2], 3, 14, 2.3, ["OC received", "Lowest entry"]],
  ["airoli-creekside", "Airoli Creekside", "airoli", 20, "Marigold Infra", "Apartment", "Under construction", "Mar 2028", 17800, [2, 3], 2, 30, 2.4, ["Creek view", "IT parks 2 km"]],
  ["ghansoli-quarter", "Ghansoli Quarter", "ghansoli", 7, "Aakar Estates", "Apartment", "Ready to move", "Ready", 15400, [1, 2], 2, 18, 1.4, ["OC received", "Station 800 m"]],
  ["garden-towers", "Garden Towers", "koparkhairane", 14, "Tarang Habitat", "Apartment", "Under construction", "Dec 2027", 16200, [2, 3], 3, 25, 3.0, ["Near DAKC", "Garden podium"]],
  ["port-homes", "Port Homes", "dronagiri", 54, "Saptarshi Developers", "Apartment", "New launch", "Dec 2029", 7900, [1, 2], 3, 18, 2.9, ["Launch offer", "Near JNPA"]],
  ["dronagiri-plots", "Dronagiri Sector Plots", "dronagiri", 47, "Kesar Lines Realty", "Plot", "Ready to move", "Ready", 5200, ["p1", "p2", "p3"], 0, 0, 7.5, ["CIDCO layout", "Clear title"]],
  ["junction-homes", "Junction Homes", "kalamboli", 8, "Marigold Infra", "Apartment", "Ready to move", "Ready", 10600, [2], 2, 16, 1.3, ["Expressway 2 km"]],
  ["station-square", "Station Square", "sanpada", 10, "Kesar Lines Realty", "Apartment", "Under construction", "Jun 2028", 22000, [2, 3], 1, 28, 1.1, ["Station 300 m"]],
];

const CARPET = { 1: [410, 452], 2: [648, 724], 3: [985, 1128], 4: [1490, 1660], v3: [1640, 1640], v4: [2210, 2210], o1: [420, 420], o2: [780, 780], o3: [1240, 1240], s1: [190, 190], s2: [330, 330], p1: [1100, 1100], p2: [1800, 1800], p3: [2500, 2500] };
const LABEL = (k) => (typeof k === "number" ? `${k} BHK` : { v3: "3 BHK villa", v4: "4 BHK villa", o1: "Office · small", o2: "Office · mid", o3: "Office · floor-plate", s1: "Shop · compact", s2: "Shop · corner", p1: "Plot · 1,100 sq ft", p2: "Plot · 1,800 sq ft", p3: "Plot · 2,500 sq ft" }[k]);

function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
OS.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

OS.PROJECTS = ROWS.map((r, i) => {
  const [id, name, node, sector, dev, type, status, poss, psf, sizes, towers, floors, acres, tags] = r;
  const rnd = OS.rng(hash(id));
  const n = OS.NODE[node];
  const units = sizes.map((k) => {
    const [a, b] = CARPET[k];
    const carpet = Math.round((a + (b - a) * rnd()) / 5) * 5;
    const price = carpet * psf; // rupees
    return { key: String(k), bhk: typeof k === "number" ? k : k[0] === "v" ? Number(k[1]) : 0, label: LABEL(k), carpet, price, priceTo: Math.round(price * (1.06 + rnd() * 0.08)), left: 2 + Math.floor(rnd() * 22) };
  });
  const am = [...OS.AMEN].sort(() => rnd() - 0.5).slice(0, type === "Plot" ? 3 : type === "Shop" ? 4 : 8 + Math.floor(rnd() * 6));
  const off = [(rnd() - 0.5) * 0.022, (rnd() - 0.5) * 0.022];
  const progress = status === "Ready to move" ? 100 : status === "New launch" ? 4 + Math.floor(rnd() * 8) : 28 + Math.floor(rnd() * 50);
  return {
    id, name, node, nodeName: n.name, sector, dev, type, status, poss, psf, units, towers, floors, acres, tags, am, progress,
    lat: n.lat + off[0], lon: n.lon + off[1],
    rera: type === "Plot" ? `P52000${String(48000 + i * 37).padStart(5, "0")}` : `P51700${String(61000 + i * 53).padStart(5, "0")}`,
    seed: hash(id), from: Math.min(...units.map((u) => u.price)), to: Math.max(...units.map((u) => u.priceTo)),
    total: towers * floors * (type === "Villa" ? 1 : 4), facing: ["East", "North-East", "West", "North"][Math.floor(rnd() * 4)],
    parking: type === "Plot" ? "—" : rnd() > 0.4 ? "1 covered" : "1 covered + 1 open",
    added: 1 + Math.floor(rnd() * 40), views: 120 + Math.floor(rnd() * 900),
    verified: rnd() > 0.15,
  };
});
OS.PROJECT = Object.fromEntries(OS.PROJECTS.map((p) => [p.id, p]));

// Sample quarterly price index per node (₹/sq ft carpet), 8 quarters ending Q4 2026.
OS.trend = (node) => {
  const n = OS.NODE[node]; const r = OS.rng(hash(node + "t"));
  const out = []; let v = n.psf / (1 + n.yoy / 100) ** 2;
  for (let q = 0; q < 8; q++) { out.push(Math.round(v)); v *= 1 + (n.yoy / 100 / 4) * (0.5 + r()); }
  out[7] = n.psf; return out;
};

OS.fmt = {
  inr(v) { if (v >= 1e7) return `₹${(v / 1e7).toFixed(v >= 1e8 ? 1 : 2).replace(/\.?0+$/, "")} Cr`; return `₹${Math.round(v / 1e5)} L`; },
  range(a, b) { const A = OS.fmt.inr(a), B = OS.fmt.inr(b); return A === B ? A : `${A} – ${B.replace("₹", "")}`; },
  n(v) { return Math.round(v).toLocaleString("en-IN"); },
  psf(v) { return `₹${Math.round(v).toLocaleString("en-IN")}`; },
};
