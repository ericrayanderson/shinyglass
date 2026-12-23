// The worker handles navigation failures only. Leave an existing site's
// service worker, routing and storage policy entirely in its control.
(async () => {
  if (!window.isSecureContext || !("serviceWorker" in navigator)) return;
  try {
    const scope = new URL("./", document.baseURI);
    const worker = new URL("sg-worker.js", scope);
    const registration = await navigator.serviceWorker.getRegistration(scope.href);
    const current = registration && (registration.active || registration.waiting || registration.installing);
    if (current && current.scriptURL !== worker.href) return;
    await navigator.serviceWorker.register(worker.href, {scope: scope.href});
  } catch (_) {
    // Private browsing and restricted hosts can run the normal Shiny app.
  }
})();
