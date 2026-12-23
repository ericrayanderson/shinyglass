
  // A real grabber cycles between medium and fitted heights. Keyboard and
  // assistive technology users can perform the same action as a drag.
  function sizeControl(aside,header,dismiss = close) {
    const grip = doc.createElement("button");
    grip.type = "button";
    grip.className = "sg-grip";
    grip.setAttribute("aria-label",copy("resize"));
    grip.setAttribute("aria-expanded","true");
    grip.hidden = aside.tagName !== "DIALOG" && aside.offsetHeight < innerHeight * .55;
    header.append(grip);
    let start, last = 0, moved = false;
    function resize(half) {
      const y = aside.getBoundingClientRect().top;
      aside.style.removeProperty("--sg-pull");
      aside.classList.toggle("sg-half",half);
      grip.setAttribute("aria-expanded",String(!half));
      const delta = y - aside.getBoundingClientRect().top;
      if (delta && api()._transition) api()._transition(aside,[{translate:"0 "+delta+"px"},{translate:"0 0"}],305);
    }
    grip.addEventListener("click",e => {
      if (!moved || !e.detail) resize(!aside.classList.contains("sg-half"));
      moved = false;
    });
    header.addEventListener("pointerdown",e => {
      if (!phone.matches || !e.isPrimary || e.button || e.target.closest("button:not(.sg-grip),a,input,select")) return;
      // Avoid native image dragging through a moving top-layer sheet.
      // Otherwise the browser can issue pointercancel on the very first move.
      if (e.pointerType === "mouse" && e.cancelable) e.preventDefault();
      if (e.target === grip) grip.focus({preventScroll:true});
      start = e.clientY;
      last = 0;
      moved = false;
      e.target.setPointerCapture(e.pointerId);
    });
    header.addEventListener("pointermove",e => {
      if (start == null || !e.isPrimary) return;
      last = e.clientY - start;
      if (Math.abs(last) < 5 && !moved) return;
      moved = true;
      if (!api()._reducedMotion || !api()._reducedMotion()) {
        aside.style.setProperty("--sg-pull",Math.max(0,last)+"px");
      }
    });
    function finish(e) {
      if (start == null || !e.isPrimary) return;
      start = null;
      if (!moved) return;
      const half = aside.classList.contains("sg-half");
      if (e.type === "pointercancel") resize(half);
      else if (last > 80 && (half || grip.hidden || last > innerHeight*.38)) dismiss();
      else resize(last < -44 ? false : last > 44 && !grip.hidden || half);
    }
    header.addEventListener("pointerup",finish);
    header.addEventListener("pointercancel",finish);
    return grip;
  }
  window.shinyglass = window.shinyglass || {};
  window.shinyglass._sizeControl = sizeControl;
