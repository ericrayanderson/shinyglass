
  // Frost the page while the native file picker is open (mirrors modal-backdrop).
  function ensureFileScrim() {
    var el = document.getElementById("glass-file-scrim");
    if (!el) {
      el = document.createElement("div");
      el.id = "glass-file-scrim";
      el.className = "glass-file-scrim";
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
    }
    return el;
  }

  function showFileScrim() {
    ensureFileScrim().classList.add("is-active");
  }

  function hideFileScrim() {
    var el = document.getElementById("glass-file-scrim");
    if (el) el.classList.remove("is-active");
  }

  // Merely tabbing to a file input never opens the OS dialog. Current
  // designs rely on system dimming. Keep the extra veil for classic.
  $(document).on("click.glassFileScrim", "input[type='file']", function (event) {
    if (rootEl().dataset.glassDesign === "classic" && !event.isDefaultPrevented()) showFileScrim();
  });

  $(document).on("change.glassFileScrim cancel.glassFileScrim", "input[type='file']", function () {
    // Dialog closed via selection
    setTimeout(hideFileScrim, 50);
  });

  // Dialog cancelled: window regains focus without a change event
  $(window).on("focus.glassFileScrim", function () {
    setTimeout(function () {
      hideFileScrim();
    }, 120);
  });

  $(document).on("keydown.glassFileScrim pointerdown.glassFileScrim", hideFileScrim);

  $(function () {
    // Ensure mode/preset are coherent if head script ran or was skipped
    var mode = rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    // The early head script already sets the preset; still initialize listeners.
    applyPreset(mode, { force: true });
    bindExternalColorMode();
    refreshScene();
    if (rootEl().dataset.sgBootstrap) bindDashboardControls();
    bindNativeControls();
    bindPresetSelects(document);
    bindGlassOverlayMenus(document);

    // Re-apply primary from head/data if present
    var accent = rootEl().dataset.glassPrimary ||
      getComputedStyle(rootEl()).getPropertyValue("--bs-primary").trim();
    if (accent) setPrimary(accent);
    bindBootstrapTheme();
    syncAccentWells(rootEl().dataset.glassPrimary);

    // iOS 27 intensity (0 Ultra Clear → Tinted)
    var initI = rootEl().dataset.glassIntensity;
    if (initI != null && initI !== "") {
      setIntensity(initI, { syncInputs: true });
    } else {
      setIntensity(DEFAULT_INTENSITY, { syncInputs: true });
    }

    if (flattenFromQuery() || rootEl().dataset.glassFlatten === "true") {
      setFlatten(true);
    }

    scheduleTintUpdate();
    applyWidgetGlassOverrides();
    bindIntensitySliders();

    $(document).on("shiny:value.glassSettle", function (ev) {
      if (!rootEl().classList.contains("glass-theme-settling")) return;
      var el = ev && ev.target;
      if (!el || el.nodeType !== 1) return;
      if (
        el.matches(
          ".shiny-plot-output, .shiny-image-output, .js-plotly-plot, .plotly, .plotly.html-widget-output"
        )
      ) {
        endThemeSettleSoon();
      }
    });

    [
      "(prefers-reduced-motion: reduce)",
      "(prefers-reduced-transparency: reduce)",
      "(prefers-contrast: more)",
      "(forced-colors: active)"
    ].forEach(function (query) {
      var mql = window.matchMedia(query);
      if (mql.addEventListener) mql.addEventListener("change", syncAccessibilityPreferences);
      else if (mql.addListener) mql.addListener(syncAccessibilityPreferences);
    });
    syncAccessibilityPreferences();
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) scheduleTintUpdate();
    });

    if (typeof MutationObserver !== "undefined") {
      domObserver = new MutationObserver(function (mutations) {
        var needsTint = false;
        var needsWidgetGlass = false;
        var needsBindings = false;
        var needsMenus = false;
        var media = ".shiny-plot-output img, .shiny-image-output img, .glass-content-hero img, canvas";
        var widgets = ".stati, .Reactable";
        var controls = ".glass-intensity-slider, select[data-glass-preset-input], select#preset";
        var menus = ".virtual-select, .vscomp-ele, script[type='application/json']";
        function contains(el, selector) {
          return el.nodeType === 1 && (el.matches(selector) || !!el.querySelector(selector));
        }
        mutations.forEach(function (mutation) {
          var target = mutation.target;
          if (mutation.type === "attributes") {
            if (mutation.attributeName === "data-value") {
              syncWidgetValue(target);
              return;
            }
            // Bounty updates the SVG glyph filters every frame. They
            // cannot change a card's surface, so avoid a widget rescan.
            if (target.closest(".stati-card-animated > svg > *")) return;
            // A body/class change is not a reason to scan every chart on the page.
            if (mutation.attributeName === "src" && target.matches(media)) {
              imageSamples.delete(target);
              needsTint = true;
              if (rootEl().classList.contains("glass-theme-settling")) {
                if (target.complete) {
                  endThemeSettleSoon();
                } else {
                  target.addEventListener("load", endThemeSettleSoon, { once: true });
                  target.addEventListener("error", endThemeSettleSoon, { once: true });
                }
              }
            }
            if (target.matches(widgets) || target.closest(widgets)) needsWidgetGlass = true;
            return;
          }
          if (target.nodeType === 1 && (feedbackLinks.has(target) || target.classList.contains("has-feedback"))) {
            updateFeedback(target);
          }
          // Inspect only changed subtrees, not the entire mutation target.
          Array.prototype.forEach.call(mutation.addedNodes, function (node) {
            if (contains(node, media)) {
              needsTint = true;
              if (rootEl().classList.contains("glass-theme-settling")) {
                endThemeSettleSoon();
              }
            }
            queueNative(node);
            if (contains(node, widgets)) needsWidgetGlass = true;
            if (contains(node, controls)) needsBindings = true;
            if (contains(node, menus)) needsMenus = true;
          });
          Array.prototype.forEach.call(mutation.removedNodes, function (node) {
            if (contains(node, media)) needsTint = true;
          });
          if (target.closest(widgets)) needsWidgetGlass = true;
        });
        if (needsBindings) {
          bindIntensitySliders();
          bindPresetSelects(document);
        }
        if (needsMenus) bindGlassOverlayMenus(document);
        if (needsTint) scheduleTintUpdate();
        if (needsWidgetGlass) scheduleWidgetOverrides();
      });
      domObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "style", "class", "data-value"],
      });
    }
  });
})();
