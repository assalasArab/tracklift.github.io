/* ═══════════════════════════════════════════════════════════
   Garde le code de l'appli sur le téléphone : elle s'ouvre sans tout
   retélécharger. Ne touche jamais aux données (Firebase passe à côté).
   - la page (index.html) : toujours demandée au réseau d'abord,
     la copie ne sert que hors ligne → on a toujours la dernière version ;
   - les fichiers numérotés (?v=…) et les bibliothèques à version fixe :
     gardés tels quels, un nouveau numéro = un nouveau fichier ;
   - les dessins du personnage (?a=…) : numérotés eux aussi, gardés tels quels
     (un dessin changé = un nouveau numéro) ; les anciens numéros sont effacés ;
   - les autres images : montrées tout de suite, mises à jour en fond.
   Pour le retirer un jour : remplacer ce fichier par un qui se désinscrit
   (self.registration.unregister()) et vide les caches.
   ═══════════════════════════════════════════════════════════ */
const VERSION = new URL(self.location.href).searchParams.get("v") || "0";
const CODE = "tl-code";
const ASSETS = "tl-assets";
const PAGE = "tl-page";
// bibliothèques dont l'adresse contient la version : elles ne changent jamais
const FIXED = [
  "https://www.gstatic.com/firebasejs/10.12.0/",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/",
  "https://cdn.sheetjs.com/xlsx-0.20.3/",
  "https://fonts.gstatic.com/"
];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // fichiers des anciennes versions : on fait de la place
    const code = await caches.open(CODE);
    for (const req of await code.keys()) {
      const v = new URL(req.url).searchParams.get("v");
      if (v && v !== VERSION) await code.delete(req);
    }
    // dessins du personnage : on ne garde que le numéro le plus récent de chaque fichier
    const assets = await caches.open(ASSETS);
    const newest = new Map(), list = [];
    for (const req of await assets.keys()) {
      const u = new URL(req.url), a = Number(u.searchParams.get("a"));
      if (!a) continue;
      list.push([req, u.pathname, a]);
      newest.set(u.pathname, Math.max(newest.get(u.pathname) || 0, a));
    }
    for (const [req, path, a] of list) if (a < newest.get(path)) await assets.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (req.mode === "navigate" && same) { event.respondWith(page(req)); return; }
  if (same && url.searchParams.has("v")) { event.respondWith(keep(req, CODE)); return; }
  if (FIXED.some(prefix => req.url.startsWith(prefix))) { event.respondWith(keep(req, CODE)); return; }
  // dessins du personnage : pas besoin de les retélécharger à chaque ouverture de la fenêtre du héros
  if (same && url.searchParams.has("a")) { event.respondWith(keep(req, ASSETS)); return; }
  if (url.origin === "https://fonts.googleapis.com" || (same && /\.(png|webp|jpe?g|svg|gif|mp4|webm)$/i.test(url.pathname))) {
    event.respondWith(fresh(event, ASSETS));
  }
  // tout le reste (Firebase, connexion Google…) : le navigateur s'en occupe, sans copie
});

/** Une copie par page, sans ce qui suit le « ? » (liens d'invitation compris) ; « / » = index.html */
const pageKey = url => { const u = new URL(url); u.search = ""; u.hash = ""; if (u.pathname.endsWith("/")) u.pathname += "index.html"; return u.href; };

/** La page : réseau d'abord ; hors ligne, la dernière copie de cette page */
async function page(req) {
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic" && !res.redirected) {
      const copy = res.clone();
      caches.open(PAGE).then(cache => cache.put(pageKey(req.url), copy)).catch(() => {});
    }
    return res;
  } catch (err) {
    const cached = await caches.match(pageKey(req.url), { cacheName: PAGE });
    if (cached) return cached;
    throw err;
  }
}

/** Fichier qui ne change jamais : la copie si on l'a, sinon le réseau (et on le garde) */
async function keep(req, name) {
  try {
    const cache = await caches.open(name);
    const cached = await cache.match(req);
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok && (res.type === "basic" || res.type === "cors")) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    return fetch(req);
  }
}

/** Image : la copie tout de suite, la nouvelle version arrive en fond pour la prochaine fois */
async function fresh(event, name) {
  const req = event.request;
  try {
    const cache = await caches.open(name);
    const cached = await cache.match(req);
    const update = fetch(req).then(async res => {
      if (res.ok && (res.type === "basic" || res.type === "cors")) await cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    if (cached) { event.waitUntil(update.catch(() => {})); return cached; }
    return await update;
  } catch (err) {
    return fetch(req);
  }
}
