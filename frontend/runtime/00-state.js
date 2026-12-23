(function () {
  "use strict";

  var TINT_THROTTLE_MS = 400;
  var tintTimer = null;
  var schemeMql = null;
  var schemeListener = null;
  var imageSamples = new WeakMap();
  var widgetFrame = null;
  var widgetStyles = new WeakMap();
  var widgetValues = new WeakMap();
  var domObserver = null;

  function rootEl() {
    return document.documentElement;
  }

  function flagEnabled(name, defaultOn) {
    var v = rootEl().dataset[name];
    if (v === undefined || v === "") return defaultOn;
    return v === "true" || v === "1";
  }

  var persistTimer = null;
  var settleTimer = null;

  function persistEnabled() {
    return rootEl().dataset.glassPersist === "true";
  }

  function persistKey() {
    var path = (window.location && location.pathname) || "/";
    path = String(path).replace(/\/$/, "") || "/";
    return "shinyglass:" + path;
  }

  function persistState() {
    if (!persistEnabled()) return;
    try {
      var root = rootEl();
      localStorage.setItem(
        persistKey(),
        JSON.stringify({
          preset: root.dataset.glassMode || "light",
          intensity: intensityState,
          primary: root.dataset.glassPrimary || "",
          material: root.dataset.glassMaterial || "regular",
          scene: root.dataset.glassScene || "default",
          plotSurface: root.dataset.glassPlotSurface || "clear"
        })
      );
    } catch (e) {
      /* private mode / blocked storage */
    }
  }

  function persistStateSoon() {
    if (!persistEnabled()) return;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(persistState, 180);
  }

  function tintEnabled() {
    if (rootEl().dataset.sgLight === "true" || window.__shinyglassDisableTint) return false;
    return flagEnabled("glassTint", true);
  }

  function specularEnabled() {
    return flagEnabled("glassSpecular", true);
  }

  function navMorphEnabled() {
    return flagEnabled("glassNavMorph", true);
  }

  function scrollEdgeEnabled() {
    return flagEnabled("glassScrollEdge", true);
  }

  function minimizeTabsEnabled() {
    return flagEnabled("glassMinimizeTabs", true);
  }
