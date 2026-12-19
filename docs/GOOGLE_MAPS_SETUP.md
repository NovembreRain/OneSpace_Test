# Google Maps on the staging build

The staging map (`/map/index.html`) runs on the Google Maps JavaScript API as soon as a key is set. Until then, it uses a free fallback map, so the demo never shows a blank screen. The fallback has map, satellite (Esri imagery) and terrain views, and it hands Street View off to Google Maps.

## What we need from Google Cloud

1. **An API key with the Maps JavaScript API enabled.** There are two ways to get one:
   - **Quickest, for testing:** a Maps Demo Key. It needs no billing, but it requires a personal Google account (Workspace accounts are not eligible). It has a daily limit, and it is not for production. See [developers.google.com/maps/demo-key](https://developers.google.com/maps/demo-key).
   - **For staging and production:** a normal key on a Google Cloud project with billing turned on.
     - Dynamic Maps is an Essentials SKU with 10,000 free loads a month.
     - Accounts billed at India pricing get 70,000.
     - See [Google Maps Platform pricing](https://developers.google.com/maps/billing-and-pricing/pricing).
2. **Restrictions on that key:**
   - Application restriction: **Websites**, with these referrers:
     - `http://localhost:8045/*`
     - the staging domain, for example `https://staging.onespacerealty.in/*`
   - API restriction: **Maps JavaScript API** only. Add Places API (New) later if we use Google's address autocomplete.
3. **A Map ID.** Create it in Google Cloud > Google Maps Platform > Map Management, with type JavaScript and rendering Vector.
   - Advanced Markers (our price pins) need it.
   - It also lets us style the map in the cloud to match OneSpace.
   - Until we have one, the code uses Google's `DEMO_MAP_ID`.

## Where to put them

Copy `public/map/js/config.local.example.js` to `public/map/js/config.local.js` and fill in:

```js
window.OS_CONFIG = { googleMapsKey: "AIza...", googleMapId: "abcd1234..." };
```

`config.local.js` is git-ignored. On a hosted staging site, set the same values in `public/map/js/config.js`. That is safe for a referrer-restricted browser key, which is designed to be public. Alternatively, inject the values at build time.

## What switches on with Google

| Feature | Fallback | Google |
|---|---|---|
| Search map with price pins, hover cards, list sync | yes | yes (Advanced Markers) |
| Map / Satellite / Terrain switch | yes (Stadia, Esri) | yes (roadmap, hybrid, terrain) |
| Street View | opens Google Maps in a new tab | inside the page: pegman on the search map, and a button on each property page |
| 45° imagery when zoomed in on satellite | no | where Google has it |
| Fullscreen | no | yes |

If the key is refused, for example because of a wrong referrer or billing being off, the page switches to the fallback map by itself. The engine badge under the map-type switch then reads "Free map (Google key failed)". Add `?map=leaflet` to the URL to force the fallback for comparison.
