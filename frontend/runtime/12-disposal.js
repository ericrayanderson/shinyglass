
  // Shiny unbinds before renderUI removes the old subtree. jQuery then
  // discards the element's data, but Selectize and ion.rangeSlider also
  // retain references from document/window. Keep the plugin only until
  // the next task. Rebinding, moving or $.detach() must preserve it.
  var unboundPlugins = new Map();
  var disposalTimer = null;
  var pluginControls = "input.js-range-slider,select.selectized";

  function disposeRemovedPlugins() {
    disposalTimer = null;
    var batch = unboundPlugins;
    unboundPlugins = new Map();
    batch.forEach(function (plugin, el) {
      if (el.isConnected || $.hasData(el)) return;
      if (el.selectize !== plugin && plugin.input !== el) return;
      plugin.destroy();
    });
  }

  $(document).on("shiny:bound.glassDisposal", pluginControls, function () {
    unboundPlugins.delete(this);
  }).on("shiny:unbound.glassDisposal", pluginControls, function (e) {
    var name = e.binding && e.binding.name;
    var plugin = name === "shiny.selectInput" ? this.selectize :
      name === "shiny.sliderInput" ? $.data(this, "ionRangeSlider") : null;
    if (!plugin || typeof plugin.destroy !== "function") return;
    unboundPlugins.set(this, plugin);
    if (disposalTimer === null) disposalTimer = setTimeout(disposeRemovedPlugins, 0);
  });

  // Shiny removes its modal wrapper on hidden.bs.modal. Bootstrap 5's
  // global instance table and window resize handler outlive that removal.
  // Leave reusable modals and any focus placed by the app alone.
  var modalOpeners = new WeakMap();
  $(document).on("show.bs.modal.glassDisposal", function (e) {
    if (e.target.id !== "shiny-modal") return;
    var opener = e.relatedTarget || document.activeElement;
    if (opener && opener !== document.body) modalOpeners.set(e.target, opener);
  }).on("hidden.bs.modal.glassDisposal", function (e) {
    var modal = e.target;
    if (modal.id !== "shiny-modal" || !modal.closest("#shiny-modal-wrapper")) return;
    Promise.resolve().then(function () {
      if (modal.isConnected) return;
      var controller = window.bootstrap && window.bootstrap.Modal;
      var instance = controller && controller.getInstance && controller.getInstance(modal);
      if (instance) instance.dispose();
      var opener = modalOpeners.get(modal);
      if (opener && opener.isConnected && document.activeElement === document.body &&
          !document.querySelector(".modal.show,dialog[open]")) opener.focus({preventScroll:true});
      modalOpeners.delete(modal);
    });
  });
