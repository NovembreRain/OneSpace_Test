/* OneSpace map layer. One small interface, two engines:
   - Google Maps JavaScript API (Advanced Markers, satellite, hybrid, terrain, Street View) when a key is set in config
   - Leaflet with free tiles (Stadia, Esri imagery) as the fallback, so the demo never shows a blank map.
   app.js only talks to this interface. */
(() => {
const CFG = (window.OS_CONFIG = Object.assign({ googleMapsKey: "", googleMapId: "", mapEngine: "auto" }, window.OS_CONFIG || {}));
const q = new URLSearchParams(location.search).get("map"); // ?map=leaflet forces the fallback, handy for comparing
const wantGoogle = () => q !== "leaflet" && CFG.mapEngine !== "leaflet" && !!CFG.googleMapsKey;
const TYPES = [["map", "Map"], ["satellite", "Satellite"], ["terrain", "Terrain"]];

/* ---------- Google ---------- */
let gLoad = null;
function loadGoogle() {
  if (gLoad) return gLoad;
  gLoad = new Promise((res, rej) => {
    window.gm_authFailure = () => { CFG.googleFailed = true; dispatchEvent(new Event("os-map-authfail")); };
    // Google's dynamic bootstrap loader (developers.google.com/maps/documentation/javascript/load-maps-js-api)
    ((g) => { var h, a, k, p = "The Google Maps JavaScript API", c = "google", l = "importLibrary", qq = "__ib__", m = document, b = window; b = b[c] || (b[c] = {}); var d = b.maps || (b.maps = {}), r = new Set(), e = new URLSearchParams(), u = () => h || (h = new Promise(async (f, n) => { await (a = m.createElement("script")); e.set("libraries", [...r] + ""); for (k in g) e.set(k.replace(/[A-Z]/g, (t) => "_" + t[0].toLowerCase()), g[k]); e.set("callback", c + ".maps." + qq); a.src = `https://maps.${c}apis.com/maps/api/js?` + e; d[qq] = f; a.onerror = () => (h = n(Error(p + " could not load."))); a.nonce = m.querySelector("script[nonce]")?.nonce || ""; m.head.append(a); })); d[l] ? console.warn(p + " only loads once. Ignoring:", g) : (d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n))); })({ key: CFG.googleMapsKey, v: "weekly", language: "en", region: "IN" });
    Promise.all([google.maps.importLibrary("maps"), google.maps.importLibrary("marker"), google.maps.importLibrary("streetView")]).then(res, rej);
  });
  return gLoad;
}
async function googleKit(el, o) {
  await loadGoogle();
  const G = google.maps;
  const map = new G.Map(el, {
    center: { lat: o.center[0], lng: o.center[1] }, zoom: o.zoom, minZoom: o.minZoom || 9, maxZoom: o.maxZoom || 20,
    mapId: CFG.googleMapId || "DEMO_MAP_ID", disableDefaultUI: true, clickableIcons: false, gestureHandling: o.gesture || "greedy",
    streetViewControl: o.streetView !== false, streetViewControlOptions: { position: G.ControlPosition.RIGHT_BOTTOM },
    fullscreenControl: !!o.fullscreen, fullscreenControlOptions: { position: G.ControlPosition.RIGHT_TOP }, mapTypeId: typeId(o.type || "map"),
  });
  const ov = new G.OverlayView(); ov.onAdd = ov.draw = ov.onRemove = () => {}; ov.setMap(map);
  const pins = {}, groups = {};
  const wrap = (html, cls) => { const d = document.createElement("div"); d.className = "gm-pin " + (cls || ""); d.innerHTML = html; return d; };
  function typeId(t) { return { map: "roadmap", satellite: "hybrid", terrain: "terrain", raw: "satellite" }[t] || "roadmap"; }
  const kit = {
    engine: "google", map,
    setView(c, z) { map.setCenter({ lat: c[0], lng: c[1] }); if (z) map.setZoom(z); },
    getZoom: () => map.getZoom(), setZoom: (z) => map.setZoom(z),
    fit(pts, opt = {}) {
      const b = new G.LatLngBounds(); pts.forEach(([a, c]) => b.extend({ lat: a, lng: c })); map.fitBounds(b, 40);
      if (opt.maxZoom) G.event.addListenerOnce(map, "idle", () => map.getZoom() > opt.maxZoom && map.setZoom(opt.maxZoom));
    },
    bounds() { const b = map.getBounds(); return b && { contains: ([a, c]) => b.contains({ lat: a, lng: c }) }; },
    toPoint(a, c) { const p = ov.getProjection()?.fromLatLngToContainerPixel(new G.LatLng(a, c)); return p ? { x: p.x, y: p.y } : { x: -999, y: -999 }; },
    pin(id, a, c, html, h = {}) {
      const content = wrap(html);
      const m = new G.marker.AdvancedMarkerElement({ position: { lat: a, lng: c }, content, gmpClickable: !!h.click });
      if (h.enter) content.addEventListener("mouseenter", h.enter); if (h.leave) content.addEventListener("mouseleave", h.leave);
      if (h.click) m.addEventListener("gmp-click", h.click);
      pins[id] = m; return m;
    },
    setPin(id, html, z) { const m = pins[id]; if (!m) return; m.content.innerHTML = html; m.zIndex = z || null; },
    showPin(id, on) { const m = pins[id]; if (m && !!m.map !== on) m.map = on ? map : null; },
    group(name, items) {
      groups[name] = items.map((it) => it.line
        ? new G.Polyline({ path: it.line.map(([a, c]) => ({ lat: a, lng: c })), strokeColor: it.color, strokeWeight: it.weight || 4, strokeOpacity: it.dash ? 0 : it.opacity ?? .6, icons: it.dash ? [{ icon: { path: "M 0,-1 0,1", strokeOpacity: it.opacity ?? .6, strokeColor: it.color, scale: 3 }, offset: "0", repeat: "14px" }] : [], clickable: false })
        : new G.marker.AdvancedMarkerElement({ position: { lat: it.at[0], lng: it.at[1] }, content: wrap(it.html, "lbl"), gmpClickable: false }));
    },
    toggle(name, on) { (groups[name] || []).forEach((x) => (x instanceof G.Polyline ? x.setMap(on ? map : null) : (x.map = on ? map : null))); },
    on(ev, fn) { ({ moveend: ["idle"], movestart: ["dragstart"], zoomend: ["zoom_changed"] }[ev] || [ev]).forEach((e) => map.addListener(e, fn)); },
    setType(t) { map.setMapTypeId(typeId(t)); if (t === "satellite" && map.getZoom() >= 17) map.setTilt?.(45); },
    types: TYPES, invalidate() {},
    async streetView(a, c, box) {
      const svc = new G.StreetViewService();
      try {
        const { data } = await svc.getPanorama({ location: { lat: a, lng: c }, radius: 400, source: G.StreetViewSource.OUTDOOR });
        const pano = map.getStreetView(); pano.setPosition(data.location.latLng); pano.setPov({ heading: 120, pitch: 4 }); pano.setVisible(true);
        return true;
      } catch { return false; }
    },
    destroy() { el.innerHTML = ""; },
  };
  return kit;
}

