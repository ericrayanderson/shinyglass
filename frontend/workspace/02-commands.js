
  const mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  const selector = "button,a[href],input:not([type=hidden]),textarea,select";
  function chord(wrap) {
    const keys = wrap.dataset.sgChord.split("+");
    const last = keys.length - 1;
    if (keys[last].length === 1) keys[last] = keys[last].toUpperCase();
    keys[0] = mac ? "Meta" : "Control";
    return keys.join("+");
  }
  function annotate(wrap) {
    const control = wrap.querySelector(selector);
    if (!control || mounted.has(control)) return;
    mounted.add(control);
    const shortcut = chord(wrap);
    if (!control.hasAttribute("aria-keyshortcuts")) control.setAttribute("aria-keyshortcuts", shortcut);
    if (!control.hasAttribute("title")) {
      control.title = shortcut.replace("Meta+", "⌘").replace("Control+", "Ctrl+");
    }
  }
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
        (mac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)) return;
    if (event.target.isContentEditable ||
        event.target.closest?.("input,select,textarea,[role=textbox],[role=combobox],.sg-arrange") ||
        document.querySelector("dialog[open],.modal.show,.modal.in,[aria-modal=true]:not([hidden])")) return;
    const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
    const shortcut = (mac ? "Meta+" : "Control+") + (event.shiftKey ? "Shift+" : "") + key;
    for (const wrap of document.querySelectorAll(".sg-key-command")) {
      if (shortcut !== chord(wrap)) continue;
      const el = wrap.querySelector(selector);
      if (!el || el.matches(":disabled") || !el.getClientRects().length ||
          el.closest("[inert],[aria-hidden=true],[aria-disabled=true]") ||
          getComputedStyle(el).visibility !== "visible") continue;
      event.preventDefault();
      el.focus();
      if (el.matches("button,a,input:is([type=submit],[type=button],[type=checkbox],[type=radio])")) el.click();
      break;
    }
  });
  function added(node) {
    if (node.nodeType !== 1) return;
    if (node.matches(".sg-layout")) layout(node);
    for (const child of node.querySelectorAll(".sg-layout")) layout(child);
    const wrap = node.closest(".sg-key-command");
    if (wrap) annotate(wrap);
    for (const child of node.querySelectorAll(".sg-key-command")) annotate(child);
  }
  function init() {
    added(document.body);
    // No separate document listeners or storage handles for removed panels.
    new MutationObserver(changes => {
      for (const change of changes) change.addedNodes.forEach(added);
    }).observe(document.body, {subtree:true,childList:true});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
