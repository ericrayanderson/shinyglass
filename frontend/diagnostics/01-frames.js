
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
