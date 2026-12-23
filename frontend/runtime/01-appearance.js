
  function resolvePreset(mode) {
    mode = mode || rootEl().dataset.glassMode || "light";
    if (mode === "auto") {
      try {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
      } catch (e) {
        return "light";
      }
    }
    return mode === "dark" ? "dark" : "light";
  }

  function detachSchemeListener() {
    if (schemeMql && schemeListener) {
      try {
        if (schemeMql.removeEventListener) {
          schemeMql.removeEventListener("change", schemeListener);
        } else if (schemeMql.removeListener) {
          schemeMql.removeListener(schemeListener);
        }
      } catch (e) {
        /* ignore */
      }
    }
    schemeMql = null;
    schemeListener = null;
  }

  function attachSchemeListener() {
    detachSchemeListener();
    try {
      schemeMql = window.matchMedia("(prefers-color-scheme: dark)");
      schemeListener = function () {
        if ((rootEl().dataset.glassMode || "") === "auto") {
          applyPreset("auto", { fromOs: true });
        }
      };
      if (schemeMql.addEventListener) {
        schemeMql.addEventListener("change", schemeListener);
      } else if (schemeMql.addListener) {
        schemeMql.addListener(schemeListener);
      }
    } catch (e) {
      /* ignore */
    }
  }

  function syncPresetInputs(mode) {
    // Keep glass_preset_input() / select#preset widgets aligned with client state
    var v = mode || rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    document
      .querySelectorAll(
        "select.glass-preset-input, select[data-glass-preset-input], select#preset, [data-glass-preset-input] select"
      )
      .forEach(function (el) {
        if (el.value === v) return;
        // Prefer selectize API when present
        if (el.selectize && typeof el.selectize.setValue === "function") {
          try {
            el.selectize.setValue(v, true); // silent — avoid re-entry loops
          } catch (eSel) {
            el.value = v;
          }
        } else {
          el.value = v;
        }
      });
    syncThemeToggles(v);
  }

  function toggleButtonMode(el) {
    var d = el.getAttribute("data-glass-preset-mode");
    if (d === "light" || d === "dark" || d === "auto") return d;
    var id = el.id || "";
    if (/_light$/.test(id)) return "light";
    if (/_dark$/.test(id)) return "dark";
    if (/_auto$/.test(id)) return "auto";
    return "";
  }

  // Move the filled selected chip; unselected stay ghost with body ink.
  function syncThemeToggles(mode) {
    var v = mode || rootEl().dataset.glassMode || rootEl().dataset.glassPreset || "light";
    document
      .querySelectorAll(".glass-theme-toggle .btn, [data-glass-preset-mode]")
      .forEach(function (el) {
        var m = toggleButtonMode(el);
        if (!m) return;
        var on = m === v;
        el.classList.toggle("btn-primary", on);
        el.classList.toggle("btn-secondary", !on);
        el.setAttribute("aria-pressed", on ? "true" : "false");
      });
  }

  // Server-side plots often keyed off input$preset == "dark", which is FALSE
  // when the user picks Auto. Publish the *resolved* appearance instead.
  function syncResolvedPresetInput(resolved) {
    var v = resolved || rootEl().dataset.glassPreset || "light";
    if (v !== "light" && v !== "dark") v = "light";
    if (!(window.Shiny && typeof Shiny.setInputValue === "function")) return;
    var root = rootEl();
    if (root.dataset.glassResolvedSent === v) return;
    root.dataset.glassResolvedSent = v;
    try {
      // Default priority: identical values do not invalidate renderPlot.
      Shiny.setInputValue("glass_resolved_preset", v);
    } catch (eRes) {
      /* ignore */
    }
  }

  var ignoreExternalTheme = false;

  function noteOwnThemeWrite() {
    ignoreExternalTheme = true;
    window.setTimeout(function () {
      ignoreExternalTheme = false;
    }, 0);
  }

  // bslib::input_dark_mode() writes data-bs-theme on <html>. Follow that
  // so the glass pack, ink, and plots switch with the control.
  function bindExternalColorMode() {
    if (!window.MutationObserver) return;
    var root = rootEl();
    var obs = new MutationObserver(function () {
      if (ignoreExternalTheme) return;
      var theme = root.getAttribute("data-bs-theme");
      if (theme !== "light" && theme !== "dark") return;
      if (root.dataset.glassPreset === theme && root.dataset.glassMode === theme) return;
      applyPreset(theme);
    });
    obs.observe(root, { attributes: true, attributeFilter: ["data-bs-theme"] });
  }

  function applyPreset(mode, opts) {
    opts = opts || {};
    var root = rootEl();
    if (mode !== "light" && mode !== "dark" && mode !== "auto") {
      mode = root.dataset.glassMode || "light";
    }

    var resolved = resolvePreset(mode);
    if (
      !opts.force &&
      root.dataset.glassMode === mode &&
      root.dataset.glassPreset === resolved
    ) {
      return;
    }

    var prev = root.dataset.glassPreset;
    root.dataset.glassMode = mode;
    root.dataset.glassPreset = resolved;
    // Bootstrap 5 color-mode attribute (helps components that key off it).
    // Ignore the mutation this write causes so bslib's dark-mode toggle can
    // still drive the glass pack when the user changes data-bs-theme.
    noteOwnThemeWrite();
    root.setAttribute("data-bs-theme", resolved);
    if (document.body) {
      document.body.setAttribute("data-bs-theme", resolved);
    }

    if (mode === "auto") {
      attachSchemeListener();
    } else {
      detachSchemeListener();
    }

    if (prev !== resolved) {
      clearTint();
      scheduleTintUpdate();
      // Hide stale ggplot PNG ink while glass fills tween to the new pack.
      // Skip the initial applyPreset(force) paint (empty prev).
      if (prev) {
        beginThemeSettle();
      }
    }
    // Intensity endpoints differ by preset
    setIntensity(intensityState, { syncInputs: true });

    if (opts.syncInputs !== false) {
      syncPresetInputs(mode);
    }
    syncResolvedPresetInput(resolved);
    persistStateSoon();

    try {
      root.dispatchEvent(
        new CustomEvent("shinyglass:preset", {
          detail: { mode: mode, preset: resolved, fromOs: !!opts.fromOs },
        })
      );
    } catch (e) {
      /* IE / very old — ignore */
    }
  }

  function endThemeSettle() {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    rootEl().classList.remove("glass-theme-settling");
  }

  function endThemeSettleSoon() {
    if (!rootEl().classList.contains("glass-theme-settling")) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(endThemeSettle, 100);
  }

  // Keep stale plot images hidden until a new src loads or Shiny goes idle.
  // Do not clear just because the current (old) image is already complete.
  function beginThemeSettle() {
    var root = rootEl();
    root.classList.add("glass-theme-settling");
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(endThemeSettle, 1200);
  }
