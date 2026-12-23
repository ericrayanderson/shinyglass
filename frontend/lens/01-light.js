  function lighting(img) {
    const src = img.currentSrc || img.src;
    const cached = samples.get(img);
    if (cached && cached.src === src) return cached;
    // A tiny sample estimates surface color, relative light and texture.
    const scratch = doc.createElement("canvas");
    scratch.width = scratch.height = 16;
    const ctx = scratch.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img,0,0,16,16);
    const pixels = ctx.getImageData(0,0,16,16).data;
    let r=0, g=0, b=0, count=0, mean=0, squares=0;
    const linear = n => n <= .04045 ? n / 12.92 : Math.pow((n+.055)/1.055,2.4);
    for (let i=0; i<pixels.length; i+=4) {
      if (pixels[i+3] < 128) continue;
      const l = .2126*linear(pixels[i]/255) + .7152*linear(pixels[i+1]/255) + .0722*linear(pixels[i+2]/255);
      count++;
      mean += l;
      squares += l*l;
      r += pixels[i];
      g += pixels[i+1];
      b += pixels[i+2];
    }
    count = count || 1;
    mean /= count;
    const noise = Math.sqrt(Math.max(0,squares/count - mean*mean));
    const rgb = [r,g,b].map(x => Math.round(x/count)).join(", ");
    const sample = {src, mean, noise, rgb};
    samples.set(img,sample);
    return sample;
  }
  function disabled() {
    const d = root.dataset;
    return d.sgLight === "true" || d.glassFlatten === "true" || d.glassRefraction === "false" ||
      d.glassForcedColors || d.glassReducedTransparency || d.glassContrast === "more" ||
      matchMedia("(forced-colors: active), (prefers-reduced-transparency: reduce), (prefers-contrast: more)").matches;
  }
  function paint(el) {
    const img = el.querySelector(":scope > img.sg-environment");
    const canvas = el.querySelector(":scope > .sg-reflection");
    delete el.dataset.sgRendered;
    if (!img || !canvas || disabled() ||
        el.parentElement.closest(".sg-lens, [data-sg-material='plain']")) return;
    // A hidden decorative image has no box to trigger native lazy loading.
    // IntersectionObserver measures the visible parent instead.
    if (img.loading === "lazy") img.loading = "eager";
    if (!img.complete || !img.naturalWidth) return;
    try {
      const sample = lighting(img);
      const dark = root.dataset.glassPreset === "dark";
      const mismatch = dark ? sample.mean : 1 - sample.mean;
      // Clamp the decorative opacity to preserve text contrast even when
      // highlights span the entire range of luminance.
      const opacity = Math.max(.08, .33 - .20*mismatch - .32*sample.noise);
      el.style.setProperty("--sg-image-alpha", opacity.toFixed(3));
      el.style.setProperty("--sg-environment", "rgb(" + sample.rgb + ")");
      el.dataset.sgComplexity = sample.noise > .2 ? "high" : "low";
      el.dataset.sgRendered = "css";
      if (el.dataset.sgImage !== "webgl") return;
      if (renderer === undefined) {
        renderer = null;
        renderer = createRenderer();
      }
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      if (renderer && renderer(img,canvas,el.clientWidth,el.clientHeight,radius,el.dataset.sgLens)) {
        el.dataset.sgRendered = "webgl";
      }
    } catch (_) { el.dataset.sgRendered = "css"; } // e.g. tainted or cross-origin
  }
  function queue(el) {
    if (!active.has(el) || doc.hidden) return;
    dirty.add(el);
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (!doc.hidden) {
        for (const lens of dirty) if (lens.isConnected && active.has(lens)) paint(lens);
      }
      dirty.clear();
    });
  }
  const resize = window.ResizeObserver && new ResizeObserver(entries => entries.forEach(e => queue(e.target)));
  function show(el, on) {
    if (on && el.isConnected) {
      active.add(el);
      if (resize) resize.observe(el);
      queue(el);
    } else {
      active.delete(el);
      dirty.delete(el);
      if (resize) resize.unobserve(el);
    }
  }
  const visibility = window.IntersectionObserver && new IntersectionObserver(entries =>
    entries.forEach(e => show(e.target,e.isIntersecting)));
  function track(node, added) {
    if (node.nodeType !== 1) return;
    function register(el) {
      if (added && visibility) visibility.observe(el);
      else {
        if (visibility) visibility.unobserve(el);
        show(el,added);
      }
    }
    if (node.matches(selector)) register(node);
    node.querySelectorAll(selector).forEach(register);
  }
  doc.addEventListener("load", e => {
    if (e.target.matches && e.target.matches("img.sg-environment")) queue(e.target.parentNode);
  }, true);
  function refresh() { active.forEach(queue); }
  doc.addEventListener("visibilitychange",refresh);
  window.addEventListener("shinyglass:preferences",refresh);
  new MutationObserver(refresh).observe(root, {attributes:true,attributeFilter:[
    "data-glass-preset","data-glass-forced-colors","data-glass-reduced-transparency",
    "data-glass-flatten","data-glass-refraction","data-glass-contrast","data-sg-light"]});
  function start() {
    track(doc.body,true);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "attributes") queue(record.target);
        record.removedNodes.forEach(node => track(node,false));
        record.addedNodes.forEach(node => track(node,true));
      }
    }).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:["data-sg-lens","data-sg-image"]});
  }
  if (doc.body) start();
  else doc.addEventListener("DOMContentLoaded",start,{once:true});
})();
