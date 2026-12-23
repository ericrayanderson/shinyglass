
  // Only cancel animations owned by shinyglass. The same spring drives release,
  // the selection pill and anchored panels. Interrupted presses stay responsive.
  var transitions = new Map();
  var spring = "cubic-bezier(.2,.88,.26,1.11)";
  var easeOut = "cubic-bezier(.2,.75,.2,1)";

  function stopTransition(el) {
    var current = transitions.get(el);
    if (current) current.cancel();
    transitions.delete(el);
  }

  function transition(el, frames, duration, easing) {
    stopTransition(el);
    if (!el || !el.animate || reducedMotion() || document.hidden) return;
    try {
      var anim = el.animate(frames, { duration: duration, easing: easing || spring });
      transitions.set(el,anim);
      anim.onfinish = anim.oncancel = function () {
        if (transitions.get(el) === anim) transitions.delete(el);
      };
    } catch (e) { /* unsupported individual transform properties */ }
  }

  function stopTransitions() {
    transitions.forEach(function (anim) { anim.cancel(); });
    transitions.clear();
    if (pressedEl) {
      pressedEl.style.scale = pressedEl.style.rotate = "";
      pressedEl = null;
    }
  }

  function bindTransitions() {
    var media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (document.hidden || reducedMotion()) {
        stopTransitions();
        clearPointerLit();
      }
    }
    if (media.addEventListener) media.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("shinyglass:preferences",sync);
    window.addEventListener("blur",stopTransitions);
    // Leave the panel and its scroll position under Bootstrap's ownership.
    // A small directional entrance conveys context without replacing nodes.
    document.addEventListener("shown.bs.tab",function (e) {
      if (rootEl().dataset.glassDesign === "classic" && !e.target.closest(".sg-stack")) return;
      var hash = e.target.hash || e.target.getAttribute("data-bs-target") || "";
      if (hash.charAt(0) !== "#") return;
      var pane = document.getElementById(hash.slice(1));
      if (!pane || !pane.matches(".tab-pane")) return;
      var before = e.relatedTarget;
      var sign = (before && before.compareDocumentPosition(e.target) & 2) ? -1 : 1;
      if (getComputedStyle(pane).direction === "rtl") sign *= -1;
      transition(pane, [{ translate: (8*sign) + "px 0", opacity:.83 },
                        { translate:"0 0", opacity:1 }], 200, easeOut);
    });
    // Announce the actual new value just once. Only the visual position of
    // changed digits animates. Continuous server streams suppress the effect.
    var updates = new WeakMap();
    if (window.jQuery) window.jQuery(document).on("shiny:value.sgMotion", function (e) {
      var el = e.target;
      if (!el.closest || !el.closest(".sg-metric,.value-box-value,.sg-numeric")) return;
      var now = performance.now();
      var last = updates.get(el);
      updates.set(el, now);
      if (!last || now - last < 400 || reducedMotion()) return;
      transition(el, [{ translate:"0 .15em", opacity:.7 },{ translate:"0 0",opacity:1 }],220,easeOut);
    });
  }
