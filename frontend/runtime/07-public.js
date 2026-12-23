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
