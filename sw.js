/* The Evo Diagnostic — service worker. Cache-first, offline-first. */
/* Cache bumped Dec 20, 2026 (v36 STAGED: bike-profile canonical sync
 * (demo:true + floatHeight); v35: fluids & capacities card,
 * converter temperature/speed, tire pressures on the tire card,
 * bike-profile-first simplify, demo-only 1995 Fat Boy profile):
 * new name so the waiting worker installs and the Update button offers
 * the new files. Prior: v34 pushrod & lifter guide. */
const CACHE = "evo-diagnostic-v42";
const CACHE_PREFIX = "evo-diagnostic-";
const ASSETS = [
  "bike-families.js",
  "bike-art.js",
  "bike-picker.js",
  "polish.css", "polish.js", "bike-hero.js",
  "index.html", "styles.css", "manifest.json", "data.js", "vin.js", "scoring.js", "gating.js", "app.js", "library-search.js", "bike-profile.js", "sw-update.js", "pg-parts-core.js", "torque-tools.js", "cam-data.js", "cam-tools.js", "audio.js", "tire.js", "shop.js", "nhtsa.js", "handoff.js", "wizard.js", "report.js",
  "icon-192.png", "icon-512.png", "data/nhtsa-evo-bundle.json",
  "assets/fat-boy-1992.jpg", "assets/fat-boy-1990-museum.jpg",
  "assets/heritage-softail-classic.jpg", "assets/xlh-1200-modded.jpg",
  "assets/knucklehead-engine-room.jpg", "assets/knucklehead-bike.jpg",
  "assets/evo-engine-room.jpg", "assets/evo-sportster-engine-room.jpg",
  "assets/v-twin-valve-diagram.jpg"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});
/* Update button (sw-update.js): the waiting worker takes over only
 * when the user taps — no skipWaiting on install, or the button
 * would never get a waiting worker to show for. */
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  /* Delete only THIS app's old caches — Cache Storage is per-origin
   * and sibling Pocket Garage apps share the origin; deleting every
   * other cache would wipe their offline shells. */
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === self.location.origin) { /* same-origin only: never cache error/captive-portal or cross-origin API (library search) responses */
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  }).catch(() => e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
