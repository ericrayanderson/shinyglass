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
