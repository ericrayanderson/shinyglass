const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const net=require('node:net');
const path=require('node:path');
const fs=require('node:fs');

test.skip(!process.env.RUN_STARTERS,'Set RUN_STARTERS=1 to launch the paired apps');
test.describe.configure({mode:'parallel'});
const detail={
  'kitchen-sink':'Berry',
  media:'60 67 64',
  calendar:'Planning meeting',
  projects:'New task',
  notes:'footbridge',
  research:'NASA Jupiter facts',
  field:'Recorded observations',
  modeling:'residual',
  explore:'Campus',
  environment:'2026-04-14',
  'real-estate':'No favorites',
  healthcare:'48 occupied', enterprise:'No decisions',
  maps:'ferry gate', weather:'Thu', portfolio:'Equities', health:'Mon',
  sales:'Planner', executive:'Q4', 'clinical-trials':'Grove',
};
async function checkCSV(page,filename,text) {
  await page.locator('.navbar .nav-link').nth(1).click();
  const link=page.locator('.shiny-download-link');
  await expect(link).toHaveAttribute('href',/.+/);
  const pending=page.waitForEvent('download');
  await link.click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe(filename);
  expect(fs.readFileSync(await file.path(),'utf8')).toContain(text);
}
const cases={
  'kitchen-sink':['#sample','Seaside',async page=>{
    await page.locator('#name').fill('Lagoon');
    await expect(page.locator('#sample')).toContainText('Lagoon');
    await page.locator('#notify').click();
    await expect(page.locator('.shiny-notification')).toContainText('Preview ready');
    await page.locator('#review').click();
    await expect(page.locator('.modal.show')).toContainText('Lagoon');
    await expect(page.locator('.modal.show')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0);
  }],
  media:['#title','Daybreak',async page=>{
    const audio=page.locator('#audio audio');
    await expect(audio).toHaveJSProperty('duration',4);
    await audio.evaluate(async el=>{el.muted=true;await el.play();});
    await expect.poll(()=>audio.evaluate(el=>el.currentTime)).toBeGreaterThan(0);
    await page.locator('#skip').click();
    await expect(audio).toHaveAttribute('aria-label','Night sky');
    await expect(audio).toHaveJSProperty('duration',4);
    await expect(audio).toHaveJSProperty('paused',true);
  }],
  calendar:['#today','Planning meeting',async page=>{
    await expect(page.locator('#grid [aria-current="date"]')).toHaveCount(1);
    await page.locator('#event').fill('Studio visit');
    await page.locator('#time').selectOption('14:00');
    await page.locator('#add').click();
    await expect(page.locator('#today')).toContainText('Studio visit');
    await page.locator('.navbar .nav-link').nth(1).click();
    await expect(page.locator('#agenda')).toContainText('14:00');
  }],
  projects:['#progress','1 of 4',async page=>{
    await page.locator('#stage').selectOption('Done');
    await page.locator('#apply').click();
    await expect(page.locator('#progress')).toHaveText('2 of 4 complete');
    const tabs=page.locator('.navbar .nav-link');
    await tabs.nth(1).click();
    await page.locator('#title').fill('Send invitations');
    await page.locator('#create').click();
    await expect(page.locator('#created')).toContainText('Added Send invitations');
    await tabs.first().click();
    await expect(page.locator('#board')).toContainText('Send invitations');
  }],
  notes:['#message','3 notes',async page=>{
    await page.locator('#search').fill('library');
    await expect(page.locator('#note option')).toHaveCount(1);
    await page.locator('#open').click();
    await expect(page.locator('#title')).toHaveValue('Books');
    await page.locator('#new_note').click();
    await expect(page.locator('#title')).toHaveValue('');
    await page.locator('#title').fill('One more');
    await page.locator('#body').fill('<i>Remember this</i>');
    await page.locator('#save').click();
    await expect(page.locator('#message')).toContainText('4 notes');
    await page.locator('.navbar .nav-link').nth(1).click();
    await expect(page.locator('#notebook')).toContainText('<i>Remember this</i>');
  }],
  research:['#answer','Search by planet',async page=>{
    await page.locator('#ask').click();
    await expect(page.locator('#results')).toContainText('greenhouse');
    await page.locator('#query').fill('What moons does Mars have?');
    await page.locator('#ask').click();
    await expect(page.locator('#results')).toContainText('Phobos');
    await expect(page.locator('#results a')).toHaveAttribute('href','https://science.nasa.gov/mars/facts/');
    await page.locator('#query').fill('coffee');
    await page.locator('#ask').click();
    await expect(page.locator('#answer')).toContainText('No matches');
    await expect(page.locator('#results a')).toHaveCount(0);
  }],
  field:['#count','0 birds',async page=>{
    await page.locator('#site').fill('=2+3');
    await page.locator('#add').click();
    await expect(page.locator('#message')).toContainText('site code');
    await page.locator('#site').fill('Park-2');
    await page.locator('#number').fill('7');
    await page.locator('#add').click();
    await expect(page.locator('#count')).toHaveText('7 birds');
    await checkCSV(page,'observations.csv','Park-2');
  }],
  modeling:['#estimate','18.7 min',async page=>{
    await page.locator('#mode input[value="Bus"]').check();
    await expect(page.locator('#estimate')).toHaveText('22.2 min');
    await page.locator('#distance').fill('6');
    await expect(page.locator('#estimate')).toHaveText('25.0 min');
  }],
  explore:['#count','42',async page=>{
    for(const value of ['Campus','Harbor','Square']) await page.locator('#stations input[value="'+value+'"]').uncheck();
    await expect(page.locator('#count')).toHaveText('0');
    await expect(page.getByText('Choose at least one station.')).toBeVisible();
    await page.locator('#stations input[value="Harbor"]').check();
    await expect(page.locator('#count')).toHaveText('14');
    await checkCSV(page,'rides.csv','Harbor');
  }],
  environment:['#today','Grove 53 cm',async page=>{
    await page.locator('#station input[value="Meadow"]').check();
    await expect(page.locator('#today')).toHaveText('Meadow 39 cm');
    await expect(page.locator('#over')).toContainText('0 days');
    await expect(page.locator('#trend svg')).toHaveAttribute('aria-label',/61 cm/);
  }],
  'real-estate':['#details','Market loft',async page=>{
    await page.locator('#home').selectOption('Orchard cottage');
    await expect(page.locator('#details')).toContainText('Orchard cottage');
    const rate=page.locator('#rate');
    await rate.click();
    await rate.press('ControlOrMeta+a');
    await rate.press('0');
    await rate.press('Tab');
    await expect(rate).toHaveValue('0');
    await expect(page.locator('#details')).toContainText('$960');
    await page.locator('#save').click();
    await expect(page.locator('#saved')).toHaveText('1 saved');
    if(await page.locator('html').getAttribute('data-glass-design')) {
      const slider=page.getByRole('slider',{name:'Maximum price'});
      await slider.press('Home');
      await expect(page.locator('#details')).toContainText('Increase your budget');
      await expect(page.locator('#home option')).toHaveCount(0);
      await slider.press('End');
      await expect(page.locator('#home option')).toHaveCount(3);
      await expect(page.locator('#details')).toContainText('Market loft');
    }
  }],
  healthcare:['#free','6 of 54',async page=>{
    await page.locator('#admit').click();
    await expect(page.locator('#free')).toContainText('5 of 54');
    await page.locator('#unit').selectOption('Pine');
    await page.locator('#admit').click();
    await expect(page.locator('#message')).toContainText('is full');
    await page.locator('#leave').click();
    await expect(page.locator('#free')).toContainText('6 of 54');
  }],
  enterprise:['#waiting','3 awaiting',async page=>{
    await page.locator('#decision input[value="Return"]').check();
    await page.locator('#submit').click();
    await expect(page.locator('#status')).toContainText('Please add');
    await page.locator('#comment').fill('Add a second estimate');
    await page.locator('#submit').click();
    await expect(page.locator('#waiting')).toHaveText('2 awaiting review');
    await page.locator('#submit').click();
    await expect(page.locator('#status')).toContainText('Already reviewed');
  }],
  executive:['#revenue','$3,021k',async page=>{
    await page.locator('#region input[value="North"]').check();
    await expect(page.locator('#revenue')).toHaveText('$1,744k');
    await expect(page.locator('#profit')).toHaveText('$457k');
  }],
  'clinical-trials':['#count','126 of 180',async page=>{
    await page.locator('#area input[value="Coast"]').check();
    await expect(page.locator('#count')).toHaveText('55 of 70');
    await page.locator('#active').check();
    await expect(page.locator('#count')).toHaveText('25 of 40');
  }],
  sales:['#units','467',async page=>{
    await page.locator('#channel input[value="Store"]').check();
    await expect(page.locator('#units')).toHaveText('195');
    await page.locator('#clear').click();
    await expect(page.locator('#units')).toHaveText('467');
    await checkCSV(page,'orders.csv','Planner');
  }],
  maps:['#distance','3.6 km',async page=>{
    const map=page.locator('#map svg.harbor-walk');
    await expect(map).toHaveAccessibleName('Harbor walk at Pier');
    await expect(page.locator('#height_now')).toHaveText('Elevation at Pier · 6 m');
    await expect(page.locator('#profile circle')).toHaveAttribute('cy','114');
    await expect(page.locator('#estimate')).toHaveText('45 min to the lookout');
    await page.locator('#next_stop').click();
    await expect(page.locator('#distance')).toHaveText('2.5 km to go');
    await expect(map).toHaveAccessibleName('Harbor walk at Market');
    await expect(page.locator('#profile circle')).toHaveAttribute('cy','94');
    await expect(page.locator('#height_now')).toHaveText('Elevation at Market · 26 m');
    await page.locator('#stop').selectOption('Lookout');
    await expect(page.locator('#distance')).toContainText('0.0 km');
    await expect(page.locator('#profile circle')).toHaveAttribute('cy','22');
    await expect(page.locator('#height_now')).toHaveText('Elevation at Lookout · 98 m');
    await expect(page.locator('#next_stop')).toHaveText('Restart walk');
    await page.locator('#next_stop').click();
    await expect(map).toHaveAccessibleName('Harbor walk at Pier');
    const tabs=page.locator('.navbar .nav-link');
    await tabs.nth(2).click();
    await expect(page.locator('#duration')).toHaveText('45 min remaining');
    await page.locator('#pace input[value="6"]').check();
    await expect(page.locator('#duration')).toHaveText('36 min remaining');
    await page.getByText('Walk back to the pier',{exact:true}).click();
    await expect(page.locator('#duration')).toHaveText('72 min remaining');
    await expect(page.locator('#plan')).toContainText('7.2 km from Pier at 6.0 km/h');
    await tabs.first().click();
    await expect(page.locator('#estimate')).toHaveText('72 min including return');
    await expect(page.locator('#distance')).toHaveText('7.2 km to go');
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

async function start(lang,name,version,port,model='') {
  const python=lang==='python';
  const host='127.0.0.1';
  const env={...process.env,RESEARCH_MODEL:model,OLLAMA_API_KEY:''};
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
  // The plain app's slider can still be using the preceding desktop
  // width after two frames. Capture the actual layout for each viewport.
  await expect.poll(()=>page.locator('input.js-range-slider').evaluateAll(inputs=>
    inputs.every(input=>{
      const host=input.previousElementSibling;
      if(!host?.matches('.irs--shiny')||!host.offsetWidth)return true;
      const range=window.jQuery(input).data('ionRangeSlider');
      return Math.abs(range?.coords?.w_rs_old-host.offsetWidth)<1;
    })
  )).toBe(true);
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
        await page.goto(app.url,{waitUntil:'domcontentloaded',timeout:30000});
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
          await expect(tabs.locator('svg,i')).toHaveCount(await tabs.count());
          await tabs.nth(1).click();
          await expect(tabs.nth(1)).toHaveAttribute('aria-current','page');
          await expect(page.locator('.tab-pane.active').first()).toContainText(detail[name]);
          await expect(page.locator('.shiny-output-error:visible')).toHaveCount(0);
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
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

// Opt in for this test only when port 11434 is free and ellmer is installed.
// A mock on loopback verifies both provider formats without a model or API key.
test('research opt-in and source scope',async({browser,browserName},info)=>{
  test.skip(!process.env.RUN_STARTER_OLLAMA || browserName!=='chromium');
  test.setTimeout(120000);
  const requests=[];
  let fail=false;
  const service=require('node:http').createServer(async(req,res)=>{
    let body='';
    for await(const chunk of req) body+=chunk;
    const reply=(data,code=200)=>{
      res.writeHead(code,{'Content-Type':'application/json'});
      res.end(JSON.stringify(data));
    };
    if(req.url==='/api/tags') return reply({models:[{name:'fixture',model:'fixture',size:1,digest:'sample',
      modified_at:'2026-01-01T13:00:00Z',details:{format:'gguf',family:'test',parameter_size:'1B'}}]});
    if(req.url==='/api/show') return reply({capabilities:['completion'],details:{family:'test'},model_info:{}});
    if(req.url==='/v1/models') return reply({object:'list',data:[{id:'fixture',object:'model',created:1779500000,owned_by:'library'}]});
    if(!['/v1/chat/completions','/api/chat'].includes(req.url)) return reply({error:'Unknown endpoint'},404);
    requests.push(JSON.parse(body));
    if(fail) return reply({error:'No model'},404);
    const message={role:'assistant',content:'Venus <b>summary</b>.'};
    reply({model:'fixture',object:'chat.completion',id:'chatcmpl-test',created:1779500000,message,done:true,
      choices:[{index:0,message,finish_reason:'stop'}],usage:{prompt_tokens:20,completion_tokens:6,total_tokens:26}});
  });
  service.listen(11434,'127.0.0.1');
  await once(service,'listening');
  try{
    for(const lang of languages) {
      const before=requests.length;
      fail=false;
      const app=await start(lang,'research','glass',Number(process.env.STARTER_PORT||4210)+info.parallelIndex,'fixture');
      const page=await browser.newPage();
      try{
        await page.goto(app.url,{waitUntil:'domcontentloaded'});
        await expect(page.locator('#answer')).toContainText('Search by planet',{timeout:20000});
        await page.locator('#ask').click();
        await expect(page.locator('#answer')).toContainText('one matching');
        expect(requests.length).toBe(before);
        await page.locator('#use_ai').check();
        await page.locator('#ask').click();
        await expect(page.locator('#answer')).toHaveText('Generated summary Venus <b>summary</b>.',{timeout:15000});
        expect(requests.length).toBe(before+1);
        const {model,messages}=requests.at(-1);
        expect(model).toBe('fixture');
        const prompt=JSON.stringify(messages.at(-1));
        expect(prompt).toContain('Why is Venus hot?');
        expect(prompt).toContain('greenhouse');
        expect(prompt).not.toMatch(/Phobos|Jupiter|Moon/);
        fail=true;
        await page.locator('#ask').click();
        await expect(page.locator('#answer')).toContainText('Ollama unavailable',{timeout:15000});
        await expect(page.locator('#results a')).toContainText('NASA Venus');
      }finally{await page.close();await app.stop();}
    }
  }finally{service.close();}
});
