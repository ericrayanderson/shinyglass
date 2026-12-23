
// A soft, graduated boundary between pinned controls and content scrolling
// underneath. Separate from the button material, noninteractive and reversible.
(function () {
  "use strict";
  const doc = document, root = doc.documentElement;
  if (window.__shinyglassEdges) return;
  window.__shinyglassEdges = true;
  let pending = 0, topBar, bottomBar, topEdge, bottomEdge, scrolling;
  const selector = ".navbar,.sg-phone-nav,nav.fixed-bottom,.glass-tabbar-bottom";
  const resize = window.ResizeObserver && new ResizeObserver(schedule);
  function schedule() {
    if (!pending && !doc.hidden) pending = requestAnimationFrame(paint);
  }
  function boundary(side) {
    const edge = doc.createElement("div");
    edge.className = "sg-scroll-boundary sg-edge-" + side;
    edge.setAttribute("aria-hidden","true");
    doc.body.appendChild(edge);
    return edge;
  }
  function update(edge, side, depth) {
    if (!depth) {
      if (edge) edge.hidden = true;
      return edge;
    }
    if (!edge) edge = boundary(side);
    if (edge.hidden) edge.hidden = false;
    const px = Math.ceil(depth)+"px";
    if (edge.style.height !== px) edge.style.height = px;
    return edge;
  }
  function paint() {
    pending = 0;
    const data = root.dataset;
    const enabled = data.glassDesign === "adaptive" && data.glassScrollEdge !== "false" &&
      data.glassFlatten !== "true" && !data.glassReducedTransparency && !data.glassForcedColors &&
      data.glassContrast !== "more" && !doc.hidden;
    let above = 0, below = 0;
    if (enabled && (topBar || bottomBar)) {
      const view = scrolling && scrolling.isConnected && scrolling.clientHeight > 0 ?
        scrolling : doc.scrollingElement;
      if (view && topBar && view.scrollTop > 1) {
        const r = topBar.getBoundingClientRect();
        // A pinned phone title can sit below a cutout taller than 48px.
        const pinned = r.top < 48 || topBar.classList.contains("sg-nav-host");
        if (r.bottom > 0 && pinned && r.height < innerHeight/3) above = r.bottom+28;
      }
      if (view && bottomBar && view.scrollHeight - view.clientHeight - view.scrollTop > 1) {
        const r = bottomBar.getBoundingClientRect();
        if (r.width && r.bottom >= innerHeight-72 && r.height < innerHeight/3) {
          below = innerHeight-r.top+32;
        }
      }
    }
    topEdge = update(topEdge,"top",above);
    bottomEdge = update(bottomEdge,"bottom",below);
  }
  function find() {
    if (resize) resize.disconnect();
    if (scrolling && !scrolling.isConnected) scrolling = null;
    topBar = doc.querySelector("body > .navbar:not(.fixed-bottom)");
    bottomBar = doc.querySelector(".sg-phone-nav,nav.fixed-bottom,.glass-tabbar-bottom");
    if (resize) [topBar,bottomBar,doc.body].forEach(el => { if (el) resize.observe(el); });
    schedule();
  }
  function init() {
    find();
    new MutationObserver(entries => {
      if (entries.some(m => [...m.addedNodes,...m.removedNodes].some(el =>
        el.nodeType === 1 && el.matches(selector)))) find();
    }).observe(doc.body,{childList:true});
    new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:[
      "data-glass-design","data-glass-scroll-edge","data-glass-reduced-transparency",
      "data-glass-contrast","data-glass-forced-colors","data-glass-flatten"]});
    window.addEventListener("resize",schedule,{passive:true});
    doc.addEventListener("visibilitychange",schedule);
    doc.addEventListener("shown.bs.tab",() => { scrolling = null; schedule(); });
    doc.addEventListener("scroll",e => {
      if (!topBar && !bottomBar) return;
      if (e.target === doc) scrolling = null;
      else if (e.target.matches && e.target.matches(".main,body,.bslib-page-main,.tab-pane")) scrolling = e.target;
      else return;
      schedule();
    },{capture:true,passive:true});
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
