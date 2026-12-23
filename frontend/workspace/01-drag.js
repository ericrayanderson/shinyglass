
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
