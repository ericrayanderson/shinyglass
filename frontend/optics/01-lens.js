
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
