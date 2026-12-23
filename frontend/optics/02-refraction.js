
  var watchedLenses = new Set();
  var lensObserver = window.ResizeObserver && new ResizeObserver(scheduleIos27Motion);

  function watchLenses(keep) {
    if (!lensObserver) return;
    watchedLenses.forEach(function (el) {
      if (!keep.has(el)) lensObserver.unobserve(el);
    });
    keep.forEach(function (el) {
      if (!watchedLenses.has(el)) lensObserver.observe(el);
    });
    watchedLenses = keep;
  }

  function clearRefraction() {
    watchLenses(new Set());
    document.querySelectorAll(".glass-refract").forEach(function (el) {
      delete el.dataset.glassRefractKey;
      el.classList.remove("glass-refract");
      el.style.removeProperty("--glass-refract-filter");
    });
  }

  function readRadius(el, rect) {
    var v = 16;
    try {
      var value = getComputedStyle(el).borderTopLeftRadius;
      v = parseFloat(value);
      if (/%/.test(value)) v *= Math.min(rect.width, rect.height) / 100;
    } catch (e) {
      v = 16;
    }
    if (!isFinite(v)) v = 16;
    return v;
  }

  function refractRank(el) {
    if (el.matches(".sg-phone-nav, .navbar-nav, .navbar, .bslib-sidebar-layout > .sidebar, .glass-sidebar, .nav-pills, .glass-tabbar, .tabbable > .nav-tabs, .offcanvas, .shiny-chat-page-header, .shiny-chat-page-sidebar, .shiny-chat-input .tiptap")) {
      return 3;
    }
    if (el.matches(".modal-content, .dropdown-menu, .popover, .shiny-chat-slash-palette")) return 2;
    return 1;
  }

  function syncRefraction() {
    markRefractionSupport();
    if (refractionBlocked() || !document.body) {
      clearRefraction();
      return;
    }
    var nodes = Array.prototype.slice.call(document.querySelectorAll(REFRACT_SELECTOR));
    var candidates = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("[data-glass-no-refract], [data-sg-image]")) continue;
      if (rootEl().dataset.glassDesign === "adaptive" &&
          el.matches(".card,.glass-card,.bslib-card,.bslib-value-box,form.well,.sg-nav-host,body > nav.navbar,body.bslib-page-sidebar > div.navbar")) continue;
      if (el.parentElement) {
        var parentHit = el.parentElement.closest(REFRACT_SELECTOR);
        if (parentHit && !el.matches(".sg-dialog[open]") &&
            !(rootEl().dataset.glassDesign === "adaptive" && el.matches(".navbar-nav") &&
              parentHit.matches("body > nav.navbar"))) continue;
      }
      var rect = el.getBoundingClientRect();
      if (rect.width < 72 || rect.height < 32) continue;
      if (rect.bottom < -40 || rect.top > window.innerHeight + 40) continue;
      if (rect.right < -40 || rect.left > window.innerWidth + 40) continue;
      candidates.push({ el: el, rank: refractRank(el), area: rect.width * rect.height, rect: rect });
    }
    candidates.sort(function (a, b) {
      if (b.rank !== a.rank) return b.rank - a.rank;
      return b.area - a.area;
    });
    if (candidates.length > REFRACT_CAP) candidates = candidates.slice(0, REFRACT_CAP);
    var keep = new Set();
    var ior = readNumber("--glass-ior", IOR_DESIGN);
    if (ior < 1.01 || ior > 2.4) ior = IOR_DESIGN;
    var snell = (1 - 1 / ior) / (1 - 1 / IOR_DESIGN);
    var baseScale = readNumber("--glass-refraction-scale", 42);
    if (baseScale <= 0) baseScale = 42;
    var dispersion = readNumber("--glass-dispersion", 0.06);
    var disperse = dispersionEnabled() && dispersion > 0.001;
    // Read all geometry before writing filter or class changes.
    candidates.forEach(function (item) { item.radius = readRadius(item.el, item.rect); });
    candidates.forEach(function (item, index) {
      var el = item.el;
      keep.add(el);
      var profile = el.dataset.sgLens;
      if (!Object.prototype.hasOwnProperty.call(profiles, profile)) profile = "regular";
      var spread = Math.min(.16, dispersion * (el.dataset.sgLens ? profiles[profile].dispersion : 1));
      var useRgb = disperse && spread > .001;
      var map = cachedMap(item.rect.width, item.rect.height, item.radius, profile);
      var filter = ensureFilter(index);
      var scale = baseScale * snell * (map.scale / 42);
      var signature = [map.key, scale.toFixed(2), useRgb ? spread : "s", Math.round(item.rect.width), Math.round(item.rect.height)].join("|");
      if (filter.dataset.lens !== signature) {
        writeFilter(filter, map.url, scale, useRgb, spread, item.rect.width, item.rect.height);
        filter.dataset.lens = signature;
      }
      if (el.dataset.glassRefractKey !== signature) el.dataset.glassRefractKey = signature;
      var url = "url(#shinyglass-refract-" + index + ")";
      if (el.style.getPropertyValue("--glass-refract-filter") !== url) {
        el.style.setProperty("--glass-refract-filter", url);
      }
      if (!el.classList.contains("glass-refract")) el.classList.add("glass-refract");
    });
    watchLenses(keep);
    document.querySelectorAll(".glass-refract").forEach(function (el) {
      if (!keep.has(el)) {
        el.classList.remove("glass-refract");
        el.style.removeProperty("--glass-refract-filter");
        delete el.dataset.glassRefractKey;
      }
    });
  }

  function activeInGroup(group) {
    return group.querySelector(
      ":scope > .active, :scope > .nav-item.active, :scope > li.active, :scope > .btn.active, :scope > .btn-primary, :scope > [aria-selected='true'], :scope > [aria-pressed='true'], :scope > .nav-link.active"
    ) || group.querySelector(".active, [aria-selected='true'], [aria-pressed='true'].btn");
  }
