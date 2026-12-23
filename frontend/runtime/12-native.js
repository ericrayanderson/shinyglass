
  // Shiny, bslib and ion.rangeSlider create some controls after the page
  // has mounted. Preserve accessible names and state supplied by the host.
  var nativeSelector = "input.js-range-slider,.irs--shiny,.bslib-sidebar-resize-handle," +
    ".shiny-date-range-input,input.shiny-input-file,.bslib-sidebar-layout[data-bslib-sidebar-open]," +
    "i[role=presentation][aria-label],.sg-phone-nav i[aria-label]";
  var pendingNative = new Set();
  var nativeFrame = 0;
  var rangeTargets = new WeakMap();

  // Idle Ion sliders poll their width every 300 ms. A narrower card can
  // therefore paint a whole desktop grid of labels on the phone track.
  // Let Ion do its normal width-dependent layout before paint. An update()
  // would replace the handles and interrupt focus or a drag.
  var rangeSizes;
  function resizeRanges(entries, observer) {
    entries.forEach(function (entry) {
      var host = entry.target;
      var input = host.nextElementSibling;
      if (!host.isConnected || !input || !input.matches("input.js-range-slider")) {
        observer.unobserve(host);
        return;
      }
      var width = entry.contentRect.width;
      var range = $.data(input, "ionRangeSlider");
      // A host with a different renderer keeps its own resize behavior.
      if (width && range && range.options && !range.is_active && !range.dragging &&
          range.coords && Math.abs(range.coords.w_rs_old - width) > .5 &&
          typeof range.drawHandles === "function") {
        range.drawHandles();
      }
    });
  }

  // shinyFeedback adds and removes a sibling named <input id>-text.
  // Associate only that node. A warning or a success is not a validity
  // decision, and other descriptions belong to the application.
  var feedbackLinks = new WeakMap();
  function updateFeedback(group) {
    var link = feedbackLinks.get(group);
    var active = group.classList.contains("has-feedback");
    if (!link && !active) return;
    var input = active && group.querySelector("input[id],select[id],textarea[id]");
    var message = input && document.getElementById(input.id + "-text");
    if (link && (!active || message !== link.message || input !== link.input)) {
      var ids = (link.input.getAttribute("aria-describedby") || "").split(/\s+/);
      var next = ids.filter(function (id) { return id && id !== link.message.id; });
      if (next.length) link.input.setAttribute("aria-describedby",next.join(" "));
      else link.input.removeAttribute("aria-describedby");
      feedbackLinks.delete(group);
    }
    if (!message || !group.contains(message)) return;
    if (!message.hasAttribute("role")) message.setAttribute("role","status");
    var prior = input.getAttribute("aria-describedby") || "";
    if (!prior.split(/\s+/).includes(message.id)) {
      input.setAttribute("aria-describedby",(prior + " " + message.id).trim());
      feedbackLinks.set(group,{input:input,message:message});
    }
  }

  function nameDateRange(group) {
    var inputs = group.querySelectorAll(".input-daterange > input");
    var label = group.querySelector("label.control-label[id]");
    if (!label || !group.id || inputs.length !== 2) return;
    var lang = (group.closest("[lang]")?.lang || navigator.language || "").slice(0, 2).toLowerCase();
    var names = {
      ar:["البداية","النهاية"], de:["Beginn","Ende"], en:["Start","End"],
      es:["Inicio","Fin"], fr:["Début","Fin"], it:["Inizio","Fine"],
      ja:["開始","終了"], ko:["시작","종료"], nl:["Begin","Einde"],
      pt:["Início","Fim"], zh:["开始","结束"]
    }[lang] || ["1","2"];
    inputs.forEach(function (input, i) {
      // Preserve app-supplied names. Reference the original label so
      // updateDateRangeInput() can still change the shared part.
      if (input.hasAttribute("aria-label") || input.getAttribute("aria-labelledby") !== label.id) return;
      var id = group.id + (i ? "-sg-end" : "-sg-start");
      if (document.getElementById(id)) return;
      var suffix = document.createElement("span");
      suffix.id = id;
      suffix.textContent = names[i];
      suffix.hidden = true;
      group.appendChild(suffix);
      input.setAttribute("aria-labelledby", label.id + " " + id);
    });
  }

  function fileHitbox(input) {
    // R positions the real input far off screen. Place it over its own
    // label to preserve keyboard scroll position and OS file-picker events.
    if (rootEl().dataset.glassDesign !== "adaptive" ||
        input.style.top !== "-99999px" || input.style.left !== "-99999px" ||
        !input.closest(".shiny-input-container .input-group > label.input-group-btn .btn-file") ||
        !window.CSS || !CSS.supports("selector(:has(*))")) return;
    input.dataset.sgHitbox = "";
    input.style.setProperty("top","0","important");
    input.style.setProperty("left","0","important");
  }

  function nativeRange(input) {
    var range = $(input).data("ionRangeSlider");
    var host = input.previousElementSibling;
    if (!range || !range.result || !range.options || !host ||
        !host.classList.contains("irs--shiny")) return;
    if (window.ResizeObserver) {
      if (!rangeSizes) rangeSizes = new ResizeObserver(resizeRanges);
      rangeSizes.observe(host);
    }
    var options = range.options;
    var result = range.result;
    var line = host.querySelector(".irs-line");
    var label = document.getElementById(input.id + "-label") ||
      input.closest(".shiny-input-container")?.querySelector("label");
    var name = input.getAttribute("aria-label") || (label && label.textContent.trim());
    if (!line || !name || !options.keyboard || options.values && options.values.length) return;
    var both = options.type === "double";
    var disabled = options.disable || options.block || input.disabled;
    // Ion treats focus on the track as a pointer click at the center of
    // the floating label. Its cached width can be stale after a tab or
    // viewport change. Put the tab stop on the actual thumb in both modes.
    if (line.hasAttribute("role")) return;
    (both ? ["from","to"] : ["from"]).forEach(function (end, index) {
      var handle = host.querySelector(both ? ".irs-handle." + end : ".irs-handle");
      if (!handle || (handle.hasAttribute("role") && !rangeTargets.has(handle))) return;
      var values = host.querySelector(both ? ".irs-" + end : ".irs-single");
      var min = options.min;
      var max = options.max;
      var interval = Number(options.min_interval || 0);
      var limit = Number(options.max_interval || 0);
      if (both && !index) {
        max = result.to - interval;
        if (limit) min = Math.max(min, result.to - limit);
      } else if (both) {
        min = result.from + interval;
        if (limit) max = Math.min(max, result.from + limit);
      }
      if (Number.isFinite(options[end + "_min"])) min = Math.max(min,options[end + "_min"]);
      if (Number.isFinite(options[end + "_max"])) max = Math.min(max,options[end + "_max"]);
      var now = result[end];
      var locked = !!(disabled || options[end + "_fixed"]);
      var lang = (document.documentElement.lang || "en").toLowerCase().split("-")[0];
      var suffix = { en:["minimum","maximum"], fr:["minimum","maximum"],
        de:["Minimum","Maximum"], es:["mínimo","máximo"], pt:["mínimo","máximo"],
        it:["minimo","massimo"], ja:["最小","最大"], zh:["最小值","最大值"]
      }[lang] || ["1","2"];
      line.tabIndex = -1;
      handle.setAttribute("role","slider");
      handle.tabIndex = locked ? -1 : 0;
      handle.setAttribute("aria-label",name + (both ? ", " + suffix[index] : ""));
      handle.setAttribute("aria-disabled",String(locked));
      handle.setAttribute("aria-valuemin",String(min));
      handle.setAttribute("aria-valuemax",String(max));
      handle.setAttribute("aria-valuenow",String(now));
      handle.setAttribute("aria-valuetext",values && values.textContent || String(now));
      var target = {input:input,end:end,both:both,min:min,max:max,locked:locked};
      rangeTargets.set(handle,target);
      // Pointer interaction may still move focus to the track.
      if (!both) rangeTargets.set(line,target);
    });
  }

  function paintNative() {
    nativeFrame = 0;
    var items = Array.from(pendingNative);
    pendingNative.clear();
    items.forEach(function (el) {
      if (!el.isConnected) return;
      // bslib 0.6 used a single opening policy. Expose the corresponding
      // responsive flags to the same CSS and sheet logic as later releases.
      // bslib still owns the toggle, expanded state and input binding.
      if (el.matches(".bslib-sidebar-layout")) {
        var open = el.dataset.bslibSidebarOpen;
        if (!["open","closed","desktop"].includes(open) || el.hasAttribute("data-collapsible-mobile")) return;
        el.dataset.collapsibleDesktop = el.dataset.collapsibleMobile = "true";
        el.dataset.openDesktop = open === "closed" ? "closed" : "open";
        el.dataset.openMobile = open === "open" ? "open" : "closed";
        return;
      }
      if (el.matches(".shiny-date-range-input")) return nameDateRange(el);
      if (el.matches("input.shiny-input-file")) return fileHitbox(el);
      if (el.matches("input.js-range-slider")) return nativeRange(el);
      if (el.matches(".irs--shiny")) {
        var input = el.nextElementSibling;
        if (input && input.matches("input.js-range-slider")) nativeRange(input);
        return;
      }
      if (el.matches(".bslib-sidebar-resize-handle[role=separator]")) {
        var aside = el.parentElement.querySelector(":scope > .sidebar");
        if (!aside) return;
        if (aside.id && !el.hasAttribute("aria-controls")) el.setAttribute("aria-controls",aside.id);
        if (el.hasAttribute("aria-valuenow")) return;
        // APG separators default to 0–100. Once the user resizes the
        // sidebar bslib supplies all three ARIA values in pixels itself.
        var width = el.parentElement.clientWidth;
        if (width) el.setAttribute("aria-valuenow",String(Math.min(100,Math.round(100 * aside.offsetWidth / width))));
        return;
      }
      if (el.matches("i[role=presentation][aria-label],.sg-phone-nav i[aria-label]")) {
        if (el.getAttribute("aria-hidden") === "true" || el.parentElement.textContent.trim()) {
          el.removeAttribute("aria-label");
          el.setAttribute("aria-hidden","true");
        } else {
          el.setAttribute("role","img");
        }
      }
    });
  }

  function queueNative(el, immediate) {
    if (el.nodeType !== 1 && el.nodeType !== 9) return;
    if (el.matches && el.matches(nativeSelector)) pendingNative.add(el);
    if (el.childElementCount) el.querySelectorAll(nativeSelector).forEach(function (node) {
      pendingNative.add(node);
    });
    if (!pendingNative.size || nativeFrame) return;
    // A page can connect to Shiny before WebKit grants a first animation
    // frame. Give the initial controls their semantics at DOM readiness.
    if (immediate) paintNative();
    else nativeFrame = requestAnimationFrame(paintNative);
  }

  // Ion binds the line to a single keyboard position, even on ranges.
  // Update the public slider object, then restore focus to its rebuilt
  // handle. The original input sends its normal change event to Shiny.
  function rangeKey(e) {
    var target = rangeTargets.get(e.target);
    if (!target || target.locked || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    var key = e.key;
    var range = $(target.input).data("ionRangeSlider");
    if (!range || !range.options || !Number.isFinite(range.result[target.end])) return;
    var step = Number(range.options.step);
    var now = range.result[target.end];
    var next = now;
    switch (key) {
      case "Home": next = target.min; break;
      case "End": next = target.max; break;
      case "PageUp": next += step * 10; break;
      case "PageDown": next -= step * 10; break;
      case "ArrowRight": case "ArrowUp": next += step; break;
      case "ArrowLeft": case "ArrowDown": next -= step; break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
    next = Math.max(target.min, Math.min(target.max, Number(next.toPrecision(15))));
    if (now === next) return;
    range.update({[target.end]:next});
    $(target.input).trigger("change");
    nativeRange(target.input);
    var host = target.input.previousElementSibling;
    var handle = host && host.querySelector(target.both ? ".irs-handle." + target.end : ".irs-handle");
    if (handle) handle.focus({preventScroll:true});
  }

  function bindNativeControls() {
    queueNative(document, true);
    document.addEventListener("keydown",rangeKey,true);
    $(document).on("change.sgRange shiny:bound.sgRange shiny:updateinput.sgRange",
      "input.js-range-slider",function () { queueNative(this); });
  }
