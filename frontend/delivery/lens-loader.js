// A lens can be inserted long after the dependency arrives. Wait until a
// real image approaches the viewport. A plain CSS lens needs no renderer.
(() => {
  "use strict";
  const script = document.currentScript;
  if (!script || !script.src || window.__shinyglassLenses || window.__sgLensPending) return;
  const selector = ".sg-lens[data-sg-image]";
  const url = new URL("render.js",script.src);
  // Let a versioned query string survive a static export.
  url.search = new URL(script.src).search;
  let changes;
  let nearby;
  window.__sgLensPending = true;
  function load() {
    if (changes) changes.disconnect();
    if (nearby) nearby.disconnect();
    const renderer = document.createElement("script");
    renderer.src = url.href;
    if (script.nonce) renderer.nonce = script.nonce;
    renderer.onload = renderer.onerror = () => { delete window.__sgLensPending; };
    document.head.append(renderer);
  }
  function visit(node,added) {
    if (node.nodeType !== 1) return;
    function watch(el) {
      if (added) nearby.observe(el);
      else nearby.unobserve(el);
    }
    if (node.matches(selector)) watch(node);
    node.querySelectorAll(selector).forEach(watch);
  }
  function init() {
    if (!window.IntersectionObserver || !window.MutationObserver) return load();
    nearby = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting && e.target.isConnected)) load();
    },{rootMargin:"200px"});
    changes = new MutationObserver(records => records.forEach(record => {
      record.removedNodes.forEach(node => visit(node,false));
      record.addedNodes.forEach(node => visit(node,true));
    }));
    changes.observe(document.body,{childList:true,subtree:true});
    visit(document.body,true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
