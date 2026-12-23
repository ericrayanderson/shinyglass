// This dependency is only requested by editable layouts and keyboard shortcuts.
(function () {
  "use strict";
  const mounted = new WeakSet();
  const name = item => item.dataset.sgKey;
  function element(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = "sg-" + cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(cls, text, label) {
    const el = element("button", "arrange-" + cls, text);
    el.type = "button";
    if (label) {
      el.setAttribute("aria-label", label);
      el.title = label;
    }
    return el;
  }
  function insert(parent, item, before) {
    // moveBefore keeps iframes and focus alive. Existing Shiny inputs and
    // output bindings stay on their original nodes with either method.
    if (item === before || item.nextElementSibling === before) return;
    if (parent.moveBefore) parent.moveBefore(item, before);
    else parent.insertBefore(item, before);
  }
  function layout(root) {
    const list = root.querySelector(":scope > .sg-layout-list");
    if (!list || mounted.has(root)) return;
    mounted.add(root);
    const items = () => Array.from(list.children);
    const original = items();
    const toolbar = root.classList.contains("sg-layout-toolbar");
    const store = root.id && root.dataset.sgSave === "true" ?
      "shinyglass:layout:v1:" + location.pathname + ":" + root.id : null;
    const head = element("div", "layout-head");
    const status = element("span", "layout-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-atomic", "true");
    const label = toolbar ? "Customize" : "Edit layout";
    const toggle = button("toggle", label);
    const reset = button("reset", "Reset");
    const hint = element("span", "layout-hint", "Drag or use the arrow buttons");
    head.append(hint, reset, toggle, status);
    root.prepend(head);
    const announce = text => { status.textContent = text; };
    const hidden = item => item.hasAttribute("data-sg-omitted");
    const editing = () => root.hasAttribute("data-sg-edit");
    const handles = new Map();
    let picked = null;
    function save(clear) {
      if (!store) return;
      try {
        if (clear) localStorage.removeItem(store);
        else localStorage.setItem(store, JSON.stringify({
          order: items().map(name),
          hidden: toolbar ? items().filter(hidden).map(name) : []
        }));
      } catch (_) {
        announce("Layout updated for this visit. Storage is unavailable.");
      }
    }
    function restore() {
      if (!store) return;
      try {
        const value = JSON.parse(localStorage.getItem(store));
        if (!Array.isArray(value?.order) || !Array.isArray(value.hidden)) return;
        // Unknown stored keys never become DOM, and new panels stay available.
        const current = new Map(original.map(item => [name(item), item]));
        let index = 0;
        for (const key of value.order) {
          const item = current.get(key);
          if (!item) continue;
          current.delete(key);
          insert(list, item, list.children[index++]);
          if (toolbar) item.toggleAttribute("data-sg-omitted", value.hidden.includes(key));
        }
      } catch (_) { /* corrupt, blocked or unavailable storage */ }
    }
    function pick(item) {
      if (picked) handles.get(picked).grip.setAttribute("aria-pressed", "false");
      picked = item;
      if (!picked) return;
      handles.get(item).grip.setAttribute("aria-pressed", "true");
      announce("Moving " + name(item) + ". Select a destination or use the arrow keys.");
    }
    function update() {
      const edit = editing();
      hint.hidden = reset.hidden = !edit;
      toggle.textContent = edit ? "Done" : label;
      toggle.setAttribute("aria-expanded", String(edit));
      items().forEach((item, i) => {
        const {bar, earlier, later, visibility} = handles.get(item);
        bar.hidden = !edit;
        item.hidden = !edit && hidden(item);
        earlier.disabled = i === 0;
        later.disabled = i === list.children.length - 1;
        if (toolbar) {
          visibility.setAttribute("aria-pressed", String(!hidden(item)));
          visibility.textContent = hidden(item) ? "Off" : "On";
        }
      });
    }
    function move(item, target, focus = true) {
      pick(null);
      const from = items().indexOf(item);
      const to = Math.max(0, Math.min(target, list.children.length - 1));
      if (from < 0) return;
      if (from !== to) {
        const before = list.children[to];
        insert(list, item, from < to ? before.nextElementSibling : before);
        update();
      }
      if (focus) handles.get(item).grip.focus({preventScroll: true});
      handles.get(item).grip.scrollIntoView({block: "nearest", inline: "nearest"});
      announce(name(item) + ", position " + (to + 1) + " of " + list.children.length + ".");
      if (from !== to) save(false);
    }
    function edit(on) {
      pick(null);
      root.toggleAttribute("data-sg-edit", on);
      update();
      announce(on ? "Editing. Drag or use arrow keys on a handle." : "Finished editing.");
      toggle.focus({preventScroll: true});
    }
    toggle.addEventListener("click", () => edit(!editing()));
    reset.addEventListener("click", () => {
      pick(null);
      original.forEach((item, i) => {
        item.removeAttribute("data-sg-omitted");
        insert(list, item, list.children[i]);
      });
      update();
      announce("Original layout restored.");
      save(true);
    });
    head.addEventListener("keydown", event => {
      if (event.key === "Escape" && editing()) edit(false);
    });
    restore();
    for (const item of original) {
      const bar = element("div", "arrange");
      const grip = button("move", name(item), "Move " + name(item));
      grip.setAttribute("aria-pressed", "false");
      grip.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight Home End");
      const earlier = button("step", "↑", "Move " + name(item) + " earlier");
      const later = button("step", "↓", "Move " + name(item) + " later");
      const visibility = button("visible", "", "Show " + name(item));
      handles.set(item, {bar, grip, earlier, later, visibility});
      bar.append(grip, earlier, later);
      if (toolbar) bar.appendChild(visibility);
      item.prepend(bar);
      visibility.addEventListener("click", () => {
        item.toggleAttribute("data-sg-omitted");
        update();
        announce(name(item) + (hidden(item) ? " hidden." : " shown."));
        save(false);
      });
      earlier.addEventListener("click", () => move(item, items().indexOf(item) - 1));
      later.addEventListener("click", () => move(item, items().indexOf(item) + 1));
      const dragged = drag(grip, item, list, move, pick);
      grip.addEventListener("click", event => {
        if (event.detail && dragged()) return;
        if (!picked) pick(item);
        else if (picked === item) { pick(null); announce("Move canceled."); }
        else move(picked, items().indexOf(item));
      });
      bar.addEventListener("keydown", event => {
        if (event.key === "Escape") {
          event.preventDefault();
          if (picked) { pick(null); announce("Move canceled."); }
          else edit(false);
          return;
        }
        if (event.target !== grip || event.altKey || event.ctrlKey || event.metaKey) return;
        const i = items().indexOf(item);
        const right = getComputedStyle(root).direction === "rtl" ? -1 : 1;
        const to = {ArrowUp:i-1, ArrowDown:i+1, ArrowLeft:i-right, ArrowRight:i+right,
          Home:0, End:list.children.length - 1}[event.key];
        if (typeof to === "number") { event.preventDefault(); move(item, to); }
      });
    }
    update();
  }

  function drag(grip, item, list, move, pick) {
    let start, destination, badge, frame, moved = false;
    function clear() {
      cancelAnimationFrame(frame);
      if (destination) destination.removeAttribute("data-sg-drop");
      if (badge) badge.remove();
      item.removeAttribute("data-sg-moving");
      start = destination = badge = frame = null;
    }
    function hit() {
      const target = document.elementFromPoint(start.x, start.y);
      const next = Array.from(list.children).find(child => child.contains(target));
      if (next === destination) return;
      if (destination) destination.removeAttribute("data-sg-drop");
      destination = next;
      if (next && next !== item) next.setAttribute("data-sg-drop", "");
    }
    function scroll() {
      frame = null;
      if (!item.isConnected || grip.parentElement.hidden) { clear(); return; }
      const host = start.scroll;
      const box = host === document.scrollingElement ?
        {top:0, bottom:innerHeight} : host.getBoundingClientRect();
      const dy = Math.min(0, start.y-box.top-42) + Math.max(0, start.y-box.bottom+42);
      if (dy) {
        const old = host.scrollTop;
        host.scrollTop += Math.sign(dy)*Math.min(20, Math.ceil(Math.abs(dy)/3));
        if (old !== host.scrollTop) { hit(); frame = requestAnimationFrame(scroll); }
      }
    }
    grip.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      moved = false;
      let host = list.parentElement;
      while (host && !(host.scrollHeight > host.clientHeight &&
             /auto|scroll/.test(getComputedStyle(host).overflowY))) host = host.parentElement;
      start = {id:event.pointerId, x:event.clientX, y:event.clientY,
        scroll:host || document.scrollingElement};
      grip.setPointerCapture(event.pointerId);
    });
    grip.addEventListener("pointermove", event => {
      if (!start || start.id !== event.pointerId) return;
      if (!moved) {
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
        pick(null);
        moved = true;
        item.setAttribute("data-sg-moving", "");
        badge = element("span", "arrange-drag", name(item));
        badge.setAttribute("aria-hidden", "true");
        document.body.appendChild(badge);
      }
      start.x = event.clientX;
      start.y = event.clientY;
      badge.style.transform = "translate(" + (start.x + 8) + "px," + (start.y + 12) + "px)";
      hit();
      if (!frame) frame = requestAnimationFrame(scroll);
    });
    grip.addEventListener("pointerup", event => {
      if (!start || start.id !== event.pointerId) return;
      const index = Array.from(list.children).indexOf(destination);
      clear();
      if (moved && index !== -1) move(item, index);
    });
    grip.addEventListener("keydown", event => {
      if (start && event.key === "Escape") { clear(); event.stopPropagation(); }
    });
    grip.addEventListener("pointercancel", clear);
    grip.addEventListener("lostpointercapture", clear);
    return () => moved;
  }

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
