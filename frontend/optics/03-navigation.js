
  function placeIndicator(group, active) {
    if (!active) return;
    var ind = group.querySelector(":scope > .glass-morph-indicator");
    if (!ind) {
      ind = document.createElement("span");
      ind.className = "glass-morph-indicator";
      ind.setAttribute("aria-hidden", "true");
      group.appendChild(ind);
    }
    if (getComputedStyle(group).position === "static") {
      group.style.position = "relative";
    }
    var gr = group.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    var left = ar.left - gr.left + group.scrollLeft;
    var top = ar.top - gr.top + group.scrollTop;
    var w = Math.max(0, ar.width);
    var h = Math.max(0, ar.height);
    var transform = "translate(" + left.toFixed(2) + "px, " + top.toFixed(2) + "px)";
    var width = w.toFixed(2) + "px";
    var height = h.toFixed(2) + "px";
    if (reducedMotion() || ind.dataset.ready !== "1") {
      ind.style.transition = "none";
    }
    if (ind.dataset.ready === "1" && !reducedMotion() && ind.style.transform &&
        ind.style.transform !== transform && ind.animate) {
      // Stretch along the travel direction, then settle (spring feel).
      try {
        ind.animate(
          [{ scale: "1 1" }, { scale: "1.14 0.92", offset: 0.4 }, { scale: "1 1" }],
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", composite: "add" }
        );
      } catch (e) { /* ignore */ }
    }
    if (ind.style.width !== width) ind.style.width = width;
    if (ind.style.height !== height) ind.style.height = height;
    if (ind.style.transform !== transform) ind.style.transform = transform;
    if (!reducedMotion() && ind.style.transition === "none" && ind.dataset.ready === "1") {
      ind.style.transition = "";
    }
    if (ind.dataset.ready !== "1" || reducedMotion()) {
      // Commit the jump before restoring the spring.
      void ind.offsetWidth;
      if (!reducedMotion()) ind.style.transition = "";
      ind.dataset.ready = "1";
    }
  }

  function syncMorph() {
    if (!document.body) return;
    var groups = Array.prototype.slice.call(document.querySelectorAll(MORPH_SELECTOR));
    groups.forEach(function (group) {
      if (!morphEnabled() || group.closest("[data-glass-no-morph]")) {
        group.classList.remove("glass-morph-group");
        var stale = group.querySelector(":scope > .glass-morph-indicator");
        if (stale) stale.remove();
        return;
      }
      var parentGroup = group.parentElement && group.parentElement.closest(MORPH_SELECTOR);
      if (parentGroup) return;
      var buttons = group.querySelectorAll(":scope > .btn, :scope > .nav-link, :scope > .nav-item, :scope > li, :scope > [role='tab']");
      if (buttons.length < 2 && !group.querySelector(".nav-link, .btn")) {
        return;
      }
      var active = activeInGroup(group);
      if (!active) return;
      if (!group.classList.contains("glass-morph-group")) group.classList.add("glass-morph-group");
      placeIndicator(group, active);
    });
  }

  function morphFromTrigger(panel, trigger) {
    if (!panel || !morphEnabled() || reducedMotion()) return;
    if (panel.dataset.glassMorphed === "1") return;
    panel.dataset.glassMorphed = "1";
    var origin = "50% 0%";
    try {
      if (trigger && panel.getBoundingClientRect) {
        var tr = trigger.getBoundingClientRect();
        var pr = panel.getBoundingClientRect();
        if (pr.width > 1 && pr.height > 1) {
          var x = ((tr.left + tr.width / 2) - pr.left) / pr.width * 100;
          var y = ((tr.top + tr.height / 2) - pr.top) / pr.height * 100;
          x = Math.max(0, Math.min(100, x));
          y = Math.max(0, Math.min(100, y));
          origin = x.toFixed(1) + "% " + y.toFixed(1) + "%";
        }
      }
    } catch (e) { /* ignore */ }
    panel.style.transformOrigin = origin;
    try {
      panel.animate(
        [
          { scale: "0.84", opacity: 0.42, filter: "blur(2px)" },
          { scale: "1", opacity: 1, filter: "blur(0px)" }
        ],
        { duration: 480, easing: "cubic-bezier(0.16, 1.18, 0.3, 1)" }
      );
    } catch (err) { /* ignore */ }
    window.setTimeout(function () {
      delete panel.dataset.glassMorphed;
    }, 520);
  }

  function bindMenuMorph() {
    document.addEventListener("shown.bs.dropdown", function (e) {
      var root = e.target;
      if (!root || !root.querySelector) return;
      var menu = root.querySelector(".dropdown-menu");
      var trigger = root.querySelector("[data-bs-toggle='dropdown'], .dropdown-toggle") || root;
      morphFromTrigger(menu, trigger);
    }, true);
    document.addEventListener("shown.bs.popover", function (e) {
      var tip = null;
      try {
        var Pop = window.bootstrap && window.bootstrap.Popover;
        var inst = Pop && Pop.getInstance(e.target);
        tip = inst && (inst.tip || inst._element && inst.tip);
      } catch (err) { /* ignore */ }
      if (!tip) tip = document.querySelector(".popover.show");
      morphFromTrigger(tip, e.target);
    }, true);
    // show fires before the slide. scale is separate from Bootstrap's
    // translate, so the panel still enters from its edge and grows from
    // the trigger when one is known.
    document.addEventListener("show.bs.offcanvas", function (e) {
      var panel = e.target;
      if (!panel || !panel.classList || !panel.classList.contains("offcanvas")) return;
      morphFromTrigger(panel, e.relatedTarget || null);
    }, true);
  }

  function syncChatMessages(scroller) {
    var top = scroller.scrollTop > 8;
    var gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    var bottom = gap > 24;
    var page = scroller.closest ? scroller.closest("shiny-chat-page") : null;
    var root = scroller.closest ? scroller.closest("shiny-chat-container") : null;
    var header = page && page.querySelector(".shiny-chat-page-header");
    var composer = root && root.querySelector(".shiny-chat-composer, .shiny-chat-input");
    if (header) header.classList.toggle("glass-scroll-edge", top);
    if (composer) composer.classList.toggle("glass-scroll-edge", bottom);
    scroller.classList.toggle("glass-scroll-edge-top", top);
    scroller.classList.toggle("glass-scroll-edge-bottom", bottom);
  }
