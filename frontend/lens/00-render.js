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
