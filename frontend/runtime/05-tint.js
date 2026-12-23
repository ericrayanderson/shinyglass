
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
