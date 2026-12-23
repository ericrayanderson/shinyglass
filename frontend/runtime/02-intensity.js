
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
  // 0.5 is the package midpoint. The legacy material "clear" maps to the low value.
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
  // Midpoint (0.5) is the package default: slightly stronger rim, lip, and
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
