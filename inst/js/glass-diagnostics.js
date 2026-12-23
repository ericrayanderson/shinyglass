// Optional browser diagnostics. Keep values and DOM references local.
// Only the allowlisted summaries in report() are eligible for export.
(function () {
  "use strict";
  if (window.shinyglassDiagnostics) return;
  const root = document.documentElement;
  const tokens = [
  [
    "blur",
    "--glass-blur",
    "material",
    "Backdrop blur radius (CSS length)."
  ],
  [
    "saturate",
    "--glass-saturate",
    "material",
    "Backdrop saturation."
  ],
  [
    "radius",
    "--glass-radius",
    "material",
    "Corner radius for glass surfaces."
  ],
  [
    "intensity",
    "--glass-intensity",
    "material",
    "Ultra Clear (0) to Tinted (1). Default 0.5."
  ],
  [
    "refract-a",
    "--glass-refract-a",
    "material",
    "Coloured leading-edge refraction cue. Alpha scales with intensity."
  ],
  [
    "refract-b",
    "--glass-refract-b",
    "material",
    "Coloured trailing-edge refraction cue. Alpha scales with intensity."
  ],
  [
    "refract-brightness",
    "--glass-refract-brightness",
    "material",
    "Backdrop brightness boost. Scales with intensity."
  ],
  [
    "refract-contrast",
    "--glass-refract-contrast",
    "material",
    "Backdrop contrast boost. Scales with intensity."
  ],
  [
    "bg",
    "--glass-bg",
    "surface",
    "Primary glass fill."
  ],
  [
    "bg-hover",
    "--glass-bg-hover",
    "surface",
    "Hover / active glass fill."
  ],
  [
    "bg-content",
    "--glass-bg-content",
    "surface",
    "Content-card fill (less chrome)."
  ],
  [
    "border",
    "--glass-border",
    "surface",
    "Rim / hairline border."
  ],
  [
    "border-outer",
    "--glass-border-outer",
    "surface",
    "Outer lip / side stroke."
  ],
  [
    "shadow",
    "--glass-shadow",
    "surface",
    "Drop shadow color."
  ],
  [
    "elevated-shadow",
    "--glass-elevated-shadow",
    "surface",
    "Floating chrome shadow."
  ],
  [
    "highlight",
    "--glass-highlight",
    "surface",
    "Top-edge highlight."
  ],
  [
    "specular",
    "--glass-specular",
    "surface",
    "Specular sheen."
  ],
  [
    "lip",
    "--glass-lip",
    "surface",
    "Bottom-edge lip."
  ],
  [
    "stroke-side",
    "--glass-stroke-side",
    "surface",
    "Side-edge stroke."
  ],
  [
    "body-bg",
    "--glass-body-bg",
    "ink",
    "Page / panel paper color."
  ],
  [
    "body-color",
    "--glass-body-color",
    "ink",
    "Primary body ink."
  ],
  [
    "menu-bg",
    "--glass-menu-bg",
    "ink",
    "Opaque overlay / menu fill."
  ],
  [
    "menu-color",
    "--glass-menu-color",
    "ink",
    "Overlay / menu ink."
  ],
  [
    "page-bg",
    "--glass-page-bg",
    "scene",
    "Wallpaper gradient."
  ],
  [
    "orb-1",
    "--glass-orb-1",
    "scene",
    "Ambient orb 1."
  ],
  [
    "orb-2",
    "--glass-orb-2",
    "scene",
    "Ambient orb 2."
  ],
  [
    "orb-3",
    "--glass-orb-3",
    "scene",
    "Ambient orb 3."
  ],
  [
    "wallpaper",
    "--glass-wallpaper",
    "scene",
    "Optional photo url(...)."
  ],
  [
    "wallpaper-wash",
    "--glass-wallpaper-wash",
    "scene",
    "Dim overlay on user photos."
  ],
  [
    "plot-panel",
    "--glass-plot-panel",
    "content",
    "Opaque plot/table panel fill."
  ],
  [
    "primary",
    "--glass-primary",
    "accent",
    "Accent / brand color."
  ],
  [
    "accent",
    "--glass-accent",
    "accent",
    "Alias of --glass-primary."
  ],
  [
    "on-primary",
    "--glass-on-primary",
    "accent",
    "Ink on solid accent fills."
  ],
  [
    "ior",
    "--glass-ior",
    "material",
    "Index of refraction for the squircle lens. Default 1.5."
  ],
  [
    "refraction-scale",
    "--glass-refraction-scale",
    "material",
    "Peak backdrop displacement in CSS pixels."
  ],
  [
    "dispersion",
    "--glass-dispersion",
    "material",
    "Rim chromatic spread. Dropped on low-tier devices."
  ],
  [
    "diffusion",
    "--glass-diffusion",
    "material",
    "Extra uniform blur multiplier for busy content."
  ],
  [
    "specular-top",
    "--glass-specular-top",
    "surface",
    "Static top specular highlight."
  ],
  [
    "specular-bottom",
    "--glass-specular-bottom",
    "surface",
    "Static bottom specular highlight."
  ],
  [
    "edge",
    "--glass-edge",
    "surface",
    "Darkened outer edge ring."
  ],
  [
    "press-scale",
    "--glass-press-scale",
    "motion",
    "Pressed control scale."
  ],
  [
    "scroll-edge-fade",
    "--glass-scroll-edge-fade",
    "motion",
    "Toolbar edge fade length."
  ],
  [
    "minimize-scale",
    "--glass-minimize-scale",
    "motion",
    "Shrunk tab bar scale."
  ],
  [
    "icon-clear",
    "--glass-icon-clear",
    "ink",
    "Monochrome clear-glass icon ink."
  ],
  [
    "bg-content-hover",
    "--glass-bg-content-hover",
    "surface",
    "Hovered content panel fill."
  ],
  [
    "rim",
    "--glass-rim",
    "surface",
    "Top rim light."
  ],
  [
    "edge-sheen",
    "--glass-edge-sheen",
    "surface",
    "Reflected light at the outer edge."
  ],
  [
    "stroke-tb",
    "--glass-stroke-tb",
    "surface",
    "Upper and lower rim stroke."
  ],
  [
    "inner-glow",
    "--glass-inner-glow",
    "surface",
    "Internal light along the edge."
  ],
  [
    "sheen-end",
    "--glass-sheen-end",
    "surface",
    "End of the top sheen."
  ],
  [
    "fill-sheen-end",
    "--glass-fill-sheen-end",
    "surface",
    "End of the surface reflection."
  ],
  [
    "edge-span",
    "--glass-edge-span",
    "surface",
    "Width of the edge reflection."
  ],
  [
    "table-scrim",
    "--glass-table-scrim",
    "content",
    "Background below table rows."
  ],
  [
    "table-stripe",
    "--glass-table-stripe",
    "content",
    "Alternating table row fill."
  ],
  [
    "wallpaper-blur",
    "--glass-wallpaper-blur",
    "scene",
    "Photo blur radius."
  ],
  [
    "wallpaper-brightness",
    "--glass-wallpaper-brightness",
    "scene",
    "Photo brightness multiplier."
  ],
  [
    "mesh-color-1",
    "--glass-mesh-color-1",
    "scene",
    "Mesh color 1."
  ],
  [
    "mesh-color-2",
    "--glass-mesh-color-2",
    "scene",
    "Mesh color 2."
  ],
  [
    "mesh-color-3",
    "--glass-mesh-color-3",
    "scene",
    "Mesh color 3."
  ],
  [
    "mesh-at-1",
    "--glass-mesh-at-1",
    "scene",
    "Mesh center 1 as a pair of percentages."
  ],
  [
    "mesh-at-2",
    "--glass-mesh-at-2",
    "scene",
    "Mesh center 2 as a pair of percentages."
  ],
  [
    "mesh-at-3",
    "--glass-mesh-at-3",
    "scene",
    "Mesh center 3 as a pair of percentages."
  ]
];
  const media = query => matchMedia(query).matches;
  const local = el => el.closest("dialog.sg-review,.sg-sampling,[data-sg-inspect]");
  const flag = key => root.dataset[key] === "true";
  const reduced = () => media("(prefers-reduced-motion: reduce)");
  const constrained = () => media("(prefers-reduced-transparency: reduce)");
  const contrast = () => media("(prefers-contrast: more)");
  const forced = () => media("(forced-colors:active)");

  function appearance() {
    const state = window.shinyglass?.getState?.() || {};
    const known = (value,choices) => choices.includes(value) ? value : "Unknown";
    const intensity = state.intensity;
    return {
      design: known(state.design, ["adaptive","classic","minimal"]),
      requested: known(state.preset, ["auto","dark","light"]),
      appearance: known(state.resolved_preset, ["dark","light"]),
      density: known(state.density, ["auto","comfortable","compact"]),
      intensity: Number.isFinite(intensity) ? Math.round(intensity * 100) : null,
      rendering: known(state.performance, ["auto","light","full"]),
      lightRendering: flag("sgLight"),
      reduceMotion: reduced() || flag("sgMotionLimited") || state.motion === false,
      reduceTransparency: constrained() || state.transparency === "reduce",
      moreContrast: contrast() || state.contrast === "more",
      forcedColors: forced(),
      width: innerWidth, height: innerHeight
    };
  }

  function luminance(rgb) {
    const [r,g,b] = rgb.map(channel => {
      const v = channel / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  }

  function opaque(value) {
    const match = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(value);
    return match ? luminance(match.slice(1).map(Number)) : null;
  }

  // Deliberately conservative. Never treat a transparent color as white
  // or guess at painted pixels behind a gradient or a backdrop filter.
  function textPair(control) {
    const style = getComputedStyle(control);
    const ink = opaque(style.color);
    if (ink == null || style.textShadow !== "none") return null;
    let paper = null;
    for (let node = control; node; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (Number(s.opacity) < 1 || s.filter !== "none" || s.mixBlendMode !== "normal") return null;
      if (paper != null) continue;
      if (s.backgroundImage !== "none" ||
          (s.backdropFilter && s.backdropFilter !== "none") ||
          (s.webkitBackdropFilter && s.webkitBackdropFilter !== "none")) return null;
      if (s.backgroundColor === "rgba(0, 0, 0, 0)" || s.backgroundColor === "transparent") continue;
      paper = opaque(s.backgroundColor);
      if (paper == null) return null;
    }
    if (paper == null) return null;
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.667 && parseFloat(style.fontWeight) >= 700);
    const ratio = (Math.max(ink,paper) + .05) / (Math.min(ink,paper) + .05);
    return {ratio,threshold: large ? 3 : 4.5};
  }

  function hasText(element) {
    return !!element?.textContent.trim();
  }

  function named(node) {
    if (node.getAttribute("aria-label")?.trim() || node.getAttribute("title")?.trim() ||
        node.getAttribute("alt")?.trim()) return true;
    if (Array.from(node.labels || []).some(hasText)) return true;
    const ids = node.getAttribute("aria-labelledby") || "";
    if (ids.split(/\s+/).some(id => id && hasText(document.getElementById(id)))) return true;
    if (node.matches("input[type=submit],input[type=reset],input[type=button]")) return true;
    if (node.matches("select,textarea,input,[role=slider]")) return false;
    return hasText(node) || !!node.querySelector("img[alt]:not([alt=''])");
  }

  function sample() {
    const findings = [];
    const totals = {checked:0,namesToReview:0,smallTargets:0,solidPairs:0,
      lowContrast:0,manualContrast:0,duplicateIds:0,limited:false};
    const add = (el,reason) => {
      if (findings.length < 40) findings.push({el,reason});
    };
    const ids = new Set();
    for (const el of document.querySelectorAll("[id]")) {
      if (!el.id || local(el)) continue;
      if (ids.has(el.id)) totals.duplicateIds++;
      ids.add(el.id);
    }
    const selector = "a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=slider],[role=tab],[role=switch]";
    for (const el of document.querySelectorAll(selector)) {
      if (local(el) || el.matches(":disabled,[aria-disabled=true]") ||
          el.closest("[hidden],[aria-hidden=true],[inert]")) continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.right <= 0 ||
          rect.top >= innerHeight || rect.left >= innerWidth ||
          getComputedStyle(el).visibility !== "visible") continue;
      if (totals.checked >= 250) { totals.limited=true; break; }
      totals.checked++;
      const kind = el.tagName.toLowerCase();
      if (!named(el)) {
        totals.namesToReview++;
        add(el, "Check the accessible name of this " + kind);
      }
      const targets = [rect,...Array.from(el.labels || [],label => label.getBoundingClientRect())];
      if (!targets.some(r=>r.width >= 24 && r.height >= 24)) {
        totals.smallTargets++;
        add(el,"Check the target size of this " + kind);
      }
      const pair = textPair(el);
      if (!pair) totals.manualContrast++;
      else {
        totals.solidPairs++;
        if (pair.ratio < pair.threshold) {
          totals.lowContrast++;
          add(el,"Review this " + kind + " color pair (" + pair.ratio.toFixed(2) + " to 1)");
        }
      }
    }
    return {totals,findings};
  }

  let timer, lastMeasure, attempt, request, stopAt, longTasks, sampleNotice;
  function endMeasurement(result) {
    cancelAnimationFrame(request);
    clearTimeout(stopAt);
    document.removeEventListener("visibilitychange",visibility);
    document.removeEventListener("keydown",cancel);
    longTasks?.disconnect();
    longTasks = null;
    lastMeasure = result;
    attempt = false;
    sampleNotice?.remove();
    sampleNotice = null;
  }
  function visibility() {
    if (document.hidden) endMeasurement({aborted:true});
  }
  function cancel(event) {
    if (event.key === "Escape") endMeasurement({aborted:true});
  }
  function measure() {
    if (attempt || document.hidden) return;
    dialog.close();
    clearTimeout(timer);
    sampleNotice?.remove();
    const notice = element("div",null,"sg-sampling");
    const message = element("span","Measuring frames for three seconds");
    message.setAttribute("role","status");
    const action = button("Stop",()=>{
      if (attempt) endMeasurement({aborted:true});
      else open("Timing");
    });
    notice.append(message,action);
    document.body.append(notice);
    sampleNotice = notice;
    attempt = true;
    lastMeasure = null;
    let start, previous, blocked = null;
    const intervals = [];
    if (window.PerformanceObserver?.supportedEntryTypes?.includes("longtask")) {
      longTasks = new PerformanceObserver(list=>{blocked += list.getEntries().length;});
      longTasks.observe({type:"longtask"});
      blocked = 0;
    }
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("keydown",cancel);
    stopAt = setTimeout(()=>endMeasurement({aborted:true}),7000);
    function next(time) {
      if (!attempt) return;
      if (previous != null) intervals.push(time-previous);
      if (start == null) start=time;
      previous=time;
      if (time-start < 3000) {
        request=requestAnimationFrame(next);
        return;
      }
      const sorted = intervals.sort((a,b)=>a-b);
      const percentile = p => Math.round(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)] * 10) / 10;
      endMeasurement({frames:sorted.length,duration:Math.round(time-start),
        median:percentile(.5),p95:percentile(.95),longest:percentile(1),longTasks:blocked});
      message.textContent="Frame sample ready";
      action.textContent="View results";
      // Keep focus with the app until the user chooses to inspect the result.
      document.body.append(notice);
      sampleNotice=notice;
      timer = setTimeout(()=>{
        if (notice.contains(document.activeElement)) return;
        notice.remove();
        if (notice===sampleNotice) sampleNotice=null;
      },12000);
    }
    request=requestAnimationFrame(next);
  }

  let dialog, body, trigger, active, results, insight, inspectTarget;
  const panes = ["Appearance","Tokens","Checks","Timing"];
  const yes = value => value ? "Yes" : "No";
  const element = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label,action) => {
    const el=element("button",label);
    el.type="button";
    el.addEventListener("click",action);
    return el;
  };

  function details(rows) {
    const list=element("dl");
    for (const [key,value] of rows) {
      const dd=element("dd",value);
      if (key==="Viewport") dd.className="sg-review-viewport";
      list.append(element("dt",key),dd);
    }
    body.append(list);
  }

  function appearancePane() {
    const state=appearance();
    details([
      ["Design",state.design],["Requested mode",state.requested],["Current mode",state.appearance],
      ["Intensity",state.intensity == null ? "Unknown" : state.intensity+"%"],
      ["Density",state.density],["Viewport",state.width+" × "+state.height],
      ["Rendering",state.rendering],["Light rendering",yes(state.lightRendering)]
    ]);
    body.append(element("h3","Accessibility preferences"));
    details([
      ["Limited motion",yes(state.reduceMotion)],["Reduced transparency",yes(state.reduceTransparency)],
      ["Increased contrast",yes(state.moreContrast)],["Forced colors",yes(state.forcedColors)]
    ]);
    body.append(element("p","These reflect the active app and the preferences your browser exposes."));
  }

  function tokenPane() {
    const search=element("input");
    search.type="search";
    search.placeholder="Search tokens";
    search.setAttribute("aria-label","Search tokens");
    const count=element("p");
    count.setAttribute("role","status");
    const listing=element("ul");
    const style=getComputedStyle(root);
    const rows=tokens.map(([name,css,group,description])=>{
      let value=style.getPropertyValue(css).trim();
      if (!value) value="Not set";
      if (/url\s*\(/i.test(value) || name==="wallpaper") value="Image values hidden";
      return {css,value,description,match:[css,description,group].join(" ").toLowerCase()};
    });
    function render() {
      const found=rows.filter(r=>r.match.includes(search.value.trim().toLowerCase()));
      count.textContent=found.length+" of "+rows.length+" properties on the page root";
      listing.replaceChildren();
      for (const row of found) {
        const li=element("li"), swatch=element("span",null,"sg-review-swatch");
        const value=element("code",row.value);
        if (/^(#|rgba?\(|hsla?\()/i.test(row.value) && CSS.supports("color",row.value)) {
          swatch.style.backgroundColor=row.value;
          value.prepend(swatch);
        }
        li.append(element("strong",row.css),value,element("small",row.description));
        listing.append(li);
      }
    }
    search.addEventListener("input",render);
    body.append(search,count,listing);
    render();
  }

  function inspect(el) {
    if (!el.isConnected) {
      insight.textContent="This control changed. Run the checks again.";
      return;
    }
    inspectTarget=el;
    dialog.close();
  }

  function checksPane() {
    const {totals,findings}=sample();
    results=totals;
    body.append(element("p","Review the "+(totals.limited?"first ":"")+totals.checked+
      " controls sampled in the viewport. These are screening checks. Confirm the results with a keyboard, assistive technology and pixel tests."));
    details([
      ["Names to check",totals.namesToReview],["Targets under 24 px",totals.smallTargets],
      ["Duplicate IDs on page",totals.duplicateIds],["Solid color pairs",totals.solidPairs],
      ["Low contrast pairs",totals.lowContrast],["Check on screen",totals.manualContrast]
    ]);
    body.append(element("p","Links within text and well-spaced targets can qualify for exceptions. Solid text colors use a 4.5 to 1 threshold, or 3 to 1 for large text. Test disabled states, icons, overlays and translucent surfaces separately."));
    if (findings.length) {
      body.append(element("h3","Review controls"));
      const list=element("ol");
      for (const finding of findings) {
        const row=element("li");
        row.append(button(finding.reason,()=>inspect(finding.el)));
        list.append(row);
      }
      body.append(list,element("p","Choose an item to focus it. The first 40 findings are listed."));
    }
  }

  function timingPane() {
    body.append(element("p","Start a three-second sample, then scroll or use your app. Choose View results or return here. Escape cancels the sample."));
    if (lastMeasure?.aborted) body.append(element("p","The last sample was interrupted."));
    else if (lastMeasure) {
      const t=lastMeasure;
      details([
        ["Duration",t.duration+" ms"],["Frame intervals",t.frames],
        ["Median",t.median+" ms"],["95th percentile",t.p95+" ms"],["Longest interval",t.longest+" ms"],
        ["Tasks over 50 ms",t.longTasks == null ? "Unavailable" : t.longTasks]
      ]);
    }
    const run=button("Measure frames",measure);
    run.className="sg-review-start";
    body.append(run,element("p","Intervals measure browser animation callbacks. At 60 Hz, a frame is about 16.7 ms. Background tabs, display refresh rate and device load influence these results."));
  }

  function report() {
    const data={appearance:appearance(),checks:results || null,timing:lastMeasure || null};
    const blob=new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"});
    const file=document.createElement("a");
    file.href=URL.createObjectURL(blob);
    file.download="shinyglass-diagnostics.json";
    dialog.append(file);
    file.click();
    file.remove();
    setTimeout(()=>URL.revokeObjectURL(file.href),10000);
    insight.textContent="Report prepared. Missing samples are marked null.";
  }

  function select(name) {
    active=name;
    const tabs=[...dialog.querySelectorAll("[role=tab]")];
    for (const tab of tabs) {
      const on=tab.textContent===name;
      tab.setAttribute("aria-selected",String(on));
      tab.tabIndex=on?0:-1;
      if (on) body.setAttribute("aria-labelledby",tab.id);
    }
    insight.textContent="";
    body.replaceChildren();
    [appearancePane,tokenPane,checksPane,timingPane][panes.indexOf(name)]();
    body.scrollTop=0;
  }

  function create() {
    let id="sg-live-review";
    while (document.getElementById(id)) id+="-panel";
    dialog=element("dialog",null,"sg-review");
    dialog.id=id;
    dialog.dataset.glassNoRefract="true";
    dialog.setAttribute("aria-label","App diagnostics");
    const header=element("div",null,"sg-review-top");
    const close=button("Done",()=>dialog.close());
    close.autofocus=true;
    header.append(element("h2","App diagnostics"),close);
    const nav=element("div",null,"sg-review-tabs");
    nav.setAttribute("role","tablist");
    nav.setAttribute("aria-label","Diagnostics");
    body=element("div",null,"sg-review-body");
    body.id=id+"-body";
    body.tabIndex=0;
    body.setAttribute("role","tabpanel");
    panes.forEach((name,i)=>{
      const tab=button(name,()=>select(name));
      tab.id=id+"-tab-"+i;
      tab.setAttribute("role","tab");
      tab.setAttribute("aria-controls",body.id);
      tab.addEventListener("keydown",event=>{
        const step=getComputedStyle(nav).direction==="rtl"?-1:1;
        const keys={ArrowLeft:i-step,ArrowRight:i+step,Home:0,End:panes.length-1};
        if (!Object.prototype.hasOwnProperty.call(keys,event.key)) return;
        event.preventDefault();
        const next=(panes.length+keys[event.key])%panes.length;
        select(panes[next]);
        nav.children[next].focus();
      });
      nav.append(tab);
    });
    const foot=element("div",null,"sg-review-foot");
    insight=element("p");
    insight.setAttribute("role","status");
    foot.append(button("Refresh",()=>select(active)),button("Save report",report),insight);
    dialog.append(header,nav,body,foot);
    document.body.append(dialog);
    dialog.addEventListener("close",()=>{
      if (dialog.open) return;
      body.replaceChildren();
      const target=inspectTarget || trigger;
      if (target?.isConnected) target.focus({preventScroll:false});
      inspectTarget=trigger=null;
    });
  }

  function open(initial="Appearance",source) {
    if (attempt) return;
    clearTimeout(timer);
    sampleNotice?.remove();
    sampleNotice=null;
    if (!dialog?.isConnected) create();
    if (dialog.open) return;
    trigger=source;
    select(panes.includes(initial)?initial:"Appearance");
    dialog.showModal();
    // WebKit may restore a hidden panel's previous scroll offset on open.
    dialog.scrollTop=body.scrollTop=0;
    requestAnimationFrame(()=>{
      if (dialog.open && active===initial) dialog.scrollTop=body.scrollTop=0;
    });
  }
  document.addEventListener("click",event=>{
    const control=event.target.closest?.("[data-sg-inspect]");
    if (control && !control.disabled) open("Appearance",control);
  });
  window.addEventListener("resize",()=>{
    if (!dialog?.open || active!=="Appearance") return;
    const size=body.querySelector(".sg-review-viewport");
    if (size) size.textContent=innerWidth+" × "+innerHeight;
  });
  window.shinyglassDiagnostics=Object.freeze({
    open:source=>open("Appearance",typeof source?.focus === "function" ? source : null)
  });
})();
