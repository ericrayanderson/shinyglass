(function () {
  "use strict";

  var TINT_THROTTLE_MS = 400;
  var tintTimer = null;
  var schemeMql = null;
  var schemeListener = null;
  var imageSamples = new WeakMap();
  var widgetFrame = null;
  var widgetStyles = new WeakMap();
  var widgetValues = new WeakMap();
  var domObserver = null;

  function rootEl() {
    return document.documentElement;
  }

  function flagEnabled(name, defaultOn) {
    var v = rootEl().dataset[name];
    if (v === undefined || v === "") return defaultOn;
    return v === "true" || v === "1";
  }

  var persistTimer = null;
  var settleTimer = null;

  function persistEnabled() {
    return rootEl().dataset.glassPersist === "true";
  }

  function persistKey() {
    var path = (window.location && location.pathname) || "/";
    path = String(path).replace(/\/$/, "") || "/";
    return "shinyglass:" + path;
  }

  function persistState() {
    if (!persistEnabled()) return;
    try {
      var root = rootEl();
      localStorage.setItem(
        persistKey(),
        JSON.stringify({
          preset: root.dataset.glassMode || "light",
          intensity: intensityState,
          primary: root.dataset.glassPrimary || "",
          material: root.dataset.glassMaterial || "regular",
          scene: root.dataset.glassScene || "default",
          plotSurface: root.dataset.glassPlotSurface || "clear"
        })
      );
    } catch (e) {
      /* private mode / blocked storage */
    }
  }

  function persistStateSoon() {
    if (!persistEnabled()) return;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(persistState, 180);
  }

  function tintEnabled() {
    if (rootEl().dataset.sgLight === "true" || window.__shinyglassDisableTint) return false;
    return flagEnabled("glassTint", true);
  }

  function specularEnabled() {
    return flagEnabled("glassSpecular", true);
  }

  function navMorphEnabled() {
    return flagEnabled("glassNavMorph", true);
  }

  function scrollEdgeEnabled() {
    return flagEnabled("glassScrollEdge", true);
  }

  function minimizeTabsEnabled() {
    return flagEnabled("glassMinimizeTabs", true);
  }

  function resolvePreset(mode) {
    mode = mode || rootEl().dataset.glassMode || "light";
    if (mode === "auto") {
      try {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
      } catch (e) {
        return "light";
      }
    }
    return mode === "dark" ? "dark" : "light";
  }

  function detachSchemeListener() {
    if (schemeMql && schemeListener) {
      try {
        if (schemeMql.removeEventListener) {
          schemeMql.removeEventListener("change", schemeListener);
        } else if (schemeMql.removeListener) {
          schemeMql.removeListener(schemeListener);
        }
      } catch (e) {
        /* ignore */
      }
    }
    schemeMql = null;
    schemeListener = null;
  }

  function attachSchemeListener() {
    detachSchemeListener();
    try {
      schemeMql = window.matchMedia("(prefers-color-scheme: dark)");
      schemeListener = function () {
        if ((rootEl().dataset.glassMode || "") === "auto") {
          applyPreset("auto", { fromOs: true });
        }
      };
      if (schemeMql.addEventListener) {
        schemeMql.addEventListener("change", schemeListener);
      } else if (schemeMql.addListener) {
        schemeMql.addListener(schemeListener);
      }
    } catch (e) {
      /* ignore */
    }
  }

  function syncPresetInputs(mode) {
    // Keep glass_preset_input() / select#preset widgets aligned with client state
    var v = mode || rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    document
      .querySelectorAll(
        "select.glass-preset-input, select[data-glass-preset-input], select#preset, [data-glass-preset-input] select"
      )
      .forEach(function (el) {
        if (el.value === v) return;
        // Prefer selectize API when present
        if (el.selectize && typeof el.selectize.setValue === "function") {
          try {
            el.selectize.setValue(v, true); // silent — avoid re-entry loops
          } catch (eSel) {
            el.value = v;
          }
        } else {
          el.value = v;
        }
      });
    syncThemeToggles(v);
  }

  function toggleButtonMode(el) {
    var d = el.getAttribute("data-glass-preset-mode");
    if (d === "light" || d === "dark" || d === "auto") return d;
    var id = el.id || "";
    if (/_light$/.test(id)) return "light";
    if (/_dark$/.test(id)) return "dark";
    if (/_auto$/.test(id)) return "auto";
    return "";
  }

  // Move the filled selected chip; unselected stay ghost with body ink.
  function syncThemeToggles(mode) {
    var v = mode || rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    document
      .querySelectorAll(".glass-theme-toggle .btn, [data-glass-preset-mode]")
      .forEach(function (el) {
        var m = toggleButtonMode(el);
        if (!m) return;
        var on = m === v;
        el.classList.toggle("btn-primary", on);
        el.classList.toggle("btn-secondary", !on);
        el.setAttribute("aria-pressed", on ? "true" : "false");
      });
  }

  // Server-side plots often keyed off input$preset == "dark", which is FALSE
  // when the user picks Auto. Publish the *resolved* appearance instead.
  function syncResolvedPresetInput(resolved) {
    var v = resolved || rootEl().dataset.glassPreset || "light";
    if (v !== "light" && v !== "dark") v = "light";
    if (!(window.Shiny && typeof Shiny.setInputValue === "function")) return;
    var root = rootEl();
    if (root.dataset.glassResolvedSent === v) return;
    root.dataset.glassResolvedSent = v;
    try {
      // Default priority: identical values do not invalidate renderPlot.
      Shiny.setInputValue("glass_resolved_preset", v);
    } catch (eRes) {
      /* ignore */
    }
  }

  var ignoreExternalTheme = false;

  function noteOwnThemeWrite() {
    ignoreExternalTheme = true;
    window.setTimeout(function () {
      ignoreExternalTheme = false;
    }, 0);
  }

  // bslib::input_dark_mode() writes data-bs-theme on <html>. Follow that
  // so the glass pack, ink, and plots switch with the control.
  function bindExternalColorMode() {
    if (!window.MutationObserver) return;
    var root = rootEl();
    var obs = new MutationObserver(function () {
      if (ignoreExternalTheme) return;
      var theme = root.getAttribute("data-bs-theme");
      if (theme !== "light" && theme !== "dark") return;
      if (root.dataset.glassPreset === theme && root.dataset.glassMode === theme) return;
      applyPreset(theme);
    });
    obs.observe(root, { attributes: true, attributeFilter: ["data-bs-theme"] });
  }

  function applyPreset(mode, opts) {
    opts = opts || {};
    var root = rootEl();
    if (mode !== "light" && mode !== "dark" && mode !== "auto") {
      mode = root.dataset.glassMode || "light";
    }

    var resolved = resolvePreset(mode);
    if (
      !opts.force &&
      root.dataset.glassMode === mode &&
      root.dataset.glassPreset === resolved
    ) {
      return;
    }

    var prev = root.dataset.glassPreset;
    root.dataset.glassMode = mode;
    root.dataset.glassPreset = resolved;
    // Bootstrap 5 color-mode attribute (helps components that key off it).
    // Ignore the mutation this write causes so bslib's dark-mode toggle can
    // still drive the glass pack when the user changes data-bs-theme.
    noteOwnThemeWrite();
    root.setAttribute("data-bs-theme", resolved);
    if (document.body) {
      document.body.setAttribute("data-bs-theme", resolved);
    }

    if (mode === "auto") {
      attachSchemeListener();
    } else {
      detachSchemeListener();
    }

    if (prev !== resolved) {
      clearTint();
      scheduleTintUpdate();
      // Hide stale ggplot PNG ink while glass fills tween to the new pack.
      // Skip the initial applyPreset(force) paint (empty prev).
      if (prev) {
        beginThemeSettle();
      }
    }
    // Intensity endpoints differ by preset
    setIntensity(intensityState, { syncInputs: true });

    if (opts.syncInputs !== false) {
      syncPresetInputs(mode);
    }
    syncResolvedPresetInput(resolved);
    persistStateSoon();

    try {
      root.dispatchEvent(
        new CustomEvent("shinyglass:preset", {
          detail: { mode: mode, preset: resolved, fromOs: !!opts.fromOs },
        })
      );
    } catch (e) {
      /* IE / very old — ignore */
    }
  }

  function endThemeSettle() {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    rootEl().classList.remove("glass-theme-settling");
  }

  function endThemeSettleSoon() {
    if (!rootEl().classList.contains("glass-theme-settling")) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(endThemeSettle, 100);
  }

  // Keep stale plot images hidden until a new src loads or Shiny goes idle.
  // Do not clear just because the current (old) image is already complete.
  function beginThemeSettle() {
    var root = rootEl();
    root.classList.add("glass-theme-settling");
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(endThemeSettle, 1200);
  }

  function setTintEnabled(on) {
    rootEl().dataset.glassTint = on ? "true" : "false";
    if (!on) {
      clearTint();
    } else {
      scheduleTintUpdate();
    }
  }

  function parseCssColor(color) {
    if (color == null) return null;
    color = String(color).trim();
    var m = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
      var h = m[1];
      if (h.length === 3) {
        h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
      }
      return {
        hex: "#" + h.toLowerCase(),
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
      };
    }
    // Normalize named, functional and modern CSS colors with the browser's
    // own parser. Only the uncommon path creates a 1px scratch canvas.
    if (!window.CSS || !CSS.supports("color",color) || /^(var\(|currentcolor|inherit|initial|unset|revert)/i.test(color)) return null;
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    var ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = color;
      ctx.fillRect(0,0,1,1);
      var rgb = ctx.getImageData(0,0,1,1).data;
      if (!rgb[3]) return null;
      function toHex(n) { return ("0" + n.toString(16)).slice(-2); }
      return {hex:"#"+toHex(rgb[0])+toHex(rgb[1])+toHex(rgb[2]),r:rgb[0],g:rgb[1],b:rgb[2]};
    }
    return null;
  }

  function relativeLuminance(r,g,b) {
    function channel(value) {
      value /= 255;
      return value <= .04045 ? value / 12.92 : Math.pow((value + .055) / 1.055, 2.4);
    }
    return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
  }

  function onColorForFill(r,g,b) {
    var y = relativeLuminance(r,g,b);
    return (y + .05) / .05 > 1.05 / (y + .05) ? "#000000" : "#ffffff";
  }

  // iOS 27 Liquid Glass intensity: 0 = Ultra Clear, 1 = Tinted.
  // 0.5 is Apple's midpoint. material "clear" maps to the low value.
  var DEFAULT_INTENSITY = 0.5;
  var CLEAR_MATERIAL_INTENSITY = 0.12;
  var intensityState = DEFAULT_INTENSITY;
  var intensityBaseBlurPx = null;
  // Last content-aware tint sample (so intensity can re-scale fills while tint is active)
  var lastTintRgb = null;

  function clamp01(t) {
    t = Number(t);
    if (!isFinite(t)) return DEFAULT_INTENSITY;
    if (t < 0) return 0;
    if (t > 1) return 1;
    return t;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rgba(r, g, b, a) {
    return "rgba(" + Math.round(r) + ", " + Math.round(g) + ", " + Math.round(b) + ", " + a.toFixed(4) + ")";
  }

  // Endpoint packs for Ultra Clear (0) vs Tinted (1), per preset.
  // Midpoint (0.5) is the iOS 27 default: slightly stronger rim, lip, and
  // edge than the previous 0.45 blend, with a narrow blur-scale range so
  // refraction stays even from clear to tinted. Fill alphas stay a film;
  // Reduce Transparency is the opaque path. Numbers match
  // inst/js/glass-intensity-head.js and the SCSS midpoint packs.
  function intensityEndpoints(preset) {
    if (preset === "dark") {
      return {
        clear: {
          bgA: 0.08, bgHoverA: 0.14, contentA: 0.08, contentHoverA: 0.12,
          borderA: 0.42, rimA: 0.60, lipA: 0.64, highlightA: 0.16, specularA: 0.56,
          edgeSheenA: 0.08, innerGlowA: 0.06, menuA: 0.66, blurScale: 1.08,
          refractA: 0.08, refractB: 0.06, brightness: 1.02, contrast: 1.02
        },
        tinted: {
          bgA: 0.24, bgHoverA: 0.32, contentA: 0.20, contentHoverA: 0.28,
          borderA: 0.68, rimA: 0.86, lipA: 0.92, highlightA: 0.26, specularA: 0.82,
          edgeSheenA: 0.12, innerGlowA: 0.10, menuA: 0.92, blurScale: 1.14,
          refractA: 0.22, refractB: 0.16, brightness: 1.06, contrast: 1.06
        },
        fill: { r: 255, g: 255, b: 255 },
        menu: { r: 58, g: 58, b: 60 },
        lip: { r: 0, g: 0, b: 0 },
        refractA: { r: 100, g: 200, b: 255 },
        refractB: { r: 220, g: 140, b: 255 }
      };
    }
    return {
      clear: {
        bgA: 0.12, bgHoverA: 0.20, contentA: 0.18, contentHoverA: 0.26,
        borderA: 0.72, rimA: 0.94, lipA: 0.24, highlightA: 1.00, specularA: 0.90,
        edgeSheenA: 0.62, innerGlowA: 0.28, menuA: 0.74, blurScale: 1.08,
        refractA: 0.10, refractB: 0.06, brightness: 1.02, contrast: 1.02
      },
      tinted: {
        bgA: 0.48, bgHoverA: 0.62, contentA: 0.56, contentHoverA: 0.68,
        borderA: 0.98, rimA: 1.00, lipA: 0.42, highlightA: 1.00, specularA: 1.00,
        edgeSheenA: 0.88, innerGlowA: 0.48, menuA: 0.94, blurScale: 1.14,
        refractA: 0.28, refractB: 0.18, brightness: 1.06, contrast: 1.06
      },
      fill: { r: 255, g: 255, b: 255 },
      menu: { r: 255, g: 255, b: 255 },
      lip: { r: 0, g: 0, b: 0 },
      refractA: { r: 120, g: 200, b: 255 },
      refractB: { r: 255, g: 140, b: 200 }
    };
  }

  function readA11yMedia() {
    var reduced = false;
    var contrast = false;
    var forced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
    } catch (e) { /* ignore */ }
    try {
      contrast = window.matchMedia("(prefers-contrast: more)").matches;
    } catch (e2) { /* ignore */ }
    try {
      forced = window.matchMedia("(forced-colors: active)").matches;
    } catch (e3) { /* ignore */ }
    return { reduced: reduced || rootEl().dataset.sgTransparency === "reduce",
      contrast: contrast || rootEl().dataset.sgContrast === "more", forced: forced };
  }

  function syncA11yDataset(state) {
    var root = rootEl();
    if (state.reduced) root.dataset.glassReducedTransparency = "reduce";
    else delete root.dataset.glassReducedTransparency;
    if (state.contrast) root.dataset.glassContrast = "more";
    else delete root.dataset.glassContrast;
    if (state.forced) root.dataset.glassForcedColors = "active";
    else delete root.dataset.glassForcedColors;
    return state;
  }

  function applyReducedTransparency(root, preset) {
    if (preset === "dark") {
      root.style.setProperty("--glass-bg", "#1c1c1e");
      root.style.setProperty("--glass-bg-hover", "#2c2c2e");
      root.style.setProperty("--glass-bg-content", "#1c1c1e");
      root.style.setProperty("--glass-bg-content-hover", "#2c2c2e");
      root.style.setProperty("--glass-menu-bg", "#2c2c2e");
      root.style.setProperty("--glass-border", "rgba(245, 245, 247, 0.34)");
      root.style.setProperty("--glass-rim", "rgba(245, 245, 247, 0.24)");
      root.style.setProperty("--glass-lip", "rgba(0, 0, 0, 0.72)");
    } else {
      root.style.setProperty("--glass-bg", "#f5f5f7");
      root.style.setProperty("--glass-bg-hover", "#ffffff");
      root.style.setProperty("--glass-bg-content", "#f5f5f7");
      root.style.setProperty("--glass-bg-content-hover", "#ffffff");
      root.style.setProperty("--glass-menu-bg", "#ffffff");
      root.style.setProperty("--glass-border", "rgba(29, 29, 31, 0.28)");
      root.style.setProperty("--glass-rim", "rgba(29, 29, 31, 0.22)");
      root.style.setProperty("--glass-lip", "rgba(29, 29, 31, 0.18)");
    }
    root.style.setProperty("--glass-blur", "0px");
    root.style.setProperty("--glass-saturate", "100%");
    root.style.setProperty("--glass-refract-a", "transparent");
    root.style.setProperty("--glass-refract-b", "transparent");
    root.style.setProperty("--glass-refract-brightness", "1");
    root.style.setProperty("--glass-refract-contrast", "1");
  }

  function applyIncreasedContrast(root, preset) {
    if (preset === "dark") {
      root.style.setProperty("--glass-bg", "rgba(28, 28, 30, 0.94)");
      root.style.setProperty("--glass-bg-hover", "rgba(44, 44, 46, 0.97)");
      root.style.setProperty("--glass-bg-content", "rgba(28, 28, 30, 0.96)");
      root.style.setProperty("--glass-bg-content-hover", "rgba(44, 44, 46, 0.98)");
      root.style.setProperty("--glass-border", "rgba(245, 245, 247, 0.78)");
      root.style.setProperty("--glass-rim", "rgba(245, 245, 247, 0.62)");
      root.style.setProperty("--glass-lip", "rgba(0, 0, 0, 0.88)");
    } else {
      root.style.setProperty("--glass-bg", "rgba(255, 255, 255, 0.92)");
      root.style.setProperty("--glass-bg-hover", "rgba(255, 255, 255, 0.97)");
      root.style.setProperty("--glass-bg-content", "rgba(255, 255, 255, 0.94)");
      root.style.setProperty("--glass-bg-content-hover", "#ffffff");
      root.style.setProperty("--glass-border", "rgba(29, 29, 31, 0.72)");
      root.style.setProperty("--glass-rim", "rgba(29, 29, 31, 0.55)");
      root.style.setProperty("--glass-lip", "rgba(29, 29, 31, 0.48)");
    }
    root.style.setProperty("--glass-refract-a", "transparent");
    root.style.setProperty("--glass-refract-b", "transparent");
    root.style.setProperty("--glass-refract-brightness", "1");
    root.style.setProperty("--glass-refract-contrast", "1");
  }

  function applyForcedColors(root) {
    [
      "--glass-bg",
      "--glass-bg-hover",
      "--glass-bg-content",
      "--glass-bg-content-hover",
      "--glass-menu-bg",
      "--glass-page-bg",
      "--glass-body-bg"
    ].forEach(function (prop) {
      root.style.setProperty(prop, "Canvas");
    });
    root.style.setProperty("--glass-body-color", "CanvasText");
    root.style.setProperty("--glass-menu-color", "CanvasText");
    root.style.setProperty("--glass-border", "ButtonBorder");
    root.style.setProperty("--glass-rim", "ButtonBorder");
    root.style.setProperty("--glass-lip", "ButtonBorder");
    root.style.setProperty("--glass-shadow", "transparent");
    root.style.setProperty("--glass-elevated-shadow", "transparent");
    root.style.setProperty("--glass-blur", "0px");
    root.style.setProperty("--glass-saturate", "100%");
    root.style.setProperty("--glass-refract-a", "transparent");
    root.style.setProperty("--glass-refract-b", "transparent");
    root.style.setProperty("--glass-refract-brightness", "1");
    root.style.setProperty("--glass-refract-contrast", "1");
  }

  function readBaseBlurPx() {
    var root = rootEl();
    if (intensityBaseBlurPx != null) return intensityBaseBlurPx;
    var raw = getComputedStyle(root).getPropertyValue("--glass-blur-base").trim() ||
      getComputedStyle(root).getPropertyValue("--glass-blur").trim() ||
      "36px";
    var n = parseFloat(raw);
    if (!isFinite(n)) n = 36;
    intensityBaseBlurPx = n;
    root.style.setProperty("--glass-blur-base", n + "px");
    return n;
  }

  function setIntensity(t, opts) {
    opts = opts || {};
    t = clamp01(t);
    intensityState = t;
    var root = rootEl();
    root.dataset.glassIntensity = String(t);
    root.style.setProperty("--glass-intensity", String(t));

    // Keep the user's intensity. Accessibility overrides the painted values.
    var a11y = syncA11yDataset(readA11yMedia());
    var preset = root.dataset.glassPreset || "light";

    if (a11y.forced) {
      applyForcedColors(root);
    } else if (a11y.reduced) {
      applyReducedTransparency(root, preset);
    } else {
      var ep = intensityEndpoints(preset);
      var c = ep.clear;
      var d = ep.tinted;
      var fill = ep.fill;
      var menu = ep.menu;
      var lip = ep.lip;

      var A = function (key) {
        return lerp(c[key], d[key], t);
      };

      // Content-aware tint owns fill RGB; re-scale its alphas with intensity.
      // Neutral (no tint) path sets fills directly from intensity endpoints.
      if (!opts.fromTint && root.classList.contains("glass-tint-active") && lastTintRgb) {
        applyTintFills(lastTintRgb, t);
      } else if (!opts.fromTint && !root.classList.contains("glass-tint-active")) {
        root.style.setProperty("--glass-bg", rgba(fill.r, fill.g, fill.b, A("bgA")));
        root.style.setProperty("--glass-bg-hover", rgba(fill.r, fill.g, fill.b, A("bgHoverA")));
        root.style.setProperty("--glass-bg-content", rgba(fill.r, fill.g, fill.b, A("contentA")));
        root.style.setProperty("--glass-bg-content-hover", rgba(fill.r, fill.g, fill.b, A("contentHoverA")));
        root.style.setProperty("--glass-border", rgba(fill.r, fill.g, fill.b, A("borderA")));
        root.style.setProperty("--glass-rim", rgba(fill.r, fill.g, fill.b, A("rimA")));
        root.style.setProperty("--glass-menu-bg", rgba(menu.r, menu.g, menu.b, A("menuA")));
      }

      root.style.setProperty("--glass-lip", rgba(lip.r, lip.g, lip.b, A("lipA")));
      root.style.setProperty("--glass-highlight", rgba(255, 255, 255, A("highlightA")));
      root.style.setProperty("--glass-specular", rgba(255, 255, 255, A("specularA")));
      root.style.setProperty("--glass-edge-sheen", rgba(255, 255, 255, A("edgeSheenA")));
      root.style.setProperty("--glass-inner-glow", rgba(255, 255, 255, A("innerGlowA")));
      // Dark top highlight is a 1px rim plus a short sheen. Percentage stops
      // on a tall sidebar become a white wash over the title.
      if (preset === "dark") {
        root.style.setProperty("--glass-specular-top", rgba(255, 255, 255, lerp(0.14, 0.22, t)));
        root.style.setProperty("--glass-specular-bottom", rgba(255, 255, 255, 0.16));
        root.style.setProperty("--glass-fill-sheen-end", "12px");
        root.style.setProperty("--glass-sheen-end", "8px");
        root.style.setProperty("--glass-edge-span", "10px");
        root.style.setProperty("--glass-bottom-sheen-end", "8px");
        root.style.setProperty("--glass-content-catch-end", "12px");
        root.style.setProperty("--glass-content-sheen-end", "8px");
        root.style.setProperty("--glass-content-bottom-end", "8px");
        root.style.setProperty("--glass-top-bloom-y", "1px");
        root.style.setProperty("--glass-top-bloom-blur", "0px");
        root.style.setProperty("--glass-inner-bloom-y", "1px");
        root.style.setProperty("--glass-inner-bloom-blur", "0px");
      }
      root.style.setProperty("--glass-refract-a", rgba(ep.refractA.r, ep.refractA.g, ep.refractA.b, A("refractA")));
      root.style.setProperty("--glass-refract-b", rgba(ep.refractB.r, ep.refractB.g, ep.refractB.b, A("refractB")));
      root.style.setProperty("--glass-refract-brightness", A("brightness").toFixed(4));
      root.style.setProperty("--glass-refract-contrast", A("contrast").toFixed(4));

      // Lock the unscaled base once, then scale from it. calc() matches the
      // head script so the blur does not jump when this file loads.
      readBaseBlurPx();
      root.style.setProperty(
        "--glass-blur",
        "calc(var(--glass-blur-base, 36px) * " + A("blurScale").toFixed(4) + ")"
      );

      if (a11y.contrast) applyIncreasedContrast(root, preset);
    }

    // Sync any intensity slider widgets
    document.querySelectorAll(".glass-intensity-slider").forEach(function (wrap) {
      var input = wrap.querySelector("input.glass-intensity-range");
      if (input && opts.syncInputs !== false) {
        var v = String(intensityState);
        if (input.value !== v) input.value = v;
      }
      if (input) updateIntensityAccessibility(input);
      var minL = wrap.querySelector(".glass-intensity-end--min");
      var maxL = wrap.querySelector(".glass-intensity-end--max");
      if (minL) minL.classList.toggle("is-active", intensityState < 0.35);
      if (maxL) maxL.classList.toggle("is-active", intensityState > 0.65);
    });

    persistStateSoon();

    try {
      root.dispatchEvent(
        new CustomEvent("shinyglass:intensity", { detail: { intensity: intensityState } })
      );
    } catch (e) { /* ignore */ }
  }

  function getIntensity() {
    return intensityState;
  }

  function updateIntensityAccessibility(input) {
    var value = Number(input.value);
    var min = Number(input.min || 0);
    var max = Number(input.max || 1);
    var wrap = input.closest(".glass-intensity-slider");
    // Native range semantics expose min/max/current value; don't leave stale ARIA.
    input.removeAttribute("aria-valuenow");
    input.setAttribute("aria-valuetext", Math.round(value * 100) + "% intensity");
    if (wrap) wrap.style.setProperty("--glass-intensity", String((value - min) / (max - min)));
  }

  function syncAccessibilityPreferences() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (tintTimer) { clearTimeout(tintTimer); tintTimer = null; }
      rootEl().classList.remove("glass-pointer-active");
      if (document.body) document.body.classList.remove("glass-nav-compact", "glass-nav-expanded", "glass-tabs-min");
      // glass-scroll-edge is contrast, not motion. Leave it for updateNavMorph.
      clearTint();
    } else {
      scheduleTintUpdate();
    }
    // Recompute effective surfaces, retaining the user's chosen intensity.
    setIntensity(intensityState, { syncInputs: true });
    if (window.__shinyglassIos27 && typeof window.__shinyglassIos27.schedule === "function") {
      window.__shinyglassIos27.schedule();
    }
  }

  // A selected tab uses tinted ink on a pale or dark pill. Retain the
  // hue while moving toward the nearest endpoint that clears 5.5:1.
  function accentInk(parsed, dark, target) {
    target = target || 5.5;
    var rgb;
    for (var step = 0; step <= 40; step++) {
      rgb = [parsed.r,parsed.g,parsed.b].map(function (x) {
        return blend(x,dark ? 255 : 0,step / 40);
      });
      var l = relativeLuminance(rgb[0],rgb[1],rgb[2]);
      if (dark ? (l+.05)/.079 >= target : 1.05/(l+.05) >= target) break;
    }
    return "rgb(" + rgb.join(",") + ")";
  }

  function setPrimary(color) {
    var parsed = parseCssColor(color);
    if (!parsed) return;
    var root = rootEl();
    root.dataset.glassPrimary = parsed.hex;
    var lightInk = accentInk(parsed,false);
    var darkInk = accentInk(parsed,true,6.25);
    root.style.setProperty("--sg-accent-light", lightInk);
    root.style.setProperty("--sg-accent-dark", darkInk);
    root.style.setProperty("--sg-link-light-rgb", lightInk.slice(4,-1));
    root.style.setProperty("--sg-link-dark-rgb", darkInk.slice(4,-1));
    // Keep a white label on medium blues and purples. On pale brand
    // colors use the original hue and dark ink rather than darkening a
    // yellow or mint action until it no longer resembles the brand.
    var lightLabel = parsed.b >= parsed.r && parsed.g <= 153;
    root.style.setProperty("--sg-action-fill",lightLabel ? accentInk(parsed,false,4.65) : parsed.hex);
    root.style.setProperty("--sg-action-label",lightLabel ? "#fff" : "var(--sg-on-accent)");
    var onPrimary = onColorForFill(parsed.r,parsed.g,parsed.b);
    root.style.setProperty("--sg-on-accent",onPrimary);
    // Own accent token (Bootstrap also maps --bs-primary; some builds
    // re-declare --bs-primary on :root later — --glass-accent stays ours.)
    // Set on both html and body so [data-bs-theme] packs can't shadow accent.
    var targets = [root];
    if (document.body) targets.push(document.body);
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      el.style.setProperty("--glass-accent", parsed.hex);
      el.style.setProperty("--bs-primary", parsed.hex);
      el.style.setProperty("--glass-primary", parsed.hex);
      el.style.setProperty("--glass-on-primary", onPrimary);
      el.style.setProperty(
        "--bs-primary-rgb",
        parsed.r + ", " + parsed.g + ", " + parsed.b
      );
      el.style.setProperty(
        "--bs-primary-bg-subtle",
        "rgba(" + parsed.r + ", " + parsed.g + ", " + parsed.b + ", 0.14)"
      );
      el.style.setProperty(
        "--bs-primary-border-subtle",
        "rgba(" + parsed.r + ", " + parsed.g + ", " + parsed.b + ", 0.42)"
      );
      el.style.setProperty("--bs-link-color", "var(--sg-tint-ink)");
      el.style.setProperty("--bs-link-color-rgb", "var(--sg-link-rgb)");
      el.style.setProperty("--bs-link-hover-color", "var(--sg-tint-ink)");
      el.style.setProperty("--bs-link-hover-color-rgb", "var(--sg-link-rgb)");
      el.style.setProperty(
        "--bs-focus-ring-color",
        "rgba(" + parsed.r + ", " + parsed.g + ", " + parsed.b + ", 0.25)"
      );
    }
    syncAccentWells(parsed.hex);
    persistStateSoon();
    try {
      root.dispatchEvent(
        new CustomEvent("shinyglass:primary", {
          detail: { primary: parsed.hex, rgb: parsed },
        })
      );
    } catch (e) {
      /* ignore */
    }
  }

  function blend(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function shiftHue(rgb) {
    return {
      r: blend(rgb.r, 175, 0.35),
      g: blend(rgb.g, 82, 0.35),
      b: blend(rgb.b, 222, 0.35),
    };
  }

  function shiftWarm(rgb) {
    return {
      r: blend(rgb.r, 255, 0.35),
      g: blend(rgb.g, 149, 0.35),
      b: blend(rgb.b, 10, 0.35),
    };
  }

  function samplePixels(ctx, w, h) {
    var data = ctx.getImageData(0, 0, w, h).data;
    var rs = 0;
    var gs = 0;
    var bs = 0;
    var weight = 0;

    for (var i = 0; i < data.length; i += 4) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];
      var a = data[i + 3];
      if (a < 100) continue;

      var max = Math.max(r, g, b);
      var min = Math.min(r, g, b);
      var sat = max - min;

      // Skip near-neutral backgrounds so plots read through
      if (sat < 18 && max > 190) continue;

      var wgt = sat / 255 + 0.15;
      rs += r * wgt;
      gs += g * wgt;
      bs += b * wgt;
      weight += wgt;
    }

    if (weight === 0) return null;
    return {
      r: Math.round(rs / weight),
      g: Math.round(gs / weight),
      b: Math.round(bs / weight),
    };
  }

  function sampleImage(img) {
    if (!img || !img.complete) return null;
    var nw = img.naturalWidth || img.width;
    var nh = img.naturalHeight || img.height;
    if (!nw || !nh) return null;

    var key = (img.currentSrc || img.src) + ":" + nw + ":" + nh;
    var cached = imageSamples.get(img);
    if (cached && cached.key === key) return cached.value;

    var canvas = document.createElement("canvas");
    var w = Math.min(nw, 72);
    var h = Math.min(nh, 72);
    canvas.width = w;
    canvas.height = h;

    try {
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      var value = samplePixels(ctx, w, h);
      imageSamples.set(img, { key: key, value: value });
      return value;
    } catch (e) {
      imageSamples.set(img, { key: key, value: null });
      return null;
    }
  }

  // Read a separate compiled value since runtime accent choices deliberately
  // override --bs-primary. A later stylesheet from setCurrentTheme() should
  // update the accent once, without resetting any other appearance preference.
  function bindBootstrapTheme() {
    var root = rootEl();
    var frame = 0;
    var previous = "";
    function read(first) {
      frame = 0;
      var raw = getComputedStyle(root).getPropertyValue("--sg-bslib-primary").trim();
      if (!raw || previous === raw) return;
      previous = raw;
      if (first && (root.dataset.glassPersistRestored === "true" ||
          root.dataset.glassDesign === "classic")) return;
      var parsed = parseCssColor(raw);
      if (parsed && parsed.hex !== root.dataset.glassPrimary) setPrimary(parsed.hex);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(function () { read(false); });
    }
    read(true);
    if (!previous || !document.head || !window.MutationObserver) return;
    document.addEventListener("load", function (e) {
      if (e.target.matches && e.target.matches('link[rel="stylesheet"]')) schedule();
    },true);
    new MutationObserver(function (entries) {
      if (entries.some(function (m) {
        if (m.target.matches && m.target.matches('style,link[rel="stylesheet"]')) return true;
        var style = function (node) {
          return node.nodeType === 1 && node.matches('style,link[rel="stylesheet"]');
        };
        return Array.prototype.some.call(m.addedNodes,style) ||
          Array.prototype.some.call(m.removedNodes,style);
      })) schedule();
    }).observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:["media","disabled"]});
  }

  function sampleCanvas(canvas) {
    if (!canvas || !canvas.width || !canvas.height) return null;
    try {
      var w = Math.min(canvas.width, 72);
      var h = Math.min(canvas.height, 72);
      var scratch = document.createElement("canvas");
      scratch.width = w;
      scratch.height = h;
      scratch.getContext("2d").drawImage(canvas, 0, 0, w, h);
      return samplePixels(scratch.getContext("2d"), w, h);
    } catch (e) {
      return null;
    }
  }

  function collectSamples() {
    var samples = [];
    function visible(el) {
      if (samples.length >= 8 || el.closest("[data-sg-image],[data-sg-material='plain']")) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 &&
        r.top < innerHeight && r.left < innerWidth;
    }

    document
      .querySelectorAll(".shiny-plot-output img, .shiny-image-output img, .glass-content-hero img")
      .forEach(function (img) {
        if (!visible(img)) return;
        var s = sampleImage(img);
        if (s) samples.push(s);
      });

    document.querySelectorAll("canvas").forEach(function (canvas) {
      if (!visible(canvas)) return;
      var s = sampleCanvas(canvas);
      if (s) samples.push(s);
    });

    return samples;
  }

  function averageSamples(samples) {
    if (!samples.length) return null;
    var rs = 0;
    var gs = 0;
    var bs = 0;
    samples.forEach(function (s) {
      rs += s.r;
      gs += s.g;
      bs += s.b;
    });
    var n = samples.length;
    return { r: Math.round(rs / n), g: Math.round(gs / n), b: Math.round(bs / n) };
  }

  function clearTint() {
    var root = rootEl();
    if (!lastTintRgb && !root.classList.contains("glass-tint-active")) return;
    lastTintRgb = null;
    root.classList.remove("glass-tint-active");
    root.style.removeProperty("--glass-tint-strength");
    [
      "--glass-bg",
      "--glass-bg-hover",
      "--glass-bg-content",
      "--glass-bg-content-hover",
      "--glass-border",
      "--glass-rim",
      "--glass-orb-tint-1",
      "--glass-orb-tint-2",
      "--glass-orb-tint-3",
    ].forEach(function (prop) {
      root.style.removeProperty(prop);
    });
    setIntensity(intensityState, { syncInputs: true });
  }

  // Apply content-sampled tint RGB with intensity-scaled alphas (Ultra Clear → Tinted).
  // Without this, intensity only tweaked blur while tint freezes fill opacity.
  function applyTintFills(rgb, t) {
    if (!rgb) return;
    t = clamp01(t != null ? t : intensityState);
    var a11y = readA11yMedia();
    if (a11y.forced || a11y.reduced || a11y.contrast) return;

    var root = rootEl();
    var preset = root.dataset.glassPreset || "light";
    var ep = intensityEndpoints(preset);
    var c = ep.clear;
    var d = ep.tinted;
    function A(key) {
      return lerp(c[key], d[key], t);
    }

    // Strength softens toward Ultra Clear so tint hue still reads but fill thins
    var baseStrength = preset === "dark" ? 0.48 : 0.55;
    var strength = baseStrength * lerp(0.45, 1, t);
    root.style.setProperty("--glass-tint-r", String(rgb.r));
    root.style.setProperty("--glass-tint-g", String(rgb.g));
    root.style.setProperty("--glass-tint-b", String(rgb.b));
    root.style.setProperty("--glass-tint-strength", String(strength.toFixed(4)));

    if (preset === "dark") {
      root.style.setProperty("--glass-bg", rgba(rgb.r, rgb.g, rgb.b, A("bgA")));
      root.style.setProperty("--glass-bg-hover", rgba(rgb.r, rgb.g, rgb.b, A("bgHoverA")));
      root.style.setProperty("--glass-bg-content", rgba(rgb.r, rgb.g, rgb.b, A("contentA")));
      root.style.setProperty(
        "--glass-bg-content-hover",
        rgba(rgb.r, rgb.g, rgb.b, A("contentHoverA"))
      );
      root.style.setProperty(
        "--glass-border",
        rgba(blend(rgb.r, 255, 0.42), blend(rgb.g, 255, 0.42), blend(rgb.b, 255, 0.42), A("borderA"))
      );
      root.style.setProperty(
        "--glass-rim",
        rgba(blend(rgb.r, 255, 0.55), blend(rgb.g, 255, 0.55), blend(rgb.b, 255, 0.55), A("rimA"))
      );
    } else {
      // Light: keep a white mix so text stays readable, but scale alpha with intensity
      var mixBg = lerp(0.12, 0.28, t);
      var mixHover = lerp(0.18, 0.36, t);
      var mixBorder = lerp(0.30, 0.50, t);
      root.style.setProperty(
        "--glass-bg",
        rgba(blend(255, rgb.r, mixBg), blend(255, rgb.g, mixBg), blend(255, rgb.b, mixBg), A("bgA"))
      );
      root.style.setProperty(
        "--glass-bg-hover",
        rgba(
          blend(255, rgb.r, mixHover),
          blend(255, rgb.g, mixHover),
          blend(255, rgb.b, mixHover),
          A("bgHoverA")
        )
      );
      root.style.setProperty(
        "--glass-bg-content",
        rgba(blend(255, rgb.r, mixBg), blend(255, rgb.g, mixBg), blend(255, rgb.b, mixBg), A("contentA"))
      );
      root.style.setProperty(
        "--glass-bg-content-hover",
        rgba(
          blend(255, rgb.r, mixHover),
          blend(255, rgb.g, mixHover),
          blend(255, rgb.b, mixHover),
          A("contentHoverA")
        )
      );
      root.style.setProperty(
        "--glass-border",
        rgba(
          blend(255, rgb.r, mixBorder),
          blend(255, rgb.g, mixBorder),
          blend(255, rgb.b, mixBorder),
          A("borderA")
        )
      );
      root.style.setProperty(
        "--glass-rim",
        rgba(
          blend(255, rgb.r, mixBorder),
          blend(255, rgb.g, mixBorder),
          blend(255, rgb.b, mixBorder),
          A("rimA")
        )
      );
    }

    var secondary = shiftHue(rgb);
    var tertiary = shiftWarm(rgb);
    var orb1 = (preset === "dark" ? 0.34 : 0.30) * lerp(0.4, 1, t);
    var orb2 = (preset === "dark" ? 0.28 : 0.24) * lerp(0.4, 1, t);
    var orb3 = (preset === "dark" ? 0.22 : 0.18) * lerp(0.4, 1, t);

    root.style.setProperty(
      "--glass-orb-tint-1",
      rgba(rgb.r, rgb.g, rgb.b, orb1)
    );
    root.style.setProperty(
      "--glass-orb-tint-2",
      rgba(secondary.r, secondary.g, secondary.b, orb2)
    );
    root.style.setProperty(
      "--glass-orb-tint-3",
      rgba(tertiary.r, tertiary.g, tertiary.b, orb3)
    );
  }

  function applyTint(rgb) {
    if (!rgb) {
      clearTint();
      return;
    }

    if (lastTintRgb && lastTintRgb.r === rgb.r &&
        lastTintRgb.g === rgb.g && lastTintRgb.b === rgb.b) return;
    lastTintRgb = { r: rgb.r, g: rgb.g, b: rgb.b };
    var root = rootEl();
    root.classList.add("glass-tint-active");
    applyTintFills(lastTintRgb, intensityState);
    // Scale edge/blur/highlights with intensity (fills already set above)
    setIntensity(intensityState, { fromTint: true, syncInputs: true });
  }

  function updateContentTint() {
    if (!tintEnabled() || document.hidden) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var a11y = readA11yMedia();
    if (a11y.forced || a11y.reduced || a11y.contrast) return;
    var rgb = averageSamples(collectSamples());
    applyTint(rgb);
  }

  function scheduleTintUpdate() {
    if (!tintEnabled() || document.hidden) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (tintTimer) clearTimeout(tintTimer);
    tintTimer = setTimeout(function () {
      tintTimer = null;
      updateContentTint();
    }, TINT_THROTTLE_MS);
  }

  function setMaterial(m) {
    m = m === "clear" ? "clear" : "regular";
    rootEl().dataset.glassMaterial = m;
    if (m === "clear") {
      try {
        console.warn(
          'shinyglass: material "clear" is deprecated and will be removed in a future release. ' +
            "Use setIntensity() from 0 (Ultra Clear) to 1 (Tinted). " +
            "Mapping clear glass to intensity " + CLEAR_MATERIAL_INTENSITY + "."
        );
      } catch (e) { /* ignore */ }
      setIntensity(CLEAR_MATERIAL_INTENSITY, { syncInputs: true });
    }
    persistStateSoon();
  }

  function setAmbientMotion(on) {
    rootEl().dataset.glassAmbientMotion = on ? "true" : "false";
  }

  var GLASS_SCENES = {
  "default": "Default",
  "tahoe": "Lake Tahoe mist",
  "dusk": "Warm dusk",
  "mesh": "Soft RGB mesh",
  "aurora": "Aurora veil",
  "harbor": "Harbor morning",
  "grove": "Orchard grove",
  "daylight": "Local daylight",
  "seasonal": "Seasons in the north",
  "southern": "Seasons in the south",
  "procedural": "Generated mesh"
};
  var phaseTimer = 0;

  function hasScene(name) {
    return typeof name === "string" &&
      Object.prototype.hasOwnProperty.call(GLASS_SCENES, name);
  }

  // Schedule only the next local boundary. Never ask for geolocation,
  // send local time to the server or keep a background tab polling.
  function refreshScene() {
    var root = rootEl(), scene = root.dataset.glassScene;
    if (phaseTimer) clearTimeout(phaseTimer);
    phaseTimer = 0;
    if (scene !== "daylight" && scene !== "seasonal" && scene !== "southern") {
      delete root.dataset.sgPhase;
      return;
    }
    if (document.hidden) return;
    var now = new Date(), next = new Date(now.getTime());
    var phase;
    if (scene === "daylight") {
      var h = now.getHours();
      phase = h < 6 || h >= 20 ? "night" : h < 9 ? "dawn" : h < 17 ? "day" : "sunset";
      next.setHours(h < 6 ? 6 : h < 9 ? 9 : h < 17 ? 17 : h < 20 ? 20 : 30, 0, 0, 0);
    } else {
      var quarter = Math.floor((now.getMonth() + 1) / 3);
      phase = ["winter", "spring", "summer", "autumn"][(quarter + (scene === "southern" ? 2 : 0)) % 4];
      // Check once each local midnight, also covering time-zone changes.
      next.setHours(24, 0, 0, 0);
    }
    root.dataset.sgPhase = phase;
    phaseTimer = setTimeout(refreshScene, Math.max(1000, next.getTime() - now.getTime()));
  }
  document.addEventListener("visibilitychange", refreshScene);
  window.addEventListener("pageshow", refreshScene);
  window.addEventListener("pagehide", function () {
    clearTimeout(phaseTimer);
    phaseTimer = 0;
  });

  function setScene(name) {
    rootEl().dataset.glassScene = hasScene(name) ? name : "default";
    refreshScene();
    persistStateSoon();
  }

  function setPlotSurface(surface) {
    surface = surface === "opaque" ? "opaque" : "clear";
    rootEl().dataset.glassPlotSurface = surface;
    persistStateSoon();
  }

  function flattenFromQuery() {
    try {
      var q = new URLSearchParams((window.location && location.search) || "");
      var v = q.get("glass_flatten");
      return v === "1" || v === "true" || v === "on";
    } catch (e) {
      return false;
    }
  }

  function setFlatten(on) {
    rootEl().dataset.glassFlatten = on ? "true" : "false";
  }

  function setTokens(obj) {
    if (!obj || typeof obj !== "object") return;
    var root = rootEl();
    Object.keys(obj).forEach(function (k) {
      var name = k;
      if (name.indexOf("--") !== 0) {
        name = name.indexOf("glass-") === 0 ? "--" + name : "--glass-" + name.replace(/^glass_/, "").replace(/_/g, "-");
      }
      var val = obj[k];
      if (val == null || val === "") {
        root.style.removeProperty(name);
      } else {
        root.style.setProperty(name, String(val));
      }
    });
  }

  function syncAccentWells(hex) {
    hex = String(hex || "").toLowerCase();
    document.querySelectorAll(".glass-accent-well").forEach(function (el) {
      var v = String(el.getAttribute("data-glass-primary") || "").toLowerCase();
      var on = v === hex;
      el.classList.toggle("is-selected", on);
      el.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  // Public API for advanced users / tests
  window.shinyglass = window.shinyglass || {};
  window.shinyglass.setPreset = function (mode) {
    applyPreset(mode);
  };
  window.shinyglass.getPreset = function () {
    return rootEl().dataset.glassPreset || "light";
  };
  window.shinyglass.getMode = function () {
    return rootEl().dataset.glassMode || "light";
  };
  window.shinyglass.setTint = function (on) {
    setTintEnabled(!!on);
  };
  window.shinyglass.setPrimary = function (color) {
    setPrimary(color);
  };
  window.shinyglass.getPrimary = function () {
    return rootEl().dataset.glassPrimary || rootEl().style.getPropertyValue("--bs-primary") || "";
  };
  window.shinyglass.setIntensity = function (t) {
    setIntensity(t, { syncInputs: true });
  };
  window.shinyglass.getIntensity = function () {
    return getIntensity();
  };
  window.shinyglass.setMaterial = function (m) {
    setMaterial(m);
  };
  window.shinyglass.getMaterial = function () {
    return rootEl().dataset.glassMaterial || "regular";
  };
  window.shinyglass.setAmbientMotion = function (on) {
    setAmbientMotion(!!on);
  };
  window.shinyglass.getScenes = function () { return Object.assign({}, GLASS_SCENES); };
  window.shinyglass.setScene = function (name) {
    setScene(name);
  };
  window.shinyglass.getScene = function () {
    return rootEl().dataset.glassScene || "default";
  };
  window.shinyglass.setPlotSurface = function (surface) {
    setPlotSurface(surface);
  };
  window.shinyglass.getPlotSurface = function () {
    return rootEl().dataset.glassPlotSurface || "clear";
  };
  window.shinyglass.setFlatten = function (on) {
    setFlatten(!!on);
  };
  window.shinyglass.getFlatten = function () {
    return rootEl().dataset.glassFlatten === "true";
  };
  window.shinyglass.enterFlatten = function () {
    setFlatten(true);
  };
  window.shinyglass.exitFlatten = function () {
    setFlatten(false);
  };
  window.shinyglass.setTokens = function (obj) {
    setTokens(obj);
  };

  // Class rules in the document stylesheet do not cross a shadow boundary.
  // Custom properties on :root do inherit. Opt in by passing the shadow root
  // (open or closed — the component that created it can) so a glass surface
  // inside can paint from the same tokens.
  var SHADOW_SURFACE_CSS = [
    ":host{color:var(--glass-body-color);}",
    ".glass-surface,.card{",
    "color:var(--glass-body-color);",
    "background:",
    "linear-gradient(165deg,color-mix(in srgb,var(--glass-highlight) 18%,transparent) 0%,transparent 34%),",
    "var(--glass-bg-content,var(--glass-bg));",
    "border:0.5px solid var(--glass-border);",
    "border-radius:var(--glass-radius,1.5rem);",
    "backdrop-filter:blur(calc(var(--glass-blur,36px)*0.78)) saturate(var(--glass-saturate,200%));",
    "-webkit-backdrop-filter:blur(calc(var(--glass-blur,36px)*0.78)) saturate(var(--glass-saturate,200%));",
    "box-shadow:0 6px 22px var(--glass-shadow);",
    "padding:1rem 1.15rem;",
    "box-sizing:border-box;",
    "}"
  ].join("");

  window.shinyglass.adoptShadow = function (root) {
    if (!root || typeof root.appendChild !== "function") return root;
    try {
      if (root.querySelector && root.querySelector("style[data-shinyglass-shadow]")) {
        return root;
      }
    } catch (e) {
      return root;
    }
    var style = document.createElement("style");
    style.setAttribute("data-shinyglass-shadow", "");
    style.textContent = SHADOW_SURFACE_CSS;
    root.appendChild(style);
    return root;
  };

  // raise native <select> above later card content
  $(document).on("focus mousedown", ".card .form-select, form.well .form-select", function () {
    var container = $(this).closest(".shiny-input-container");
    container.addClass("glass-select-open");
    container.siblings(".shiny-input-container").removeClass("glass-select-open");
  });

  $(document).on("blur change", ".card .form-select, form.well .form-select", function () {
    var container = $(this).closest(".shiny-input-container");
    setTimeout(function () {
      if (!container.find(".form-select").is(":focus")) {
        container.removeClass("glass-select-open");
      }
    }, 150);
  });

  // compact navbar on scroll down; expand on scroll up
  // Note: htmlDependency scripts often load in <head> before <body> exists -
  // never touch document.body until DOM is ready.
  //
  // Compacting a static navbar changes its height. Scroll anchoring then
  // moves window.scrollY by that amount, which would read as a scroll in
  // the other direction and flip the bar back (a loop near the threshold).
  // Scroll that arrives while the bar settles after a toggle is treated as
  // layout, not user intent, and a direction must travel TRAVEL px before
  // it counts. One re-check runs when the settle window ends.
  (function () {
    var threshold = 56;
    // Compact only past threshold + HYSTERESIS, so the height lost by
    // compacting cannot carry scrollY back under the threshold.
    var HYSTERESIS = 16;
    var TRAVEL = 24;
    var SETTLE_MS = 450;
    var lastScrollY = window.scrollY || 0;
    var travel = 0;
    var settleUntil = 0;
    var settleTimer = 0;
    var ticking = false;

    function toggle(body, cls, on) {
      if (body.classList.contains(cls) === on) return false;
      body.classList.toggle(cls, on);
      return true;
    }

    function updateNavMorph() {
      ticking = false;
      var body = document.body;
      if (!body) return;

      var y = Math.max(0, window.scrollY);
      // iOS 27 scroll-edge: uniform toolbar while content sits under floating
      // chrome. Contrast-only: keep under reduced-motion and when nav_morph
      // is off. Compact-on-scroll-down remains a separate motion treatment.
      toggle(body, "glass-scroll-edge", scrollEdgeEnabled() && y > threshold);

      var reducedMotion = false;
      try {
        reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      } catch (e) { /* ignore */ }
      if (rootEl().dataset.glassMotion === "false") reducedMotion = true;

      var holdUntil = 0;
      try {
        if (window.shinyglass && typeof window.shinyglass._tabsHoldUntil === "function") {
          holdUntil = window.shinyglass._tabsHoldUntil() || 0;
        }
      } catch (eHold) { holdUntil = 0; }

      var now = Date.now();
      if (now < settleUntil) {
        // The bar is still settling after a compact toggle. Keep the
        // pre-toggle baseline; the re-check measures travel against it, so
        // the few px of layout shift stay under TRAVEL and real scrolling
        // in this window is not lost.
        return;
      }
      var dy = y - lastScrollY;
      lastScrollY = y;
      if (dy !== 0) {
        travel = (travel === 0 || (dy > 0) === (travel > 0)) ? travel + dy : dy;
      }
      var down = travel >= TRAVEL && y > threshold + HYSTERESIS;
      var up = travel <= -TRAVEL;
      if (down || up) travel = 0;
      // Scrolling down inside the hysteresis band keeps its travel, so a
      // later step past the band still compacts.

      var changed = false; // glass-nav-compact only; it changes layout
      if (!minimizeTabsEnabled() || reducedMotion || y <= threshold || now < holdUntil) {
        toggle(body, "glass-tabs-min", false);
      } else if (down) {
        toggle(body, "glass-tabs-min", true);
      } else if (up) {
        toggle(body, "glass-tabs-min", false);
      }

      if (!navMorphEnabled() || reducedMotion) {
        toggle(body, "glass-nav-compact", false);
        toggle(body, "glass-nav-expanded", false);
      } else if (y <= threshold) {
        changed = toggle(body, "glass-nav-compact", false);
        toggle(body, "glass-nav-expanded", true);
      } else if (down) {
        changed = toggle(body, "glass-nav-compact", true);
        toggle(body, "glass-nav-expanded", false);
      } else if (up) {
        changed = toggle(body, "glass-nav-compact", false);
        toggle(body, "glass-nav-expanded", true);
      }

      if (changed) {
        settleUntil = now + SETTLE_MS;
        travel = 0;
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(function () {
          settleTimer = 0;
          updateNavMorph();
        }, SETTLE_MS + 20);
      }
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(updateNavMorph);
          ticking = true;
        }
      },
      { passive: true }
    );

    if (document.body) {
      updateNavMorph();
    } else if (document.addEventListener) {
      document.addEventListener("DOMContentLoaded", updateNavMorph);
    }
  })();

  // Apply several properties, then re-snapshot. Setting `background` then
  // `background-color` changes how the shorthand serializes, so a per-property
  // cache recorded mid-write looks stale and rewrites every frame.
  function setWidgetStyles(el, styles) {
    var known = widgetStyles.get(el) || {};
    var names = Object.keys(styles);
    var i, name, value, current;
    for (i = 0; i < names.length; i++) {
      name = names[i];
      value = styles[name];
      current = el.style.getPropertyValue(name);
      if (el.style.getPropertyPriority(name) === "important" &&
          (current === value || current === known[name])) {
        continue;
      }
      el.style.setProperty(name, value, "important");
    }
    known = {};
    for (i = 0; i < names.length; i++) {
      known[names[i]] = el.style.getPropertyValue(names[i]);
    }
    widgetStyles.set(el, known);
  }

  // The rolling SVG contains repeated columns of all ten digits. Expose
  // one formatted value instead, including after updateStatiCard().
  function syncWidgetValue(el) {
    if (!el.matches(".stati-value.stati-card-animated[data-value]")) return;
    var previous = widgetValues.get(el);
    var value = el.dataset.value;
    if (!value || el.hasAttribute("aria-labelledby")) return;
    if (el.hasAttribute("aria-label") && el.getAttribute("aria-label") !== previous) return;
    if (el.hasAttribute("role") && el.getAttribute("role") !== "img") return;
    if (!el.hasAttribute("role")) el.setAttribute("role", "img");
    if (value !== previous) {
      el.setAttribute("aria-label", value);
      if (el.title === previous || (previous === undefined && el.title === "0")) el.title = value;
      widgetValues.set(el, value);
    }
  }

  function scheduleWidgetOverrides() {
    if (widgetFrame !== null) return;
    widgetFrame = window.requestAnimationFrame(function () {
      widgetFrame = null;
      applyWidgetGlassOverrides();
    });
  }

  // Idempotent writes: the observer also sees our own style mutations.
  function applyWidgetGlassOverrides() {
    document.querySelectorAll(".stati").forEach(function (el) {
      setWidgetStyles(el, {
        background: "var(--sg-widget-bg,var(--glass-bg))",
        "background-color": "var(--sg-widget-bg,var(--glass-bg))",
        color: "inherit",
        "box-shadow": "var(--sg-widget-shadow,0 8px 32px var(--glass-shadow), inset 0 1px 0 var(--glass-highlight))"
      });
      el.querySelectorAll(".stati-value, .stati-subtitle, i, svg").forEach(function (child) {
        syncWidgetValue(child);
        setWidgetStyles(child, { color: "inherit" });
        if (child.style.getPropertyValue("fill")) child.style.removeProperty("fill");
      });
    });
    document.querySelectorAll(".Reactable").forEach(function (el) {
      setWidgetStyles(el, {
        "background-color": "var(--sg-widget-bg,var(--glass-bg))",
        color: "inherit"
      });
    });
    if (domObserver) domObserver.takeRecords();
  }

  $(document).on("shiny:connected", scheduleWidgetOverrides);

  // iOS 27 specular highlights are static top and bottom bands.
  // Pointer and gyro shimmer are not applied.

  // selectize open/close class for z-index
  $(document).on("focus mousedown", ".selectize-control .selectize-input", function () {
    $(this).closest(".shiny-input-container").addClass("glass-select-open");
  });

  $(document).on("blur", ".selectize-control .selectize-input", function () {
    var container = $(this).closest(".shiny-input-container");
    setTimeout(function () {
      if (!container.find(".selectize-input").is(":focus")) {
        container.removeClass("glass-select-open");
      }
    }, 200);
  });

  $(document).on("change", ".selectize-control", function () {
    $(this).closest(".shiny-input-container").removeClass("glass-select-open");
  });

  // bootstrap-datepicker is appended next to the input. Cards / navbars use
  // backdrop-filter (a containing block) so the popup is clipped unless we
  // hoist it to <body> and re-place it.
  function hoistDatepicker(input) {
    var $el = $(input);
    var dp = $el.data("datepicker") || $el.data("bsDatepicker");
    if (!dp || !dp.picker) return;
    if (dp.o) dp.o.container = "body";
    dp.picker.appendTo(document.body);
    if (typeof dp.place === "function") dp.place();
  }

  $(document).on(
    "show",
    "input.hasDatepicker, .shiny-date-input input, .shiny-date-range-input input",
    function () {
      hoistDatepicker(this);
    }
  );

  // Generated from the same field table as the installed JSON schema.
  var liveFields = {
  "preset": [
    "light",
    "dark",
    "auto"
  ],
  "primary": "color",
  "intensity": "intensity",
  "material": [
    "regular",
    "clear"
  ],
  "plot_surface": [
    "clear",
    "opaque"
  ],
  "scene": [
    "default",
    "tahoe",
    "dusk",
    "mesh",
    "aurora",
    "harbor",
    "grove",
    "daylight",
    "seasonal",
    "southern",
    "procedural"
  ],
  "style": [
    "default",
    "clear",
    "tinted"
  ],
  "icon_style": [
    "clear",
    "color",
    "all"
  ],
  "design": [
    "adaptive",
    "classic",
    "minimal"
  ],
  "density": [
    "auto",
    "compact",
    "comfortable"
  ],
  "performance": [
    "auto",
    "full",
    "light"
  ],
  "contrast": [
    "system",
    "more"
  ],
  "transparency": [
    "system",
    "reduce"
  ],
  "text_size": [
    "system",
    "large",
    "larger"
  ],
  "tokens": "tokens",
  "tint": "boolean",
  "ambient_motion": "boolean",
  "flatten": "boolean",
  "refraction": "boolean",
  "morph": "boolean",
  "press": "boolean",
  "scroll_edge": "boolean",
  "minimize_tabs": "boolean",
  "floating_sidebar": "boolean",
  "pointer_specular": "boolean",
  "nav_pill": "boolean",
  "motion": "boolean",
  "specular": "boolean",
  "nav_morph": "boolean"
};
  var preferences = ["design","density","performance","contrast","transparency","text_size","motion"];
  var flags = ["refraction","morph","press","scroll_edge","minimize_tabs","floating_sidebar",
    "pointer_specular","nav_pill","specular","nav_morph"];
  function optionKey(key) {
    return ("glass_" + key).replace(/_([a-z])/g,function (_,c) { return c.toUpperCase(); });
  }
  function validOption(key, value) {
    var type = liveFields[key];
    if (Array.isArray(type)) return type.indexOf(value) >= 0;
    switch (type) {
      case "boolean": return typeof value === "boolean";
      case "intensity": return typeof value === "number" && value >= 0 && value <= 1;
      case "color": return typeof value === "string" && parseCssColor(value) !== null;
      case "tokens": return value != null && typeof value === "object" && !Array.isArray(value);
      default: return false;
    }
  }
  function liveState() {
    var data = rootEl().dataset;
    var api = window.shinyglass;
    var state = {
      preset: api.getMode(), resolved_preset: api.getPreset(), primary: api.getPrimary(),
      intensity: getIntensity(), plot_surface: api.getPlotSurface(), material: api.getMaterial(),
      scene: api.getScene(), icon_style: data.glassIconStyle, style: data.glassStyle,
      light_rendering: data.sgLight === "true",
      contrast: data.sgContrast || "system", transparency: data.sgTransparency || "system",
      text_size: data.sgText || "system"
    };
    Object.keys(liveFields).forEach(function (key) {
      if (liveFields[key] === "boolean") state[key] = data[optionKey(key)] === "true";
      else if (key !== "tokens" && state[key] == null) state[key] = data[optionKey(key)];
    });
    return Object.freeze(state);
  }

  function handleShinyglassMessage(input) {
    if (typeof input === "string") input = {preset:input};
    if (!input || typeof input !== "object" || Array.isArray(input)) return;
    var msg = {};
    Object.keys(liveFields).forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(input,key) && validOption(key,input[key])) msg[key] = input[key];
    });
    if (!Object.keys(msg).length) return;
    var api = window.shinyglass;
    var prefs = {};
    preferences.forEach(function (key) {
      if (msg[key] != null) prefs[key === "text_size" ? "size" : key] = msg[key];
    });
    if (api.configure && Object.keys(prefs).length) api.configure(prefs);
    if (msg.preset != null) applyPreset(msg.preset);
    if (msg.tint != null) setTintEnabled(msg.tint);
    if (msg.primary != null) setPrimary(msg.primary);
    if (msg.material != null) setMaterial(msg.material);
    // An explicit intensity wins over a legacy material or style preset.
    if (msg.intensity != null) setIntensity(msg.intensity, { syncInputs: true });
    if (msg.ambient_motion != null) setAmbientMotion(msg.ambient_motion);
    if (msg.scene != null) setScene(msg.scene);
    if (msg.plot_surface != null) setPlotSurface(msg.plot_surface);
    if (msg.flatten != null) setFlatten(msg.flatten);
    if (msg.tokens != null) setTokens(msg.tokens);
    flags.forEach(function (name) {
      if (msg[name] != null) rootEl().dataset[optionKey(name)] = String(msg[name]);
    });
    if (msg.style != null) rootEl().dataset.glassStyle = msg.style;
    if (msg.icon_style != null) rootEl().dataset.glassIconStyle = msg.icon_style;
    if (msg.motion === false && api.setMotion) api.setMotion(false);
    if (api._scheduleIos27 && (msg.flatten != null || flags.some(function (key) {
      return msg[key] != null;
    }))) api._scheduleIos27();
    var state = liveState();
    rootEl().dispatchEvent(new CustomEvent("shinyglass:change",{detail:state}));
    return state;
  }
  window.shinyglass.getState = liveState;
  window.shinyglass.update = handleShinyglassMessage;
  window.shinyglass.protocolVersion = 1;

  // A Shiny message is observable through shiny:message and then through
  // the official named handlers. Use object identity, not a timer or a hash.
  // Two identical updates from the server are still distinct messages.
  var routedUpdates = new WeakSet();
  function receiveUpdate(payload) {
    if (payload && typeof payload === "object") {
      if (routedUpdates.has(payload)) return;
      routedUpdates.add(payload);
    }
    handleShinyglassMessage(payload);
  }

  // A host can consume a custom message before its named handler. Observe
  // only our keys, leave host callbacks untouched and honor cancellation.
  $(document).on("shiny:message.shinyglass", function (event) {
    var envelope = event && event.message;
    var custom = envelope && (envelope.custom || envelope);
    if (!custom || (custom.shinyglass == null && custom.glassPreset == null)) return;
    Promise.resolve().then(function () {
      if (event.isDefaultPrevented()) return;
      if (custom.shinyglass != null) receiveUpdate(custom.shinyglass);
      else if (custom.glassPreset != null) applyPreset(custom.glassPreset);
    });
  });

  // Tint and widget updates.
  $(document).on("shiny:value.shinyglass shiny:visualchange.shinyglass", function (event) {
    var target = event.target;
    if (target && target.matches &&
        (target.matches(".shiny-plot-output, .shiny-image-output, canvas") ||
         target.querySelector("canvas"))) scheduleTintUpdate();
  });
  // Plot src changes can precede image decoding; sample again once loaded.
  document.addEventListener("load", function (event) {
    var target = event.target;
    if (target && target.matches && target.matches(
      ".shiny-plot-output img, .shiny-image-output img, .glass-content-hero img"
    )) {
      imageSamples.delete(target);
      scheduleTintUpdate();
    }
  }, true);

  function closeHostModal(id) {
    var el = document.getElementById(id || "");
    if (!el) return;
    if (window.bootstrap && bootstrap.Modal) {
      var inst = bootstrap.Modal.getInstance(el) || new bootstrap.Modal(el);
      inst.hide();
    } else if (typeof $.fn.modal === "function") {
      $(el).modal("hide");
    }
  }

  // R and Python use the same public Shiny API. Binding again on connection
  // supports pages loaded before Shiny as well as a replaced session.
  function registerUpdates() {
    if (typeof Shiny === "undefined" || !Shiny || !Shiny.addCustomMessageHandler) return;
    Shiny.addCustomMessageHandler("shinyglass", receiveUpdate);
    Shiny.addCustomMessageHandler("glassPreset", function (preset) {
      applyPreset(preset || "light");
    });
    Shiny.addCustomMessageHandler("shinyglass-close-modal", closeHostModal);
  }
  $(document).on("shiny:connected.shinyglass", function () {
    registerUpdates();
    scheduleTintUpdate();
  });
  registerUpdates();


  function bindIntensitySliders() {
    var initial = null;
    document.querySelectorAll(".glass-intensity-slider[data-glass-initial-intensity]").forEach(function (wrap) {
      if (!wrap.__glassIntensityBound && initial === null) initial = Number(wrap.dataset.glassInitialIntensity);
    });
    document.querySelectorAll(".glass-intensity-slider").forEach(function (wrap) {
      if (wrap.__glassIntensityBound) return;
      var input = wrap.querySelector("input.glass-intensity-range");
      if (!input) return;
      wrap.__glassIntensityBound = true;

      function applyFromInput(ev) {
        var t = clamp01(input.value);
        wrap.classList.toggle("is-dragging", !!(ev && ev.type === "input"));
        setIntensity(t, { syncInputs: true });
      }

      input.addEventListener("input", applyFromInput);
      input.addEventListener("change", function (ev) {
        applyFromInput(ev);
        wrap.classList.remove("is-dragging");
      });
      input.value = String(getIntensity());
      updateIntensityAccessibility(input);
    });
    if (initial !== null && rootEl().dataset.glassPersistRestored !== "true") {
      setIntensity(initial, { syncInputs: true });
    }
  }

  if (typeof Shiny !== "undefined" && Shiny.InputBinding) {
    var intensityBinding = new Shiny.InputBinding();
    $.extend(intensityBinding, {
      find: function (scope) {
        return $(scope).find(".glass-intensity-slider input.glass-intensity-range");
      },
      initialize: function () { bindIntensitySliders(); },
      getId: function (el) {
        return el.id;
      },
      getValue: function (el) {
        return clamp01(el.value);
      },
      setValue: function (el, value) {
        el.value = clamp01(value);
        setIntensity(el.value, { syncInputs: true });
      },
      subscribe: function (el, callback) {
        $(el).on("input.glassIntensity change.glassIntensity", function () {
          callback(true);
        });
      },
      unsubscribe: function (el) {
        $(el).off(".glassIntensity");
      },
      receiveMessage: function (el, data) {
        if (data && data.value != null) {
          this.setValue(el, data.value);
          $(el).trigger("change");
        }
      },
      getRatePolicy: function () {
        return { policy: "debounce", delay: 100 };
      },
    });
    Shiny.inputBindings.register(intensityBinding, "shinyglass.intensity");
  }

  $(document).on("shiny:connected.shinyglassIntensity", function () {
    bindIntensitySliders();
  });

  $(document).on("click.glassAccentWell", ".glass-accent-well", function (ev) {
    var hex = this.getAttribute("data-glass-primary");
    if (!hex) return;
    ev.preventDefault();
    setPrimary(hex);
    if (window.Shiny && typeof Shiny.setInputValue === "function") {
      var id = this.getAttribute("data-glass-accent-input") ||
        (this.closest(".glass-accent-input") &&
          this.closest(".glass-accent-input").getAttribute("data-glass-accent-input"));
      if (id) {
        try {
          Shiny.setInputValue(id, hex, { priority: "event" });
        } catch (eAcc) {
          /* ignore */
        }
      }
    }
  });

  if (typeof Shiny !== "undefined" && Shiny.InputBinding) {
    var accentBinding = new Shiny.InputBinding();
    $.extend(accentBinding, {
      find: function (scope) {
        return $(scope).find(".glass-accent-input");
      },
      getId: function (el) {
        return el.getAttribute("data-glass-accent-input") || el.id;
      },
      getValue: function (el) {
        var sel = el.querySelector(".glass-accent-well.is-selected, .glass-accent-well[aria-checked='true']");
        return sel ? sel.getAttribute("data-glass-primary") : null;
      },
      setValue: function (el, value) {
        if (value) setPrimary(value);
      },
      subscribe: function (el, callback) {
        $(el).on("click.glassAccentBinding", ".glass-accent-well", function () {
          callback(true);
        });
      },
      unsubscribe: function (el) {
        $(el).off(".glassAccentBinding");
      },
      receiveMessage: function (el, data) {
        if (data && data.value != null) this.setValue(el, data.value);
      }
    });
    Shiny.inputBindings.register(accentBinding, "shinyglass.accent");
  }

  // Client-side theme preset selects (id="preset" or data-glass-preset-input).
  // Applies setPreset immediately so light/dark works even when host layers
  // drop or rewrite custom messages (observed on shinyapps.io for selectInput
  // + update_glass_theme only; glass_theme_toggle already uses onclick).
  function bindPresetSelects(scope) {
    var $root = scope ? $(scope) : $(document);
    var $selects = $root.find("select#preset, select[data-glass-preset-input]");
    if (scope && scope.nodeName === "SELECT" &&
        (scope.id === "preset" || scope.hasAttribute("data-glass-preset-input"))) {
      $selects = $selects.add(scope);
    }
    $selects.each(function () {
      var el = this;
      if (el.__glassPresetBound) return;
      el.__glassPresetBound = true;
      $(el).on("change.glassPreset", function () {
        var v = $(el).val();
        if (v == null || v === "") return;
        if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
          window.shinyglass.setPreset(v);
        }
      });
    });
  }

  // Event delegation as a belt-and-suspenders path (selectize + dynamic UI)
  $(document).on(
    "change.glassPresetDelegate",
    "select#preset, select.glass-preset-input, select[data-glass-preset-input], [data-glass-preset-input] select",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
        // Client-first: apply immediately (server observer is sync-only)
        window.shinyglass.setPreset(v);
      }
    }
  );

  $(document).on("shiny:connected.shinyglassPreset shiny:value.shinyglassPreset", function () {
    bindPresetSelects(document);
  });

  // Delegated clicks for glass_theme_toggle() — do not rely only on inline
  // onclick (hosts can rewrite attributes). Always apply client-first.
  $(document).on("click.glassThemeToggle", ".glass-theme-toggle [data-glass-preset-mode], .glass-theme-toggle .btn", function (ev) {
    var mode = toggleButtonMode(this);
    if (!mode) return;
    if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
      window.shinyglass.setPreset(mode);
    }
  });

  // Radio groups used as a Light/Dark picker (id/name "preset")
  $(document).on(
    "change.glassPresetRadio",
    "input[type=radio][name=preset], input[type=radio][data-glass-preset-input]",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
        window.shinyglass.setPreset(v);
      }
    }
  );

  // Plot / table surface select — client-first, same host-rewrite hole as preset.
  $(document).on(
    "change.glassPlotSurface",
    "select[data-glass-plot-surface-input], [data-glass-plot-surface-input] select",
    function () {
      var v = $(this).val();
      if (v !== "opaque" && v !== "clear") return;
      if (window.shinyglass && typeof window.shinyglass.setPlotSurface === "function") {
        window.shinyglass.setPlotSurface(v);
      }
    }
  );

  $(document).on(
    "change.glassScene",
    "select[data-glass-scene-input], [data-glass-scene-input] select",
    function () {
      var v = $(this).val();
      if (!hasScene(v)) return;
      if (window.shinyglass && typeof window.shinyglass.setScene === "function") {
        window.shinyglass.setScene(v);
      }
    }
  );

  $(document).on("shiny:connected.shinyglassResolved", function () {
    // A new connection needs the resolved value even when appearance is unchanged.
    delete rootEl().dataset.glassResolvedSent;
    syncResolvedPresetInput();
  });

  // Accent pickers (select#accent) — client-first, same host-rewrite hole as preset
  $(document).on(
    "change.glassPrimary",
    "select#accent, select[data-glass-primary-input], [data-glass-primary-input] select",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPrimary === "function") {
        window.shinyglass.setPrimary(v);
      }
    }
  );

  // Keep AdminLTE in charge of navigation. Mirror its classes to ARIA
  // and respect the theme switch that bs4Dash already puts in the header.
  function bindDashboardControls() {
    var shell = document.querySelector("body > .wrapper");
    if (!shell) return;
    var toggle = shell.querySelector(".main-header .sidebar-toggle,.main-header [data-widget=pushmenu]");
    var aside = shell.querySelector(":scope > .main-sidebar");
    if (!toggle || !aside) return;
    var bs4 = toggle.hasAttribute("data-widget");
    var small = window.matchMedia(bs4 ? "(max-width: 991.98px)" : "(max-width: 767.98px)");
    var body = document.body;
    var root = rootEl();
    var pressed = function () {
      return small.matches ? body.classList.contains("sidebar-open") : !body.classList.contains("sidebar-collapse");
    };
    var update = function () {
      toggle.setAttribute("aria-expanded",String(pressed()));
    };
    if (aside.id) toggle.setAttribute("aria-controls",aside.id);
    if (!toggle.hasAttribute("aria-label") && !toggle.textContent.trim()) {
      toggle.setAttribute("aria-label",toggle.title || "Toggle sidebar");
    }
    if (!toggle.hasAttribute("role")) toggle.setAttribute("role","button");
    if (!toggle.hasAttribute("href")) toggle.tabIndex = 0;
    toggle.addEventListener("keydown",function (event) {
      if (event.defaultPrevented || (event.key !== " " && (event.key !== "Enter" || toggle.href))) return;
      event.preventDefault();
      toggle.click();
    });
    new MutationObserver(update).observe(body,{attributes:true,attributeFilter:["class"]});
    if (small.addEventListener) small.addEventListener("change",update);
    else small.addListener(update);
    update();
    if (!bs4) return;
    // A text brand in the AdminLTE 3 sidebar otherwise disappears on
    // phones. Never clone IDs, server-bound outputs or custom branding.
    var brand = aside.querySelector(":scope > .brand-link");
    var nav = toggle.closest(".navbar-nav");
    if (brand && !brand.childElementCount && brand.textContent.trim() && nav &&
        nav.childElementCount === 1 && !shell.querySelector(".main-header .navbar-brand")) {
      var title = document.createElement("span");
      title.className = "sg-dashboard-title";
      title.textContent = brand.textContent.trim();
      title.setAttribute("aria-hidden","true");
      nav.after(title);
    }
    if (!body.hasAttribute("data-dark")) return;
    var selector = ".main-header .custom-switch #theme_switch";
    function sync() {
      var field = shell.querySelector(selector);
      if (!field) return;
      var dark = root.dataset.glassPreset === "dark";
      // Startup in bs4Dash dark=TRUE includes its own change event.
      if (body.dataset.dark !== "2" || body.classList.contains("dark-mode")) field.checked = dark;
      var icon = shell.querySelector(".dark-theme-icon");
      if (icon) {
        icon.classList.toggle("fa-sun",!dark);
        icon.classList.toggle("fa-moon",dark);
      }
    }
    function defaults() {
      [ ["theme_switch","Dark mode"],["help_switch","Help"] ].forEach(function (item) {
        var input = shell.querySelector(".main-header .custom-switch #" + item[0]);
        if (input && !input.hasAttribute("aria-label")) input.setAttribute("aria-label",item[1]);
      });
      sync();
    }
    $(shell).on("change.sgDashboard",selector,function () {
      applyPreset(this.checked ? "dark" : "light");
    });
    root.addEventListener("shinyglass:preset",sync);
    $(document).on("shiny:connected.sgDashboard",defaults);
    defaults();
  }

  // Shiny unbinds before renderUI removes the old subtree. jQuery then
  // discards the element's data, but Selectize and ion.rangeSlider also
  // retain references from document/window. Keep the plugin only until
  // the next task. Rebinding, moving or $.detach() must preserve it.
  var unboundPlugins = new Map();
  var disposalTimer = null;
  var pluginControls = "input.js-range-slider,select.selectized";

  function disposeRemovedPlugins() {
    disposalTimer = null;
    var batch = unboundPlugins;
    unboundPlugins = new Map();
    batch.forEach(function (plugin, el) {
      if (el.isConnected || $.hasData(el)) return;
      if (el.selectize !== plugin && plugin.input !== el) return;
      plugin.destroy();
    });
  }

  $(document).on("shiny:bound.glassDisposal", pluginControls, function () {
    unboundPlugins.delete(this);
  }).on("shiny:unbound.glassDisposal", pluginControls, function (e) {
    var name = e.binding && e.binding.name;
    var plugin = name === "shiny.selectInput" ? this.selectize :
      name === "shiny.sliderInput" ? $.data(this, "ionRangeSlider") : null;
    if (!plugin || typeof plugin.destroy !== "function") return;
    unboundPlugins.set(this, plugin);
    if (disposalTimer === null) disposalTimer = setTimeout(disposeRemovedPlugins, 0);
  });

  // Shiny removes its modal wrapper on hidden.bs.modal. Bootstrap 5's
  // global instance table and window resize handler outlive that removal.
  // Leave reusable modals and any focus placed by the app alone.
  var modalOpeners = new WeakMap();
  $(document).on("show.bs.modal.glassDisposal", function (e) {
    if (e.target.id !== "shiny-modal") return;
    var opener = e.relatedTarget || document.activeElement;
    if (opener && opener !== document.body) modalOpeners.set(e.target, opener);
  }).on("hidden.bs.modal.glassDisposal", function (e) {
    var modal = e.target;
    if (modal.id !== "shiny-modal" || !modal.closest("#shiny-modal-wrapper")) return;
    Promise.resolve().then(function () {
      if (modal.isConnected) return;
      var controller = window.bootstrap && window.bootstrap.Modal;
      var instance = controller && controller.getInstance && controller.getInstance(modal);
      if (instance) instance.dispose();
      var opener = modalOpeners.get(modal);
      if (opener && opener.isConnected && document.activeElement === document.body &&
          !document.querySelector(".modal.show,dialog[open]")) opener.focus({preventScroll:true});
      modalOpeners.delete(modal);
    });
  });

  // Shiny, bslib and ion.rangeSlider create some controls after the page
  // has mounted. Preserve accessible names and state supplied by the host.
  var nativeSelector = "input.js-range-slider,.irs--shiny,.bslib-sidebar-resize-handle," +
    ".shiny-date-range-input,input.shiny-input-file," +
    "i[role=presentation][aria-label],.sg-phone-nav i[aria-label]";
  var pendingNative = new Set();
  var nativeFrame = 0;
  var rangeTargets = new WeakMap();

  // shinyFeedback adds and removes a sibling named <input id>-text.
  // Associate only that node. A warning or a success is not a validity
  // decision, and other descriptions belong to the application.
  var feedbackLinks = new WeakMap();
  function updateFeedback(group) {
    var link = feedbackLinks.get(group);
    var active = group.classList.contains("has-feedback");
    if (!link && !active) return;
    var input = active && group.querySelector("input[id],select[id],textarea[id]");
    var message = input && document.getElementById(input.id + "-text");
    if (link && (!active || message !== link.message || input !== link.input)) {
      var ids = (link.input.getAttribute("aria-describedby") || "").split(/\s+/);
      var next = ids.filter(function (id) { return id && id !== link.message.id; });
      if (next.length) link.input.setAttribute("aria-describedby",next.join(" "));
      else link.input.removeAttribute("aria-describedby");
      feedbackLinks.delete(group);
    }
    if (!message || !group.contains(message)) return;
    if (!message.hasAttribute("role")) message.setAttribute("role","status");
    var prior = input.getAttribute("aria-describedby") || "";
    if (!prior.split(/\s+/).includes(message.id)) {
      input.setAttribute("aria-describedby",(prior + " " + message.id).trim());
      feedbackLinks.set(group,{input:input,message:message});
    }
  }

  function nameDateRange(group) {
    var inputs = group.querySelectorAll(".input-daterange > input");
    var label = group.querySelector("label.control-label[id]");
    if (!label || !group.id || inputs.length !== 2) return;
    var lang = (group.closest("[lang]")?.lang || navigator.language || "").slice(0, 2).toLowerCase();
    var names = {
      ar:["البداية","النهاية"], de:["Beginn","Ende"], en:["Start","End"],
      es:["Inicio","Fin"], fr:["Début","Fin"], it:["Inizio","Fine"],
      ja:["開始","終了"], ko:["시작","종료"], nl:["Begin","Einde"],
      pt:["Início","Fim"], zh:["开始","结束"]
    }[lang] || ["1","2"];
    inputs.forEach(function (input, i) {
      // Preserve app-supplied names. Reference the original label so
      // updateDateRangeInput() can still change the shared part.
      if (input.hasAttribute("aria-label") || input.getAttribute("aria-labelledby") !== label.id) return;
      var id = group.id + (i ? "-sg-end" : "-sg-start");
      if (document.getElementById(id)) return;
      var suffix = document.createElement("span");
      suffix.id = id;
      suffix.textContent = names[i];
      suffix.hidden = true;
      group.appendChild(suffix);
      input.setAttribute("aria-labelledby", label.id + " " + id);
    });
  }

  function fileHitbox(input) {
    // R positions the real input far off screen. Place it over its own
    // label to preserve keyboard scroll position and OS file-picker events.
    if (rootEl().dataset.glassDesign !== "adaptive" ||
        input.style.top !== "-99999px" || input.style.left !== "-99999px" ||
        !input.closest(".shiny-input-container .input-group > label.input-group-btn .btn-file") ||
        !window.CSS || !CSS.supports("selector(:has(*))")) return;
    input.dataset.sgHitbox = "";
    input.style.setProperty("top","0","important");
    input.style.setProperty("left","0","important");
  }

  function nativeRange(input) {
    var range = $(input).data("ionRangeSlider");
    var host = input.previousElementSibling;
    if (!range || !range.result || !range.options || !host ||
        !host.classList.contains("irs--shiny")) return;
    var options = range.options;
    var result = range.result;
    var line = host.querySelector(".irs-line");
    var label = document.getElementById(input.id + "-label") ||
      input.closest(".shiny-input-container")?.querySelector("label");
    var name = input.getAttribute("aria-label") || (label && label.textContent.trim());
    if (!line || !name || !options.keyboard || options.values && options.values.length) return;
    var both = options.type === "double";
    var disabled = options.disable || options.block || input.disabled;
    // Ion treats focus on the track as a pointer click at the center of
    // the floating label. Its cached width can be stale after a tab or
    // viewport change. Put the tab stop on the actual thumb in both modes.
    if (line.hasAttribute("role")) return;
    (both ? ["from","to"] : ["from"]).forEach(function (end, index) {
      var handle = host.querySelector(both ? ".irs-handle." + end : ".irs-handle");
      if (!handle || (handle.hasAttribute("role") && !rangeTargets.has(handle))) return;
      var values = host.querySelector(both ? ".irs-" + end : ".irs-single");
      var min = options.min;
      var max = options.max;
      var interval = Number(options.min_interval || 0);
      var limit = Number(options.max_interval || 0);
      if (both && !index) {
        max = result.to - interval;
        if (limit) min = Math.max(min, result.to - limit);
      } else if (both) {
        min = result.from + interval;
        if (limit) max = Math.min(max, result.from + limit);
      }
      if (Number.isFinite(options[end + "_min"])) min = Math.max(min,options[end + "_min"]);
      if (Number.isFinite(options[end + "_max"])) max = Math.min(max,options[end + "_max"]);
      var now = result[end];
      var locked = !!(disabled || options[end + "_fixed"]);
      var lang = (document.documentElement.lang || "en").toLowerCase().split("-")[0];
      var suffix = { en:["minimum","maximum"], fr:["minimum","maximum"],
        de:["Minimum","Maximum"], es:["mínimo","máximo"], pt:["mínimo","máximo"],
        it:["minimo","massimo"], ja:["最小","最大"], zh:["最小值","最大值"]
      }[lang] || ["1","2"];
      line.tabIndex = -1;
      handle.setAttribute("role","slider");
      handle.tabIndex = locked ? -1 : 0;
      handle.setAttribute("aria-label",name + (both ? ", " + suffix[index] : ""));
      handle.setAttribute("aria-disabled",String(locked));
      handle.setAttribute("aria-valuemin",String(min));
      handle.setAttribute("aria-valuemax",String(max));
      handle.setAttribute("aria-valuenow",String(now));
      handle.setAttribute("aria-valuetext",values && values.textContent || String(now));
      var target = {input:input,end:end,both:both,min:min,max:max,locked:locked};
      rangeTargets.set(handle,target);
      // Pointer interaction may still move focus to the track.
      if (!both) rangeTargets.set(line,target);
    });
  }

  function paintNative() {
    nativeFrame = 0;
    var items = Array.from(pendingNative);
    pendingNative.clear();
    items.forEach(function (el) {
      if (!el.isConnected) return;
      if (el.matches(".shiny-date-range-input")) return nameDateRange(el);
      if (el.matches("input.shiny-input-file")) return fileHitbox(el);
      if (el.matches("input.js-range-slider")) return nativeRange(el);
      if (el.matches(".irs--shiny")) {
        var input = el.nextElementSibling;
        if (input && input.matches("input.js-range-slider")) nativeRange(input);
        return;
      }
      if (el.matches(".bslib-sidebar-resize-handle[role=separator]")) {
        var aside = el.parentElement.querySelector(":scope > .sidebar");
        if (!aside) return;
        if (aside.id && !el.hasAttribute("aria-controls")) el.setAttribute("aria-controls",aside.id);
        if (el.hasAttribute("aria-valuenow")) return;
        // APG separators default to 0–100. Once the user resizes the
        // sidebar bslib supplies all three ARIA values in pixels itself.
        var width = el.parentElement.clientWidth;
        if (width) el.setAttribute("aria-valuenow",String(Math.min(100,Math.round(100 * aside.offsetWidth / width))));
        return;
      }
      if (el.matches("i[role=presentation][aria-label],.sg-phone-nav i[aria-label]")) {
        if (el.getAttribute("aria-hidden") === "true" || el.parentElement.textContent.trim()) {
          el.removeAttribute("aria-label");
          el.setAttribute("aria-hidden","true");
        } else {
          el.setAttribute("role","img");
        }
      }
    });
  }

  function queueNative(el, immediate) {
    if (el.nodeType !== 1 && el.nodeType !== 9) return;
    if (el.matches && el.matches(nativeSelector)) pendingNative.add(el);
    if (el.childElementCount) el.querySelectorAll(nativeSelector).forEach(function (node) {
      pendingNative.add(node);
    });
    if (!pendingNative.size || nativeFrame) return;
    // A page can connect to Shiny before WebKit grants a first animation
    // frame. Give the initial controls their semantics at DOM readiness.
    if (immediate) paintNative();
    else nativeFrame = requestAnimationFrame(paintNative);
  }

  // Ion binds the line to a single keyboard position, even on ranges.
  // Update the public slider object, then restore focus to its rebuilt
  // handle. The original input sends its normal change event to Shiny.
  function rangeKey(e) {
    var target = rangeTargets.get(e.target);
    if (!target || target.locked || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    var key = e.key;
    var range = $(target.input).data("ionRangeSlider");
    if (!range || !range.options || !Number.isFinite(range.result[target.end])) return;
    var step = Number(range.options.step);
    var now = range.result[target.end];
    var next = now;
    switch (key) {
      case "Home": next = target.min; break;
      case "End": next = target.max; break;
      case "PageUp": next += step * 10; break;
      case "PageDown": next -= step * 10; break;
      case "ArrowRight": case "ArrowUp": next += step; break;
      case "ArrowLeft": case "ArrowDown": next -= step; break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
    next = Math.max(target.min, Math.min(target.max, Number(next.toPrecision(15))));
    if (now === next) return;
    range.update({[target.end]:next});
    $(target.input).trigger("change");
    nativeRange(target.input);
    var host = target.input.previousElementSibling;
    var handle = host && host.querySelector(target.both ? ".irs-handle." + target.end : ".irs-handle");
    if (handle) handle.focus({preventScroll:true});
  }

  function bindNativeControls() {
    queueNative(document, true);
    document.addEventListener("keydown",rangeKey,true);
    $(document).on("change.sgRange shiny:bound.sgRange shiny:updateinput.sgRange",
      "input.js-range-slider",function () { queueNative(this); });
  }

  // Virtual Select / similar menus: glass cards use overflow + backdrop-filter,
  // which create a containing block and flip popovers over nearby chrome.
  // Default the dropbox onto document.body (app-explicit options still win).
  var GLASS_MENU_Z = 1080;

  function virtualSelectConfigFromScript(script) {
    try {
      var data = JSON.parse(script.textContent || "{}");
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return null;
    }
  }

  function applyVirtualSelectConfigDefaults(config) {
    if (!config || typeof config !== "object") return false;
    var changed = false;
    if (!config.keepAlwaysOpen) {
      if (config.dropboxWrapper == null) {
        config.dropboxWrapper = "body";
        changed = true;
      }
      if (config.zIndex == null) {
        config.zIndex = GLASS_MENU_Z;
        changed = true;
      }
    }
    if (config.position == null) {
      config.position = "bottom";
      changed = true;
    }
    return changed;
  }

  function patchVirtualSelectJsonConfigs(scope) {
    var root = scope && scope.querySelectorAll ? scope : document;
    root.querySelectorAll(".virtual-select script[type='application/json']").forEach(function (script) {
      if (script.dataset.glassPatched === "true") return;
      var data = virtualSelectConfigFromScript(script);
      if (!data) return;
      if (!data.config) data.config = {};
      if (applyVirtualSelectConfigDefaults(data.config)) {
        script.textContent = JSON.stringify(data);
      }
      script.dataset.glassPatched = "true";
    });
  }

  function installVirtualSelectGlassDefaults() {
    var VS = window.VirtualSelect;
    if (!VS) return false;
    if (typeof VS.setGlobalDefaults === "function") {
      var current = typeof VS.getGlobalDefaults === "function" ? VS.getGlobalDefaults() : {};
      var patch = {};
      if (current.dropboxWrapper == null) patch.dropboxWrapper = "body";
      if (current.zIndex == null) patch.zIndex = GLASS_MENU_Z;
      if (current.position == null) patch.position = "bottom";
      if (Object.keys(patch).length) {
        try {
          VS.setGlobalDefaults(patch);
        } catch (eSet) {
          /* older builds */
        }
      }
    }
    if (typeof VS.init === "function" && !VS.init.__glassDefaults) {
      var origInit = VS.init.bind(VS);
      VS.init = function (options) {
        options = options || {};
        applyVirtualSelectConfigDefaults(options);
        return origInit(options);
      };
      VS.init.__glassDefaults = true;
    }
    return true;
  }

  function watchVirtualSelectLibrary() {
    if (installVirtualSelectGlassDefaults()) return;
    try {
      var stored;
      Object.defineProperty(window, "VirtualSelect", {
        configurable: true,
        enumerable: true,
        get: function () {
          return stored;
        },
        set: function (v) {
          stored = v;
          installVirtualSelectGlassDefaults();
        },
      });
    } catch (eDef) {
      /* non-configurable */
    }
  }

  function bindGlassOverlayMenus(scope) {
    patchVirtualSelectJsonConfigs(scope || document);
    installVirtualSelectGlassDefaults();
  }

  watchVirtualSelectLibrary();

  // Frost the page while the native file picker is open (mirrors modal-backdrop).
  function ensureFileScrim() {
    var el = document.getElementById("glass-file-scrim");
    if (!el) {
      el = document.createElement("div");
      el.id = "glass-file-scrim";
      el.className = "glass-file-scrim";
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
    }
    return el;
  }

  function showFileScrim() {
    ensureFileScrim().classList.add("is-active");
  }

  function hideFileScrim() {
    var el = document.getElementById("glass-file-scrim");
    if (el) el.classList.remove("is-active");
  }

  // Merely tabbing to a file input never opens the OS dialog. Current
  // designs rely on system dimming. Keep the extra veil for classic.
  $(document).on("click.glassFileScrim", "input[type='file']", function (event) {
    if (rootEl().dataset.glassDesign === "classic" && !event.isDefaultPrevented()) showFileScrim();
  });

  $(document).on("change.glassFileScrim cancel.glassFileScrim", "input[type='file']", function () {
    // Dialog closed via selection
    setTimeout(hideFileScrim, 50);
  });

  // Dialog cancelled: window regains focus without a change event
  $(window).on("focus.glassFileScrim", function () {
    setTimeout(function () {
      hideFileScrim();
    }, 120);
  });

  $(document).on("keydown.glassFileScrim pointerdown.glassFileScrim", hideFileScrim);

  $(function () {
    // Ensure mode/preset are coherent if head script ran or was skipped
    var mode = rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    // The early head script already sets the preset; still initialize listeners.
    applyPreset(mode, { force: true });
    bindExternalColorMode();
    refreshScene();
    if (rootEl().dataset.sgBootstrap) bindDashboardControls();
    bindNativeControls();
    bindPresetSelects(document);
    bindGlassOverlayMenus(document);

    // Re-apply primary from head/data if present
    var accent = rootEl().dataset.glassPrimary ||
      getComputedStyle(rootEl()).getPropertyValue("--bs-primary").trim();
    if (accent) setPrimary(accent);
    bindBootstrapTheme();
    syncAccentWells(rootEl().dataset.glassPrimary);

    // iOS 27 intensity (0 Ultra Clear → Tinted)
    var initI = rootEl().dataset.glassIntensity;
    if (initI != null && initI !== "") {
      setIntensity(initI, { syncInputs: true });
    } else {
      setIntensity(DEFAULT_INTENSITY, { syncInputs: true });
    }

    if (flattenFromQuery() || rootEl().dataset.glassFlatten === "true") {
      setFlatten(true);
    }

    scheduleTintUpdate();
    applyWidgetGlassOverrides();
    bindIntensitySliders();

    $(document).on("shiny:value.glassSettle", function (ev) {
      if (!rootEl().classList.contains("glass-theme-settling")) return;
      var el = ev && ev.target;
      if (!el || el.nodeType !== 1) return;
      if (
        el.matches(
          ".shiny-plot-output, .shiny-image-output, .js-plotly-plot, .plotly, .plotly.html-widget-output"
        )
      ) {
        endThemeSettleSoon();
      }
    });

    [
      "(prefers-reduced-motion: reduce)",
      "(prefers-reduced-transparency: reduce)",
      "(prefers-contrast: more)",
      "(forced-colors: active)"
    ].forEach(function (query) {
      var mql = window.matchMedia(query);
      if (mql.addEventListener) mql.addEventListener("change", syncAccessibilityPreferences);
      else if (mql.addListener) mql.addListener(syncAccessibilityPreferences);
    });
    syncAccessibilityPreferences();
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) scheduleTintUpdate();
    });

    if (typeof MutationObserver !== "undefined") {
      domObserver = new MutationObserver(function (mutations) {
        var needsTint = false;
        var needsWidgetGlass = false;
        var needsBindings = false;
        var needsMenus = false;
        var media = ".shiny-plot-output img, .shiny-image-output img, .glass-content-hero img, canvas";
        var widgets = ".stati, .Reactable";
        var controls = ".glass-intensity-slider, select[data-glass-preset-input], select#preset";
        var menus = ".virtual-select, .vscomp-ele, script[type='application/json']";
        function contains(el, selector) {
          return el.nodeType === 1 && (el.matches(selector) || !!el.querySelector(selector));
        }
        mutations.forEach(function (mutation) {
          var target = mutation.target;
          if (mutation.type === "attributes") {
            if (mutation.attributeName === "data-value") {
              syncWidgetValue(target);
              return;
            }
            // Bounty updates the SVG glyph filters every frame. They
            // cannot change a card's surface, so avoid a widget rescan.
            if (target.closest(".stati-card-animated > svg > *")) return;
            // A body/class change is not a reason to scan every chart on the page.
            if (mutation.attributeName === "src" && target.matches(media)) {
              imageSamples.delete(target);
              needsTint = true;
              if (rootEl().classList.contains("glass-theme-settling")) {
                if (target.complete) {
                  endThemeSettleSoon();
                } else {
                  target.addEventListener("load", endThemeSettleSoon, { once: true });
                  target.addEventListener("error", endThemeSettleSoon, { once: true });
                }
              }
            }
            if (target.matches(widgets) || target.closest(widgets)) needsWidgetGlass = true;
            return;
          }
          if (target.nodeType === 1 && (feedbackLinks.has(target) || target.classList.contains("has-feedback"))) {
            updateFeedback(target);
          }
          // Inspect only changed subtrees, not the entire mutation target.
          Array.prototype.forEach.call(mutation.addedNodes, function (node) {
            if (contains(node, media)) {
              needsTint = true;
              if (rootEl().classList.contains("glass-theme-settling")) {
                endThemeSettleSoon();
              }
            }
            queueNative(node);
            if (contains(node, widgets)) needsWidgetGlass = true;
            if (contains(node, controls)) needsBindings = true;
            if (contains(node, menus)) needsMenus = true;
          });
          Array.prototype.forEach.call(mutation.removedNodes, function (node) {
            if (contains(node, media)) needsTint = true;
          });
          if (target.closest(widgets)) needsWidgetGlass = true;
        });
        if (needsBindings) {
          bindIntensitySliders();
          bindPresetSelects(document);
        }
        if (needsMenus) bindGlassOverlayMenus(document);
        if (needsTint) scheduleTintUpdate();
        if (needsWidgetGlass) scheduleWidgetOverrides();
      });
      domObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "style", "class", "data-value"],
      });
    }
  });
})();

