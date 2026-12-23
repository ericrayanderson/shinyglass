// Shiny registers each dependency as name-version for the whole process.
// Plain dashboards use selectize/js/, themed pages serve the same version
// from the root, and Bootstrap 3 bundles have different directory layouts.
// Make each application its own origin, as in a normal deployment.
const ports = {
  native:3955, bs3:3956, bs4:3957, shinydashboard:3958,
  bs4Dash:3959, shinydashboardPlus:3961
};
function adoptionUrl(host) {
  const port = Object.hasOwn(ports,host) ? ports[host] : ports.native;
  return 'http://127.0.0.1:'+port+'/?host='+encodeURIComponent(host);
}
function adoptionServers({RUN_ADOPTION,RUN_LEGACY}) {
  const apps = new Set();
  if (RUN_ADOPTION) ['native','bs3','bs4'].forEach(host=>apps.add(host));
  if (RUN_LEGACY) Object.keys(ports).filter(host=>host!=='native').forEach(host=>apps.add(host));
  return [...apps].map(host=>({
    command:'Rscript adoption-app.R '+ports[host]+' '+host,
    url:adoptionUrl(host==='native'?'bslib':host),
    timeout:90000
  }));
}

// Install before navigation. A visible edit need not have passed through
// Shiny's text input debounce yet. Only count updates sent to the server.
function watchAlias(page) {
  let alias;
  page.on('websocket',socket=>socket.on('framesent',({payload})=>{
    if(typeof payload!=='string'||!payload.includes('"alias"'))return;
    const message=JSON.parse(payload);
    if(message.method==='update'&&Object.hasOwn(message.data,'alias'))alias=message.data.alias;
  }));
  return ()=>alias;
}

async function openStationDialog(page) {
  // The field can appear before Bootstrap transfers focus to the dialog.
  // Listen before the click so this also works without a transition.
  await page.evaluate(()=>{
    window.dialogShown=new Promise(resolve=>window.jQuery(document)
      .one('shown.bs.modal','#shiny-modal',()=>resolve(true)));
  });
  await page.locator('#detail').click();
  await page.evaluate(()=>window.dialogShown);
  return page.locator('#alias.shiny-bound-input');
}

module.exports={adoptionUrl,adoptionServers,watchAlias,openStationDialog};
