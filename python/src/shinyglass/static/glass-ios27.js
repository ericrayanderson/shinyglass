/* iOS 27 motion and refraction. Loaded after shiny-glass.js.
   Displacement maps are generated here (squircle lens, rim-weighted Snell
   gain, SVG feDisplacementMap). Technique references, not copied sources:
   Surdeddd/liquidglassjs, nikdelvin/liquid-glass, archisvaze/liquid-glass.
   Safari and Firefox do not support backdrop-filter: url(), so they keep
   the blur and tint material. */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var XLINK_NS = "http://www.w3.org/1999/xlink";
  var REFRACT_CAP = 8;
  var MAP_LONG_SIDE = 144;
  var MAP_CACHE_MAX = 24;
  var IOR_DESIGN = 1.5;
  var mapCache = new Map();
  var refractFrame = 0;
  var tabsHoldUntil = 0;
  var pressedEl = null;
  var ios27Started = false;
  var scrollScanAt = 0;

  var REFRACT_SELECTOR = [
    ".navbar",
    ".sg-phone-nav",
    ".navbar-nav",
    ".bslib-sidebar-layout > .sidebar",
    ".glass-sidebar",
    ".glass-surface",
    ".sg-surface:is([data-sg-material='clear'],[data-sg-material='regular'],[data-sg-material='elevated'])",
    ".sg-toolbar",
    ".sg-dialog",
    ".glass-card",
    ".card",
    ".modal-content",
    ".dropdown-menu",
    ".popover",
    "form.well",
    ".nav-pills",
    ".tabbable > .nav-tabs",
    ".glass-tabbar",
    ".offcanvas",
    ".shiny-chat-page-header",
    ".shiny-chat-page-sidebar",
    ".shiny-chat-input .tiptap",
    ".shiny-chat-slash-palette"
  ].join(",");

  var MORPH_SELECTOR = [
    ".nav-pills",
    ".btn-group",
    ".glass-theme-toggle",
    ".nav-tabs",
    ".navbar-nav",
    "[role='tablist']"
  ].join(",");

  var PRESS_SELECTOR = [
    ".btn",
    ".nav-link",
    ".glass-button",
    ".glass-accent-well",
    ".paginate_button",
    "summary"
  ].join(",");

  function rootEl() {
    return document.documentElement;
  }

  function flagEnabled(name, defaultOn) {
    var v = rootEl().dataset[name];
    if (v === undefined || v === "") return defaultOn;
    return v === "true" || v === "1";
  }

  function motionOff() {
    return rootEl().dataset.glassMotion === "false";
  }

  function reducedMotion() {
    if (motionOff() || rootEl().dataset.sgMotionLimited === "true") return true;
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function readNumber(prop, fallback) {
    var raw = "";
    try {
      raw = getComputedStyle(rootEl()).getPropertyValue(prop);
    } catch (e) {
      raw = "";
    }
    var n = parseFloat(raw);
    return isFinite(n) ? n : fallback;
  }

  function refractionEnabled() {
    return flagEnabled("glassRefraction", true);
  }

  function morphEnabled() {
    return flagEnabled("glassMorph", true);
  }

  function pressEnabled() {
    return flagEnabled("glassPress", true);
  }

  function supportsDisplacementBackdrop() {
    if (window.__shinyglassForceRefractionSupport === false) return false;
    if (window.__shinyglassForceRefractionSupport === true) return true;
    try {
      // Both Gecko and WebKit currently parse url() on backdrop-filter
      // without painting the displaced backdrop. Preserve the native blur.
      return !!(window.CSS && CSS.supports &&
        !CSS.supports("selector(:-moz-any(*))") &&
        !CSS.supports("-webkit-nbsp-mode", "space") && (
        CSS.supports("backdrop-filter", "url(#shinyglass-refract)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#shinyglass-refract)")
      ));
    } catch (e) {
      return false;
    }
  }

  function isLowTierDevice() {
    if (window.__shinyglassForceLowTier === true) return true;
    if (window.__shinyglassForceLowTier === false) return false;
    try {
      var c = navigator.connection;
      if (c && c.saveData) return true;
    } catch (e) { /* ignore */ }
    var cores = navigator.hardwareConcurrency || 8;
    var mem = navigator.deviceMemory;
    if (cores <= 4) return true;
    if (mem && mem <= 4) return true;
    return false;
  }

  function dispersionEnabled() {
    if (window.__shinyglassForceDispersion === false) return false;
    if (window.__shinyglassForceDispersion === true) return true;
    return !isLowTierDevice();
  }

  function refractionBlocked() {
    var ds = rootEl().dataset;
    if (!refractionEnabled()) return true;
    if (ds.glassFlatten === "true") return true;
    if (ds.glassReducedTransparency === "reduce") return true;
    if (ds.glassContrast === "more") return true;
    if (ds.glassForcedColors === "active") return true;
    try {
      if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return true;
      if (window.matchMedia("(prefers-contrast: more)").matches) return true;
      if (window.matchMedia("(forced-colors: active)").matches) return true;
    } catch (e) { /* ignore */ }
    if (!supportsDisplacementBackdrop()) return true;
    return false;
  }

  function markRefractionSupport() {
    rootEl().dataset.glassRefractionSupport = supportsDisplacementBackdrop() ? "true" : "false";
    rootEl().dataset.glassDispersion = dispersionEnabled() ? "true" : "false";
  }

  // Keep the center flat. Apply the superellipse only at the corners
  // (warping the entire coordinate system bends long straight edges).
  var profiles = {
    thin: { depth: .62, rim: .78, dispersion: 0 },
    regular: { depth: 1, rim: 1, dispersion: .65 },
    deep: { depth: 1.34, rim: 1.22, dispersion: 1 },
    crystal: { depth: 1.16, rim: .86, dispersion: 1.45 }
  };

  function squircleSdf(px, py, hw, hh, rad) {
    var qx = Math.abs(px) - (hw - rad);
    var qy = Math.abs(py) - (hh - rad);
    if (qx <= 0 || qy <= 0) return Math.max(qx, qy) - rad;
    // A continuous blend of a circular CSS corner and a fourth-order curve.
    return .75 * Math.hypot(qx, qy) +
      .25 * Math.sqrt(Math.sqrt(qx*qx*qx*qx + qy*qy*qy*qy)) - rad;
  }

  function buildDisplacementMap(width, height, radius, profile) {
    var lens = Object.prototype.hasOwnProperty.call(profiles, profile) ? profiles[profile] : profiles.regular;
    width = Math.max(8, Math.round(width));
    height = Math.max(8, Math.round(height));
    radius = Math.max(0, radius || 0);
    var longSide = Math.max(width, height);
    var mapW = Math.max(8, Math.round(width * Math.min(1, MAP_LONG_SIDE / longSide)));
    var mapH = Math.max(8, Math.round(height * Math.min(1, MAP_LONG_SIDE / longSide)));
    var canvas = document.createElement("canvas");
    canvas.width = mapW;
    canvas.height = mapH;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    var img = ctx.createImageData(mapW, mapH);
    var data = img.data;
    var hw = width / 2;
    var hh = height / 2;
    var rad = Math.max(0, Math.min(radius, Math.min(hw, hh) - 0.5));
    var rimWidth = Math.max(6, Math.min(rad > 1 ? rad * 1.15 : Math.min(width, height) * 0.18, Math.min(width, height) * 0.28));
    rimWidth *= lens.rim;
    var f0 = Math.pow((IOR_DESIGN - 1) / (IOR_DESIGN + 1), 2);
    var magPx = Math.min(2, Math.min(width, height) * 0.009) * lens.depth;
    var rimPx = Math.min(36, rimWidth * .94 * lens.depth);
    var scale = 42;
    var cSum = 0;
    var cN = 0;
    var rSum = 0;
    var rN = 0;
    var eps = 1.35;

    for (var y = 0; y < mapH; y++) {
      for (var x = 0; x < mapW; x++) {
        var px = ((x + 0.5) / mapW) * width - hw;
        var py = ((y + 0.5) / mapH) * height - hh;
        var dist = squircleSdf(px, py, hw, hh, rad);
        var distIn = -dist;
        var dx = 0;
        var dy = 0;
        if (distIn > 0.4) {
          var gx = squircleSdf(px + eps, py, hw, hh, rad) - squircleSdf(px - eps, py, hw, hh, rad);
          var gy = squircleSdf(px, py + eps, hw, hh, rad) - squircleSdf(px, py - eps, hw, hh, rad);
          var gl = Math.hypot(gx, gy) || 1;
          gx /= gl;
          gy /= gl;
          var plateau = Math.min(distIn / rimWidth, 1);
          var nx = hw > 0 ? px / hw : 0;
          var ny = hh > 0 ? py / hh : 0;
          // Optically flat interior: a small inward sample (slight magnification).
          dx = -nx * magPx * plateau;
          dy = -ny * magPx * plateau;
          // Rim-concentrated bend along the outward surface normal.
          // Schlick approximation. At grazing incidence the reflection
          // increases and less of the transmitted image is visible.
          var cosine = Math.sqrt(plateau * (2 - plateau));
          var fresnel = f0 + (1 - f0) * Math.pow(1 - cosine, 5);
          var rim = Math.exp(-distIn / (rimWidth * .42)) * (1 - fresnel);
          dx += gx * rim * rimPx;
          dy += gy * rim * rimPx;
          var mag = Math.hypot(dx, dy);
          if (distIn > rimWidth) {
            cSum += mag;
            cN++;
          } else if (distIn < rimWidth * 0.5) {
            rSum += mag;
            rN++;
          }
        }
        var rch = Math.max(0, Math.min(255, Math.round(128 + (dx / scale) * 127)));
        var gch = Math.max(0, Math.min(255, Math.round(128 + (dy / scale) * 127)));
        var i = (y * mapW + x) * 4;
        data[i] = rch;
        data[i + 1] = gch;
        data[i + 2] = 128;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return {
      url: canvas.toDataURL("image/png"),
      scale: scale,
      centerDelta: cN ? cSum / cN : 0,
      rimDelta: rN ? rSum / rN : 0,
      width: mapW,
      height: mapH
    };
  }

  function cachedMap(width, height, radius, profile) {
    var key = [
      Math.round(width / 4) * 4,
      Math.round(height / 4) * 4,
      Math.round(radius), profile
    ].join("x");
    if (mapCache.has(key)) {
      var hit = mapCache.get(key);
      mapCache.delete(key);
      mapCache.set(key, hit);
      return hit;
    }
    var built = buildDisplacementMap(
      Math.round(width / 4) * 4 || width,
      Math.round(height / 4) * 4 || height,
      Math.round(radius), profile
    );
    built.key = key;
    mapCache.set(key, built);
    while (mapCache.size > MAP_CACHE_MAX) {
      var oldest = mapCache.keys().next().value;
      mapCache.delete(oldest);
    }
    return built;
  }

  function ensureSvg() {
    var svg = document.getElementById("shinyglass-refract-svg");
    if (svg) return svg;
    svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("id", "shinyglass-refract-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    var defs = document.createElementNS(SVG_NS, "defs");
    svg.appendChild(defs);
    (document.body || document.documentElement).appendChild(svg);
    return svg;
  }

  function svgEl(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    if (!attrs) return node;
    Object.keys(attrs).forEach(function (key) {
      if (key === "href") {
        node.setAttribute("href", attrs[key]);
        node.setAttributeNS(XLINK_NS, "href", attrs[key]);
      } else {
        node.setAttribute(key, attrs[key]);
      }
    });
    return node;
  }

  function writeFilter(filter, mapUrl, scale, disperse, dispersion, pixelW, pixelH) {
    while (filter.firstChild) filter.removeChild(filter.firstChild);
    filter.appendChild(svgEl("feImage", {
      href: mapUrl,
      result: "map",
      preserveAspectRatio: "none",
      x: "0",
      y: "0",
      width: String(Math.max(1, Math.round(pixelW))),
      height: String(Math.max(1, Math.round(pixelH)))
    }));
    if (!disperse) {
      filter.appendChild(svgEl("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "map",
        scale: String(scale.toFixed(2)),
        xChannelSelector: "R",
        yChannelSelector: "G"
      }));
      return;
    }
    var spread = dispersion > 0 ? dispersion : 0.06;
    var scales = [scale * (1 - spread), scale, scale * (1 + spread)];
    var matrices = [
      "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
      "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
      "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
    ];
    var results = ["chanR", "chanG", "chanB"];
    for (var i = 0; i < 3; i++) {
      filter.appendChild(svgEl("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "map",
        scale: scales[i].toFixed(2),
        xChannelSelector: "R",
        yChannelSelector: "G",
        result: "disp" + i
      }));
      filter.appendChild(svgEl("feColorMatrix", {
        in: "disp" + i,
        type: "matrix",
        values: matrices[i],
        result: results[i]
      }));
    }
    filter.appendChild(svgEl("feComposite", {
      in: "chanR",
      in2: "chanG",
      operator: "arithmetic",
      k2: "1",
      k3: "1",
      result: "rg"
    }));
    filter.appendChild(svgEl("feComposite", {
      in: "rg",
      in2: "chanB",
      operator: "arithmetic",
      k2: "1",
      k3: "1"
    }));
  }

  function ensureFilter(index) {
    var svg = ensureSvg();
    var defs = svg.querySelector("defs");
    var id = "shinyglass-refract-" + index;
    var filter = document.getElementById(id);
    if (!filter) {
      filter = svgEl("filter", {
        id: id,
        x: "-0.12",
        y: "-0.12",
        width: "1.24",
        height: "1.24",
        filterUnits: "objectBoundingBox",
        primitiveUnits: "userSpaceOnUse",
        "color-interpolation-filters": "sRGB"
      });
      defs.appendChild(filter);
    }
    return filter;
  }

  var watchedLenses = new Set();
  var lensObserver = window.ResizeObserver && new ResizeObserver(scheduleIos27Motion);

  function watchLenses(keep) {
    if (!lensObserver) return;
    watchedLenses.forEach(function (el) {
      if (!keep.has(el)) lensObserver.unobserve(el);
    });
    keep.forEach(function (el) {
      if (!watchedLenses.has(el)) lensObserver.observe(el);
    });
    watchedLenses = keep;
  }

  function clearRefraction() {
    watchLenses(new Set());
    document.querySelectorAll(".glass-refract").forEach(function (el) {
      delete el.dataset.glassRefractKey;
      el.classList.remove("glass-refract");
      el.style.removeProperty("--glass-refract-filter");
    });
  }

  function readRadius(el, rect) {
    var v = 16;
    try {
      var value = getComputedStyle(el).borderTopLeftRadius;
      v = parseFloat(value);
      if (/%/.test(value)) v *= Math.min(rect.width, rect.height) / 100;
    } catch (e) {
      v = 16;
    }
    if (!isFinite(v)) v = 16;
    return v;
  }

  function refractRank(el) {
    if (el.matches(".sg-phone-nav, .navbar-nav, .navbar, .bslib-sidebar-layout > .sidebar, .glass-sidebar, .nav-pills, .glass-tabbar, .tabbable > .nav-tabs, .offcanvas, .shiny-chat-page-header, .shiny-chat-page-sidebar, .shiny-chat-input .tiptap")) {
      return 3;
    }
    if (el.matches(".modal-content, .dropdown-menu, .popover, .shiny-chat-slash-palette")) return 2;
    return 1;
  }

  function syncRefraction() {
    markRefractionSupport();
    if (refractionBlocked() || !document.body) {
      clearRefraction();
      return;
    }
    var nodes = Array.prototype.slice.call(document.querySelectorAll(REFRACT_SELECTOR));
    var candidates = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("[data-glass-no-refract], [data-sg-image]")) continue;
      if (rootEl().dataset.glassDesign === "adaptive" &&
          el.matches(".card,.glass-card,.bslib-card,.bslib-value-box,form.well,.sg-nav-host,body > nav.navbar,body.bslib-page-sidebar > div.navbar")) continue;
      if (el.parentElement) {
        var parentHit = el.parentElement.closest(REFRACT_SELECTOR);
        if (parentHit && !el.matches(".sg-dialog[open]") &&
            !(rootEl().dataset.glassDesign === "adaptive" && el.matches(".navbar-nav") &&
              parentHit.matches("body > nav.navbar"))) continue;
      }
      var rect = el.getBoundingClientRect();
      if (rect.width < 72 || rect.height < 32) continue;
      if (rect.bottom < -40 || rect.top > window.innerHeight + 40) continue;
      if (rect.right < -40 || rect.left > window.innerWidth + 40) continue;
      candidates.push({ el: el, rank: refractRank(el), area: rect.width * rect.height, rect: rect });
    }
    candidates.sort(function (a, b) {
      if (b.rank !== a.rank) return b.rank - a.rank;
      return b.area - a.area;
    });
    if (candidates.length > REFRACT_CAP) candidates = candidates.slice(0, REFRACT_CAP);
    var keep = new Set();
    var ior = readNumber("--glass-ior", IOR_DESIGN);
    if (ior < 1.01 || ior > 2.4) ior = IOR_DESIGN;
    var snell = (1 - 1 / ior) / (1 - 1 / IOR_DESIGN);
    var baseScale = readNumber("--glass-refraction-scale", 42);
    if (baseScale <= 0) baseScale = 42;
    var dispersion = readNumber("--glass-dispersion", 0.06);
    var disperse = dispersionEnabled() && dispersion > 0.001;
    // Read all geometry before writing filter or class changes.
    candidates.forEach(function (item) { item.radius = readRadius(item.el, item.rect); });
    candidates.forEach(function (item, index) {
      var el = item.el;
      keep.add(el);
      var profile = el.dataset.sgLens;
      if (!Object.prototype.hasOwnProperty.call(profiles, profile)) profile = "regular";
      var spread = Math.min(.16, dispersion * (el.dataset.sgLens ? profiles[profile].dispersion : 1));
      var useRgb = disperse && spread > .001;
      var map = cachedMap(item.rect.width, item.rect.height, item.radius, profile);
      var filter = ensureFilter(index);
      var scale = baseScale * snell * (map.scale / 42);
      var signature = [map.key, scale.toFixed(2), useRgb ? spread : "s", Math.round(item.rect.width), Math.round(item.rect.height)].join("|");
      if (filter.dataset.lens !== signature) {
        writeFilter(filter, map.url, scale, useRgb, spread, item.rect.width, item.rect.height);
        filter.dataset.lens = signature;
      }
      if (el.dataset.glassRefractKey !== signature) el.dataset.glassRefractKey = signature;
      var url = "url(#shinyglass-refract-" + index + ")";
      if (el.style.getPropertyValue("--glass-refract-filter") !== url) {
        el.style.setProperty("--glass-refract-filter", url);
      }
      if (!el.classList.contains("glass-refract")) el.classList.add("glass-refract");
    });
    watchLenses(keep);
    document.querySelectorAll(".glass-refract").forEach(function (el) {
      if (!keep.has(el)) {
        el.classList.remove("glass-refract");
        el.style.removeProperty("--glass-refract-filter");
        delete el.dataset.glassRefractKey;
      }
    });
  }

  // Only cancel animations owned by shinyglass. The same spring drives release,
  // the selection pill and anchored panels. Interrupted presses stay responsive.
  var transitions = new Map();
  var spring = "cubic-bezier(.2,.88,.26,1.11)";
  var easeOut = "cubic-bezier(.2,.75,.2,1)";

  function stopTransition(el) {
    var current = transitions.get(el);
    if (current) current.cancel();
    transitions.delete(el);
  }

  function transition(el, frames, duration, easing) {
    stopTransition(el);
    if (!el || !el.animate || reducedMotion() || document.hidden) return;
    try {
      var anim = el.animate(frames, { duration: duration, easing: easing || spring });
      transitions.set(el,anim);
      anim.onfinish = anim.oncancel = function () {
        if (transitions.get(el) === anim) transitions.delete(el);
      };
    } catch (e) { /* unsupported individual transform properties */ }
  }

  function stopTransitions() {
    transitions.forEach(function (anim) { anim.cancel(); });
    transitions.clear();
    if (pressedEl) {
      pressedEl.style.scale = pressedEl.style.rotate = "";
      pressedEl = null;
    }
  }

  function bindTransitions() {
    var media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (document.hidden || reducedMotion()) {
        stopTransitions();
        clearPointerLit();
      }
    }
    if (media.addEventListener) media.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("shinyglass:preferences",sync);
    window.addEventListener("blur",stopTransitions);
    // Leave the panel and its scroll position under Bootstrap's ownership.
    // A small directional entrance conveys context without replacing nodes.
    document.addEventListener("shown.bs.tab",function (e) {
      if (rootEl().dataset.glassDesign === "classic" && !e.target.closest(".sg-stack")) return;
      var hash = e.target.hash || e.target.getAttribute("data-bs-target") || "";
      if (hash.charAt(0) !== "#") return;
      var pane = document.getElementById(hash.slice(1));
      if (!pane || !pane.matches(".tab-pane")) return;
      var before = e.relatedTarget;
      var sign = (before && before.compareDocumentPosition(e.target) & 2) ? -1 : 1;
      if (getComputedStyle(pane).direction === "rtl") sign *= -1;
      transition(pane, [{ translate: (8*sign) + "px 0", opacity:.83 },
                        { translate:"0 0", opacity:1 }], 200, easeOut);
    });
    // Announce the actual new value just once. Only the visual position of
    // changed digits animates. Continuous server streams suppress the effect.
    var updates = new WeakMap();
    if (window.jQuery) window.jQuery(document).on("shiny:value.sgMotion", function (e) {
      var el = e.target;
      if (!el.closest || !el.closest(".sg-metric,.value-box-value,.sg-numeric")) return;
      var now = performance.now();
      var last = updates.get(el);
      updates.set(el, now);
      if (!last || now - last < 400 || reducedMotion()) return;
      transition(el, [{ translate:"0 .15em", opacity:.7 },{ translate:"0 0",opacity:1 }],220,easeOut);
    });
  }

  function activeInGroup(group) {
    return group.querySelector(":scope > .active, :scope > [aria-selected='true'], :scope > [aria-pressed='true']") ||
      group.querySelector(".active, [aria-selected='true'], [aria-pressed='true'].btn") ||
      group.querySelector(":scope > .btn-primary:not([aria-pressed])");
  }

  function clearIndicator(group) {
    if (!group.classList.contains("glass-morph-group")) return;
    group.classList.remove("glass-morph-group");
    var stale = group.querySelector(":scope > .glass-morph-indicator");
    if (stale) {
      stopTransition(stale);
      stale.remove();
    }
  }

  function placeIndicator(group, active) {
    if (!active) return;
    var ind = group.querySelector(":scope > .glass-morph-indicator");
    if (!ind) {
      ind = document.createElement("span");
      ind.className = "glass-morph-indicator";
      ind.setAttribute("aria-hidden", "true");
      group.appendChild(ind);
    }
    if (getComputedStyle(group).position === "static") {
      group.style.position = "relative";
    }
    var gr = group.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    // Absolute positioning starts inside the border. Convert the rendered
    // distance back to CSS pixels in a scaled phone preview or dashboard.
    if (!gr.width || !gr.height || !ar.width || !ar.height) {
      delete ind.dataset.ready;
      return;
    }
    var sx = Math.abs(group.offsetWidth - gr.width) > 1 ? group.offsetWidth / gr.width : 1;
    var sy = Math.abs(group.offsetHeight - gr.height) > 1 ? group.offsetHeight / gr.height : 1;
    var left = (ar.left - gr.left) * sx + group.scrollLeft - group.clientLeft;
    var top = (ar.top - gr.top) * sy + group.scrollTop - group.clientTop;
    var w = ar.width * sx;
    var h = ar.height * sy;
    var transform = "translate(" + left.toFixed(2) + "px, " + top.toFixed(2) + "px)";
    var width = w.toFixed(2) + "px";
    var height = h.toFixed(2) + "px";
    if (reducedMotion() || ind.dataset.ready !== "1") {
      stopTransition(ind);
      ind.style.transition = "none";
    }
    if (ind.dataset.ready === "1" && !reducedMotion() && ind.style.transform &&
        ind.style.transform !== transform && ind.animate) {
      // Stretch along the travel direction, then settle (spring feel).
      try {
        transition(ind,
          [{ scale: "1 1" }, { scale: "1.14 0.92", offset: 0.4 }, { scale: "1 1" }],
          360
        );
      } catch (e) { /* ignore */ }
    }
    if (ind.style.width !== width) ind.style.width = width;
    if (ind.style.height !== height) ind.style.height = height;
    if (ind.style.transform !== transform) ind.style.transform = transform;
    if (!reducedMotion() && ind.style.transition === "none" && ind.dataset.ready === "1") {
      ind.style.transition = "";
    }
    if (ind.dataset.ready !== "1" || reducedMotion()) {
      // Commit the jump before restoring the spring.
      void ind.offsetWidth;
      if (!reducedMotion()) ind.style.transition = "";
      ind.dataset.ready = "1";
    }
  }

  function syncMorph() {
    if (!document.body) return;
    var groups = Array.prototype.slice.call(document.querySelectorAll(MORPH_SELECTOR));
    groups.forEach(function (group) {
      if (!morphEnabled() || group.closest("[data-glass-no-morph]")) {
        return clearIndicator(group);
      }
      var parentGroup = group.parentElement && group.parentElement.closest(MORPH_SELECTOR);
      if (parentGroup) return clearIndicator(group);
      var buttons = group.querySelectorAll(":scope > .btn, :scope > .nav-link, :scope > .nav-item, :scope > li, :scope > [role='tab']");
      if (buttons.length < 2 && !group.querySelector(".nav-link, .btn")) {
        return clearIndicator(group);
      }
      var active = activeInGroup(group);
      if (!active) return clearIndicator(group);
      if (!group.classList.contains("glass-morph-group")) group.classList.add("glass-morph-group");
      placeIndicator(group, active);
    });
  }

  function morphFromTrigger(panel, trigger) {
    if (!panel || !morphEnabled() || reducedMotion()) return;
    var origin = "50% 0%";
    try {
      if (trigger && panel.getBoundingClientRect) {
        var tr = trigger.getBoundingClientRect();
        var pr = panel.getBoundingClientRect();
        if (pr.width > 1 && pr.height > 1) {
          var x = ((tr.left + tr.width / 2) - pr.left) / pr.width * 100;
          var y = ((tr.top + tr.height / 2) - pr.top) / pr.height * 100;
          x = Math.max(0, Math.min(100, x));
          y = Math.max(0, Math.min(100, y));
          origin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
        }
      }
    } catch (e) { /* ignore */ }
    panel.style.transformOrigin = origin;
    try {
      transition(panel,
        [
          { scale: "0.84", opacity: 0.42, filter: "blur(2px)" },
          { scale: "1", opacity: 1, filter: "blur(0px)" }
        ],
        320
      );
    } catch (err) { /* ignore */ }
  }

  function bindMenuMorph() {
    document.addEventListener("shown.bs.dropdown", function (e) {
      var root = e.target.closest(".dropdown,.btn-group,.dropup") || e.target;
      if (!root || !root.querySelector) return;
      var menu = root.querySelector(".dropdown-menu");
      var trigger = root.querySelector("[data-bs-toggle='dropdown'], .dropdown-toggle") || root;
      morphFromTrigger(menu, trigger);
    }, true);
    document.addEventListener("shown.bs.popover", function (e) {
      var tip = null;
      try {
        var Pop = window.bootstrap && window.bootstrap.Popover;
        var inst = Pop && Pop.getInstance(e.target);
        tip = inst && (inst.tip || inst._element && inst.tip);
      } catch (err) { /* ignore */ }
      if (!tip) tip = document.querySelector(".popover.show");
      morphFromTrigger(tip, e.target);
    }, true);
    // show fires before the slide. scale is separate from Bootstrap's
    // translate, so the panel still enters from its edge and grows from
    // the trigger when one is known.
    document.addEventListener("show.bs.offcanvas", function (e) {
      var panel = e.target;
      if (!panel || !panel.classList || !panel.classList.contains("offcanvas")) return;
      morphFromTrigger(panel, e.relatedTarget || null);
    }, true);
  }

  function syncChatMessages(scroller) {
    var top = scroller.scrollTop > 8;
    var gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    var bottom = gap > 24;
    var page = scroller.closest ? scroller.closest("shiny-chat-page") : null;
    var root = scroller.closest ? scroller.closest("shiny-chat-container") : null;
    var header = page && page.querySelector(".shiny-chat-page-header");
    var composer = root && root.querySelector(".shiny-chat-composer, .shiny-chat-input");
    if (header) header.classList.toggle("glass-scroll-edge", top);
    if (composer) composer.classList.toggle("glass-scroll-edge", bottom);
    scroller.classList.toggle("glass-scroll-edge-top", top);
    scroller.classList.toggle("glass-scroll-edge-bottom", bottom);
  }

  function syncOffcanvasBody(body) {
    var overflowing = body.scrollHeight > body.clientHeight + 2;
    body.classList.toggle("glass-overflowing", overflowing);
    var host = body.closest ? body.closest(".offcanvas") : null;
    if (host) host.classList.toggle("glass-scroll-edge", body.scrollTop > 8);
  }

  function syncOpenScrollers() {
    if (!flagEnabled("glassScrollEdge", true)) return;
    var nodes = document.querySelectorAll(".shiny-chat-messages, .offcanvas-body");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var t = nodes[i];
      if (t.classList.contains("shiny-chat-messages")) syncChatMessages(t);
      if (t.classList.contains("offcanvas-body")) syncOffcanvasBody(t);
    }
  }

  function bindScrollEdges() {
    var queued = false;
    function kick() {
      if (queued) return;
      queued = true;
      var raf = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
      raf(function () {
        queued = false;
        syncOpenScrollers();
      });
    }
    document.addEventListener("scroll", function (e) {
      if (!flagEnabled("glassScrollEdge", true)) return;
      var t = e.target;
      if (!t || !t.classList) return;
      if (t.classList.contains("shiny-chat-messages")) {
        syncChatMessages(t);
        return;
      }
      if (t.classList.contains("offcanvas-body")) {
        syncOffcanvasBody(t);
        return;
      }
      // Page-level scroll (not the chat transcript, which lives on
      // .shiny-chat-messages) still fades a header that sits over it.
      if (t.classList.contains("shiny-chat-page-main") && t.scrollHeight > t.clientHeight + 2) {
        var host = t.closest ? t.closest("shiny-chat-page") : null;
        var bar = host && host.querySelector(".shiny-chat-page-header");
        if (bar) bar.classList.toggle("glass-scroll-edge", t.scrollTop > 8);
      }
    }, true);
    if (window.MutationObserver && document.documentElement) {
      var obs = new MutationObserver(kick);
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener("resize", kick);
    document.addEventListener("shown.bs.offcanvas", kick, true);
    kick();
  }

  function releasePress() {
    var el = pressedEl;
    pressedEl = null;
    if (!el) return;
    var rot = el.style.rotate || "0deg";
    el.style.scale = "";
    el.style.rotate = "";
    if (reducedMotion() || !pressEnabled()) return;
    try {
      transition(el,
        [
          { scale: "0.965", rotate: rot },
          { scale: "1.018", rotate: "0deg", offset: 0.62 },
          { scale: "1", rotate: "0deg" }
        ],
        360
      );
    } catch (err) { /* ignore */ }
  }

  function coarsePointer() {
    try {
      var root = document.documentElement;
      if (root && root.getAttribute("data-glass-pointer") === "coarse") return true;
      return window.matchMedia("(pointer: coarse)").matches;
    } catch (e) {
      return false;
    }
  }

  function tippyOpen(inst) {
    if (!inst || !inst.state) return false;
    // tippy 4 reports isVisible. Later tippy reports isShown.
    return !!(inst.state.isShown || inst.state.isVisible);
  }

  function hideTippy(inst) {
    try {
      if (tippyOpen(inst)) inst.hide();
    } catch (e) { /* ignore */ }
  }

  function pointInRect(x, y, rect) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function closeTippyTrigger(trigger) {
    if (trigger && trigger._tippy) hideTippy(trigger._tippy);
  }

  function closePopoverEl(popEl) {
    if (!popEl) return;
    var pid = popEl.getAttribute("id");
    var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
    try {
      var Pop = window.bootstrap && window.bootstrap.Popover;
      var pinst = Pop && trig && Pop.getInstance(trig);
      if (pinst) pinst.hide();
      else popEl.classList.remove("show");
    } catch (err) { /* ignore */ }
  }

  function dropMenuOwner(node) {
    var cur = node;
    while (cur && cur !== document.body) {
      if (cur.classList && cur.classList.contains("drop-menu-input")) return cur;
      if (cur.id) {
        var owner = document.querySelector('.drop-menu-input[data-template="' + cur.id + '"]');
        if (owner) return owner;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function hideDropMenu(menu) {
    if (!menu) return;
    var id = menu.getAttribute("data-target");
    var trigger = id && document.getElementById(id);
    closeTippyTrigger(trigger);
  }

  function makeOverlayClose(onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-close glass-overlay-close";
    btn.setAttribute("aria-label", "Close");
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      onClick(ev);
    });
    return btn;
  }

  // Settings drop menus and bslib popovers get a glass close control and
  // dismiss when the pointer goes up outside the panel.
  function ensureOverlayClose() {
    var menus = document.querySelectorAll(".drop-menu-input");
    var i;
    for (i = 0; i < menus.length; i++) {
      var menu = menus[i];
      var tid = menu.getAttribute("data-template");
      var template = tid && document.getElementById(tid);
      if (!template || template.querySelector(".glass-overlay-close")) continue;
      var bar = document.createElement("div");
      bar.className = "glass-overlay-header";
      bar.appendChild(makeOverlayClose(function (ev) {
        hideDropMenu(dropMenuOwner(ev.currentTarget));
      }));
      template.insertBefore(bar, template.firstChild);
    }
    var pops = document.querySelectorAll(".popover");
    var j;
    for (j = 0; j < pops.length; j++) {
      var pop = pops[j];
      var header = pop.querySelector(".popover-header");
      if (header) header.classList.add("glass-overlay-header");
      // bslib already mounts a tiny absolute close control in the body.
      // Grow that one. A second button sits underneath it and never receives the tap.
      var native = pop.querySelector(".btn-close:not(.glass-overlay-close)") || pop.querySelector(".btn-close");
      var extras = pop.querySelectorAll(".glass-overlay-close");
      var k;
      if (native) {
        native.classList.add("glass-overlay-close");
        for (k = 0; k < extras.length; k++) {
          if (extras[k] !== native) extras[k].remove();
        }
        continue;
      }
      if (pop.querySelector(".glass-overlay-close")) continue;
      if (!header) {
        header = document.createElement("div");
        header.className = "popover-header glass-overlay-header";
        var body = pop.querySelector(".popover-body");
        if (body) pop.insertBefore(header, body);
        else pop.insertBefore(header, pop.firstChild);
      }
      header.appendChild(makeOverlayClose(function (ev) {
        closePopoverEl(ev.currentTarget.closest(".popover"));
      }));
    }
  }

  function dismissChatMenus(target, e) {
    var pages = document.querySelectorAll("shiny-chat-page[data-mobile-menu-open]");
    var i;
    for (i = 0; i < pages.length; i++) {
      var chat = pages[i];
      var aside = chat.querySelector(".shiny-chat-page-sidebar");
      var toggle = chat.querySelector(".shiny-chat-page-sidebar-toggle");
      if (aside && (aside.contains(target) || pointInRect(e.clientX, e.clientY, aside.getBoundingClientRect()))) continue;
      if (toggle && (toggle.contains(target) || pointInRect(e.clientX, e.clientY, toggle.getBoundingClientRect()))) continue;
      var closeBtn = chat.querySelector(".shiny-chat-page-sidebar-close");
      if (closeBtn) closeBtn.click();
      else chat.removeAttribute("data-mobile-menu-open");
    }
  }

  function dismissMobileSidebars(target, e) {
    var wide = false;
    try {
      wide = window.matchMedia("(min-width: 576px)").matches;
    } catch (err) { wide = false; }
    if (wide) return;
    var layouts = document.querySelectorAll('.bslib-sidebar-layout[data-collapsible-mobile="true"]:not(.sidebar-collapsed)');
    var i;
    for (i = 0; i < layouts.length; i++) {
      var layout = layouts[i];
      var sidebar = layout.querySelector(":scope > .sidebar");
      var toggle = layout.querySelector(":scope > .collapse-toggle");
      if (!toggle) continue;
      if (toggle.contains(target) || pointInRect(e.clientX, e.clientY, toggle.getBoundingClientRect())) continue;
      if (sidebar && (sidebar.contains(target) || pointInRect(e.clientX, e.clientY, sidebar.getBoundingClientRect()))) continue;
      toggle.click();
    }
  }

  // Second tap on a Settings drop menu or bslib popover closes it. A tap
  // or click outside the panel closes it on coarse and fine pointers.
  function bindOverlayDismiss() {
    // Swallow only the click from the tap that closed the panel. A later
    // tap (its pointerdown is newer than that pointerup) still opens it,
    // even if the first click is delivered late.
    var arm = null;
    document.addEventListener("pointerdown", function (e) {
      if (arm && e.timeStamp > arm.upTs) arm.olderThan = e.timeStamp;
    }, true);
    document.addEventListener("pointerup", function (e) {
      if (e.button != null && e.button !== 0) return;
      var target = e.target;
      if (!target || !target.closest) return;
      if (target.closest(".glass-overlay-close")) return;
      var coarse = coarsePointer();
      var x = e.clientX;
      var y = e.clientY;
      var closedOnTrigger = false;
      var menus = document.querySelectorAll(".drop-menu-input");
      var i;
      for (i = 0; i < menus.length; i++) {
        var id = menus[i].getAttribute("data-target");
        var trigger = id && document.getElementById(id);
        var inst = trigger && trigger._tippy;
        if (!tippyOpen(inst)) continue;
        var pop = inst.popper;
        var onTrigger = trigger.contains(target) || pointInRect(x, y, trigger.getBoundingClientRect());
        var onPop = pop && (pop === target || pop.contains(target));
        if (onPop) continue;
        // Fine pointers let the trigger's own click toggle the menu.
        if (onTrigger && !coarse) continue;
        hideTippy(inst);
        if (onTrigger) closedOnTrigger = true;
      }
      var pops = document.querySelectorAll(".popover.show");
      var j;
      for (j = 0; j < pops.length; j++) {
        var popEl = pops[j];
        if (popEl.contains(target)) continue;
        var pid = popEl.getAttribute("id");
        var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
        var onTrig = false;
        if (trig) {
          onTrig = trig.contains(target) || pointInRect(x, y, trig.getBoundingClientRect());
        }
        if (onTrig && !coarse) continue;
        closePopoverEl(popEl);
        if (onTrig) closedOnTrigger = true;
      }
      dismissChatMenus(target, e);
      dismissMobileSidebars(target, e);
      if (closedOnTrigger) {
        var stamp = e.timeStamp;
        arm = { upTs: stamp, olderThan: Infinity };
        window.setTimeout(function () {
          if (arm && arm.upTs === stamp) arm = null;
        }, 700);
      }
    }, true);
    document.addEventListener("shown.bs.popover", function () {
      ensureOverlayClose();
    }, true);
    // Escape closes open Settings drop menus and bslib popovers and returns
    // focus to the control that opened them. An open selectize list inside
    // the panel takes the first Escape.
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" && e.key !== "Esc") return;
      var target = e.target;
      var sel = target && target.closest && target.closest(".selectize-control");
      if (sel && sel.querySelector(".selectize-input.dropdown-active")) return;
      var returnTo = null;
      var menus = document.querySelectorAll(".drop-menu-input");
      var i;
      for (i = 0; i < menus.length; i++) {
        var id = menus[i].getAttribute("data-target");
        var trigger = id && document.getElementById(id);
        var inst = trigger && trigger._tippy;
        if (!tippyOpen(inst)) continue;
        hideTippy(inst);
        if (!returnTo) returnTo = trigger;
      }
      var pops = document.querySelectorAll(".popover.show");
      var j;
      for (j = 0; j < pops.length; j++) {
        var pid = pops[j].getAttribute("id");
        var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
        closePopoverEl(pops[j]);
        if (!returnTo && trig) returnTo = trig;
      }
      if (returnTo && typeof returnTo.focus === "function") {
        try {
          returnTo.focus({ preventScroll: true });
        } catch (err) {
          returnTo.focus();
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (!arm) return;
      // Clicks from the closing tap are older than the next pointerdown.
      if (e.timeStamp + 1 < arm.olderThan) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function bindPressPhysics() {
    document.addEventListener("pointerdown", function (e) {
      if (!pressEnabled() || reducedMotion()) return;
      if (e.button != null && e.button !== 0) return;
      var target = e.target;
      if (!target || !target.closest) return;
      var el = target.closest(PRESS_SELECTOR);
      if (!el) return;
      // Press scale on a popover or drop-menu trigger swallows the second tap
      // on touch, so the menu stays open. Chat header controls skip it too.
      if (target.closest(".drop-menu-input, [data-bs-toggle='popover'], .shiny-chat-page-header, .shiny-chat-page-sidebar-toggle, .shiny-chat-page-sidebar-close, bslib-input-dark-mode, .shiny-chat-history-itemmenu, .shiny-chat-history-close")) return;
      // Tabs and navbar links stay still. A press scale moves the hit box
      // through the spring and the next click is treated as unstable.
      if (el.matches(".nav-link, [role='tab']") && el.closest(".nav-tabs, .navbar-nav, .nav-pills, [role='tablist']")) return;
      if (el.disabled || el.getAttribute("aria-disabled") === "true" || el.classList.contains("disabled")) return;
      if (target.closest("input, textarea, select, .form-control")) return;
      var rect = el.getBoundingClientRect();
      var ox = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width || 1));
      ox = Math.max(-1, Math.min(1, ox));
      if (pressedEl) releasePress();
      stopTransition(el);
      pressedEl = el;
      el.style.scale = "0.965";
      el.style.rotate = (ox * -1.35).toFixed(3) + "deg";
    }, true);
    document.addEventListener("pointerup", releasePress, true);
    document.addEventListener("pointercancel", releasePress, true);
  }

  function noteTabInteraction() {
    tabsHoldUntil = Date.now() + 1400;
    if (document.body) document.body.classList.remove("glass-tabs-min");
  }

  function bindTabInteraction() {
    function hit(e) {
      if (!flagEnabled("glassMinimizeTabs", true)) return;
      var target = e.target;
      if (!target || !target.closest) return;
      if (!target.closest(".nav-pills, .nav-tabs, .glass-tabbar, nav.fixed-bottom, .navbar")) return;
      noteTabInteraction();
    }
    document.addEventListener("pointerdown", hit, true);
    document.addEventListener("focusin", hit, true);
  }

  function scheduleIos27Motion() {
    if (refractFrame) return;
    refractFrame = window.requestAnimationFrame(function () {
      refractFrame = 0;
      try {
        syncRefraction();
        syncMorph();
      } catch (err) { /* keep the page usable if a surface is mid-detach */ }
    });
  }

  function setFlag(datasetName, on) {
    rootEl().dataset[datasetName] = on ? "true" : "false";
    scheduleIos27Motion();
  }

  function setIconStyle(style) {
    if (style !== "clear" && style !== "color" && style !== "all") style = "clear";
    rootEl().dataset.glassIconStyle = style;
  }

  function initIos27Motion() {
    if (ios27Started) {
      scheduleIos27Motion();
      return;
    }
    ios27Started = true;
    bindTransitions();
    bindPressPhysics();
    bindOverlayDismiss();
    ensureOverlayClose();
    bindMenuMorph();
    bindScrollEdges();
    bindTabInteraction();
    bindPointerSpecular();
    scheduleIos27Motion();
    window.addEventListener("resize", scheduleIos27Motion, { passive: true });
    window.addEventListener("scroll", function () {
      var now = Date.now();
      if (now - scrollScanAt < 180) return;
      scrollScanAt = now;
      scheduleIos27Motion();
    }, { passive: true });
  }

  // ---------------------------------------------------------------------
  // Pointer-following specular (0.6.0)
  // Moves --glass-specular-x/y on the hovered glass surface. Fine pointers
  // only, rAF throttled (about 30 fps), off under reduced motion, paused
  // while the tab is hidden.
  // ---------------------------------------------------------------------
  var POINTER_SELECTOR = [
    ".card",
    ".bslib-value-box",
    ".value-box",
    ".navbar",
    ".modal-content",
    ".dropdown-menu",
    ".popover",
    ".btn",
    ".glass-panel",
    ".glass-card",
    ".well"
  ].join(",");
  var pointerLit = null;
  var pointerFrame = 0;
  var pointerLast = 0;
  var pointerEvt = null;
  var pointerBound = false;

  function finePointer() {
    try {
      return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    } catch (e) {
      return false;
    }
  }

  function pointerSpecularEnabled(touch) {
    return flagEnabled("glassPointerSpecular", true) &&
      flagEnabled("glassSpecular", true) &&
      !reducedMotion() && (touch || finePointer()) && !document.hidden &&
      rootEl().dataset.sgLight !== "true";
  }

  function clearPointerLit() {
    if (pointerLit) {
      pointerLit.classList.remove("glass-pointer-lit");
      pointerLit.style.removeProperty("--glass-specular-x");
      pointerLit.style.removeProperty("--glass-specular-y");
      pointerLit = null;
    }
  }

  function paintPointer() {
    pointerFrame = 0;
    var e = pointerEvt;
    if (!e) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    if (now - pointerLast < 32) {
      pointerFrame = window.requestAnimationFrame(paintPointer);
      return;
    }
    pointerLast = now;
    pointerEvt = null;
    if (!pointerSpecularEnabled(e.pointerType === "touch")) { clearPointerLit(); return; }
    var t = e.target && e.target.closest ? e.target.closest(POINTER_SELECTOR) : null;
    if (t && t.closest("[data-glass-no-pointer-specular]")) t = null;
    if (t !== pointerLit) {
      clearPointerLit();
      if (!t) return;
      pointerLit = t;
      t.classList.add("glass-pointer-lit");
    }
    if (!t) return;
    var r = t.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    var x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
    var y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
    t.style.setProperty("--glass-specular-x", x.toFixed(1) + "%");
    t.style.setProperty("--glass-specular-y", y.toFixed(1) + "%");
  }

  function bindPointerSpecular() {
    if (pointerBound) return;
    pointerBound = true;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!flagEnabled("glassPointerSpecular", true)) return;
      pointerEvt = e;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintPointer);
    }, { passive: true });
    // One touch highlight, no tracking the finger during scroll.
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || !e.target.closest(".sg-lens") || !pointerSpecularEnabled(true)) return;
      pointerEvt = e;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintPointer);
    }, { passive: true });
    ["pointerup","pointercancel"].forEach(function (name) {
      document.addEventListener(name, function (e) {
        if (e.pointerType !== "touch") return;
        pointerEvt = null;
        clearPointerLit();
      }, { passive: true });
    });
    document.addEventListener("pointerleave", clearPointerLit, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
        pointerEvt = null;
        clearPointerLit();
      }
    });
  }

  function setMotion(on) {
    var v = on ? "true" : "false";
    var r = rootEl().dataset;
    r.glassMotion = v;
    ["glassMorph", "glassPress", "glassNavMorph", "glassMinimizeTabs",
      "glassAmbientMotion", "glassPointerSpecular"].forEach(function (k) { r[k] = v; });
    if (!on) {
      stopTransitions();
      clearPointerLit();
      if (document.body) document.body.classList.remove("glass-nav-compact", "glass-nav-expanded", "glass-tabs-min");
    }
    scheduleIos27Motion();
  }

  function setStyle(style) {
    if (style !== "clear" && style !== "tinted") style = "default";
    rootEl().dataset.glassStyle = style;
  }

  var api = window.shinyglass = window.shinyglass || {};
  api.setRefraction = function (on) { setFlag("glassRefraction", !!on); };
  api.setMorph = function (on) { setFlag("glassMorph", !!on); };
  api.setPress = function (on) { setFlag("glassPress", !!on); };
  api.setScrollEdge = function (on) { setFlag("glassScrollEdge", !!on); };
  api.setMinimizeTabs = function (on) { setFlag("glassMinimizeTabs", !!on); };
  api.setFloatingSidebar = function (on) { setFlag("glassFloatingSidebar", !!on); };
  api.setIconStyle = setIconStyle;
  api.setPointerSpecular = function (on) {
    setFlag("glassPointerSpecular", !!on);
    if (!on) clearPointerLit();
  };
  api.setNavPill = function (on) { setFlag("glassNavPill", !!on); };
  window.addEventListener("shinyglass:preferences", scheduleIos27Motion);
  document.addEventListener("visibilitychange", scheduleIos27Motion);
  api.setMotion = setMotion;
  api._transition = transition;
  api.setStyle = setStyle;
  api._pointerSpecularEnabled = pointerSpecularEnabled;
  api.supportsRefraction = supportsDisplacementBackdrop;
  api._buildDisplacementMap = buildDisplacementMap;
  api._isLowTierDevice = isLowTierDevice;
  api._scheduleIos27 = scheduleIos27Motion;
  api._noteTabInteraction = noteTabInteraction;
  api._tabsHoldUntil = function () { return tabsHoldUntil; };

  // Expose the scroll-edge / minimize gates used by shiny-glass.js.
  api._scrollEdgeEnabled = function () { return flagEnabled("glassScrollEdge", true); };
  api._minimizeTabsEnabled = function () { return flagEnabled("glassMinimizeTabs", true); };
  api._reducedMotion = reducedMotion;

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  onReady(initIos27Motion);

  // If shiny-glass.js has not finished evaluating, retry once jquery is up.
  if (window.jQuery) {
    window.jQuery(initIos27Motion);
  }

  // Mutation hook: shiny-glass.js owns the main observer. A light observer
  // here only watches childList so late UI still refracts and morphs.
  onReady(function () {
    if (!window.MutationObserver || !document.body) return;
    var pending = false;
    var relevant = [REFRACT_SELECTOR, MORPH_SELECTOR, ".glass-refract", ".modal", ".offcanvas"].join(",");
    function changed(node) {
      return node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant));
    }
    var obs = new MutationObserver(function (records) {
      if (pending || !records.some(function (m) {
        if (m.target.closest("#shinyglass-refract-svg")) return false;
        if (m.target.closest(MORPH_SELECTOR)) return true;
        if (m.type === "attributes") return m.target.matches(relevant + ",.tab-pane,.collapse");
        return Array.prototype.some.call(m.addedNodes, changed) ||
          Array.prototype.some.call(m.removedNodes, changed);
      })) return;
      pending = true;
      window.requestAnimationFrame(function () {
        pending = false;
        ensureOverlayClose();
        scheduleIos27Motion();
      });
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "aria-selected", "aria-pressed", "open", "data-sg-lens"]
    });
    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest(MORPH_SELECTOR)) scheduleIos27Motion();
    }, true);
  });

  window.__shinyglassIos27 = {
    init: initIos27Motion,
    schedule: scheduleIos27Motion,
    syncRefraction: syncRefraction,
    syncMorph: syncMorph
  };
})();