/* ---------- Leaflet fallback ---------- */
function leafletKit(el, o) {
  const map = L.map(el, { zoomControl: false, attributionControl: true, minZoom: o.minZoom || 9, maxZoom: o.maxZoom || 18, scrollWheelZoom: o.gesture !== "cooperative" }).setView(o.center, o.zoom);
  const OSM = "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>";
  const tiles = {
    map: () => L.tileLayer("https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png", { maxZoom: 20, attribution: `&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> ${OSM}` }),
    satellite: () => L.layerGroup([L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics" }), L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 })]),
    terrain: () => L.tileLayer("https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}{r}.png", { maxZoom: 18, attribution: `&copy; Stadia Maps &copy; Stamen Design ${OSM}` }),
    osm: () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM }),
  };
  let base = null, bad = 0;
  function setType(t) {
    if (base) map.removeLayer(base);
    base = (tiles[t] || tiles.map)().addTo(map); bad = 0;
    const layers = base.getLayers ? base.getLayers() : [base];
    layers.forEach((ly) => ly.on("tileerror", () => { if (++bad === 6 && t !== "satellite") { map.removeLayer(base); base = tiles.osm().addTo(map); } }));
  }
  setType(o.type || "map");
  const pins = {}, groups = {};
  const icon = (html) => L.divIcon({ className: "", html: `<div class="lf-pin">${html}</div>`, iconSize: [0, 0] });
  return {
    engine: "leaflet", map,
    setView: (c, z) => map.setView(c, z || map.getZoom(), { animate: false }),
    getZoom: () => map.getZoom(), setZoom: (z) => map.setZoom(z),
    fit: (pts, opt = {}) => map.fitBounds(L.latLngBounds(pts).pad(0.08), { maxZoom: opt.maxZoom || 16, animate: false }),
    bounds: () => { const b = map.getBounds(); return { contains: (p) => b.contains(p) }; },
    toPoint: (a, c) => map.latLngToContainerPoint([a, c]),
    pin(id, a, c, html, h = {}) {
      const m = L.marker([a, c], { icon: icon(html), keyboard: false, interactive: !!(h.click || h.enter) });
      if (h.enter) m.on("mouseover", h.enter); if (h.leave) m.on("mouseout", h.leave); if (h.click) m.on("click", h.click);
      pins[id] = m; return m;
    },
    setPin(id, html, z) { const m = pins[id]; if (!m) return; m.setIcon(icon(html)); m.setZIndexOffset(z || 0); },
    showPin(id, on) { const m = pins[id]; if (!m) return; if (on && !map.hasLayer(m)) m.addTo(map); else if (!on && map.hasLayer(m)) map.removeLayer(m); },
    group(name, items) { groups[name] = L.layerGroup(items.map((it) => it.line ? L.polyline(it.line, { color: it.color, weight: it.weight || 4, opacity: it.opacity ?? .6, dashArray: it.dash ? "6 6" : null, interactive: false }) : L.marker(it.at, { icon: L.divIcon({ className: "", html: it.html, iconSize: [0, 0] }), interactive: false, keyboard: false }))); },
    toggle(name, on) { const g = groups[name]; if (!g) return; on ? g.addTo(map) : map.removeLayer(g); },
    on(ev, fn) { map.on(ev, fn); },
    setType, types: TYPES,
    invalidate: () => map.invalidateSize(),
    async streetView(a, c) { open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${a.toFixed(5)},${c.toFixed(5)}`, "_blank", "noopener"); return "external"; },
    destroy() { map.remove(); },
  };
}

/* ---------- public ---------- */
OS.mapkit = {
  config: CFG,
  engine: () => (wantGoogle() && !CFG.googleFailed ? "google" : "leaflet"),
  async create(el, o) {
    if (wantGoogle() && !CFG.googleFailed) {
      try { return await googleKit(el, o); } catch (e) { console.warn("Google Maps failed, using the fallback map.", e); CFG.googleFailed = true; }
    }
    return leafletKit(el, o);
  },
};
})();
