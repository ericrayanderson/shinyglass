

  function bindIntensitySliders() {
    var initial = null;
    document.querySelectorAll(".glass-intensity-slider[data-glass-initial-intensity]").forEach(function (wrap) {
      if (!wrap.__glassIntensityBound && initial === null) initial = Number(wrap.dataset.glassInitialIntensity);
    });
    document.querySelectorAll(".glass-intensity-slider").forEach(function (wrap) {
      if (wrap.__glassIntensityBound) return;
      var input = wrap.querySelector("input.glass-intensity-range");
      if (!input) return;
      wrap.__glassIntensityBound = true;

      function applyFromInput(ev) {
        var t = clamp01(input.value);
        wrap.classList.toggle("is-dragging", !!(ev && ev.type === "input"));
        setIntensity(t, { syncInputs: true });
      }

      input.addEventListener("input", applyFromInput);
      input.addEventListener("change", function (ev) {
        applyFromInput(ev);
        wrap.classList.remove("is-dragging");
      });
      input.value = String(getIntensity());
      updateIntensityAccessibility(input);
    });
    if (initial !== null && rootEl().dataset.glassPersistRestored !== "true") {
      setIntensity(initial, { syncInputs: true });
    }
  }

  if (typeof Shiny !== "undefined" && Shiny.InputBinding) {
    var intensityBinding = new Shiny.InputBinding();
    $.extend(intensityBinding, {
      find: function (scope) {
        return $(scope).find(".glass-intensity-slider input.glass-intensity-range");
      },
      initialize: function () { bindIntensitySliders(); },
      getId: function (el) {
        return el.id;
      },
      getValue: function (el) {
        return clamp01(el.value);
      },
      setValue: function (el, value) {
        el.value = clamp01(value);
        setIntensity(el.value, { syncInputs: true });
      },
      subscribe: function (el, callback) {
        $(el).on("input.glassIntensity change.glassIntensity", function () {
          callback(true);
        });
      },
      unsubscribe: function (el) {
        $(el).off(".glassIntensity");
      },
      receiveMessage: function (el, data) {
        if (data && data.value != null) {
          this.setValue(el, data.value);
          $(el).trigger("change");
        }
      },
      getRatePolicy: function () {
        return { policy: "debounce", delay: 100 };
      },
    });
    Shiny.inputBindings.register(intensityBinding, "shinyglass.intensity");
  }

  $(document).on("shiny:connected.shinyglassIntensity", function () {
    bindIntensitySliders();
  });

  $(document).on("click.glassAccentWell", ".glass-accent-well", function (ev) {
    var hex = this.getAttribute("data-glass-primary");
    if (!hex) return;
    ev.preventDefault();
    setPrimary(hex);
    if (window.Shiny && typeof Shiny.setInputValue === "function") {
      var id = this.getAttribute("data-glass-accent-input") ||
        (this.closest(".glass-accent-input") &&
          this.closest(".glass-accent-input").getAttribute("data-glass-accent-input"));
      if (id) {
        try {
          Shiny.setInputValue(id, hex, { priority: "event" });
        } catch (eAcc) {
          /* ignore */
        }
      }
    }
  });

  if (typeof Shiny !== "undefined" && Shiny.InputBinding) {
    var accentBinding = new Shiny.InputBinding();
    $.extend(accentBinding, {
      find: function (scope) {
        return $(scope).find(".glass-accent-input");
      },
      getId: function (el) {
        return el.getAttribute("data-glass-accent-input") || el.id;
      },
      getValue: function (el) {
        var sel = el.querySelector(".glass-accent-well.is-selected, .glass-accent-well[aria-checked='true']");
        return sel ? sel.getAttribute("data-glass-primary") : null;
      },
      setValue: function (el, value) {
        if (value) setPrimary(value);
      },
      subscribe: function (el, callback) {
        $(el).on("click.glassAccentBinding", ".glass-accent-well", function () {
          callback(true);
        });
      },
      unsubscribe: function (el) {
        $(el).off(".glassAccentBinding");
      },
      receiveMessage: function (el, data) {
        if (data && data.value != null) this.setValue(el, data.value);
      }
    });
    Shiny.inputBindings.register(accentBinding, "shinyglass.accent");
  }
