
  // Keep AdminLTE in charge of navigation. Mirror its classes to ARIA
  // and respect the theme switch that bs4Dash already puts in the header.
  function bindDashboardControls() {
    var shell = document.querySelector("body > .wrapper");
    if (!shell) return;
    var toggle = shell.querySelector(".main-header .sidebar-toggle,.main-header [data-widget=pushmenu]");
    var aside = shell.querySelector(":scope > .main-sidebar");
    if (!toggle || !aside) return;
    var bs4 = toggle.hasAttribute("data-widget");
    var small = window.matchMedia(bs4 ? "(max-width: 991.98px)" : "(max-width: 767.98px)");
    var body = document.body;
    var root = rootEl();
    var pressed = function () {
      return small.matches ? body.classList.contains("sidebar-open") : !body.classList.contains("sidebar-collapse");
    };
    var update = function () {
      toggle.setAttribute("aria-expanded",String(pressed()));
    };
    if (aside.id) toggle.setAttribute("aria-controls",aside.id);
    if (!toggle.hasAttribute("aria-label") && !toggle.textContent.trim()) {
      toggle.setAttribute("aria-label",toggle.title || "Toggle sidebar");
    }
    if (!toggle.hasAttribute("role")) toggle.setAttribute("role","button");
    if (!toggle.hasAttribute("href")) toggle.tabIndex = 0;
    toggle.addEventListener("keydown",function (event) {
      if (event.defaultPrevented || (event.key !== " " && (event.key !== "Enter" || toggle.href))) return;
      event.preventDefault();
      toggle.click();
    });
    new MutationObserver(update).observe(body,{attributes:true,attributeFilter:["class"]});
    if (small.addEventListener) small.addEventListener("change",update);
    else small.addListener(update);
    update();
    if (!bs4) return;
    // A text brand in the AdminLTE 3 sidebar otherwise disappears on
    // phones. Never clone IDs, server-bound outputs or custom branding.
    var brand = aside.querySelector(":scope > .brand-link");
    var nav = toggle.closest(".navbar-nav");
    if (brand && !brand.childElementCount && brand.textContent.trim() && nav &&
        nav.childElementCount === 1 && !shell.querySelector(".main-header .navbar-brand")) {
      var title = document.createElement("span");
      title.className = "sg-dashboard-title";
      title.textContent = brand.textContent.trim();
      title.setAttribute("aria-hidden","true");
      nav.after(title);
    }
    if (!body.hasAttribute("data-dark")) return;
    var selector = ".main-header .custom-switch #theme_switch";
    function sync() {
      var field = shell.querySelector(selector);
      if (!field) return;
      var dark = root.dataset.glassPreset === "dark";
      // Startup in bs4Dash dark=TRUE includes its own change event.
      if (body.dataset.dark !== "2" || body.classList.contains("dark-mode")) field.checked = dark;
      var icon = shell.querySelector(".dark-theme-icon");
      if (icon) {
        icon.classList.toggle("fa-sun",!dark);
        icon.classList.toggle("fa-moon",dark);
      }
    }
    function defaults() {
      [ ["theme_switch","Dark mode"],["help_switch","Help"] ].forEach(function (item) {
        var input = shell.querySelector(".main-header .custom-switch #" + item[0]);
        if (input && !input.hasAttribute("aria-label")) input.setAttribute("aria-label",item[1]);
      });
      sync();
    }
    $(shell).on("change.sgDashboard",selector,function () {
      applyPreset(this.checked ? "dark" : "light");
    });
    root.addEventListener("shinyglass:preset",sync);
    $(document).on("shiny:connected.sgDashboard",defaults);
    defaults();
  }