// Range fill for Chrome and Safari. Firefox paints the filled part of a
// native range track with ::-moz-range-progress. WebKit and Blink have no
// such part, so this sets --glass-range-fill (a percentage) on each
// .form-range and glass.scss draws the fill from it.
(function () {
  "use strict";

  var SELECTOR = "input[type='range'].form-range";

  function syncRangeFill(el) {
    if (!el || !el.style) return;
    var min = parseFloat(el.min);
    var max = parseFloat(el.max);
    var val = parseFloat(el.value);
    if (!isFinite(min)) min = 0;
    if (!isFinite(max)) max = 100;
    if (!isFinite(val)) val = min;
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    pct = Math.max(0, Math.min(100, pct));
    el.style.setProperty("--glass-range-fill", pct.toFixed(3) + "%");
  }

  function syncAll(root) {
    var scope = root && root.querySelectorAll ? root : document;
    if (scope.matches && scope.matches(SELECTOR)) syncRangeFill(scope);
    Array.prototype.forEach.call(scope.querySelectorAll(SELECTOR), syncRangeFill);
  }

  function onValue(e) {
    var t = e.target;
    if (t && t.matches && t.matches(SELECTOR)) syncRangeFill(t);
  }

  document.addEventListener("input", onValue, true);
  document.addEventListener("change", onValue, true);

  // Server-side updates set .value without an input event.
  if (window.jQuery) {
    window.jQuery(document).on("shiny:updateinput shiny:bound shiny:value", function (e) {
      if (e.target && e.target.matches && e.target.matches(SELECTOR)) {
        window.setTimeout(function () { syncRangeFill(e.target); }, 0);
      } else {
        window.setTimeout(function () { syncAll(e.target); }, 0);
      }
    });
  }

  function start() {
    syncAll(document);
    if (!window.MutationObserver || !document.body) return;
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type === "attributes") {
          if (m.target.matches && m.target.matches(SELECTOR)) syncRangeFill(m.target);
          return;
        }
        Array.prototype.forEach.call(m.addedNodes, function (node) {
          if (node.nodeType === 1) syncAll(node);
        });
      });
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["value", "min", "max"],
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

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

