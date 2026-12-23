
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
    default: true,
    tahoe: true,
    dusk: true,
    mesh: true,
    aurora: true,
    harbor: true,
    grove: true
  };

  function setScene(name) {
    if (!GLASS_SCENES[name]) name = "default";
    rootEl().dataset.glassScene = name;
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
