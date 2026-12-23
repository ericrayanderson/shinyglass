// Exercise actual unbind/bind cycles on the same inputs in two long-lived
// Shiny sessions. Compare the same UI and updates under stock bslib.
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {openSessionDialog}=require('./session-dialog');
const seconds=Number(process.env.SOAK_SECONDS||0);
const rounds=Number(process.env.SOAK_ROUNDS||20);
const activity=process.env.SOAK_ACTIVITY||'mixed';
if(!['mixed','controls','text'].includes(activity)) throw new Error('Use SOAK_ACTIVITY=mixed, controls or text');
test.skip(!process.env.RUN_SOAK,'Set RUN_SOAK=1 for live Shiny memory checks');

async function launch(browser,port) {
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1200,height:960}});
  const cdp=await page.context().newCDPSession(page);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+port);
  await expect(page.locator('#summary')).toHaveText('Zürich Côte 3',{timeout:30000});
  const sample=async()=>{
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize}=await cdp.send('Runtime.getHeapUsage');
    const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters');
    const elements=await page.locator('*').count();
    return {usedSize,nodes,jsEventListeners,elements};
  };
  const replace=async count=>{
    await page.locator('#change').click();
    await expect(page.locator('#dynamic_note.shiny-bound-input')).toHaveValue('Messung '+count);
    await expect(page.locator('#dynamic .selectize-control')).toHaveCount(1);
    if(count%8===0) {
      await openSessionDialog(page);
      await expect(page.locator('#inside')).toHaveValue('الإسكندرية');
      await page.getByRole('button',{name:'Schließen',exact:true}).click();
      const host=port===3976?'shinyglass':'bslib';
      await expect(page.locator('#inside'),`${host} dialog after cycle ${count}`).toHaveCount(0);
      await page.emulateMedia({colorScheme:count%16===0?'light':'dark'});
    }
  };
  const update=async count=>{
    if(activity!=='text') await replace(count);
    if(activity==='text' || (activity==='mixed' && count%5===0)) {
      await page.locator('#station-title').fill('Messung '+count);
      await page.locator('#station-title').press('Tab');
      await expect(page.locator('#summary')).toHaveText('Messung '+count+' Côte 3');
    }
    expect(errors).toEqual([]);
  };
  return {page,update,sample};
}

test('Shiny sessions release controls after repeated dynamic UI replacements',async({browser,browserName},info)=>{
  test.skip(browserName!=='chromium','Heap telemetry requires Chromium');
  test.setTimeout(150000+seconds*1000+rounds*1000);
  const [glass,plain]=await Promise.all([launch(browser,3976),launch(browser,3977)]);
  const progress=info.outputPath('session.json');
  const history=[];
  let cycles=0;
  const run=async()=>{
    cycles+=1;
    await Promise.all([glass.update(cycles),plain.update(cycles)]);
  };
  const measure=async()=>{
    const [a,b]=await Promise.all([glass.sample(),plain.sample()]);
    const current={activity,cycles,elapsed:Math.round((Date.now()-start)/1000),glass:a,plain:b};
    history.push(current);
    fs.writeFileSync(progress,JSON.stringify(history,null,2));
    return current;
  };
  const start=Date.now();
  try {
    for(let i=0;i<10;i++) await run();
    // Give both pages the same time to release transition and debounce timers.
    await glass.page.waitForTimeout(1500);
    const before=await measure();
    const end=Date.now()+seconds*1000;
    do {
      await run();
      if(seconds && cycles%30===0) await measure();
      // Use a real interaction cadence for extended checks.
      if(seconds) await new Promise(done=>setTimeout(done,1500));
    } while(cycles<rounds+before.cycles || Date.now()<end);
    await glass.page.waitForTimeout(1500);
    const after=await measure();
    const delta=(side,key)=>after[side][key]-before[side][key];
    const extra=key=>delta('glass',key)-Math.max(0,delta('plain',key));
    expect(delta('glass','nodes')).toBeLessThan(1500);
    expect(delta('glass','jsEventListeners')).toBeLessThan(120);
    expect(extra('nodes')).toBeLessThan(1000);
    expect(extra('jsEventListeners')).toBeLessThan(250);
    expect(extra('usedSize')).toBeLessThan(8*1024*1024);
  } finally {
    await Promise.all([glass.page.close(),plain.page.close()]);
  }
});