// Delegation also covers insertUI(), modules and reconnected sessions.
(function () {
  "use strict";
  const doc = document;
  const timers = new WeakMap();
  function open(host) {
    const dialog = host.querySelector(":scope > .sg-dialog");
    if (!dialog || dialog.open) return;
    dialog.showModal();
    const query = dialog.querySelector(".sg-command-query");
    if (query) {
      query.value = "";
      query.dispatchEvent(new Event("input", { bubbles: true }));
      query.focus();
    }
    dialog.addEventListener("close", () => {
      const trigger = host.querySelector(".sg-open");
      if (trigger && trigger.isConnected) trigger.focus();
    }, { once: true });
    // Shiny needs to remeasure outputs that were hidden in the closed sheet.
    window.dispatchEvent(new Event("resize"));
  }
  function queryItems(field) {
    return field.closest(".sg-dialog").querySelectorAll(".sg-command-items > *");
  }
  function updatePicker(field) {
    const host = field.closest(".sg-color");
    if (!host) return;
    const input = host.querySelector('input[type="text"]');
    const picker = host.querySelector("[data-sg-picker]");
    if (!input || !picker) return;
    if (field === picker && input.value !== picker.value) {
      input.value = picker.value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (field === input && /^#[0-9a-f]{6}$/i.test(input.value)) {
      picker.value = input.value;
    }
  }
  doc.addEventListener("input", event => {
    const el = event.target;
    if (el.matches(".sg-command-query")) {
      const value = el.value.trim().toLocaleLowerCase();
      queryItems(el).forEach(item => {
        item.hidden = !item.textContent.toLocaleLowerCase().includes(value);
      });
    }
    updatePicker(el);
  });
  doc.addEventListener("change", event => updatePicker(event.target));
  if (window.jQuery) window.jQuery(doc).on("change.sgColor", '.sg-color input[type="text"]',
    function () { updatePicker(this); });
  doc.addEventListener("click", event => {
    const el = event.target;
    if (!(el instanceof Element)) return;
    if (el.closest(".sg-open")) open(el.closest(".sg-dialog-host"));
    if (el.closest(".sg-close,.sg-confirm-action,.sg-command-items button,.sg-command-items a")) {
      const dialog = el.closest(".sg-dialog");
      if (dialog) dialog.close();
    }
    if (el.closest(".sg-dismiss")) el.closest(".sg-toast").hidden = true;
    doc.querySelectorAll(".sg-menu[open]").forEach(menu => {
      if (!menu.contains(el) || el.closest(".sg-menu-body button,.sg-menu-body a")) menu.open = false;
    });
  });
  doc.addEventListener("keydown", event => {
    const el = event.target;
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape" && el.closest(".sg-menu[open]")) {
      const menu = el.closest(".sg-menu");
      menu.open = false;
      menu.querySelector("summary").focus();
    }
    if (event.key === "Enter" && el.matches(".sg-command-query")) {
      event.preventDefault();
      const first = [...queryItems(el)].find(item => !item.hidden && !item.disabled);
      if (first) first.click();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" &&
        !doc.querySelector("dialog[open]")) {
      const host = [...doc.querySelectorAll('.sg-dialog-host[data-sg-shortcut="true"]')]
        .find(item => item.getClientRects().length);
      if (host) { event.preventDefault(); open(host); }
    }
  });
  let swipe;
  doc.addEventListener("touchstart", event => {
    const head = event.target.closest(".sg-bottom-sheet > header");
    swipe = head && event.touches.length === 1 ?
      { sheet: head.parentNode, start: event.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener("touchend", event => {
    if (swipe && event.changedTouches[0].clientY - swipe.start > 80) swipe.sheet.close();
    swipe = null;
  }, { passive: true });
  function toasts(node, added) {
    if (node.nodeType !== 1) return;
    const items = node.matches(".sg-toast") ? [node] : node.querySelectorAll(".sg-toast");
    items.forEach(el => {
      clearTimeout(timers.get(el));
      timers.delete(el);
      const ms = Number(el.dataset.sgDuration) * 1000;
      if (added && ms > 0) timers.set(el, setTimeout(() => { el.hidden = true; }, ms));
    });
  }
  function init() {
    toasts(doc.body, true);
    new MutationObserver(mutations => {
      for (const m of mutations) {
        m.removedNodes.forEach(node => toasts(node, false));
        m.addedNodes.forEach(node => toasts(node, true));
      }
    }).observe(doc.body, { childList: true, subtree: true });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();

// A soft, graduated boundary between pinned controls and content scrolling
// underneath. Separate from the button material, noninteractive and reversible.
(function () {
  "use strict";
  const doc = document, root = doc.documentElement;
  if (window.__shinyglassEdges) return;
  window.__shinyglassEdges = true;
  let pending = 0, topBar, bottomBar, topEdge, bottomEdge, scrolling;
  const selector = ".navbar,.sg-phone-nav,nav.fixed-bottom,.glass-tabbar-bottom";
  const resize = window.ResizeObserver && new ResizeObserver(schedule);
  function schedule() {
    if (!pending && !doc.hidden) pending = requestAnimationFrame(paint);
  }
  function boundary(side) {
    const edge = doc.createElement("div");
    edge.className = "sg-scroll-boundary sg-edge-" + side;
    edge.setAttribute("aria-hidden","true");
    doc.body.appendChild(edge);
    return edge;
  }
  function update(edge, side, depth) {
    if (!depth) {
      if (edge) edge.hidden = true;
      return edge;
    }
    if (!edge) edge = boundary(side);
    if (edge.hidden) edge.hidden = false;
    const px = Math.ceil(depth)+"px";
    if (edge.style.height !== px) edge.style.height = px;
    return edge;
  }
  function paint() {
    pending = 0;
    const data = root.dataset;
    const enabled = data.glassDesign === "adaptive" && data.glassScrollEdge !== "false" &&
      data.glassFlatten !== "true" && !data.glassReducedTransparency && !data.glassForcedColors &&
      data.glassContrast !== "more" && !doc.hidden;
    let above = 0, below = 0;
    if (enabled && (topBar || bottomBar)) {
      const view = scrolling && scrolling.isConnected && scrolling.clientHeight > 0 ?
        scrolling : doc.scrollingElement;
      if (view && topBar && view.scrollTop > 1) {
        const r = topBar.getBoundingClientRect();
        // A pinned phone title can sit below a cutout taller than 48px.
        const pinned = r.top < 48 || topBar.classList.contains("sg-nav-host");
        if (r.bottom > 0 && pinned && r.height < innerHeight/3) above = r.bottom+28;
      }
      if (view && bottomBar && view.scrollHeight - view.clientHeight - view.scrollTop > 1) {
        const r = bottomBar.getBoundingClientRect();
        if (r.width && r.bottom >= innerHeight-72 && r.height < innerHeight/3) {
          below = innerHeight-r.top+32;
        }
      }
    }
    topEdge = update(topEdge,"top",above);
    bottomEdge = update(bottomEdge,"bottom",below);
  }
  function find() {
    if (resize) resize.disconnect();
    if (scrolling && !scrolling.isConnected) scrolling = null;
    topBar = doc.querySelector("body > .navbar:not(.fixed-bottom)");
    bottomBar = doc.querySelector(".sg-phone-nav,nav.fixed-bottom,.glass-tabbar-bottom");
    if (resize) [topBar,bottomBar,doc.body].forEach(el => { if (el) resize.observe(el); });
    schedule();
  }
  function init() {
    find();
    new MutationObserver(entries => {
      if (entries.some(m => [...m.addedNodes,...m.removedNodes].some(el =>
        el.nodeType === 1 && el.matches(selector)))) find();
    }).observe(doc.body,{childList:true});
    new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:[
      "data-glass-design","data-glass-scroll-edge","data-glass-reduced-transparency",
      "data-glass-contrast","data-glass-forced-colors","data-glass-flatten"]});
    window.addEventListener("resize",schedule,{passive:true});
    doc.addEventListener("visibilitychange",schedule);
    doc.addEventListener("shown.bs.tab",() => { scrolling = null; schedule(); });
    doc.addEventListener("scroll",e => {
      if (!topBar && !bottomBar) return;
      if (e.target === doc) scrolling = null;
      else if (e.target.matches && e.target.matches(".main,body,.bslib-page-main,.tab-pane")) scrolling = e.target;
      else return;
      schedule();
    },{capture:true,passive:true});
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
