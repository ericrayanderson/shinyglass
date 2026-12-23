
  function handleShinyglassMessage(msg) {
    if (msg == null) return;
    // Legacy: glassPreset sent a bare string
    if (typeof msg === "string") {
      applyPreset(msg);
      return;
    }
    if (typeof msg === "object") {
      if ((msg.design != null || msg.density != null || msg.performance != null) &&
          window.shinyglass.configure) {
        window.shinyglass.configure({ design: msg.design, density: msg.density, performance: msg.performance });
      }
      if (msg.preset != null) applyPreset(msg.preset);
      if (msg.tint != null) setTintEnabled(!!msg.tint);
      if (msg.primary != null) setPrimary(msg.primary);
      if (msg.intensity != null) setIntensity(msg.intensity, { syncInputs: true });
      if (msg.material != null) setMaterial(msg.material);
      if (msg.ambient_motion != null) setAmbientMotion(!!msg.ambient_motion);
      if (msg.scene != null) setScene(msg.scene);
      if (msg.plot_surface != null) setPlotSurface(msg.plot_surface);
      if (msg.flatten != null) setFlatten(!!msg.flatten);
      if (msg.tokens != null) setTokens(msg.tokens);
      if (msg.refraction != null) rootEl().dataset.glassRefraction = msg.refraction ? "true" : "false";
      if (msg.morph != null) rootEl().dataset.glassMorph = msg.morph ? "true" : "false";
      if (msg.press != null) rootEl().dataset.glassPress = msg.press ? "true" : "false";
      if (msg.scroll_edge != null) rootEl().dataset.glassScrollEdge = msg.scroll_edge ? "true" : "false";
      if (msg.minimize_tabs != null) rootEl().dataset.glassMinimizeTabs = msg.minimize_tabs ? "true" : "false";
      if (msg.floating_sidebar != null) rootEl().dataset.glassFloatingSidebar = msg.floating_sidebar ? "true" : "false";
      if (msg.pointer_specular != null) rootEl().dataset.glassPointerSpecular = msg.pointer_specular ? "true" : "false";
      if (msg.nav_pill != null) rootEl().dataset.glassNavPill = msg.nav_pill ? "true" : "false";
      if (msg.style != null && window.shinyglass && window.shinyglass.setStyle) window.shinyglass.setStyle(String(msg.style));
      if (msg.motion != null && window.shinyglass && window.shinyglass.setMotion) window.shinyglass.setMotion(!!msg.motion);
      if (msg.icon_style != null) {
        var iconStyle = String(msg.icon_style);
        if (iconStyle !== "clear" && iconStyle !== "color" && iconStyle !== "all") iconStyle = "clear";
        rootEl().dataset.glassIconStyle = iconStyle;
      }
      if (window.__shinyglassIos27 && typeof window.__shinyglassIos27.schedule === "function" &&
          (msg.refraction != null || msg.morph != null || msg.press != null || msg.flatten != null)) {
        window.__shinyglassIos27.schedule();
      }
    }
  }

  // Apply glass custom messages whether they arrive via the normal Shiny
  // handler map or via a host that overwrites Shiny.oncustommessage
  // (shinyapps.io does this and drops registered handlers).
  function consumeCustomEnvelope(envelope) {
    if (!envelope || typeof envelope !== "object") return;
    if (envelope.shinyglass != null) {
      handleShinyglassMessage(envelope.shinyglass);
    }
    if (envelope.glassPreset != null) {
      var already =
        envelope.shinyglass &&
        typeof envelope.shinyglass === "object" &&
        envelope.shinyglass.preset != null;
      if (!already) applyPreset(envelope.glassPreset || "light");
    }
  }

  function dispatchShinyHandlers(message) {
    // Fallback when our proxy is the only oncustommessage (prev empty) —
    // still deliver showModal / insertUI / notifyBar / etc.
    if (!message || typeof message !== "object") return;
    var handlers =
      (Shiny && (Shiny.messageHandlers || Shiny._messageHandlers)) || null;
    if (!handlers) return;
    Object.keys(message).forEach(function (type) {
      // Don't re-dispatch our own types (already handled by consumeCustomEnvelope)
      if (type === "shinyglass" || type === "glassPreset") return;
      var list = handlers[type];
      if (!list || !list.length) return;
      for (var i = 0; i < list.length; i++) {
        try {
          list[i](message[type]);
        } catch (eH) {
          /* ignore handler errors */
        }
      }
    });
  }

  // Permanent self-healing proxy for Shiny.oncustommessage.
  // Hosts like shinyapps.io overwrite oncustommessage after load and drop
  // registered handlers. We always re-seat a single proxy that:
  //   1) applies shinyglass payloads
  //   2) forwards to whatever dispatcher is currently next
  //   3) falls back to the handlers map if next is missing
  function installOnCustomMessageHook() {
    if (typeof Shiny === "undefined" || !Shiny) return;

    if (!window.__shinyglassMsgProxy) {
      window.__shinyglassMsgProxy = function shinyglassMsgProxy(message) {
        try {
          // Envelope may be the custom map itself or a full message
          if (message && message.custom) {
            consumeCustomEnvelope(message.custom);
          }
          consumeCustomEnvelope(message);
        } catch (e1) {
          /* ignore */
        }
        var next = window.__shinyglassMsgProxy.__next;
        if (
          typeof next === "function" &&
          next !== window.__shinyglassMsgProxy &&
          !next.__shinyglassHooked
        ) {
          try {
            return next.apply(this, arguments);
          } catch (e2) {
            /* ignore host handler errors */
          }
        } else {
          try {
            // If message is the custom map, dispatch it; if full msg, use .custom
            var payload =
              message && message.custom && typeof message.custom === "object"
                ? message.custom
                : message;
            dispatchShinyHandlers(payload);
          } catch (e3) {
            /* ignore */
          }
        }
      };
      window.__shinyglassMsgProxy.__shinyglassHooked = true;
      window.__shinyglassMsgProxy.__next = null;
    }

    var proxy = window.__shinyglassMsgProxy;
    var current = Shiny.oncustommessage;
    if (current !== proxy) {
      // Capture whoever is currently installed (Shiny dispatcher or host)
      if (current && current.__shinyglassHooked) {
        proxy.__next = current.__next || null;
      } else {
        proxy.__next = current || null;
      }
      Shiny.oncustommessage = proxy;
    }
  }

  // --- Message routing (order matters: never throw before jQuery binds) ---

  // 1) shiny:message — fires for every server payload (most reliable when present)
  $(document).on("shiny:message.shinyglass", function (event) {
    try {
      var msg = event && event.message;
      if (!msg) return;
      if (msg.custom) consumeCustomEnvelope(msg.custom);
      consumeCustomEnvelope(msg);
    } catch (e) {
      /* ignore */
    }
  });

  // 2) tint / widget updates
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

  // 3) Re-install host hooks when session connects; keep healing for the session
  $(document).on("shiny:connected.shinyglass", function () {
    try {
      installOnCustomMessageHook();
      if (typeof Shiny !== "undefined" && Shiny.addCustomMessageHandler) {
        Shiny.addCustomMessageHandler("shinyglass", handleShinyglassMessage);
        Shiny.addCustomMessageHandler("glassPreset", function (preset) {
          applyPreset(preset || "light");
        });
      }
    } catch (e) {
      /* ignore */
    }
    scheduleTintUpdate();
    // Heal for the life of the session (hosts re-overwrite on reconnect)
    if (!window.__shinyglassHookInterval) {
      window.__shinyglassHookInterval = setInterval(function () {
        try {
          if (typeof Shiny === "undefined") return;
          installOnCustomMessageHook();
        } catch (eI) {
          /* ignore */
        }
      }, 750);
    }
  });

  $(document).on("shiny:disconnected.shinyglass", function () {
    if (window.__shinyglassHookInterval) {
      clearInterval(window.__shinyglassHookInterval);
      window.__shinyglassHookInterval = null;
    }
  });

  // 4) Standard Shiny handler map + oncustommessage wrap (best-effort)
  try {
    if (typeof Shiny !== "undefined" && Shiny.addCustomMessageHandler) {
      Shiny.addCustomMessageHandler("shinyglass", handleShinyglassMessage);
      Shiny.addCustomMessageHandler("glassPreset", function (preset) {
        applyPreset(preset || "light");
      });
      // Close a Bootstrap modal by id (used by demos after actionButton in footer)
      Shiny.addCustomMessageHandler("shinyglass-close-modal", function (id) {
        try {
          var el = document.getElementById(id || "");
          if (!el) return;
          if (window.bootstrap && bootstrap.Modal) {
            var inst = bootstrap.Modal.getInstance(el) || new bootstrap.Modal(el);
            inst.hide();
          } else if (window.jQuery) {
            $(el).modal("hide");
          }
        } catch (eClose) {
          /* ignore */
        }
      });
    }
    installOnCustomMessageHook();
  } catch (e) {
    /* ignore — jQuery shiny:message path still works */
  }

  // 5) Early/late host races before shiny:connected
  setTimeout(installOnCustomMessageHook, 0);
  setTimeout(installOnCustomMessageHook, 250);
  setTimeout(installOnCustomMessageHook, 1000);
  setTimeout(installOnCustomMessageHook, 3000);
