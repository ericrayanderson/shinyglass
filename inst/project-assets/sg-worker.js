// An installed Shiny app needs its server. Do not cache output, customer
// data, session URLs, or the response for a previous signed-in visitor.
const unavailable = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>Reconnect</title>
  <style>
    :root{font:17px/1.5 system-ui,sans-serif;color-scheme:light dark;background:#f2f2f7;color:#19191c}
    main{box-sizing:border-box;padding:2rem;max-width:27rem;border-radius:2rem;margin:10vh auto 0;background:white}
    h1{font-size:1.65rem;line-height:1.15;letter-spacing:-.03em;margin:0}
    a{display:inline-block;background:#0062cc;color:white;border-radius:2rem;padding:.7rem 1.35rem;text-decoration:none;font-weight:600}
    @media(prefers-color-scheme:dark){:root{background:#08080a;color:#fbfbfd}main{background:#1c1c1e}}
  </style>
</head>
<body>
  <main>
    <h1>Can’t reach the app</h1>
    <p>This Shiny app needs a connection to its server. Check your connection and try again.</p>
    <a href="./">Try again</a>
  </main>
</body>
</html>`;

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || url.pathname !== scope.pathname) return;
  event.respondWith(fetch(request).catch(() => new Response(unavailable, {
    status: 503,
    headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"},
  })));
});
