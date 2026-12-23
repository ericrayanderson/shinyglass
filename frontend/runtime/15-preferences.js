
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
    function action(label, path, click) {
      const button = document.createElement("button");
      button.type = "button";
      button.title = label;
      button.setAttribute("aria-label", label);
      const icon = glyph.cloneNode(false);
      const stroke = disc.cloneNode(false);
      stroke.setAttribute("d", path);
      stroke.setAttribute("fill", "none");
      stroke.setAttribute("stroke", "currentColor");
      stroke.setAttribute("stroke-width", "2.3");
      stroke.setAttribute("stroke-linecap", "round");
      stroke.setAttribute("stroke-linejoin", "round");
      icon.append(stroke);
      button.append(icon);
      button.addEventListener("click", click);
      return button;
    }

    // Immediate preferences. Closing keeps the current choices. Undo affects
    // only the fields edited during this opening, never an app's inputs.
    const sync = [];
    let initial, edits, grip;
    const close = action("Close appearance", "M5 5l14 14M19 5 5 19", () => dialog.close());
    const undo = action("Undo appearance changes", "M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12", () => {
      api.update(edits);
      reset();
      close.focus({preventScroll:true});
    });
    function reset() {
      edits = {};
      initial = api.getState();
      undo.disabled = true;
      sync.forEach(fn => fn());
    }
    function change(key, value) {
      edits[key] = initial[key];
      if (key === "motion") {
        for (const flag of ["morph","press","nav_morph","minimize_tabs","ambient_motion","pointer_specular"]) {
          edits[flag] = initial[flag];
        }
      }
      undo.disabled = false;
      api.update({[key]:value});
    }
    const title = document.createElement("span");
    title.textContent = "Appearance";
    header.append(close, title, undo);
    dialog.append(header);
    function group(name) {
      const fieldset = document.createElement("fieldset");
      const legend = document.createElement("legend");
      legend.textContent = name;
      fieldset.append(legend);
      dialog.append(fieldset);
      return fieldset;
    }
    const modes = document.createElement("div");
    modes.className = "sg-pref-mode";
    modes.setAttribute("role", "radiogroup");
    modes.setAttribute("aria-label", "Mode");
    function selectMode(value) {
      change("preset", value);
      syncMode();
    }
    function syncMode() {
      for (const button of modes.children) {
        const selected = api.getMode() === button.value;
        button.setAttribute("aria-checked", String(selected));
        button.tabIndex = selected ? 0 : -1;
        if (selected) modes.style.setProperty("--sg-option", [...modes.children].indexOf(button));
      }
    }
    for (const value of ["auto", "light", "dark"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.value = value;
      button.textContent = value[0].toUpperCase() + value.slice(1);
      button.setAttribute("role", "radio");
      button.addEventListener("click", () => selectMode(value));
      modes.append(button);
    }
    modes.addEventListener("keydown", event => {
      const rtl = getComputedStyle(modes).direction === "rtl";
      const step = {ArrowUp:-1,ArrowDown:1,ArrowLeft:rtl?1:-1,ArrowRight:rtl?-1:1}[event.key];
      if (!step && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      const current = [...modes.children].indexOf(event.target);
      const index = event.key === "Home" ? 0 : event.key === "End" ? 2 : (current + step + 3) % 3;
      const button = modes.children[index];
      selectMode(button.value);
      button.focus();
    });
    dialog.append(modes);
    sync.push(syncMode);
    function field(parent, key, label, options) {
      const wrap = document.createElement("label");
      const name = document.createElement("span");
      name.textContent = label;
      const el = document.createElement(Array.isArray(options) ? "select" : "input");
      el.setAttribute("aria-label",label);
      wrap.append(name,el);
      if (Array.isArray(options)) {
        for (const value of options) {
          const option = key === "scene" ? api.getScenes()[value] : value[0].toUpperCase() + value.slice(1);
          el.add(new Option(option, value));
        }
        wrap.className = "sg-pref-select";
      } else {
        Object.assign(el, options);
        wrap.className = "sg-pref-" + el.type;
      }
      if (el.type === "checkbox") el.setAttribute("role", "switch");
      const prop = el.type === "checkbox" ? "checked" : "value";
      const amount = document.createElement("span");
      if (el.type === "range") {
        amount.setAttribute("aria-hidden","true");
        wrap.insertBefore(amount,el);
      }
      function display() {
        if (el.type === "range") {
          const percent = Math.round(el.value * 100) + "%";
          wrap.style.setProperty("--sg-amount",percent);
          el.setAttribute("aria-valuetext",percent);
          amount.textContent = percent;
        }
      }
      sync.push(() => {
        el[prop] = key === "primary" ? (initial.primary || "#007aff") : initial[key];
        display();
      });
      el.addEventListener(el.type === "range" || el.type === "color" ? "input" : "change", () => {
        display();
        change(key, el.type === "range" ? Number(el.value) : el[prop]);
      });
      parent.append(wrap);
    }
    const color = group("Color and material");
    field(color,"primary","Accent",{type:"color"});
    field(color,"intensity","Intensity",{type:"range",min:0,max:1,step:.01});
    field(color,"scene","Scene",Object.keys(api.getScenes()));
    const layout = group("Layout");
    field(layout,"design","Design",dimensions.design);
    field(layout,"density","Density",dimensions.density);
    field(layout,"plot_surface","Chart surface",["opaque","clear"]);
    field(layout,"performance","Rendering",dimensions.performance);
    const access = group("Accessibility");
    field(access,"text_size","Text size",dimensions.size);
    field(access,"contrast","Contrast",dimensions.contrast);
    field(access,"transparency","Transparency",dimensions.transparency);
    field(access,"motion","Motion",{type:"checkbox"});
    launch.addEventListener("click", () => {
      reset();
      dialog.showModal();
      dialog.scrollTop = 0;
      if (!grip && api._sizeControl) grip = api._sizeControl(dialog, header, () => dialog.close());
      if (api._transition) api._transition(dialog,[{translate:"0 10%",opacity:0},{translate:"0 0",opacity:1}],285);
    });
    dialog.addEventListener("close", () => {
      dialog.style.removeProperty("--sg-pull");
      dialog.classList.remove("sg-half");
      if (grip) grip.setAttribute("aria-expanded","true");
      launch.focus({preventScroll:true});
    });
    document.body.append(launch, dialog);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})(window.shinyglass);
