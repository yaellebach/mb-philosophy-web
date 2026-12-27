// Sert l’application déchiffrée sous app/ ; seuls des fichiers chiffrés circulent et sont conservés hors ligne.
importScripts("coffre.js?v=dac5139a7af5");
const FILES = {"index.html": "0e9d976b4343499fd900.bin", "textes-1.js": "522a221c585234df38c6.bin", "textes-2.js": "311554db59b8ee8ddedc.bin", "textes-3.js": "6e39e2075ee8f006aa0b.bin", "textes-4.js": "f3661d77f586caddb405.bin", "textes-5.js": "744396fa2922d3ab667f.bin", "moteur-echecs.js": "88dfd5f6d03d23fe2071.bin"}, SHELL = ["./", "coffre.js", "manifest.webmanifest", "icone-180.png", "icone-512.png"], CACHE = "mb-coffre";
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
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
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
