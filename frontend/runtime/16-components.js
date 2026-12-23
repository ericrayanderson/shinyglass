
// Delegation also covers insertUI(), modules and reconnected sessions.
(function () {
  "use strict";
  const doc = document;
  const timers = new WeakMap();
  function open(host) {
    const dialog = host.querySelector(":scope > .sg-dialog");
    if (!dialog || dialog.open) return;
    dialog.showModal();
    const query = dialog.querySelector(".sg-command-query");
    if (query) {
      query.value = "";
      query.dispatchEvent(new Event("input", { bubbles: true }));
      query.focus();
    }
    dialog.addEventListener("close", () => {
      const trigger = host.querySelector(".sg-open");
      if (trigger && trigger.isConnected) trigger.focus();
    }, { once: true });
    // Shiny needs to remeasure outputs that were hidden in the closed sheet.
    window.dispatchEvent(new Event("resize"));
  }
  function queryItems(field) {
    return field.closest(".sg-dialog").querySelectorAll(".sg-command-items > *");
  }
  function updatePicker(field) {
    const host = field.closest(".sg-color");
    if (!host) return;
    const input = host.querySelector('input[type="text"]');
    const picker = host.querySelector("[data-sg-picker]");
    if (!input || !picker) return;
    if (field === picker && input.value !== picker.value) {
      input.value = picker.value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (field === input && /^#[0-9a-f]{6}$/i.test(input.value)) {
      picker.value = input.value;
    }
  }
  doc.addEventListener("input", event => {
    const el = event.target;
    if (el.matches(".sg-command-query")) {
      const value = el.value.trim().toLocaleLowerCase();
      queryItems(el).forEach(item => {
        item.hidden = !item.textContent.toLocaleLowerCase().includes(value);
      });
    }
    updatePicker(el);
  });
  doc.addEventListener("change", event => updatePicker(event.target));
  if (window.jQuery) window.jQuery(doc).on("change.sgColor", '.sg-color input[type="text"]',
    function () { updatePicker(this); });
  doc.addEventListener("click", event => {
    const el = event.target;
    if (!(el instanceof Element)) return;
    if (el.closest(".sg-open")) open(el.closest(".sg-dialog-host"));
    if (el.closest(".sg-close,.sg-confirm-action,.sg-command-items button,.sg-command-items a")) {
      const dialog = el.closest(".sg-dialog");
      if (dialog) dialog.close();
    }
    if (el.closest(".sg-dismiss")) el.closest(".sg-toast").hidden = true;
    doc.querySelectorAll(".sg-menu[open]").forEach(menu => {
      if (!menu.contains(el) || el.closest(".sg-menu-body button,.sg-menu-body a")) menu.open = false;
    });
  });
  doc.addEventListener("keydown", event => {
    const el = event.target;
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape" && el.closest(".sg-menu[open]")) {
      const menu = el.closest(".sg-menu");
      menu.open = false;
      menu.querySelector("summary").focus();
    }
    if (event.key === "Enter" && el.matches(".sg-command-query")) {
      event.preventDefault();
      const first = [...queryItems(el)].find(item => !item.hidden && !item.disabled);
      if (first) first.click();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" &&
        !doc.querySelector("dialog[open]")) {
      const host = [...doc.querySelectorAll('.sg-dialog-host[data-sg-shortcut="true"]')]
        .find(item => item.getClientRects().length);
      if (host) { event.preventDefault(); open(host); }
    }
  });
  let swipe;
  doc.addEventListener("touchstart", event => {
    const head = event.target.closest(".sg-bottom-sheet > header");
    swipe = head && event.touches.length === 1 ?
      { sheet: head.parentNode, start: event.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener("touchend", event => {
    if (swipe && event.changedTouches[0].clientY - swipe.start > 80) swipe.sheet.close();
    swipe = null;
  }, { passive: true });
  function toasts(node, added) {
    if (node.nodeType !== 1) return;
    const items = node.matches(".sg-toast") ? [node] : node.querySelectorAll(".sg-toast");
    items.forEach(el => {
      clearTimeout(timers.get(el));
      timers.delete(el);
      const ms = Number(el.dataset.sgDuration) * 1000;
      if (added && ms > 0) timers.set(el, setTimeout(() => { el.hidden = true; }, ms));
    });
  }
  function init() {
    toasts(doc.body, true);
    new MutationObserver(mutations => {
      for (const m of mutations) {
        m.removedNodes.forEach(node => toasts(node, false));
        m.addedNodes.forEach(node => toasts(node, true));
      }
    }).observe(doc.body, { childList: true, subtree: true });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
