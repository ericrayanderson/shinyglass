const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const net=require('node:net');
const path=require('node:path');
const fs=require('node:fs');

test.skip(!process.env.RUN_STARTERS,'Set RUN_STARTERS=1 to launch the paired apps');
test.describe.configure({mode:'parallel'});
const cases={
  maps:['#distance','3.6 km',async page=>{
    await page.locator('#next_stop').click();
    await expect(page.locator('#distance')).toHaveText('2.5 km to go');
    await page.locator('#stop').selectOption('Lookout');
    await expect(page.locator('#distance')).toContainText('0.0 km');
  }],
  weather:['#sky','11°C',async page=>{
    await page.locator('#city input[value="Lisbon"]').check();
    await expect(page.locator('#sky')).toContainText('23°C');
    await page.locator('#unit input[value="Fahrenheit"]').check();
    await expect(page.locator('#sky')).toContainText('73°F');
  }],
  portfolio:['#total','$50,000',async page=>{
    const isGlass=await page.locator('html').getAttribute('data-glass-design');
    if(isGlass) {
      await page.getByRole('slider',{name:'Change in price'}).press('ArrowRight');
      await expect(page.locator('#total')).toHaveText('$50,320');
    } else {
      // The plain library places keyboard focus on the track.
      const line=await page.locator('.irs-line').first().boundingBox();
      await page.mouse.click(line.x+42,line.y+line.height/2);
      await expect(page.locator('#total')).not.toContainText('$50,000');
    }
    await page.locator('#reset').click();
    await expect(page.locator('#total')).toContainText('$50,000');
  }],
  health:['#remaining','1380 steps',async page=>{
    await page.locator('#day').selectOption('Wed');
    await expect(page.locator('#remaining')).toContainText('Goal met');
  }],
};

async function start(lang,name,version,port) {
  const python=lang==='python';
  const host='127.0.0.1';
  const env={...process.env};
  if(python && env.SG_USE_INSTALLED!=='true') env.PYTHONPATH=path.resolve('../../../python/src');
  const child=spawn(python?'python':'Rscript',
    [python?'starter-host.py':'starter-host.R',name,version,String(port)],{env});
  let log='';
  for(const stream of [child.stdout,child.stderr]) stream.on('data',s=>{log+=s;});
  const done=once(child,'exit');
  async function stop() {
    if(child.exitCode!==null||child.signalCode) return;
    child.kill('SIGTERM');
    const timer=setTimeout(()=>child.kill('SIGKILL'),5000);
    try{await done;}finally{clearTimeout(timer);}
  }
  try{
    for(let i=0;i<400;i++) {
      if(child.exitCode!==null) throw new Error(log);
      const ready=await new Promise(resolve=>{
        const socket=net.createConnection({port,host});
        socket.once('error',()=>resolve(false));
        socket.once('connect',()=>{socket.destroy();resolve(true);});
      });
      if(ready) return {url:'http://'+host+':'+port+'/',stop,log:()=>log};
      await delay(150);
    }
    throw new Error('Server did not start. '+log);
  }catch(error){await stop();throw error;}
}

async function capture(page,info,prefix,width,colorScheme) {
  await page.setViewportSize({width,height:width===390?844:900});
  await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
  if(prefix==='glass') await expect(page.locator('html')).toHaveAttribute('data-glass-preset',colorScheme);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('img')].filter(el=>el.src).map(el=>el.decode().catch(()=>{})));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({path:info.outputPath(prefix+'-'+width+'-'+colorScheme+'.png'),animations:'disabled'});
}

const languages=(process.env.STARTER_LANGS||'r,python').split(',');
for(const lang of languages) for(const [name,[id,text,interact]] of Object.entries(cases)) {
  test(lang+' starter '+name,async({browser},info)=>{
    test.setTimeout(210000);
    for(const version of ['plain','glass']) {
      const port=Number(process.env.STARTER_PORT||4210)+info.parallelIndex;
      const app=await start(lang,name,version,port);
      const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce',colorScheme:'light'});
      const errors=[];
      page.setDefaultTimeout(8500);
      page.on('pageerror',e=>errors.push(e.message));
      try{
        await page.goto(app.url);
        await expect(page.locator(id)).toContainText(text,{timeout:20000});
        expect(await page.locator('html').getAttribute('data-glass-design')).toBe(version==='glass'?'adaptive':null);
        await capture(page,info,version,1280,'light');
        if(version==='glass') {
          await capture(page,info,version,1280,'dark');
          await capture(page,info,version,390,'dark');
        }
        await capture(page,info,version,390,'light');
        if(version==='glass') {
          const tabs=page.locator('.sg-phone-nav button');
          await expect(tabs.first()).toBeVisible();
          await tabs.nth(1).click();
          await expect(tabs.nth(1)).toHaveAttribute('aria-current','page');
          await tabs.first().click();
          await expect(tabs.first()).toHaveAttribute('aria-current','page');
        }
        await page.setViewportSize({width:1280,height:900});
        await interact(page);
        await expect(page.locator('.shiny-output-error:visible')).toHaveCount(0);
        expect(errors).toEqual([]);
      } catch(error) {
        await page.screenshot({path:info.outputPath(version+'-failure.png')}).catch(()=>{});
        fs.writeFileSync(info.outputPath(version+'-server.log'),app.log());
        throw error;
      } finally {
        await page.close();
        await app.stop();
      }
    }
  });
}
