  // Use the top layer to escape transformed and clipped layout containers.
  // The sidebar stays a child of bslib's layout, including during rotation.
  function release(restore) {
    if (!drawer) return;
    const {aside, toggle, header, original, form} = drawer;
    drawer = null;
    if (aside.matches(":popover-open")) aside.hidePopover();
    header.remove();
    if (form) toggle.setAttribute("aria-expanded","false");
    for (const [name,value] of Object.entries(original)) {
      if (value == null) aside.removeAttribute(name);
      else aside.setAttribute(name,value);
    }
    aside.classList.remove("sg-drawer","sg-half");
    aside.style.removeProperty("--sg-pull");
    if (restore && toggle.isConnected) toggle.focus({preventScroll:true});
  }
  function close(restore = true) {
    if (!drawer) return;
    const {aside,toggle} = drawer;
    if (!drawer.form && aside.parentElement && !aside.parentElement.classList.contains("sidebar-collapsed")) toggle.click();
    release(restore);
  }
  function sheet(aside) {
    if (!phone.matches || options.sidebar !== "sheet" || !aside.showPopover ||
        aside.hidden || aside.closest("[data-glass-no-mobile],[data-sg-material=plain]") || aside.hasAttribute("popover") || !aside.getClientRects().length ||
        !aside.parentElement.matches('.bslib-sidebar-layout[data-collapsible-mobile="true"]:not(.sidebar-collapsed)')) return;
    const toggle = aside.parentElement.querySelector(":scope > .collapse-toggle");
    if (!toggle || !toggle.getClientRects().length) return;
    present(aside,toggle,false);
  }
  function present(aside,toggle,form) {
    if (drawer) close();
    const original = {};
    for (const name of ["popover","role","aria-label"]) original[name] = aside.getAttribute(name);
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "sg-drawer-close";
    // The server sees each edit as it happens. Closing has no separate
    // save or confirmation semantics.
    button.setAttribute("aria-label",copy("close"));
    const header = doc.createElement("div");
    header.className = "sg-drawer-header";
    header.append(button);
    button.addEventListener("click",() => close());
    const label = aside.querySelector(".sidebar-title");
    const title = doc.createElement("span");
    title.textContent = original["aria-label"] || (label ? "" : copy("controls"));
    header.append(title);
    aside.setAttribute("popover","manual");
    // Treat the sheet as non-modal. Tab can move to the controls outside
    // it, in which case the sheet closes without changing the new focus.
    aside.setAttribute("role","dialog");
    if (!original["aria-label"]) aside.setAttribute("aria-label",label ? label.textContent : copy(form ? "controls" : "sidebar"));
    aside.classList.add("sg-drawer");
    aside.prepend(header);
    drawer = {aside,toggle,header,original,form};
    try { aside.showPopover(); }
    catch (_) {
      release(false);
      if (form) undoPanel();
      return;
    }
    if (form) toggle.setAttribute("aria-expanded","true");
    sizeControl(aside,header);
    button.focus({preventScroll:true});
    if (api()._transition) api()._transition(aside,[{translate:"0 16%"},{translate:"0 0"}],310);
  }
  function sidebarEvent(e) {
    const aside = e.target;
    if (!aside.matches(".sidebar")) return;
    if (e.detail.open) sheet(aside);
    else if (drawer && drawer.aside === aside) release(true);
  }
  function dismiss(e) {
    if (!drawer || e.defaultPrevented) return;
    if (e.type === "keydown") {
      if (e.key !== "Escape" || e.target.closest(".selectize-control.dropdown-active,.dropdown.show,.modal.show,dialog[open]")) return;
      e.preventDefault();
      close();
      return;
    }
    if (!drawer.aside.contains(e.target) && !drawer.toggle.contains(e.target) &&
        !e.target.closest(".dropdown-menu,.selectize-dropdown,.datepicker,.popover,.modal,dialog")) close(false);
  }

  // Some bslib versions initialize a desktop sidebar once, then keep
  // it expanded across a breakpoint. Respect the page's phone default
  // on entry and restore the person's previous desktop choice on exit.
  const desktopState = new WeakMap();
  function adaptSidebars() {
    const sidebar = window.bslib && window.bslib.Sidebar;
    if (options.sidebar !== "sheet" || !sidebar || !sidebar.getInstance) return;
    if (drawer && !phone.matches) release(false);
    const selector = '.bslib-sidebar-layout[data-collapsible-mobile="true"][data-collapsible-desktop="true"]';
    doc.querySelectorAll(selector).forEach(layout => {
      if (layout.closest("[data-glass-no-mobile],[data-sg-material=plain]") ||
          !["closed","close"].includes(layout.dataset.openMobile)) return;
      const instance = sidebar.getInstance(layout);
      if (!instance || typeof instance.toggle !== "function") return;
      const open = !layout.classList.contains("sidebar-collapsed");
      if (phone.matches) desktopState.set(layout,open);
      const next = phone.matches ? false :
        (desktopState.get(layout) ?? layout.dataset.openDesktop === "open");
      if (open === next) return;
      const focused = layout.querySelector(":scope > .sidebar")?.contains(doc.activeElement);
      instance.toggle(next ? "open" : "close",true);
      if (!next && focused) layout.querySelector(":scope > .collapse-toggle")?.focus({preventScroll:true});
    });
  }
