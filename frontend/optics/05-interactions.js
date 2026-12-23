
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
