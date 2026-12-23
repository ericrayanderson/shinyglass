/* iOS 27 motion and refraction. Loaded after shiny-glass.js.
   Displacement maps are generated here (squircle lens, rim-weighted Snell
   gain, SVG feDisplacementMap). Technique references, not copied sources:
   Surdeddd/liquidglassjs, nikdelvin/liquid-glass, archisvaze/liquid-glass.
   Safari and Firefox do not support backdrop-filter: url(), so they keep
   the blur and tint material. */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var XLINK_NS = "http://www.w3.org/1999/xlink";
  var REFRACT_CAP = 8;
  var MAP_LONG_SIDE = 144;
  var MAP_CACHE_MAX = 24;
  var IOR_DESIGN = 1.5;
  var mapCache = new Map();
  var refractFrame = 0;
  var tabsHoldUntil = 0;
  var pressedEl = null;
  var ios27Started = false;
  var scrollScanAt = 0;

  var REFRACT_SELECTOR = [
    ".navbar",
    ".sg-phone-nav",
    ".navbar-nav",
    ".bslib-sidebar-layout > .sidebar",
    ".glass-sidebar",
    ".glass-surface",
    ".sg-surface:is([data-sg-material='clear'],[data-sg-material='regular'],[data-sg-material='elevated'])",
    ".sg-toolbar",
    ".sg-dialog",
    ".glass-card",
    ".card",
    ".modal-content",
    ".dropdown-menu",
    ".popover",
    "form.well",
    ".nav-pills",
    ".tabbable > .nav-tabs",
    ".glass-tabbar",
    ".offcanvas",
    ".shiny-chat-page-header",
    ".shiny-chat-page-sidebar",
    ".shiny-chat-input .tiptap",
    ".shiny-chat-slash-palette"
  ].join(",");

  var MORPH_SELECTOR = [
    ".nav-pills",
    ".btn-group",
    ".glass-theme-toggle",
    ".nav-tabs",
    ".navbar-nav",
    "[role='tablist']"
  ].join(",");

  var PRESS_SELECTOR = [
    ".btn",
    ".nav-link",
    ".glass-button",
    ".glass-accent-well",
    ".paginate_button",
    "summary"
  ].join(",");

  function rootEl() {
    return document.documentElement;
  }

  function flagEnabled(name, defaultOn) {
    var v = rootEl().dataset[name];
    if (v === undefined || v === "") return defaultOn;
    return v === "true" || v === "1";
  }

  function motionOff() {
    return rootEl().dataset.glassMotion === "false";
  }

  function reducedMotion() {
    if (motionOff() || rootEl().dataset.sgMotionLimited === "true") return true;
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function readNumber(prop, fallback) {
    var raw = "";
    try {
      raw = getComputedStyle(rootEl()).getPropertyValue(prop);
    } catch (e) {
      raw = "";
    }
    var n = parseFloat(raw);
    return isFinite(n) ? n : fallback;
  }

  function refractionEnabled() {
    return flagEnabled("glassRefraction", true);
  }

  function morphEnabled() {
    return flagEnabled("glassMorph", true);
  }

  function pressEnabled() {
    return flagEnabled("glassPress", true);
  }

  function supportsDisplacementBackdrop() {
    if (window.__shinyglassForceRefractionSupport === false) return false;
    if (window.__shinyglassForceRefractionSupport === true) return true;
    try {
      // Both Gecko and WebKit currently parse url() on backdrop-filter
      // without painting the displaced backdrop. Preserve the native blur.
      return !!(window.CSS && CSS.supports &&
        !CSS.supports("selector(:-moz-any(*))") &&
        !CSS.supports("-webkit-nbsp-mode", "space") && (
        CSS.supports("backdrop-filter", "url(#shinyglass-refract)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#shinyglass-refract)")
      ));
    } catch (e) {
      return false;
    }
  }

  function isLowTierDevice() {
    if (window.__shinyglassForceLowTier === true) return true;
    if (window.__shinyglassForceLowTier === false) return false;
    try {
      var c = navigator.connection;
      if (c && c.saveData) return true;
    } catch (e) { /* ignore */ }
    var cores = navigator.hardwareConcurrency || 8;
    var mem = navigator.deviceMemory;
    if (cores <= 4) return true;
    if (mem && mem <= 4) return true;
    return false;
  }
