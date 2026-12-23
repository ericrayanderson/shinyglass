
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
    if (data.glassControls !== "true" || document.querySelector(".sg-appearance")) return;
    const launch = document.createElement("button");
    launch.type = "button";
    launch.className = "sg-appearance";
    launch.title = "Appearance";
    launch.setAttribute("aria-label", "Appearance");
    launch.setAttribute("aria-haspopup", "dialog");
    const glyph = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    glyph.setAttribute("viewBox", "0 0 24 24");
    glyph.setAttribute("width", "22");
    glyph.setAttribute("height", "22");
    glyph.setAttribute("aria-hidden", "true");
    const disc = document.createElementNS(glyph.namespaceURI, "path");
    disc.setAttribute("fill", "currentColor");
    disc.setAttribute("fill-rule", "evenodd");
    disc.setAttribute("d", "M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20M12 4a8 8 0 0 1 0 16Z");
    glyph.append(disc);
    launch.append(glyph);
    const dialog = document.createElement("dialog");
    dialog.className = "sg-preferences";
    dialog.setAttribute("aria-label", "Appearance");
    const header = document.createElement("header");
    header.textContent = "Appearance";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Done";
    close.addEventListener("click", () => dialog.close());
    header.append(close);
    dialog.append(header);
    const sync = [];
    function field(label, options, get, set) {
      const wrap = document.createElement("label");
      wrap.textContent = label;
      const el = document.createElement(Array.isArray(options) ? "select" : "input");
      if (Array.isArray(options)) {
        for (const value of options) {
          const name = label === "Scene" ? api.getScenes()[value] : value[0].toUpperCase() + value.slice(1);
          el.add(new Option(name, value));
        }
      } else {
        Object.assign(el, options);
      }
      const prop = el.type === "checkbox" ? "checked" : "value";
      sync.push(() => { el[prop] = get(); });
      el.addEventListener(el.type === "range" || el.type === "color" ? "input" : "change",
        () => set(el[prop]));
      wrap.append(el);
      dialog.append(wrap);
    }
    field("Mode", ["auto", "light", "dark"], api.getMode, api.setPreset);
    field("Intensity", { type: "range", min: 0, max: 1, step: 0.01 },
      api.getIntensity, v => api.setIntensity(Number(v)));
    field("Accent", { type: "color" }, () => api.getPrimary() || "#007aff", api.setPrimary);
    field("Scene", Object.keys(api.getScenes()),
      api.getScene, api.setScene);
    field("Chart surface", ["opaque", "clear"], api.getPlotSurface, api.setPlotSurface);
    const labels = { design: "Design", density: "Density", performance: "Rendering",
      contrast: "Contrast", transparency: "Transparency", size: "Text size" };
    for (const [name, choices] of Object.entries(dimensions)) {
      field(labels[name], choices, () => prefs[name], v => api.configure({ [name]: v }));
    }
    field("Motion", { type: "checkbox" }, () => data.glassMotion !== "false",
      v => api.configure({ motion: v }));
    launch.addEventListener("click", () => {
      sync.forEach(fn => fn());
      dialog.showModal();
    });
    dialog.addEventListener("close", () => launch.focus());
    document.body.append(launch, dialog);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})(window.shinyglass);
