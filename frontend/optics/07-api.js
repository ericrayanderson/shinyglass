
  function setMotion(on) {
    var v = on ? "true" : "false";
    var r = rootEl().dataset;
    r.glassMotion = v;
    ["glassMorph", "glassPress", "glassNavMorph", "glassMinimizeTabs",
      "glassAmbientMotion", "glassPointerSpecular"].forEach(function (k) { r[k] = v; });
    if (!on) {
      stopTransitions();
      clearPointerLit();
      if (document.body) document.body.classList.remove("glass-nav-compact", "glass-nav-expanded", "glass-tabs-min");
    }
    scheduleIos27Motion();
  }

  function setStyle(style) {
    if (style !== "clear" && style !== "tinted") style = "default";
    rootEl().dataset.glassStyle = style;
  }

  var api = window.shinyglass = window.shinyglass || {};
  api.setRefraction = function (on) { setFlag("glassRefraction", !!on); };
  api.setMorph = function (on) { setFlag("glassMorph", !!on); };
  api.setPress = function (on) { setFlag("glassPress", !!on); };
  api.setScrollEdge = function (on) { setFlag("glassScrollEdge", !!on); };
  api.setMinimizeTabs = function (on) { setFlag("glassMinimizeTabs", !!on); };
  api.setFloatingSidebar = function (on) { setFlag("glassFloatingSidebar", !!on); };
  api.setIconStyle = setIconStyle;
  api.setPointerSpecular = function (on) {
    setFlag("glassPointerSpecular", !!on);
    if (!on) clearPointerLit();
  };
  api.setNavPill = function (on) { setFlag("glassNavPill", !!on); };
  window.addEventListener("shinyglass:preferences", scheduleIos27Motion);
  document.addEventListener("visibilitychange", scheduleIos27Motion);
  api.setMotion = setMotion;
  api._transition = transition;
  api.setStyle = setStyle;
  api._pointerSpecularEnabled = pointerSpecularEnabled;
  api.supportsRefraction = supportsDisplacementBackdrop;
  api._buildDisplacementMap = buildDisplacementMap;
  api._isLowTierDevice = isLowTierDevice;
  api._scheduleIos27 = scheduleIos27Motion;
  api._noteTabInteraction = noteTabInteraction;
  api._tabsHoldUntil = function () { return tabsHoldUntil; };

  // Expose the scroll-edge / minimize gates used by shiny-glass.js.
  api._scrollEdgeEnabled = function () { return flagEnabled("glassScrollEdge", true); };
  api._minimizeTabsEnabled = function () { return flagEnabled("glassMinimizeTabs", true); };
  api._reducedMotion = reducedMotion;

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  onReady(initIos27Motion);

  // If shiny-glass.js has not finished evaluating, retry once jquery is up.
  if (window.jQuery) {
    window.jQuery(initIos27Motion);
  }

  // Mutation hook: shiny-glass.js owns the main observer. A light observer
  // here only watches childList so late UI still refracts and morphs.
  onReady(function () {
    if (!window.MutationObserver || !document.body) return;
    var pending = false;
    var relevant = [REFRACT_SELECTOR, MORPH_SELECTOR, ".glass-refract", ".modal", ".offcanvas"].join(",");
    function changed(node) {
      return node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant));
    }
    var obs = new MutationObserver(function (records) {
      if (pending || !records.some(function (m) {
        if (m.target.closest("#shinyglass-refract-svg")) return false;
        if (m.target.closest(MORPH_SELECTOR)) return true;
        if (m.type === "attributes") return m.target.matches(relevant + ",.tab-pane,.collapse");
        return Array.prototype.some.call(m.addedNodes, changed) ||
          Array.prototype.some.call(m.removedNodes, changed);
      })) return;
      pending = true;
      window.requestAnimationFrame(function () {
        pending = false;
        ensureOverlayClose();
        scheduleIos27Motion();
      });
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "aria-selected", "aria-pressed", "open", "data-sg-lens"]
    });
    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest(MORPH_SELECTOR)) scheduleIos27Motion();
    }, true);
  });

  window.__shinyglassIos27 = {
    init: initIos27Motion,
    schedule: scheduleIos27Motion,
    syncRefraction: syncRefraction,
    syncMorph: syncMorph
  };
})();
