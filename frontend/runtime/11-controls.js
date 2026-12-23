
  // Client-side theme preset selects (id="preset" or data-glass-preset-input).
  // Applies setPreset immediately so light/dark works even when host layers
  // drop or rewrite custom messages (observed on shinyapps.io for selectInput
  // + update_glass_theme only; glass_theme_toggle already uses onclick).
  function bindPresetSelects(scope) {
    var $root = scope ? $(scope) : $(document);
    var $selects = $root.find("select#preset, select[data-glass-preset-input]");
    if (scope && scope.nodeName === "SELECT" &&
        (scope.id === "preset" || scope.hasAttribute("data-glass-preset-input"))) {
      $selects = $selects.add(scope);
    }
    $selects.each(function () {
      var el = this;
      if (el.__glassPresetBound) return;
      el.__glassPresetBound = true;
      $(el).on("change.glassPreset", function () {
        var v = $(el).val();
        if (v == null || v === "") return;
        if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
          window.shinyglass.setPreset(v);
        }
      });
    });
  }

  // Event delegation as a belt-and-suspenders path (selectize + dynamic UI)
  $(document).on(
    "change.glassPresetDelegate",
    "select#preset, select.glass-preset-input, select[data-glass-preset-input], [data-glass-preset-input] select",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
        // Client-first: apply immediately (server observer is sync-only)
        window.shinyglass.setPreset(v);
      }
    }
  );

  $(document).on("shiny:connected.shinyglassPreset shiny:value.shinyglassPreset", function () {
    bindPresetSelects(document);
  });

  // Delegated clicks for glass_theme_toggle() — do not rely only on inline
  // onclick (hosts can rewrite attributes). Always apply client-first.
  $(document).on("click.glassThemeToggle", ".glass-theme-toggle [data-glass-preset-mode], .glass-theme-toggle .btn", function (ev) {
    var mode = toggleButtonMode(this);
    if (!mode) return;
    if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
      window.shinyglass.setPreset(mode);
    }
  });

  // Radio groups used as a Light/Dark picker (id/name "preset")
  $(document).on(
    "change.glassPresetRadio",
    "input[type=radio][name=preset], input[type=radio][data-glass-preset-input]",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPreset === "function") {
        window.shinyglass.setPreset(v);
      }
    }
  );

  // Plot / table surface select — client-first, same host-rewrite hole as preset.
  $(document).on(
    "change.glassPlotSurface",
    "select[data-glass-plot-surface-input], [data-glass-plot-surface-input] select",
    function () {
      var v = $(this).val();
      if (v !== "opaque" && v !== "clear") return;
      if (window.shinyglass && typeof window.shinyglass.setPlotSurface === "function") {
        window.shinyglass.setPlotSurface(v);
      }
    }
  );

  $(document).on(
    "change.glassScene",
    "select[data-glass-scene-input], [data-glass-scene-input] select",
    function () {
      var v = $(this).val();
      if (!v || !GLASS_SCENES[v]) return;
      if (window.shinyglass && typeof window.shinyglass.setScene === "function") {
        window.shinyglass.setScene(v);
      }
    }
  );

  $(document).on("shiny:connected.shinyglassResolved", function () {
    // A new connection needs the resolved value even when appearance is unchanged.
    delete rootEl().dataset.glassResolvedSent;
    syncResolvedPresetInput();
  });

  // Accent pickers (select#accent) — client-first, same host-rewrite hole as preset
  $(document).on(
    "change.glassPrimary",
    "select#accent, select[data-glass-primary-input], [data-glass-primary-input] select",
    function () {
      var v = $(this).val();
      if (v == null || v === "") return;
      if (window.shinyglass && typeof window.shinyglass.setPrimary === "function") {
        window.shinyglass.setPrimary(v);
      }
    }
  );
