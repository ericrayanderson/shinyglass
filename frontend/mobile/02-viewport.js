  let frame = 0;
  function viewport() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const view = window.visualViewport;
      const focus = doc.activeElement;
      const typing = focus && focus.matches("input,textarea,[contenteditable=true]");
      const hidden = view ? Math.max(0,innerHeight-view.height-view.offsetTop) : 0;
      const keyboard = phone.matches && typing && hidden > 90 && view.scale <= 1.05;
      root.classList.toggle("sg-keyboard",!!keyboard);
      root.style.setProperty("--sg-keyboard-inset",keyboard ? Math.round(hidden)+"px" : "0px");
      if (bar && bar.offsetHeight) {
        sync();
        const header = source.closest(".sg-nav-host");
        const top = header && header.offsetHeight + "px";
        if (top && root.style.getPropertyValue("--sg-header-height") !== top) {
          root.style.setProperty("--sg-header-height",top);
        }
        const height = bar.offsetHeight+"px";
        if (root.style.getPropertyValue("--sg-nav-height") !== height) {
          root.style.setProperty("--sg-nav-height",height);
        }
      }
    });
  }
  function compact(e) {
    if (!heading && !toolbar && !bar) return;
    const target = e.target === doc ? doc.scrollingElement : e.target;
    if (!target || (target !== doc.scrollingElement && !target.matches(".main,.tab-pane,.bslib-page-fill"))) return;
    // A wrapped title may lose several lines when the bar compacts. Size
    // its spacer once at the threshold, before the browser anchors scroll.
    const y = target.scrollTop;
    if (y > 56 && !root.classList.contains("sg-compact")) {
      const h = source && source.closest(".sg-nav-host");
      const full = h && h.offsetHeight;
      // 68 CSS pixels at standard type size, plus rounding allowance.
      const wrapped = full > 70;
      if (h) h.classList.toggle("sg-wrapped",wrapped);
      root.classList.add("sg-compact");
      if (wrapped) {
        h.style.setProperty("--sg-title-gap",Math.max(0,full-h.offsetHeight)+"px");
        // Measuring the shorter bar can anchor the document before its
        // spacer is set. Preserve the user's exact position in that case.
        if (target.scrollTop !== y) target.scrollTo({top:y,behavior:"instant"});
      }
    } else if (y < 12) root.classList.remove("sg-compact");
  }
  function refresh() {
    pending = 0;
    if (drawer && (!phone.matches || !drawer.aside.isConnected || drawer.aside.hidden ||
        !drawer.aside.parentElement.closest("body") || drawer.aside.closest(".tab-pane:not(.active)"))) release(false);
    if (drawer && doc.querySelector(".modal.show,.modal.in,dialog[open]")) close(false);
    adaptForm();
    heading = doc.querySelector(".sg-heading");
    if (options.sticky === "true") {
      const first = doc.querySelector(".sg-toolbar");
      if (toolbar && toolbar !== first) toolbar.classList.remove("sg-sticky");
      if (first && first !== toolbar) first.classList.add("sg-sticky");
      toolbar = first;
    }
    navigation();
    viewport();
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(refresh);
  }
  function init() {
    const config = doc.querySelector(".sg-mobile-options");
    // Only transform a page-level bar by default. Nested, multi-purpose
    // navigation and host application gestures are left alone.
    if (!config) selector = "body > nav.navbar .navbar-nav";
    options = config ? config.dataset : {navigation:"auto",sidebar:"sheet"};
    root.classList.toggle("sg-sidebar-sheets",options.sidebar === "sheet" &&
      typeof HTMLElement.prototype.showPopover === "function");
    refresh();
    // A fresh 576–767px window uses bslib's desktop defaults, even though
    // the page has already adopted a compact navigation bar.
    if (phone.matches && innerWidth >= 576) requestAnimationFrame(adaptSidebars);
    const mediaChange = () => { adaptSidebars(); schedule(); viewport(); };
    if (phone.addEventListener) phone.addEventListener("change",mediaChange);
    else phone.addListener(mediaChange);
    if (window.visualViewport) window.visualViewport.addEventListener("resize",viewport);
    window.addEventListener("resize",viewport,{passive:true});
    doc.addEventListener("focusin",viewport);
    doc.addEventListener("focusout",viewport);
    doc.addEventListener("scroll",compact,{capture:true,passive:true});
    // Changing direction can reset the document position without a scroll event.
    new MutationObserver(() => compact({target:doc})).observe(root,{attributeFilter:["dir"]});
    doc.addEventListener("touchstart",begin,{passive:true});
    doc.addEventListener("touchend",end,{passive:true});
    doc.addEventListener("touchcancel",() => {swipe=null;},{passive:true});
    doc.addEventListener("shown.bs.tab",sync);
    doc.addEventListener("bslib.sidebar",sidebarEvent);
    window.addEventListener("shinyglass:preferences",schedule);
    doc.addEventListener("invalid",e => {
      if (panel && panel.form.contains(e.target) && !drawer) panel.toggle.click();
    }, true);
    doc.addEventListener("keydown",dismiss);
    doc.addEventListener("pointerdown",dismiss);
    doc.addEventListener("focusin",dismiss);
    if (options.haptics === "true" && navigator.vibrate) {
      doc.addEventListener("pointerup",e => {
        if (e.pointerType === "touch" && e.isTrusted && e.target.closest("button:enabled,.nav-link,[role=switch]") &&
            !(api()._reducedMotion && api()._reducedMotion())) navigator.vibrate(8);
      });
    }
    const relevant = selector + ",.sg-toolbar,.sg-heading,.sg-drawer,.modal,dialog," + formSelector;
    function changed(node) {
      return node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant));
    }
    new MutationObserver(entries => {
      if (entries.some(e => e.target.closest(selector) || (e.type === "attributes" ?
          e.target.matches(".tab-pane,.sg-drawer,.modal,dialog") :
          [...e.addedNodes,...e.removedNodes].some(changed)))) schedule();
    }).observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","class"]});
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
