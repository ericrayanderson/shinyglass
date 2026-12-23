
  // Shiny's sidebarLayout() predates bslib and has no collapse control.
  // Enhance the exact pair of top-level landmarks only. Leave nested
  // layouts, hand-built columns and permanently inline forms untouched.
  const formSelector = "form.well:is([role=complementary],.sg-panel)";
  let panel, serial = 0;
  function sidebarForm() {
    if (!phone.matches || options.sidebar !== "sheet" || !HTMLElement.prototype.showPopover ||
        root.dataset.glassDesign !== "adaptive") return;
    const forms = doc.querySelectorAll("body > :is(.container,.container-fluid) > .row > [class*='col-'] > " + formSelector);
    if (forms.length !== 1) return;
    const form = forms[0], column = form.parentElement, row = column.parentElement;
    if (form.closest("[data-glass-no-mobile],[data-sg-material=plain],[hidden]") ||
        !form.querySelector(".shiny-input-container") ||
        row.children.length !== 2 || column.children.length !== 1 ||
        !row.querySelector(":scope > [role=main]") ||
        (form.hasAttribute("popover") && (!drawer || drawer.aside !== form))) return;
    return form;
  }
  function undoPanel() {
    if (!panel) return;
    const {form,column,toggle,heading,assigned} = panel;
    if (drawer && drawer.aside === form) release(false);
    toggle.remove();
    if (heading) heading.classList.remove("sg-panel-heading");
    if (assigned && form.id === assigned) form.removeAttribute("id");
    column.classList.remove("sg-panel-column");
    form.classList.remove("sg-panel");
    panel = null;
  }
  function adaptForm() {
    const form = sidebarForm();
    if (panel && (form !== panel.form || !panel.toggle.isConnected)) undoPanel();
    if (!form || panel || !form.getClientRects().length) return;
    const column = form.parentElement, row = column.parentElement;
    const before = row.previousElementSibling;
    const heading = before && before.matches("h1:not([id]),h2:not([id])") ? before : null;
    const toggle = doc.createElement("button");
    toggle.type = "button";
    toggle.className = "sg-panel-toggle";
    toggle.textContent = form.getAttribute("aria-label") || copy("controls");
    toggle.setAttribute("aria-expanded","false");
    toggle.setAttribute("aria-haspopup","dialog");
    let assigned;
    if (!form.id) {
      do { assigned = "sg-panel-" + (++serial); } while (doc.getElementById(assigned));
      form.id = assigned;
    }
    toggle.setAttribute("aria-controls",form.id);
    if (heading) {
      heading.classList.add("sg-panel-heading");
      heading.append(toggle);
    } else row.before(toggle);
    panel = {form,column,toggle,heading,assigned};
    const focused = form.contains(doc.activeElement) && doc.activeElement;
    column.classList.add("sg-panel-column");
    form.classList.add("sg-panel");
    toggle.addEventListener("click",() => {
      if (drawer && drawer.aside === form) close();
      else present(form,toggle,true);
    });
    if (focused) {
      present(form,toggle,true);
      focused.focus({preventScroll:true});
    }
  }
