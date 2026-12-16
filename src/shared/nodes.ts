/**
 * Navi Mumbai nodes, roughly placed (lat/lon to 2 decimals) for a stylised city.
 * `era` is the decade a node broadly came up, used for the Lights On opener: approximate,
 * to be checked before anything ships. `homes` are SAMPLE counts for the mock only.
 */
export type NodeInfo = { id: string; name: string; lat: number; lon: number; size: number; era: number; eraLabel: string; homes: number };

export const NODES: NodeInfo[] = [
  { id: "vashi", name: "Vashi", lat: 19.075, lon: 73.0, size: 1.1, era: 0, eraLabel: "1970s", homes: 146 },
  { id: "sanpada", name: "Sanpada", lat: 19.06, lon: 73.01, size: 0.7, era: 0.08, eraLabel: "1970s", homes: 58 },
  { id: "turbhe", name: "Turbhe", lat: 19.075, lon: 73.03, size: 0.55, era: 0.12, eraLabel: "1980s", homes: 21 },
  { id: "nerul", name: "Nerul", lat: 19.035, lon: 73.02, size: 1.1, era: 0.2, eraLabel: "1980s", homes: 132 },
  { id: "belapur", name: "CBD Belapur", lat: 19.015, lon: 73.04, size: 0.9, era: 0.24, eraLabel: "1980s", homes: 87 },
  { id: "koparkhairane", name: "Kopar Khairane", lat: 19.105, lon: 73.01, size: 0.9, era: 0.34, eraLabel: "1990s", homes: 74 },
  { id: "airoli", name: "Airoli", lat: 19.155, lon: 72.995, size: 0.9, era: 0.38, eraLabel: "1990s", homes: 69 },
  { id: "ghansoli", name: "Ghansoli", lat: 19.125, lon: 73.005, size: 0.8, era: 0.42, eraLabel: "1990s", homes: 52 },
  { id: "kharghar", name: "Kharghar", lat: 19.035, lon: 73.07, size: 1.4, era: 0.46, eraLabel: "1990s", homes: 212 },
  { id: "seawoods", name: "Seawoods", lat: 19.015, lon: 73.015, size: 0.6, era: 0.5, eraLabel: "2000s", homes: 64 },
  { id: "kalamboli", name: "Kalamboli", lat: 19.03, lon: 73.1, size: 0.8, era: 0.56, eraLabel: "2000s", homes: 48 },
  { id: "kamothe", name: "Kamothe", lat: 19.015, lon: 73.095, size: 0.8, era: 0.6, eraLabel: "2000s", homes: 91 },
  { id: "panvel", name: "New Panvel", lat: 18.995, lon: 73.12, size: 1.2, era: 0.64, eraLabel: "2000s", homes: 168 },
  { id: "taloja", name: "Taloja", lat: 19.065, lon: 73.115, size: 0.8, era: 0.7, eraLabel: "2010s", homes: 77 },
  { id: "ulwe", name: "Ulwe", lat: 18.97, lon: 73.025, size: 1.1, era: 0.78, eraLabel: "2010s", homes: 154 },
  { id: "dronagiri", name: "Dronagiri", lat: 18.9, lon: 72.96, size: 0.7, era: 0.84, eraLabel: "2010s", homes: 39 },
];

/** Navi Mumbai International Airport, roughly. Commercial flights since 25 Dec 2025. */
export const NMIA = { lat: 18.99, lon: 73.065 };
