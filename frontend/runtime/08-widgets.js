
  // Apply several properties, then re-snapshot. Setting `background` then
  // `background-color` changes how the shorthand serializes, so a per-property
  // cache recorded mid-write looks stale and rewrites every frame.
  function setWidgetStyles(el, styles) {
    var known = widgetStyles.get(el) || {};
    var names = Object.keys(styles);
    var i, name, value, current;
    for (i = 0; i < names.length; i++) {
      name = names[i];
      value = styles[name];
      current = el.style.getPropertyValue(name);
      if (el.style.getPropertyPriority(name) === "important" &&
          (current === value || current === known[name])) {
        continue;
      }
      el.style.setProperty(name, value, "important");
    }
    known = {};
    for (i = 0; i < names.length; i++) {
      known[names[i]] = el.style.getPropertyValue(names[i]);
    }
    widgetStyles.set(el, known);
  }

  function scheduleWidgetOverrides() {
    if (widgetFrame !== null) return;
    widgetFrame = window.requestAnimationFrame(function () {
      widgetFrame = null;
      applyWidgetGlassOverrides();
    });
  }

  // Idempotent writes: the observer also sees our own style mutations.
  function applyWidgetGlassOverrides() {
    document.querySelectorAll(".stati").forEach(function (el) {
      setWidgetStyles(el, {
        background: "var(--glass-bg)",
        "background-color": "var(--glass-bg)",
        color: "inherit",
        "box-shadow": "0 8px 32px var(--glass-shadow), inset 0 1px 0 var(--glass-highlight)"
      });
      el.querySelectorAll(".stati-value, .stati-subtitle, i, svg").forEach(function (child) {
        setWidgetStyles(child, { color: "inherit" });
        if (child.style.getPropertyValue("fill")) child.style.removeProperty("fill");
      });
    });
    document.querySelectorAll(".Reactable").forEach(function (el) {
      setWidgetStyles(el, {
        "background-color": "var(--glass-bg)",
        color: "inherit"
      });
    });
    if (domObserver) domObserver.takeRecords();
  }

  $(document).on("shiny:connected", scheduleWidgetOverrides);

  // iOS 27 specular highlights are static top and bottom bands.
  // Pointer and gyro shimmer are not applied.

  // selectize open/close class for z-index
  $(document).on("focus mousedown", ".selectize-control .selectize-input", function () {
    $(this).closest(".shiny-input-container").addClass("glass-select-open");
  });

  $(document).on("blur", ".selectize-control .selectize-input", function () {
    var container = $(this).closest(".shiny-input-container");
    setTimeout(function () {
      if (!container.find(".selectize-input").is(":focus")) {
        container.removeClass("glass-select-open");
      }
    }, 200);
  });

  $(document).on("change", ".selectize-control", function () {
    $(this).closest(".shiny-input-container").removeClass("glass-select-open");
  });

  // bootstrap-datepicker is appended next to the input. Cards / navbars use
  // backdrop-filter (a containing block) so the popup is clipped unless we
  // hoist it to <body> and re-place it.
  function hoistDatepicker(input) {
    var $el = $(input);
    var dp = $el.data("datepicker") || $el.data("bsDatepicker");
    if (!dp || !dp.picker) return;
    if (dp.o) dp.o.container = "body";
    dp.picker.appendTo(document.body);
    if (typeof dp.place === "function") dp.place();
  }

  $(document).on(
    "show",
    "input.hasDatepicker, .shiny-date-input input, .shiny-date-range-input input",
    function () {
      hoistDatepicker(this);
    }
  );
