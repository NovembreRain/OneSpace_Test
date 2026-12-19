/* OneSpace staging config. Fill these in to switch the maps from the free fallback to Google Maps.
   googleMapsKey: a browser key with the Maps JavaScript API enabled, restricted to your domains
                  (HTTP referrers: http://localhost:8045/*, https://staging.yourdomain/*).
   googleMapId:   a Map ID from Google Cloud > Map Management (JavaScript, Vector). Leave empty to use
                  Google's DEMO_MAP_ID while testing.
   Put real values in js/config.local.js (git-ignored) so the key is not committed. */
window.OS_CONFIG = Object.assign({
  googleMapsKey: "",
  googleMapId: "",
  mapEngine: "auto", // "auto" uses Google when a key is set; "leaflet" forces the free map
}, window.OS_CONFIG || {});
