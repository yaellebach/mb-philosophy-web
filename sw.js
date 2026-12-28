// Sert l’application déchiffrée sous app/ ; seuls des fichiers chiffrés circulent et sont conservés hors ligne.
importScripts("coffre.js?v=d88cf9fcc08d");
const FILES = {"index.html": "abb49c0ab46bdfe3ae03.bin", "textes-1.js": "a2b072a3291349348d79.bin", "textes-2.js": "90adca1d798af227f32e.bin", "textes-3.js": "abc7607a7b89212a8a8a.bin", "textes-4.js": "8f96cc1236c937db07ca.bin", "textes-5.js": "afc73f8e6c1a96b19fc9.bin", "moteur-echecs.js": "58c21152e160baa1a40c.bin"}, SHELL = ["./", "coffre.js", "manifest.webmanifest", "icone-180.png", "icone-512.png"], CACHE = "mb-coffre";
const root = new URL("./", self.location), at = name => new URL(name, root).href;
async function sealed(name) {
  const cache = await caches.open(CACHE), url = at("coffre/" + FILES[name]); let found = await cache.match(url);
  if (!found) { found = await fetch(url); if (!found.ok) throw new Error(name); await cache.put(url, found.clone()); }
  return found;
}
async function everything() {
  for (const name of Object.keys(FILES)) await sealed(name);
  const cache = await caches.open(CACHE), keep = new Set([...Object.values(FILES).map(f => at("coffre/" + f)), ...SHELL.map(at)]);
  for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request);
}
self.addEventListener("install", event => event.waitUntil((async () => {
  // Mise à jour : la nouvelle version ne prend la place de l’ancienne qu’une fois entièrement téléchargée.
  const cache = await caches.open(CACHE), update = (await cache.keys()).length > 0;
  if (update) for (const name of Object.keys(FILES)) await sealed(name);
  await cache.addAll(SHELL.map(name => new Request(at(name), {cache: "reload"}))); await self.skipWaiting();
})()));
// Les pages ouvertes sont prévenues ; une page trop ancienne pour répondre est rouverte sur la nouvelle version.
async function announce() {
  const pages = (await self.clients.matchAll({type: "window"})).filter(page => page.url.startsWith(at("app/")));
  await Promise.all(pages.map(async page => {
    const heard = await new Promise(done => {
      const {port1, port2} = new MessageChannel(); port1.onmessage = () => done(true); setTimeout(done, 8000, false); // Un téléphone lent répond tard : ne pas rouvrir une page qui se charge encore.
      page.postMessage("mb-version", [port2]);
    });
    if (!heard) await page.navigate(root.href + new URL(page.url).hash).catch(() => {});
  }));
}
self.addEventListener("activate", event => {
  // Hors du délai d’activation : une page rouverte attend que le gardien soit actif.
  event.waitUntil(self.clients.claim().then(() => { announce().catch(() => {}); }));
});
async function open(name, event) {
  const key = await vault("readonly", s => s.get("cle")); if (!key) return Response.redirect(root.href, 302);
  const plain = await unseal(key, new Uint8Array(await (await sealed(name)).arrayBuffer()));
  if (name === "index.html") event.waitUntil(everything().catch(() => {}));
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip")), {headers: {"Content-Type": (name.endsWith(".js") ? "text/javascript" : "text/html") + "; charset=utf-8", "Cache-Control": "no-store"}});
}
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url); if (event.request.method !== "GET" || !url.href.startsWith(root.href)) return;
  const path = url.pathname.slice(root.pathname.length);
  if (path.startsWith("app/")) { const name = path.slice(4) || "index.html"; if (FILES[name]) event.respondWith(open(name, event).catch(() => name === "index.html" ? Response.redirect(root.href + "#verrouiller", 302) : Response.error())); return; }
  if (path.startsWith("coffre/")) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match(url.origin + url.pathname)) ?? Response.error()));
});
