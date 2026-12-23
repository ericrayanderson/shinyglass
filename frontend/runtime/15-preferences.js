
// Optional, Shiny-independent appearance preferences. The browser remains
// authoritative for reduced motion, forced colors and reduced transparency.
(function (api) {
  "use strict";
  if (!api || api.configure) return;
  const root = document.documentElement;
  const data = root.dataset;
  const dimensions = {
    design: ["classic", "adaptive", "minimal"],
    density: ["auto", "compact", "comfortable"],
    performance: ["auto", "full", "light"],
    contrast: ["system", "more"],
    transparency: ["system", "reduce"],
    size: ["system", "large", "larger"]
  };
  const prefs = {
    design: data.glassDesign || "classic", density: data.glassDensity || "auto",
    performance: data.glassPerformance || "auto", contrast: "system",
    transparency: "system", size: "system"
  };
  const path = location.pathname.replace(/\/$/, "") || "/";
  const key = "shinyglass:preferences:" + path;
  const save = data.glassPersist === "true";
  let bottleneck = false;
  // Sample only real interaction and at most once every 30 seconds.
  // Sustained missed frames request cheaper effects for this page only.
  let lastSample = -Infinity;
  function profile() {
    const now = performance.now();
    if (prefs.performance !== "auto" || prefs.design !== "adaptive" || docHidden() ||
        data.sgLight === "true" || now - lastSample < 30000) return;
    lastSample = now;
    let previous = 0, count = 0, slow = 0;
    function measure(time) {
      if (docHidden() || prefs.performance !== "auto" || prefs.design !== "adaptive") return;
      if (previous && time - previous > 48) slow++;
      previous = time;
      if (++count < 22) requestAnimationFrame(measure);
      else if (slow >= 12) {
        bottleneck = true;
        apply({},false);
        api.setIntensity(api.getIntensity());
        window.dispatchEvent(new CustomEvent("shinyglass:preferences",{detail:api.preferences()}));
      }
    }
    requestAnimationFrame(measure);
  }
  function docHidden() { return document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  window.addEventListener("scroll",profile,{passive:true});
  window.addEventListener("pointerdown",profile,{passive:true});
  function apply(input, store) {
    for (const [name, choices] of Object.entries(dimensions)) {
      if (choices.includes(input[name])) prefs[name] = input[name];
    }
    data.glassDesign = prefs.design;
    data.glassDensity = prefs.density;
    data.glassPerformance = prefs.performance;
    data.sgText = prefs.size;
    data.sgContrast = prefs.contrast;
    data.sgTransparency = prefs.transparency;
    const constrained = (navigator.connection && navigator.connection.saveData) ||
      navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
    data.sgLight = String(prefs.performance === "light" ||
      (prefs.performance === "auto" && (!!constrained || bottleneck)) || prefs.design === "minimal");
    data.sgMotionLimited = String(data.sgLight === "true" && prefs.design !== "classic");
    if (typeof input.motion === "boolean" && api.setMotion) {
      prefs.motion = input.motion;
      api.setMotion(input.motion);
    }
    if (store) {
      api.setIntensity(api.getIntensity());
      if (save) {
        try { localStorage.setItem(key, JSON.stringify(prefs)); } catch (_) { /* optional */ }
      }
      window.dispatchEvent(new CustomEvent("shinyglass:preferences", { detail: { ...prefs } }));
    }
  }
  api.configure = function (input) { apply(input || {}, true); };
  api.preferences = function () { return { ...prefs }; };
  let restored = {};
  if (save) {
    try { restored = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { /* optional */ }
  }
  apply(restored, false);
  function init() {
    if (typeof restored.motion === "boolean" && api.setMotion) {
      prefs.motion = restored.motion;
      api.setMotion(restored.motion);
    }
  }
  if (data.glassControls === "true") api._appearanceOptions = dimensions;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})(window.shinyglass);
