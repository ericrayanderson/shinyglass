
  function syncOffcanvasBody(body) {
    var overflowing = body.scrollHeight > body.clientHeight + 2;
    body.classList.toggle("glass-overflowing", overflowing);
    var host = body.closest ? body.closest(".offcanvas") : null;
    if (host) host.classList.toggle("glass-scroll-edge", body.scrollTop > 8);
  }

  function syncOpenScrollers() {
    if (!flagEnabled("glassScrollEdge", true)) return;
    var nodes = document.querySelectorAll(".shiny-chat-messages, .offcanvas-body");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var t = nodes[i];
      if (t.classList.contains("shiny-chat-messages")) syncChatMessages(t);
      if (t.classList.contains("offcanvas-body")) syncOffcanvasBody(t);
    }
  }

  function bindScrollEdges() {
    var queued = false;
    function kick() {
      if (queued) return;
      queued = true;
      var raf = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
      raf(function () {
        queued = false;
        syncOpenScrollers();
      });
    }
    document.addEventListener("scroll", function (e) {
      if (!flagEnabled("glassScrollEdge", true)) return;
      var t = e.target;
      if (!t || !t.classList) return;
      if (t.classList.contains("shiny-chat-messages")) {
        syncChatMessages(t);
        return;
      }
      if (t.classList.contains("offcanvas-body")) {
        syncOffcanvasBody(t);
        return;
      }
      // Page-level scroll (not the chat transcript, which lives on
      // .shiny-chat-messages) still fades a header that sits over it.
      if (t.classList.contains("shiny-chat-page-main") && t.scrollHeight > t.clientHeight + 2) {
        var host = t.closest ? t.closest("shiny-chat-page") : null;
        var bar = host && host.querySelector(".shiny-chat-page-header");
        if (bar) bar.classList.toggle("glass-scroll-edge", t.scrollTop > 8);
      }
    }, true);
    if (window.MutationObserver && document.documentElement) {
      var obs = new MutationObserver(kick);
      obs.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener("resize", kick);
    document.addEventListener("shown.bs.offcanvas", kick, true);
    kick();
  }

  function releasePress() {
    var el = pressedEl;
    pressedEl = null;
    if (!el) return;
    var rot = el.style.rotate || "0deg";
    el.style.scale = "";
    el.style.rotate = "";
    if (reducedMotion() || !pressEnabled()) return;
    try {
      el.animate(
        [
          { scale: "0.965", rotate: rot },
          { scale: "1.018", rotate: "0deg", offset: 0.62 },
          { scale: "1", rotate: "0deg" }
        ],
        { duration: 460, easing: "cubic-bezier(0.2, 0.85, 0.25, 1.12)" }
      );
    } catch (err) { /* ignore */ }
  }

  function coarsePointer() {
    try {
      var root = document.documentElement;
      if (root && root.getAttribute("data-glass-pointer") === "coarse") return true;
      return window.matchMedia("(pointer: coarse)").matches;
    } catch (e) {
      return false;
    }
  }

  function tippyOpen(inst) {
    if (!inst || !inst.state) return false;
    // tippy 4 reports isVisible. Later tippy reports isShown.
    return !!(inst.state.isShown || inst.state.isVisible);
  }

  function hideTippy(inst) {
    try {
      if (tippyOpen(inst)) inst.hide();
    } catch (e) { /* ignore */ }
  }

  function pointInRect(x, y, rect) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function closeTippyTrigger(trigger) {
    if (trigger && trigger._tippy) hideTippy(trigger._tippy);
  }

  function closePopoverEl(popEl) {
    if (!popEl) return;
    var pid = popEl.getAttribute("id");
    var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
    try {
      var Pop = window.bootstrap && window.bootstrap.Popover;
      var pinst = Pop && trig && Pop.getInstance(trig);
      if (pinst) pinst.hide();
      else popEl.classList.remove("show");
    } catch (err) { /* ignore */ }
  }

  function dropMenuOwner(node) {
    var cur = node;
    while (cur && cur !== document.body) {
      if (cur.classList && cur.classList.contains("drop-menu-input")) return cur;
      if (cur.id) {
        var owner = document.querySelector('.drop-menu-input[data-template="' + cur.id + '"]');
        if (owner) return owner;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function hideDropMenu(menu) {
    if (!menu) return;
    var id = menu.getAttribute("data-target");
    var trigger = id && document.getElementById(id);
    closeTippyTrigger(trigger);
  }

  function makeOverlayClose(onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-close glass-overlay-close";
    btn.setAttribute("aria-label", "Close");
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      onClick(ev);
    });
    return btn;
  }

  // Settings drop menus and bslib popovers get a glass close control and
  // dismiss when the pointer goes up outside the panel.
  function ensureOverlayClose() {
    var menus = document.querySelectorAll(".drop-menu-input");
    var i;
    for (i = 0; i < menus.length; i++) {
      var menu = menus[i];
      var tid = menu.getAttribute("data-template");
      var template = tid && document.getElementById(tid);
      if (!template || template.querySelector(".glass-overlay-close")) continue;
      var bar = document.createElement("div");
      bar.className = "glass-overlay-header";
      bar.appendChild(makeOverlayClose(function (ev) {
        hideDropMenu(dropMenuOwner(ev.currentTarget));
      }));
      template.insertBefore(bar, template.firstChild);
    }
    var pops = document.querySelectorAll(".popover");
    var j;
    for (j = 0; j < pops.length; j++) {
      var pop = pops[j];
      var header = pop.querySelector(".popover-header");
      if (header) header.classList.add("glass-overlay-header");
      // bslib already mounts a tiny absolute close control in the body.
      // Grow that one. A second button sits underneath it and never receives the tap.
      var native = pop.querySelector(".btn-close:not(.glass-overlay-close)") || pop.querySelector(".btn-close");
      var extras = pop.querySelectorAll(".glass-overlay-close");
      var k;
      if (native) {
        native.classList.add("glass-overlay-close");
        for (k = 0; k < extras.length; k++) {
          if (extras[k] !== native) extras[k].remove();
        }
        continue;
      }
      if (pop.querySelector(".glass-overlay-close")) continue;
      if (!header) {
        header = document.createElement("div");
        header.className = "popover-header glass-overlay-header";
        var body = pop.querySelector(".popover-body");
        if (body) pop.insertBefore(header, body);
        else pop.insertBefore(header, pop.firstChild);
      }
      header.appendChild(makeOverlayClose(function (ev) {
        closePopoverEl(ev.currentTarget.closest(".popover"));
      }));
    }
  }

  function dismissChatMenus(target, e) {
    var pages = document.querySelectorAll("shiny-chat-page[data-mobile-menu-open]");
    var i;
    for (i = 0; i < pages.length; i++) {
      var chat = pages[i];
      var aside = chat.querySelector(".shiny-chat-page-sidebar");
      var toggle = chat.querySelector(".shiny-chat-page-sidebar-toggle");
      if (aside && (aside.contains(target) || pointInRect(e.clientX, e.clientY, aside.getBoundingClientRect()))) continue;
      if (toggle && (toggle.contains(target) || pointInRect(e.clientX, e.clientY, toggle.getBoundingClientRect()))) continue;
      var closeBtn = chat.querySelector(".shiny-chat-page-sidebar-close");
      if (closeBtn) closeBtn.click();
      else chat.removeAttribute("data-mobile-menu-open");
    }
  }

  function dismissMobileSidebars(target, e) {
    var wide = false;
    try {
      wide = window.matchMedia("(min-width: 576px)").matches;
    } catch (err) { wide = false; }
    if (wide) return;
    var layouts = document.querySelectorAll('.bslib-sidebar-layout[data-collapsible-mobile="true"]:not(.sidebar-collapsed)');
    var i;
    for (i = 0; i < layouts.length; i++) {
      var layout = layouts[i];
      var sidebar = layout.querySelector(":scope > .sidebar");
      var toggle = layout.querySelector(":scope > .collapse-toggle");
      if (!toggle) continue;
      if (toggle.contains(target) || pointInRect(e.clientX, e.clientY, toggle.getBoundingClientRect())) continue;
      if (sidebar && (sidebar.contains(target) || pointInRect(e.clientX, e.clientY, sidebar.getBoundingClientRect()))) continue;
      toggle.click();
    }
  }

  // Second tap on a Settings drop menu or bslib popover closes it. A tap
  // or click outside the panel closes it on coarse and fine pointers.
  function bindOverlayDismiss() {
    // Swallow only the click from the tap that closed the panel. A later
    // tap (its pointerdown is newer than that pointerup) still opens it,
    // even if the first click is delivered late.
    var arm = null;
    document.addEventListener("pointerdown", function (e) {
      if (arm && e.timeStamp > arm.upTs) arm.olderThan = e.timeStamp;
    }, true);
    document.addEventListener("pointerup", function (e) {
      if (e.button != null && e.button !== 0) return;
      var target = e.target;
      if (!target || !target.closest) return;
      if (target.closest(".glass-overlay-close")) return;
      var coarse = coarsePointer();
      var x = e.clientX;
      var y = e.clientY;
      var closedOnTrigger = false;
      var menus = document.querySelectorAll(".drop-menu-input");
      var i;
      for (i = 0; i < menus.length; i++) {
        var id = menus[i].getAttribute("data-target");
        var trigger = id && document.getElementById(id);
        var inst = trigger && trigger._tippy;
        if (!tippyOpen(inst)) continue;
        var pop = inst.popper;
        var onTrigger = trigger.contains(target) || pointInRect(x, y, trigger.getBoundingClientRect());
        var onPop = pop && (pop === target || pop.contains(target));
        if (onPop) continue;
        // Fine pointers let the trigger's own click toggle the menu.
        if (onTrigger && !coarse) continue;
        hideTippy(inst);
        if (onTrigger) closedOnTrigger = true;
      }
      var pops = document.querySelectorAll(".popover.show");
      var j;
      for (j = 0; j < pops.length; j++) {
        var popEl = pops[j];
        if (popEl.contains(target)) continue;
        var pid = popEl.getAttribute("id");
        var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
        var onTrig = false;
        if (trig) {
          onTrig = trig.contains(target) || pointInRect(x, y, trig.getBoundingClientRect());
        }
        if (onTrig && !coarse) continue;
        closePopoverEl(popEl);
        if (onTrig) closedOnTrigger = true;
      }
      dismissChatMenus(target, e);
      dismissMobileSidebars(target, e);
      if (closedOnTrigger) {
        var stamp = e.timeStamp;
        arm = { upTs: stamp, olderThan: Infinity };
        window.setTimeout(function () {
          if (arm && arm.upTs === stamp) arm = null;
        }, 700);
      }
    }, true);
    document.addEventListener("shown.bs.popover", function () {
      ensureOverlayClose();
    }, true);
    // Escape closes open Settings drop menus and bslib popovers and returns
    // focus to the control that opened them. An open selectize list inside
    // the panel takes the first Escape.
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" && e.key !== "Esc") return;
      var target = e.target;
      var sel = target && target.closest && target.closest(".selectize-control");
      if (sel && sel.querySelector(".selectize-input.dropdown-active")) return;
      var returnTo = null;
      var menus = document.querySelectorAll(".drop-menu-input");
      var i;
      for (i = 0; i < menus.length; i++) {
        var id = menus[i].getAttribute("data-target");
        var trigger = id && document.getElementById(id);
        var inst = trigger && trigger._tippy;
        if (!tippyOpen(inst)) continue;
        hideTippy(inst);
        if (!returnTo) returnTo = trigger;
      }
      var pops = document.querySelectorAll(".popover.show");
      var j;
      for (j = 0; j < pops.length; j++) {
        var pid = pops[j].getAttribute("id");
        var trig = pid && document.querySelector('[aria-describedby="' + pid + '"]');
        closePopoverEl(pops[j]);
        if (!returnTo && trig) returnTo = trig;
      }
      if (returnTo && typeof returnTo.focus === "function") {
        try {
          returnTo.focus({ preventScroll: true });
        } catch (err) {
          returnTo.focus();
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (!arm) return;
      // Clicks from the closing tap are older than the next pointerdown.
      if (e.timeStamp + 1 < arm.olderThan) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }
