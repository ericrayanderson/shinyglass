// Keep Bootstrap's tab instances, sidebar
// inputs, form controls and focus state in their original locations.
(function () {
  "use strict";
  if (window.__shinyglassMobile) return;
  window.__shinyglassMobile = true;
  const doc = document;
  const root = doc.documentElement;
  // Select the mobile spacing scale before first paint. Waiting for DOM
  // readiness would move inputs after deferred controls and fonts mount.
  root.classList.add("sg-mobile");
  const phone = matchMedia("(max-width: 767.98px)");
  let selector = "nav.navbar .navbar-nav,.sg-stack .nav-tabs";
  const api = () => window.shinyglass || {};
  let options, source, links = [], bar, pending, toolbar, heading;
  let swipe, drawer;
  let pill, inlineHost;
  const safe = el => !(el.hidden || el.matches(".disabled,.d-none,.hidden,[aria-disabled='true']") ||
    el.style.display === "none");
  function current(el) {
    return el.matches(".active,[aria-selected='true']") || el.parentElement.matches(".active");
  }
  function sync() {
    if (!bar) return;
    links.forEach((el,i) => {
      const button = bar.children[i];
      const selected = current(el);
      if (selected) button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
      if (selected && phone.matches) {
        const left = button.offsetLeft;
        if (pill) {
          const width = button.offsetWidth + "px";
          const next = "translateX(" + left + "px)";
          if (pill.style.width !== width) pill.style.width = width;
          if (pill.style.transform !== next) pill.style.transform = next;
        }
        const x = left - (bar.clientWidth - button.offsetWidth)/2;
        bar.scrollLeft = x;
      }
    });
  }
  function activate(i) {
    const link = links[i];
    if (!link || !link.isConnected || !phone.matches) return;
    link.click();
    requestAnimationFrame(sync);
  }
  function resetBar() {
    if (inlineHost) {
      inlineHost.classList.remove("sg-tab-host");
      inlineHost = null;
    }
    if (bar) bar.remove();
    bar = pill = null;
    if (source) {
      source.classList.remove("sg-nav-source");
      const host = source.closest(".navbar");
      if (host) host.classList.remove("sg-nav-host");
    }
    links = [];
    source = null;
    root.classList.remove("sg-bottom-nav");
    root.style.removeProperty("--sg-nav-height");
  }
  function navigation() {
    if (options.navigation === "inline") return resetBar();
    const list = doc.querySelector(selector);
    if (!list || list.closest("[data-sg-material=plain],[data-glass-no-mobile]")) return resetBar();
    const host = list.closest(".navbar");
    if (host && (host.querySelectorAll(".navbar-nav").length > 1 ||
        host.querySelector(".nav-item.dropdown,.navbar-form,.navbar-text,.navbar-right"))) return resetBar();
    const navbar = list.closest(".navbar-collapse");
    if (navbar && [...navbar.children].some(child => child !== list && !child.matches("script,style"))) {
      return resetBar();
    }
    const items = [...list.children].filter(el => safe(el) && !el.matches(".glass-morph-indicator,script,style"));
    const tabs = items.map(li => li.querySelector(":scope > a[data-bs-toggle=tab],:scope > a[data-toggle=tab],:scope > button[role=tab]"));
    // Keep the normal navbar for menus, icon-only tabs and unsupported items.
    if (items.length < 2 || (items.length > 5 && options.navigation === "auto") ||
        tabs.some(el => !el || !safe(el) || !el.textContent.trim())) return resetBar();
    if (!phone.matches) {
      // A short tab list fits on an iPad in portrait. Keep the original
      // Bootstrap controls and let CSS wrap them for long translations.
      if (host && navbar && host === inlineHost) return;
      resetBar();
      if (host && navbar) {
        inlineHost = host;
        host.classList.add("sg-tab-host");
      }
      return;
    }
    const label = el => el.textContent.trim().replace(/\s+/g," ");
    if (source === list && tabs.length === links.length &&
        tabs.every((el,i) => links[i] === el && label(el) === bar.children[i].dataset.sgLabel)) return sync();
    resetBar();
    source = list;
    links = tabs;
    bar = doc.createElement("nav");
    bar.className = "sg-phone-nav";
    bar.setAttribute("aria-label",list.getAttribute("aria-label") || "Pages");
    tabs.forEach((tab,i) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = label(tab);
      button.dataset.sgLabel = label(tab);
      const icon = tab.querySelector("svg.sg-icon, svg.bi, i.fa, i.bi, i.fas, i.fa-solid, i.fa-regular, i.far");
      if (icon && !icon.querySelector("[id]")) {
        const copy = icon.cloneNode(true);
        copy.removeAttribute("id");
        copy.setAttribute("aria-hidden","true");
        button.prepend(copy);
      }
      if (tab.hash) button.setAttribute("aria-controls",tab.hash.slice(1));
      button.addEventListener("click", () => activate(i));
      bar.append(button);
    });
    pill = doc.createElement("span");
    pill.className = "sg-phone-selection";
    pill.setAttribute("aria-hidden","true");
    bar.append(pill);
    source.classList.add("sg-nav-source");
    if (host) host.classList.add("sg-nav-host");
    doc.body.append(bar);
    root.classList.add("sg-bottom-nav");
    sync();
  }

  // Drag a free area of a panel only. Leave horizontal charts, selection,
  // controls and the browser's screen-edge navigation alone.
  function begin(e) {
    swipe = null;
    if (!bar || options.swipe !== "true" || e.touches.length !== 1) return;
    const p = e.touches[0];
    if (p.clientX < 28 || p.clientX > innerWidth - 28) return;
    const panel = e.target.closest(".tab-pane.active");
    if (!panel || !links.some(a => a.hash === "#" + panel.id) ||
        e.target.closest("a,button,label,summary,table,input,select,textarea,[tabindex],svg,canvas,img,dialog,.sidebar,.html-widget,.shiny-plot-output,[contenteditable]")) return;
    for (let node = e.target; node && node !== panel; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth + 4 && /scroll|auto/.test(getComputedStyle(node).overflowX)) return;
    }
    swipe = [p.clientX,p.clientY];
  }
  function end(e) {
    if (!swipe || !bar || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - swipe[0];
    const dy = e.changedTouches[0].clientY - swipe[1];
    swipe = null;
    if (Math.abs(dx) < 78 || Math.abs(dx) < Math.abs(dy)*2 || String(window.getSelection())) return;
    const direction = getComputedStyle(bar).direction === "rtl" ? -1 : 1;
    const i = links.findIndex(current);
    if (i >= 0) activate(i - Math.sign(dx)*direction);
  }
  // Use the top layer to escape transformed and clipped layout containers.
  // The sidebar stays a child of bslib's layout, including during rotation.
  function release(restore) {
    if (!drawer) return;
    const {aside, toggle, button, original} = drawer;
    drawer = null;
    if (aside.matches(":popover-open")) aside.hidePopover();
    button.remove();
    for (const [name,value] of Object.entries(original)) {
      if (value == null) aside.removeAttribute(name);
      else aside.setAttribute(name,value);
    }
    aside.classList.remove("sg-drawer");
    if (restore && toggle.isConnected) toggle.focus({preventScroll:true});
  }
  function close(restore = true) {
    if (!drawer) return;
    const {aside,toggle} = drawer;
    if (!aside.parentElement.classList.contains("sidebar-collapsed")) toggle.click();
    release(restore);
  }
  function sheet(aside) {
    if (!phone.matches || options.sidebar !== "sheet" || !aside.showPopover ||
        aside.hidden || aside.hasAttribute("popover") || !aside.getClientRects().length ||
        !aside.parentElement.matches('.bslib-sidebar-layout[data-collapsible-mobile="true"]:not(.sidebar-collapsed)')) return;
    const toggle = aside.parentElement.querySelector(":scope > .collapse-toggle");
    if (!toggle || !toggle.getClientRects().length) return;
    if (drawer) close();
    const original = {};
    for (const name of ["popover","role","aria-label"]) original[name] = aside.getAttribute(name);
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "sg-drawer-close";
    button.textContent = "Done";
    button.addEventListener("click",() => close());
    const label = aside.querySelector(".sidebar-title");
    aside.setAttribute("popover","manual");
    // Treat the sheet as non-modal. Tab can move to the controls outside
    // it, in which case the sheet closes without changing the new focus.
    aside.setAttribute("role","dialog");
    if (!original["aria-label"]) aside.setAttribute("aria-label",label ? label.textContent : "Sidebar");
    aside.classList.add("sg-drawer");
    aside.prepend(button);
    drawer = {aside,toggle,button,original};
    try { aside.showPopover(); } catch (_) { release(false); return; }
    button.focus({preventScroll:true});
    if (api()._transition) api()._transition(aside,[{translate:"0 16%"},{translate:"0 0"}],310);
  }
  function sidebarEvent(e) {
    const aside = e.target;
    if (!aside.matches(".sidebar")) return;
    if (e.detail.open) sheet(aside);
    else if (drawer && drawer.aside === aside) release(true);
  }
  function dismiss(e) {
    if (!drawer || e.defaultPrevented) return;
    if (e.type === "keydown") {
      if (e.key !== "Escape" || e.target.closest(".selectize-control.dropdown-active,.dropdown.show,.modal.show,dialog[open]")) return;
      e.preventDefault();
      close();
      return;
    }
    if (!drawer.aside.contains(e.target) && !drawer.toggle.contains(e.target) &&
        !e.target.closest(".dropdown-menu,.selectize-dropdown,.datepicker,.popover,.modal,dialog")) close(false);
  }

  // Some bslib versions initialize a desktop sidebar once, then keep
  // it expanded across a breakpoint. Respect the page's phone default
  // on entry and restore the person's previous desktop choice on exit.
  const desktopState = new WeakMap();
  function adaptSidebars() {
    const sidebar = window.bslib && window.bslib.Sidebar;
    if (options.sidebar !== "sheet" || !sidebar || !sidebar.getInstance) return;
    if (drawer && !phone.matches) release(false);
    const selector = '.bslib-sidebar-layout[data-collapsible-mobile="true"][data-collapsible-desktop="true"]';
    doc.querySelectorAll(selector).forEach(layout => {
      if (layout.closest("[data-glass-no-mobile]") ||
          !["closed","close"].includes(layout.dataset.openMobile)) return;
      const instance = sidebar.getInstance(layout);
      if (!instance || typeof instance.toggle !== "function") return;
      const open = !layout.classList.contains("sidebar-collapsed");
      if (phone.matches) desktopState.set(layout,open);
      const next = phone.matches ? false :
        (desktopState.get(layout) ?? layout.dataset.openDesktop === "open");
      if (open === next) return;
      const focused = layout.querySelector(":scope > .sidebar")?.contains(doc.activeElement);
      instance.toggle(next ? "open" : "close",true);
      if (!next && focused) layout.querySelector(":scope > .collapse-toggle")?.focus({preventScroll:true});
    });
  }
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
      if (bar) {
        sync();
        const height = Math.ceil(bar.offsetHeight + 20)+"px";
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
    if (target.scrollTop > 56) root.classList.add("sg-compact");
    if (target.scrollTop < 12) root.classList.remove("sg-compact");
  }
  function refresh() {
    pending = 0;
    if (drawer && (!phone.matches || !drawer.aside.isConnected || drawer.aside.hidden ||
        !drawer.aside.parentElement.closest("body") || drawer.aside.closest(".tab-pane:not(.active)"))) release(false);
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
    doc.addEventListener("touchstart",begin,{passive:true});
    doc.addEventListener("touchend",end,{passive:true});
    doc.addEventListener("touchcancel",() => {swipe=null;},{passive:true});
    doc.addEventListener("shown.bs.tab",sync);
    doc.addEventListener("bslib.sidebar",sidebarEvent);
    doc.addEventListener("keydown",dismiss);
    doc.addEventListener("pointerdown",dismiss);
    doc.addEventListener("focusin",dismiss);
    let dragStart;
    doc.addEventListener("touchstart",e => {
      dragStart = drawer && e.target.closest(".sg-drawer :is(.sidebar-title,.sg-drawer-close)") &&
        e.touches.length === 1 ? e.touches[0].clientY : null;
    },{passive:true});
    doc.addEventListener("touchend",e => {
      if (dragStart != null && e.changedTouches.length && e.changedTouches[0].clientY - dragStart > 80) close();
      dragStart = null;
    },{passive:true});
    if (options.haptics === "true" && navigator.vibrate) {
      doc.addEventListener("pointerup",e => {
        if (e.pointerType === "touch" && e.isTrusted && e.target.closest("button:enabled,.nav-link,[role=switch]") &&
            !(api()._reducedMotion && api()._reducedMotion())) navigator.vibrate(8);
      });
    }
    const relevant = selector + ",.sg-toolbar,.sg-heading,.sg-drawer";
    function changed(node) {
      return node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant));
    }
    new MutationObserver(entries => {
      if (entries.some(e => e.target.closest(selector) || (e.type === "attributes" ?
          e.target.matches(".tab-pane,.sg-drawer") :
          [...e.addedNodes,...e.removedNodes].some(changed)))) schedule();
    }).observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","class"]});
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
