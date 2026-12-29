// Gardien réduit au strict nécessaire : rendre la page d’accès hors ligne. Il ne sert, ne redirige ni ne recharge jamais l’application.
const CACHE = "mb-coffre", root = new URL("./", self.location).href;
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url), path = url.href.startsWith(root) ? url.pathname.slice(new URL(root).pathname.length) : null;
  if (event.request.method !== "GET" || path === null || path.startsWith("coffre/") || url.search.startsWith("?maj")) return;
  // Page d’accès toujours demandée au réseau, jamais à une vieille copie du navigateur.
  const page = event.request.mode === "navigate";
  event.respondWith((page ? fetch(url.href, {cache: "no-store"}) : fetch(event.request)).catch(async () => {
    if (path.startsWith("app/")) return Response.redirect(root, 302);
    return (await (await caches.open(CACHE)).match(url.origin + url.pathname)) ?? Response.error();
  }));
});
