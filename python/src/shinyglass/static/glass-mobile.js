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
  // Late fonts and wrapping translations change tab geometry without
  // resizing the viewport. Never observe the animated selection itself.
  const tabSize = window.ResizeObserver && new ResizeObserver(viewport);
  const tabContent = new MutationObserver(schedule);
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
  // Only remember the page scroll for a top-level phone tab. Nested
  // navsets and scrollable panels retain the host's own behavior.
  const positions = new WeakMap();
  function activate(i) {
    const link = links[i];
    if (!link || !link.isConnected || !phone.matches) return;
    const page = source.closest(".sg-nav-host");
    const previous = links.find(current);
    if (page && previous) positions.set(previous,scrollY);
    link.click();
    requestAnimationFrame(() => {
      sync();
      if (page && current(link) && link.isConnected && phone.matches) {
        window.scrollTo({top: previous === link ? 0 : positions.get(link) || 0, behavior:"instant"});
      }
    });
  }
  function resetBar() {
    if (inlineHost) {
      inlineHost.classList.remove("sg-tab-host");
      inlineHost = null;
    }
    if (bar) {
      if (tabSize) tabSize.disconnect();
      tabContent.disconnect();
      bar.remove();
    }
    bar = pill = null;
    if (source) {
      source.classList.remove("sg-nav-source");
      const host = source.closest(".navbar");
      if (host) {
        host.classList.remove("sg-nav-host","sg-wrapped");
        host.style.removeProperty("--sg-title-gap");
      }
    }
    links = [];
    source = null;
    root.classList.remove("sg-bottom-nav");
    root.style.removeProperty("--sg-nav-height");
    root.style.removeProperty("--sg-header-height");
  }
  // SVG titles, descriptions and hidden glyphs belong to the icon. In
  // particular, a title alone does not make an icon-only tab a text tab.
  function label(tab) {
    let value = "";
    const walker = doc.createTreeWalker(tab,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (!text.parentElement.closest("svg,script,style,[aria-hidden='true']")) value += text.data;
    }
    return value.trim().replace(/\s+/g," ");
  }
  const captions = new WeakMap();
  function caption(button,tab,text) {
    const icon = tab.querySelector("svg, i.fa, i.bi, i.fas, i.fa-solid, i.fa-regular, i.far");
    const name = tab.getAttribute("aria-label");
    const key = JSON.stringify([text,name,tab.hash,icon && icon.outerHTML]);
    if (captions.get(button) === key) return;
    captions.set(button,key);
    button.textContent = text;
    if (name) button.setAttribute("aria-label",name);
    else button.removeAttribute("aria-label");
    if (tab.hash) button.setAttribute("aria-controls",tab.hash.slice(1));
    else button.removeAttribute("aria-controls");
    // Leave complex widgets, interactive SVGs and local ID references alone.
    if (icon && !icon.querySelector("[id],a,script,style,foreignObject,[tabindex]")) {
      const copy = icon.cloneNode(true);
      copy.removeAttribute("id");
      copy.removeAttribute("tabindex");
      copy.removeAttribute("aria-labelledby");
      copy.setAttribute("aria-hidden","true");
      copy.querySelectorAll("title,desc").forEach(el => el.remove());
      button.prepend(copy);
    }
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
        tabs.some(el => !el || !safe(el))) return resetBar();
    const names = tabs.map(label);
    if (names.some(name => !name)) return resetBar();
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
    if (source === list && tabs.length === links.length && tabs.every((el,i) => links[i] === el)) {
      tabs.forEach((tab,i) => caption(bar.children[i],tab,names[i]));
      return sync();
    }
    resetBar();
    source = list;
    links = tabs;
    bar = doc.createElement("nav");
    bar.className = "sg-phone-nav";
    bar.setAttribute("aria-label",list.getAttribute("aria-label") || copy("pages"));
    tabs.forEach((tab,i) => {
      const button = doc.createElement("button");
      button.type = "button";
      caption(button,tab,names[i]);
      button.addEventListener("click", () => activate(i));
      bar.append(button);
    });
    pill = doc.createElement("span");
    pill.className = "sg-phone-selection";
    pill.setAttribute("aria-hidden","true");
    bar.append(pill);
    source.classList.add("sg-nav-source");
    tabContent.observe(source,{subtree:true,characterData:true,attributes:true,
      attributeFilter:["aria-label","aria-disabled","href","d"]});
    if (host) host.classList.add("sg-nav-host");
    doc.body.append(bar);
    if (tabSize) {
      tabSize.observe(bar);
      if (host) tabSize.observe(host);
      bar.querySelectorAll("button").forEach(el => tabSize.observe(el));
    }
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

  function copy(key) {
    const locale = (root.lang || navigator.language || "").split("-")[0].toLowerCase();
    const terms = {
      en:["Controls","Close","Sheet size","Sidebar","Pages"],
      ar:["عناصر التحكم","إغلاق","حجم اللوحة","الشريط الجانبي","الصفحات"],
      de:["Steuerung","Schließen","Größe","Seitenleiste","Seiten"],
      es:["Controles","Cerrar","Tamaño","Barra lateral","Páginas"],
      fr:["Réglages","Fermer","Taille","Barre latérale","Pages"],
      it:["Controlli","Chiudi","Dimensioni","Barra laterale","Pagine"],
      ja:["設定","閉じる","サイズ","サイドバー","ページ"],
      ko:["설정","닫기","크기","사이드바","페이지"],
      nl:["Bediening","Sluit","Grootte","Navigatiekolom","Pagina’s"],
      pt:["Controles","Fechar","Tamanho","Barra lateral","Páginas"],
      zh:["控制","关闭","大小","侧边栏","页面"]
    };
    return (terms[locale] || terms.en)[["controls","close","resize","sidebar","pages"].indexOf(key)];
  }

  // Shiny's sidebarLayout() predates bslib and has no collapse control.
  // Enhance the exact pair of top-level landmarks only. Leave nested
  // layouts, hand-built columns and permanently inline forms untouched.
  const formSelector = "form.well:is([role=complementary],.sg-panel)";
  let panel, serial = 0;
  function sidebarForm() {
    if (!phone.matches || options.sidebar !== "sheet" || !HTMLElement.prototype.showPopover ||
        root.dataset.glassDesign !== "adaptive") return;
    const forms = doc.querySelectorAll("body > :is(.container,.container-fluid) > .row > [class*='col-'] > " + formSelector);
    if (forms.length !== 1) return;
    const form = forms[0], column = form.parentElement, row = column.parentElement;
    if (form.closest("[data-glass-no-mobile],[data-sg-material=plain],[hidden]") ||
        !form.querySelector(".shiny-input-container") ||
        row.children.length !== 2 || column.children.length !== 1 ||
        !row.querySelector(":scope > [role=main]") ||
        (form.hasAttribute("popover") && (!drawer || drawer.aside !== form))) return;
    return form;
  }
  function undoPanel() {
    if (!panel) return;
    const {form,column,toggle,heading,assigned} = panel;
    if (drawer && drawer.aside === form) release(false);
    toggle.remove();
    if (heading) heading.classList.remove("sg-panel-heading");
    if (assigned && form.id === assigned) form.removeAttribute("id");
    column.classList.remove("sg-panel-column");
    form.classList.remove("sg-panel");
    panel = null;
  }
  function adaptForm() {
    const form = sidebarForm();
    if (panel && (form !== panel.form || !panel.toggle.isConnected)) undoPanel();
    if (!form || panel || !form.getClientRects().length) return;
    const column = form.parentElement, row = column.parentElement;
    const before = row.previousElementSibling;
    const heading = before && before.matches("h1:not([id]),h2:not([id])") ? before : null;
    const toggle = doc.createElement("button");
    toggle.type = "button";
    toggle.className = "sg-panel-toggle";
    toggle.textContent = form.getAttribute("aria-label") || copy("controls");
    toggle.setAttribute("aria-expanded","false");
    toggle.setAttribute("aria-haspopup","dialog");
    let assigned;
    if (!form.id) {
      do { assigned = "sg-panel-" + (++serial); } while (doc.getElementById(assigned));
      form.id = assigned;
    }
    toggle.setAttribute("aria-controls",form.id);
    if (heading) {
      heading.classList.add("sg-panel-heading");
      heading.append(toggle);
    } else row.before(toggle);
    panel = {form,column,toggle,heading,assigned};
    const focused = form.contains(doc.activeElement) && doc.activeElement;
    column.classList.add("sg-panel-column");
    form.classList.add("sg-panel");
    toggle.addEventListener("click",() => {
      if (drawer && drawer.aside === form) close();
      else present(form,toggle,true);
    });
    if (focused) {
      present(form,toggle,true);
      focused.focus({preventScroll:true});
    }
  }

  // A real grabber cycles between medium and fitted heights. Keyboard and
  // assistive technology users can perform the same action as a drag.
  function sizeControl(aside,header,dismiss = close) {
    const grip = doc.createElement("button");
    grip.type = "button";
    grip.className = "sg-grip";
    grip.setAttribute("aria-label",copy("resize"));
    grip.setAttribute("aria-expanded","true");
    grip.hidden = aside.tagName !== "DIALOG" && aside.offsetHeight < innerHeight * .55;
    header.append(grip);
    let start, last = 0, moved = false;
    function resize(half) {
      const y = aside.getBoundingClientRect().top;
      aside.style.removeProperty("--sg-pull");
      aside.classList.toggle("sg-half",half);
      grip.setAttribute("aria-expanded",String(!half));
      const delta = y - aside.getBoundingClientRect().top;
      if (delta && api()._transition) api()._transition(aside,[{translate:"0 "+delta+"px"},{translate:"0 0"}],305);
    }
    grip.addEventListener("click",e => {
      if (!moved || !e.detail) resize(!aside.classList.contains("sg-half"));
      moved = false;
    });
    header.addEventListener("pointerdown",e => {
      if (!phone.matches || !e.isPrimary || e.button || e.target.closest("button:not(.sg-grip),a,input,select")) return;
      // Avoid native image dragging through a moving top-layer sheet.
      // Otherwise the browser can issue pointercancel on the very first move.
      if (e.pointerType === "mouse" && e.cancelable) e.preventDefault();
      if (e.target === grip) grip.focus({preventScroll:true});
      start = e.clientY;
      last = 0;
      moved = false;
      e.target.setPointerCapture(e.pointerId);
    });
    header.addEventListener("pointermove",e => {
      if (start == null || !e.isPrimary) return;
      last = e.clientY - start;
      if (Math.abs(last) < 5 && !moved) return;
      moved = true;
      if (!api()._reducedMotion || !api()._reducedMotion()) {
        aside.style.setProperty("--sg-pull",Math.max(0,last)+"px");
      }
    });
    function finish(e) {
      if (start == null || !e.isPrimary) return;
      start = null;
      if (!moved) return;
      const half = aside.classList.contains("sg-half");
      if (e.type === "pointercancel") resize(half);
      else if (last > 80 && (half || grip.hidden || last > innerHeight*.38)) dismiss();
      else resize(last < -44 ? false : last > 44 && !grip.hidden || half);
    }
    header.addEventListener("pointerup",finish);
    header.addEventListener("pointercancel",finish);
    return grip;
  }
  window.shinyglass = window.shinyglass || {};
  window.shinyglass._sizeControl = sizeControl;
  // Use the top layer to escape transformed and clipped layout containers.
  // The sidebar stays a child of bslib's layout, including during rotation.
  function release(restore) {
    if (!drawer) return;
    const {aside, toggle, header, original, form} = drawer;
    drawer = null;
    if (aside.matches(":popover-open")) aside.hidePopover();
    header.remove();
    if (form) toggle.setAttribute("aria-expanded","false");
    for (const [name,value] of Object.entries(original)) {
      if (value == null) aside.removeAttribute(name);
      else aside.setAttribute(name,value);
    }
    aside.classList.remove("sg-drawer","sg-half");
    aside.style.removeProperty("--sg-pull");
    if (restore && toggle.isConnected) toggle.focus({preventScroll:true});
  }
  function close(restore = true) {
    if (!drawer) return;
    const {aside,toggle} = drawer;
    if (!drawer.form && aside.parentElement && !aside.parentElement.classList.contains("sidebar-collapsed")) toggle.click();
    release(restore);
  }
  function sheet(aside) {
    if (!phone.matches || options.sidebar !== "sheet" || !aside.showPopover ||
        aside.hidden || aside.closest("[data-glass-no-mobile],[data-sg-material=plain]") || aside.hasAttribute("popover") || !aside.getClientRects().length ||
        !aside.parentElement.matches('.bslib-sidebar-layout[data-collapsible-mobile="true"]:not(.sidebar-collapsed)')) return;
    const toggle = aside.parentElement.querySelector(":scope > .collapse-toggle");
    if (!toggle || !toggle.getClientRects().length) return;
    present(aside,toggle,false);
  }
  function present(aside,toggle,form) {
    if (drawer) close();
    const original = {};
    for (const name of ["popover","role","aria-label"]) original[name] = aside.getAttribute(name);
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "sg-drawer-close";
    // The server sees each edit as it happens. Closing has no separate
    // save or confirmation semantics.
    button.setAttribute("aria-label",copy("close"));
    const header = doc.createElement("div");
    header.className = "sg-drawer-header";
    header.append(button);
    button.addEventListener("click",() => close());
    const label = aside.querySelector(".sidebar-title");
    const title = doc.createElement("span");
    title.textContent = original["aria-label"] || (label ? "" : copy("controls"));
    header.append(title);
    aside.setAttribute("popover","manual");
    // Treat the sheet as non-modal. Tab can move to the controls outside
    // it, in which case the sheet closes without changing the new focus.
    aside.setAttribute("role","dialog");
    if (!original["aria-label"]) aside.setAttribute("aria-label",label ? label.textContent : copy(form ? "controls" : "sidebar"));
    aside.classList.add("sg-drawer");
    aside.prepend(header);
    drawer = {aside,toggle,header,original,form};
    try { aside.showPopover(); }
    catch (_) {
      release(false);
      if (form) undoPanel();
      return;
    }
    if (form) toggle.setAttribute("aria-expanded","true");
    sizeControl(aside,header);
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
      if (layout.closest("[data-glass-no-mobile],[data-sg-material=plain]") ||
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
