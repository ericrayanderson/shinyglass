
  function activeInGroup(group) {
    return group.querySelector(":scope > .active, :scope > [aria-selected='true'], :scope > [aria-pressed='true']") ||
      group.querySelector(".active, [aria-selected='true'], [aria-pressed='true'].btn") ||
      group.querySelector(":scope > .btn-primary:not([aria-pressed])");
  }

  function clearIndicator(group) {
    if (!group.classList.contains("glass-morph-group")) return;
    group.classList.remove("glass-morph-group");
    var stale = group.querySelector(":scope > .glass-morph-indicator");
    if (stale) {
      stopTransition(stale);
      stale.remove();
    }
  }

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
    // Absolute positioning starts inside the border. Convert the rendered
    // distance back to CSS pixels in a scaled phone preview or dashboard.
    if (!gr.width || !gr.height || !ar.width || !ar.height) {
      delete ind.dataset.ready;
      return;
    }
    var sx = Math.abs(group.offsetWidth - gr.width) > 1 ? group.offsetWidth / gr.width : 1;
    var sy = Math.abs(group.offsetHeight - gr.height) > 1 ? group.offsetHeight / gr.height : 1;
    var left = (ar.left - gr.left) * sx + group.scrollLeft - group.clientLeft;
    var top = (ar.top - gr.top) * sy + group.scrollTop - group.clientTop;
    var w = ar.width * sx;
    var h = ar.height * sy;
    var transform = "translate(" + left.toFixed(2) + "px, " + top.toFixed(2) + "px)";
    var width = w.toFixed(2) + "px";
    var height = h.toFixed(2) + "px";
    if (reducedMotion() || ind.dataset.ready !== "1") {
      stopTransition(ind);
      ind.style.transition = "none";
    }
    if (ind.dataset.ready === "1" && !reducedMotion() && ind.style.transform &&
        ind.style.transform !== transform && ind.animate) {
      // Stretch along the travel direction, then settle (spring feel).
      try {
        transition(ind,
          [{ scale: "1 1" }, { scale: "1.14 0.92", offset: 0.4 }, { scale: "1 1" }],
          360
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
        return clearIndicator(group);
      }
      var parentGroup = group.parentElement && group.parentElement.closest(MORPH_SELECTOR);
      if (parentGroup) return clearIndicator(group);
      var buttons = group.querySelectorAll(":scope > .btn, :scope > .nav-link, :scope > .nav-item, :scope > li, :scope > [role='tab']");
      if (buttons.length < 2 && !group.querySelector(".nav-link, .btn")) {
        return clearIndicator(group);
      }
      var active = activeInGroup(group);
      if (!active) return clearIndicator(group);
      if (!group.classList.contains("glass-morph-group")) group.classList.add("glass-morph-group");
      placeIndicator(group, active);
    });
  }

  function morphFromTrigger(panel, trigger) {
    if (!panel || !morphEnabled() || reducedMotion()) return;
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
      transition(panel,
        [
          { scale: "0.84", opacity: 0.42, filter: "blur(2px)" },
          { scale: "1", opacity: 1, filter: "blur(0px)" }
        ],
        320
      );
    } catch (err) { /* ignore */ }
  }

  function bindMenuMorph() {
    document.addEventListener("shown.bs.dropdown", function (e) {
      var root = e.target.closest(".dropdown,.btn-group,.dropup") || e.target;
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
