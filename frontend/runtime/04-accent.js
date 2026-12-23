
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
    function channel(v) {
      v /= 255;
      return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    }
    var rgb;
    for (var step = 0; step <= 40; step++) {
      rgb = [parsed.r,parsed.g,parsed.b].map(function (x) {
        return blend(x,dark ? 255 : 0,step / 40);
      });
      var l = .2126*channel(rgb[0]) + .7152*channel(rgb[1]) + .0722*channel(rgb[2]);
      if (dark ? (l+.05)/.079 >= target : 1.05/(l+.05) >= target) break;
    }
    return "rgb(" + rgb.join(",") + ")";
  }

  function setPrimary(color) {
    var parsed = parseCssColor(color);
    if (!parsed) return;
    var root = rootEl();
    root.dataset.glassPrimary = parsed.hex;
    root.style.setProperty("--sg-accent-light",accentInk(parsed,false));
    root.style.setProperty("--sg-accent-dark",accentInk(parsed,true));
    // Keep a white label on medium blues and purples. On pale brand
    // colors use the original hue and dark ink rather than darkening a
    // yellow or mint action until it no longer resembles the brand.
    var lightLabel = parsed.b >= parsed.r && parsed.g <= 153;
    root.style.setProperty("--sg-action-fill",lightLabel ? accentInk(parsed,false,4.65) : parsed.hex);
    root.style.setProperty("--sg-action-label",lightLabel ? "#fff" : "var(--sg-on-accent)");
    // Pick the higher contrast of pure black and white for opaque accents.
    var linear = [parsed.r, parsed.g, parsed.b].map(function (value) {
      var c = value / 255;
      return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
    });
    var luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
    root.style.setProperty("--sg-on-accent", luminance > .1791287847 ? "#000" : "#fff");
    var onPrimary = onColorForFill(parsed.r, parsed.g, parsed.b);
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
      el.style.setProperty("--bs-link-color", parsed.hex);
      el.style.setProperty(
        "--bs-link-color-rgb",
        parsed.r + ", " + parsed.g + ", " + parsed.b
      );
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
