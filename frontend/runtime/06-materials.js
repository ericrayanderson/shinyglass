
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

  var GLASS_SCENES = /* SG_SCENES */;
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
