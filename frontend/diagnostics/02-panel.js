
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
