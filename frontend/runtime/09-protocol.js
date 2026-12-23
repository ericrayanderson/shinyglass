
  // Generated from the same field table as the installed JSON schema.
  var liveFields = /* SG_LIVE_FIELDS */;
  var preferences = ["design","density","performance","contrast","transparency","text_size","motion"];
  var flags = ["refraction","morph","press","scroll_edge","minimize_tabs","floating_sidebar",
    "pointer_specular","nav_pill","specular","nav_morph"];
  function optionKey(key) {
    return ("glass_" + key).replace(/_([a-z])/g,function (_,c) { return c.toUpperCase(); });
  }
  function validOption(key, value) {
    var type = liveFields[key];
    if (Array.isArray(type)) return type.indexOf(value) >= 0;
    switch (type) {
      case "boolean": return typeof value === "boolean";
      case "intensity": return typeof value === "number" && value >= 0 && value <= 1;
      case "color": return typeof value === "string" && parseCssColor(value) !== null;
      case "tokens": return value != null && typeof value === "object" && !Array.isArray(value);
      default: return false;
    }
  }
  function liveState() {
    var data = rootEl().dataset;
    var api = window.shinyglass;
    var state = {
      preset: api.getMode(), resolved_preset: api.getPreset(), primary: api.getPrimary(),
      intensity: getIntensity(), plot_surface: api.getPlotSurface(), material: api.getMaterial(),
      scene: api.getScene(), icon_style: data.glassIconStyle, style: data.glassStyle,
      light_rendering: data.sgLight === "true",
      contrast: data.sgContrast || "system", transparency: data.sgTransparency || "system",
      text_size: data.sgText || "system"
    };
    Object.keys(liveFields).forEach(function (key) {
      if (liveFields[key] === "boolean") state[key] = data[optionKey(key)] === "true";
      else if (key !== "tokens" && state[key] == null) state[key] = data[optionKey(key)];
    });
    return Object.freeze(state);
  }

  function handleShinyglassMessage(input) {
    if (typeof input === "string") input = {preset:input};
    if (!input || typeof input !== "object" || Array.isArray(input)) return;
    var msg = {};
    Object.keys(liveFields).forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(input,key) && validOption(key,input[key])) msg[key] = input[key];
    });
    if (!Object.keys(msg).length) return;
    var api = window.shinyglass;
    var prefs = {};
    preferences.forEach(function (key) {
      if (msg[key] != null) prefs[key === "text_size" ? "size" : key] = msg[key];
    });
    if (api.configure && Object.keys(prefs).length) api.configure(prefs);
    if (msg.preset != null) applyPreset(msg.preset);
    if (msg.tint != null) setTintEnabled(msg.tint);
    if (msg.primary != null) setPrimary(msg.primary);
    if (msg.material != null) setMaterial(msg.material);
    // An explicit intensity wins over a legacy material or style preset.
    if (msg.intensity != null) setIntensity(msg.intensity, { syncInputs: true });
    if (msg.ambient_motion != null) setAmbientMotion(msg.ambient_motion);
    if (msg.scene != null) setScene(msg.scene);
    if (msg.plot_surface != null) setPlotSurface(msg.plot_surface);
    if (msg.flatten != null) setFlatten(msg.flatten);
    if (msg.tokens != null) setTokens(msg.tokens);
    flags.forEach(function (name) {
      if (msg[name] != null) rootEl().dataset[optionKey(name)] = String(msg[name]);
    });
    if (msg.style != null) rootEl().dataset.glassStyle = msg.style;
    if (msg.icon_style != null) rootEl().dataset.glassIconStyle = msg.icon_style;
    if (msg.motion === false && api.setMotion) api.setMotion(false);
    if (api._scheduleIos27 && (msg.flatten != null || flags.some(function (key) {
      return msg[key] != null;
    }))) api._scheduleIos27();
    var state = liveState();
    rootEl().dispatchEvent(new CustomEvent("shinyglass:change",{detail:state}));
    return state;
  }
  window.shinyglass.getState = liveState;
  window.shinyglass.update = handleShinyglassMessage;
  window.shinyglass.protocolVersion = 1;

  // A Shiny message is observable through shiny:message and then through
  // the official named handlers. Use object identity, not a timer or a hash.
  // Two identical updates from the server are still distinct messages.
  var routedUpdates = new WeakSet();
  function receiveUpdate(payload) {
    if (payload && typeof payload === "object") {
      if (routedUpdates.has(payload)) return;
      routedUpdates.add(payload);
    }
    handleShinyglassMessage(payload);
  }

  // A host can consume a custom message before its named handler. Observe
  // only our keys, leave host callbacks untouched and honor cancellation.
  $(document).on("shiny:message.shinyglass", function (event) {
    var envelope = event && event.message;
    var custom = envelope && (envelope.custom || envelope);
    if (!custom || (custom.shinyglass == null && custom.glassPreset == null)) return;
    Promise.resolve().then(function () {
      if (event.isDefaultPrevented()) return;
      if (custom.shinyglass != null) receiveUpdate(custom.shinyglass);
      else if (custom.glassPreset != null) applyPreset(custom.glassPreset);
    });
  });

  // Tint and widget updates.
  $(document).on("shiny:value.shinyglass shiny:visualchange.shinyglass", function (event) {
    var target = event.target;
    if (target && target.matches &&
        (target.matches(".shiny-plot-output, .shiny-image-output, canvas") ||
         target.querySelector("canvas"))) scheduleTintUpdate();
  });
  // Plot src changes can precede image decoding; sample again once loaded.
  document.addEventListener("load", function (event) {
    var target = event.target;
    if (target && target.matches && target.matches(
      ".shiny-plot-output img, .shiny-image-output img, .glass-content-hero img"
    )) {
      imageSamples.delete(target);
      scheduleTintUpdate();
    }
  }, true);

  function closeHostModal(id) {
    var el = document.getElementById(id || "");
    if (!el) return;
    if (window.bootstrap && bootstrap.Modal) {
      var inst = bootstrap.Modal.getInstance(el) || new bootstrap.Modal(el);
      inst.hide();
    } else if (typeof $.fn.modal === "function") {
      $(el).modal("hide");
    }
  }

  // R and Python use the same public Shiny API. Binding again on connection
  // supports pages loaded before Shiny as well as a replaced session.
  function registerUpdates() {
    if (typeof Shiny === "undefined" || !Shiny || !Shiny.addCustomMessageHandler) return;
    Shiny.addCustomMessageHandler("shinyglass", receiveUpdate);
    Shiny.addCustomMessageHandler("glassPreset", function (preset) {
      applyPreset(preset || "light");
    });
    Shiny.addCustomMessageHandler("shinyglass-close-modal", closeHostModal);
  }
  $(document).on("shiny:connected.shinyglass", function () {
    registerUpdates();
    scheduleTintUpdate();
  });
  registerUpdates();
