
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
