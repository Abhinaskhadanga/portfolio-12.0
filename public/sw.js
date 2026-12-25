const CACHE = "ak-portfolio-v12-offline-3";
const PUBLIC = [
  "/offline.js",
  "/fonts/type.css",
  "/fonts/inter.woff2",
  "/fonts/plus-jakarta-sans.woff2",
  "/fonts/jetbrains-mono.woff2",
  "/offline.html",
  "/portrait.webp",
  "/Abhinas_Resume.pdf",
  "/abhinas.vcf",
  "/contact-qr.png",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
  "/credentials/abap-cloud.pdf",
  "/credentials/abap-cloud.webp",
  "/credentials/basic.pdf",
  "/credentials/basic.webp",
  "/credentials/btp.pdf",
  "/credentials/btp.webp",
  "/credentials/deep.pdf",
  "/credentials/deep.webp",
  "/credentials/fiori.pdf",
  "/credentials/fiori.webp",
  "/credentials/integration.pdf",
  "/credentials/integration.webp",
  "/credentials/models.pdf",
  "/credentials/models.webp",
  "/credentials/rap.pdf",
  "/credentials/rap.webp",
];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PUBLIC))));
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("ak-portfolio-") && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== self.location.origin ||
    u.pathname.startsWith("/api/") ||
    u.pathname.startsWith("/admin") ||
    r.headers.has("RSC") ||
    u.searchParams.has("_rsc")
  )
    return;
  if (r.mode === "navigate" && u.pathname === "/") {
    e.respondWith(
      fetch(r).catch(async () => {
        // Workers may canonicalize /offline.html to /offline. A redirected
        // cached response cannot be passed directly to a navigation request.
        const page = await caches.match("/offline.html");
        return page
          ? new Response(page.body, { headers: { "Content-Type": "text/html; charset=utf-8" } })
          : Response.error();
      }),
    );
    return;
  }
  if (PUBLIC.includes(u.pathname) && !u.search)
    e.respondWith(caches.match(r).then((c) => c || fetch(r)));
});
