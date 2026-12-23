// Optional decorative images only. Never rasterize application children.
// One detached context serves the whole page. Copy a single frame on resize,
// then release the texture. Static glass needs no animation loop.
(function () {
  "use strict";
  const doc = document;
  if (window.__shinyglassLenses) return;
  window.__shinyglassLenses = true;
  const root = doc.documentElement;
  const selector = ".sg-lens[data-sg-image]";
  const active = new Set();
  const dirty = new Set();
  const samples = new WeakMap();
  let frame = 0;
  let renderer;
  function createRenderer() {
    const surface = doc.createElement("canvas");
    const gl = surface.getContext("webgl", {
      alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, code) {
      const part = gl.createShader(type);
      gl.shaderSource(part, code);
      gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error("Lens unavailable");
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 point;
      varying vec2 uv;
      void main(){
        uv = vec2(.5 + .5 * point.x, .5 - .5 * point.y);
        gl_Position = vec4(point,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 uv;
      uniform sampler2D scene;
      uniform vec2 resolution, crop;
      uniform float radius, depth, dispersion;
      void main(){
        vec2 p = (uv - .5) * resolution;
        vec2 q = abs(p) - .5 * resolution + radius;
        float d = max(0.,radius - length(max(q,0.)) - min(max(q.x,q.y),0.));
        vec2 n = sign(p) * normalize(max(q,0.) + .001);
        float t = clamp(d / max(radius,6.),0.,1.);
        float cosI = sqrt(t * (2. - t));
        float f = .04 + .96 * pow(1. - cosI,5.);
        vec2 bend = depth * exp(-2.8 * t) * radius * n / resolution;
        vec2 base = .5 + (uv - .5) * crop;
        vec3 c = vec3(texture2D(scene,base + bend*(1. - dispersion)).r,
                      texture2D(scene,base + bend).g,
                      texture2D(scene,base + bend*(1. + dispersion)).b);
        float light = max(0., dot(n,vec2(-.5,-.866)));
        gl_FragColor = vec4(mix(c, vec3(.9,.97,1.), f * (.45 + .55 * light)),1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "point");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const uniform = name => gl.getUniformLocation(program,name);
    surface.addEventListener("webglcontextlost", () => {
      renderer = null;
      active.forEach(queue);
    });
    return (img, canvas, w, h, radius, profile) => {
      const factor = Math.min(devicePixelRatio || 1, 1.5, 1280 / Math.max(w,h));
      surface.width = canvas.width = Math.max(1,Math.round(w * factor));
      surface.height = canvas.height = Math.max(1,Math.round(h * factor));
      gl.viewport(0,0,canvas.width,canvas.height);
      const texture = gl.createTexture();
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
          gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
        }
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
        const ratio = (w / h) / (img.naturalWidth / img.naturalHeight);
        gl.uniform2f(uniform("resolution"), w,h);
        gl.uniform2f(uniform("crop"),Math.min(1,ratio),Math.min(1,1/ratio));
        gl.uniform1f(uniform("radius"),Math.min(radius,w/2,h/2));
        gl.uniform1f(uniform("depth"),profile === "thin" ? .22 : profile === "deep" ? .66 : .44);
        gl.uniform1f(uniform("dispersion"),profile === "thin" ? 0 : profile === "crystal" ? .085 : .035);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return false;
        canvas.getContext("2d").drawImage(surface,0,0);
        return true;
      } finally { gl.deleteTexture(texture); }
    };
  }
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
