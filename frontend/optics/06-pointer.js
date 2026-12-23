
  function finePointer() {
    try {
      return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    } catch (e) {
      return false;
    }
  }

  function pointerSpecularEnabled(touch) {
    return flagEnabled("glassPointerSpecular", true) &&
      flagEnabled("glassSpecular", true) &&
      !reducedMotion() && (touch || finePointer()) && !document.hidden &&
      rootEl().dataset.sgLight !== "true";
  }

  function clearPointerLit() {
    if (pointerLit) {
      pointerLit.classList.remove("glass-pointer-lit");
      pointerLit.style.removeProperty("--glass-specular-x");
      pointerLit.style.removeProperty("--glass-specular-y");
      pointerLit = null;
    }
  }

  function paintPointer() {
    pointerFrame = 0;
    var e = pointerEvt;
    if (!e) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    if (now - pointerLast < 32) {
      pointerFrame = window.requestAnimationFrame(paintPointer);
      return;
    }
    pointerLast = now;
    pointerEvt = null;
    if (!pointerSpecularEnabled(e.pointerType === "touch")) { clearPointerLit(); return; }
    var t = e.target && e.target.closest ? e.target.closest(POINTER_SELECTOR) : null;
    if (t && t.closest("[data-glass-no-pointer-specular]")) t = null;
    if (t !== pointerLit) {
      clearPointerLit();
      if (!t) return;
      pointerLit = t;
      t.classList.add("glass-pointer-lit");
    }
    if (!t) return;
    var r = t.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    var x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
    var y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
    t.style.setProperty("--glass-specular-x", x.toFixed(1) + "%");
    t.style.setProperty("--glass-specular-y", y.toFixed(1) + "%");
  }

  function bindPointerSpecular() {
    if (pointerBound) return;
    pointerBound = true;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!flagEnabled("glassPointerSpecular", true)) return;
      pointerEvt = e;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintPointer);
    }, { passive: true });
    // One touch highlight, no tracking the finger during scroll.
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || !e.target.closest(".sg-lens") || !pointerSpecularEnabled(true)) return;
      pointerEvt = e;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintPointer);
    }, { passive: true });
    ["pointerup","pointercancel"].forEach(function (name) {
      document.addEventListener(name, function (e) {
        if (e.pointerType !== "touch") return;
        pointerEvt = null;
        clearPointerLit();
      }, { passive: true });
    });
    document.addEventListener("pointerleave", clearPointerLit, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
        pointerEvt = null;
        clearPointerLit();
      }
    });
  }
