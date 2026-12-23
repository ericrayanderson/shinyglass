// Optional browser diagnostics. Keep values and DOM references local.
// Only the allowlisted summaries in report() are eligible for export.
(function () {
  "use strict";
  if (window.shinyglassDiagnostics) return;
  const root = document.documentElement;
  const tokens = /* SG_TOKENS */;
  const media = query => matchMedia(query).matches;
  const local = el => el.closest("dialog.sg-review,.sg-sampling,[data-sg-inspect]");
  const flag = key => root.dataset[key] === "true";
  const reduced = () => media("(prefers-reduced-motion: reduce)");
  const constrained = () => media("(prefers-reduced-transparency: reduce)");
  const contrast = () => media("(prefers-contrast: more)");
  const forced = () => media("(forced-colors:active)");

  function appearance() {
    const state = window.shinyglass?.getState?.() || {};
    const known = (value,choices) => choices.includes(value) ? value : "Unknown";
    const intensity = state.intensity;
    return {
      design: known(state.design, ["adaptive","classic","minimal"]),
      requested: known(state.preset, ["auto","dark","light"]),
      appearance: known(state.resolved_preset, ["dark","light"]),
      density: known(state.density, ["auto","comfortable","compact"]),
      intensity: Number.isFinite(intensity) ? Math.round(intensity * 100) : null,
      rendering: known(state.performance, ["auto","light","full"]),
      lightRendering: flag("sgLight"),
      reduceMotion: reduced() || flag("sgMotionLimited") || state.motion === false,
      reduceTransparency: constrained() || state.transparency === "reduce",
      moreContrast: contrast() || state.contrast === "more",
      forcedColors: forced(),
      width: innerWidth, height: innerHeight
    };
  }

  function luminance(rgb) {
    const [r,g,b] = rgb.map(channel => {
      const v = channel / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  }

  function opaque(value) {
    const match = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value);
    return match ? luminance(match.slice(1).map(Number)) : null;
  }

  // Deliberately conservative. Never treat a transparent color as white
  // or guess at painted pixels behind a gradient or a backdrop filter.
  function textPair(control) {
    const style = getComputedStyle(control);
    const ink = opaque(style.color);
    if (ink == null || style.textShadow !== "none") return null;
    let paper = null;
    for (let node = control; node; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (Number(s.opacity) < 1 || s.filter !== "none" || s.mixBlendMode !== "normal") return null;
      if (paper != null) continue;
      if (s.backgroundImage !== "none" ||
          (s.backdropFilter && s.backdropFilter !== "none") ||
          (s.webkitBackdropFilter && s.webkitBackdropFilter !== "none")) return null;
      if (s.backgroundColor === "rgba(0, 0, 0, 0)" || s.backgroundColor === "transparent") continue;
      paper = opaque(s.backgroundColor);
      if (paper == null) return null;
    }
    if (paper == null) return null;
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.667 && parseFloat(style.fontWeight) >= 700);
    const ratio = (Math.max(ink,paper) + .05) / (Math.min(ink,paper) + .05);
    return {ratio,threshold: large ? 3 : 4.5};
  }

  function hasText(element) {
    return !!element?.textContent.trim();
  }

  function named(node) {
    if (node.getAttribute("aria-label")?.trim() || node.getAttribute("title")?.trim() ||
        node.getAttribute("alt")?.trim()) return true;
    if (Array.from(node.labels || []).some(hasText)) return true;
    const ids = node.getAttribute("aria-labelledby") || "";
    if (ids.split(/\s+/).some(id => id && hasText(document.getElementById(id)))) return true;
    if (node.matches("input[type=submit],input[type=reset],input[type=button]")) return true;
    if (node.matches("select,textarea,input,[role=slider]")) return false;
    return hasText(node) || !!node.querySelector("img[alt]:not([alt=''])");
  }

  function sample() {
    const findings = [];
    const totals = {checked:0,namesToReview:0,smallTargets:0,solidPairs:0,
      lowContrast:0,manualContrast:0,duplicateIds:0,limited:false};
    const add = (el,reason) => {
      if (findings.length < 40) findings.push({el,reason});
    };
    const ids = new Set();
    for (const el of document.querySelectorAll("[id]")) {
      if (!el.id || local(el)) continue;
      if (ids.has(el.id)) totals.duplicateIds++;
      ids.add(el.id);
    }
    const selector = "a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=slider],[role=tab],[role=switch]";
    for (const el of document.querySelectorAll(selector)) {
      if (local(el) || el.matches(":disabled,[aria-disabled=true]") ||
          el.closest("[hidden],[aria-hidden=true],[inert]")) continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.right <= 0 ||
          rect.top >= innerHeight || rect.left >= innerWidth ||
          getComputedStyle(el).visibility !== "visible") continue;
      if (totals.checked >= 250) { totals.limited=true; break; }
      totals.checked++;
      const kind = el.tagName.toLowerCase();
      if (!named(el)) {
        totals.namesToReview++;
        add(el, "Check the accessible name of this " + kind);
      }
      const targets = [rect,...Array.from(el.labels || [],label => label.getBoundingClientRect())];
      if (!targets.some(r=>r.width >= 24 && r.height >= 24)) {
        totals.smallTargets++;
        add(el,"Check the target size of this " + kind);
      }
      const pair = textPair(el);
      if (!pair) totals.manualContrast++;
      else {
        totals.solidPairs++;
        if (pair.ratio < pair.threshold) {
          totals.lowContrast++;
          add(el,"Review this " + kind + " color pair (" + pair.ratio.toFixed(2) + " to 1)");
        }
      }
    }
    return {totals,findings};
  }
