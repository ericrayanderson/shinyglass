const {AxeBuilder} = require('@axe-core/playwright');
const {test, expect, chromium} = require('@playwright/test');

test.skip(!process.env.RUN_PROJECTS, 'Set RUN_PROJECTS=1 to launch generated projects');
test.use({viewport: {width: 390, height: 844}, hasTouch: true});
const mobile = [{kind: 'R', port: 4185}, {kind: 'Python', port: 4186}];

for (const {kind, port} of mobile) {
  const url = 'http://127.0.0.1:' + port + '/';

  test(kind + ' mobile template has a working itinerary', async ({page}, info) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await expect(page.locator('#profile')).toContainText('Harbor walk rises from 3 to 16 m');
    expect(await page.locator('.coast').evaluate(el => el.naturalWidth)).toBe(800);
    await expect(page.locator('script[src*="glass-workspace"],link[href*="glass-workspace"]')).toHaveCount(0);
    await page.screenshot({path: info.outputPath('routes.png')});
    await page.getByRole('radio', {name: 'Quarry'}).tap();
    await expect(page.locator('#profile')).toContainText('Quarry loop rises from 8 to 88 m');
    await page.getByRole('button', {name: 'Plan'}).tap();
    await expect(page.locator('#title')).toHaveText('Quarry loop itinerary');
    await expect(page.locator('#duration')).toHaveText(/Total time\s*100\s*min/);
    await page.locator('#breaks').fill('15');
    await expect(page.locator('#duration')).toHaveText(/Total time\s*105\s*min/);
    await page.setViewportSize({width: 320, height: 568});
    await page.screenshot({path: info.outputPath('plan.png')});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(errors).toEqual([]);
  });

  test(kind + ' mobile template can install and recover without cached data', async ({browserName}) => {
    test.skip(browserName !== 'chromium', 'Chromium exposes installability checks');
    // Chromium explicitly rejects installation in Playwright's private contexts.
    const context = await chromium.launchPersistentContext('', {
      viewport: {width: 390, height: 844},
      ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chromium'}),
      args: JSON.parse(process.env.CHROME_ARGS || '[]'),
    });
    try {
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      await page.goto(url);
      await expect(page.locator('#summary')).toContainText('Distance');
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      const result = await session.send('Page.getAppManifest');
      expect(result.errors).toEqual([]);
      const manifest = JSON.parse(result.data);
      expect(manifest).toMatchObject({name: 'Day hikes', start_url: './', scope: './', display: 'standalone'});
      expect((await session.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
      await context.setOffline(true);
      const response = await page.reload();
      expect(response.status()).toBe(503);
      expect(response.headers()['cache-control']).toBe('no-store');
      await expect(page).toHaveTitle('Reconnect');
      await context.setOffline(false);
      await page.getByRole('link', {name: 'Try again'}).click();
      await expect(page.locator('#summary')).toContainText('Distance');
      await page.getByRole('radio', {name: 'Ridge'}).click();
      await expect(page.locator('#profile')).toContainText('Pine ridge');
      expect(await page.evaluate(() => caches.keys())).toEqual([]);
    } finally {
      await context.close();
    }
  });
}

test('keep a different existing service worker', async ({page, browserName}) => {
  test.skip(browserName !== 'chromium', 'One platform suffices to test registration policy');
  await page.addInitScript(() => {
    window.registrations = 0;
    navigator.serviceWorker.getRegistration = async () => ({active: {scriptURL: location.origin + '/host.js'}});
    navigator.serviceWorker.register = async () => { window.registrations++; };
  });
  await page.goto('http://127.0.0.1:4185/');
  await expect(page.locator('#summary')).toContainText('Distance');
  expect(await page.evaluate(() => window.registrations)).toBe(0);
});

for (const {kind,port} of mobile) {
  const url='http://127.0.0.1:'+(port+2)+'/';
  const saved='shinyglass:layout:v1:/:energy';

  test(kind+' dashboard moves live panels and restores only their order', async ({page}, info)=>{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.setViewportSize({width:1280,height:900});
    await page.goto(url);
    const price=page.locator('#rate');
    const result=page.locator('#cost');
    const edit=page.locator('.sg-arrange-toggle');
    const keys=()=>page.locator('.sg-layout-item').evaluateAll(items=>items.map(el=>el.dataset.sgKey));
    const order=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saved);
    const initial=['Solar','Usage','Estimate','Rate'];
    await expect(result).toContainText('$7.40');
    await expect(page.locator('script[src*="glass-workspace"]')).toHaveCount(1);
    await expect(page.locator('#clear')).toHaveAttribute('aria-keyshortcuts',/^(Control|Meta)\+Enter$/);
    const modifier=(await page.locator('#clear').getAttribute('aria-keyshortcuts')).split('+')[0];
    await page.screenshot({path:info.outputPath('energy.png')});
    await price.fill('25');
    await expect(result).toContainText('$9.25');
    await price.press(modifier+'+Enter');
    await expect(price).toHaveValue('25');
    expect(await order()).toBeNull();
    await edit.click();
    const rate=page.getByRole('button',{name:'Move Rate',exact:true});
    await rate.press('Home');
    await expect(rate).toBeFocused();
    await expect(price).toHaveValue('25');
    await expect(page.locator('.sg-layout-status')).toHaveText('Rate, position 1 of 4.');
    expect(await keys()).toEqual(['Rate','Solar','Usage','Estimate']);
    await rate.dragTo(page.getByRole('button',{name:'Move Usage',exact:true}));
    expect(await keys()).toEqual(['Solar','Usage','Rate','Estimate']);
    await edit.click();
    await price.fill('40');
    await expect(result).toContainText('$14.80');
    await edit.press(modifier+'+Enter');
    await expect(price).toHaveValue('20');
    await expect(result).toContainText('$7.40');
    expect(await order()).toEqual({order:['Solar','Usage','Rate','Estimate'],hidden:[]});
    await page.reload();
    await expect(result).toContainText('$7.40');
    expect(await keys()).toEqual(['Solar','Usage','Rate','Estimate']);
    await page.setViewportSize({width:320,height:612});
    await edit.tap();
    await page.getByRole('button',{name:'Move Solar later'}).tap();
    expect(await keys()).toEqual(['Usage','Solar','Rate','Estimate']);
    await page.screenshot({path:info.outputPath('energy-edit.png'),fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.locator('.sg-arrange-reset').tap();
    expect(await order()).toBeNull();
    expect(await keys()).toEqual(initial);
    await edit.press('Escape');
    await expect(edit).toHaveText('Edit layout');
    expect(errors).toEqual([]);
  });

  test(kind+' dashboard works when storage is disabled',async({page})=>{
    await page.addInitScript(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value) {
        if(key.startsWith('shinyglass:layout:')) throw new Error('storage blocked');
        return write.call(this,key,value);
      };
    });
    await page.goto(url);
    await expect(page.locator('#cost')).toContainText('$7.40');
    await page.locator('.sg-arrange-toggle').tap();
    await page.getByRole('button',{name:'Move Usage',exact:true}).tap();
    await page.getByRole('button',{name:'Move Solar',exact:true}).tap();
    await expect(page.locator('.sg-layout-item').first()).toHaveAttribute('data-sg-key','Usage');
    await expect(page.locator('.sg-layout-status')).toContainText('Storage is unavailable');
    await page.locator('#rate').fill('40');
    await expect(page.locator('#cost')).toContainText('$14.80');
  });
}

test('touch drag moves a card, and compact editing stays accessible',async({page,browserName})=>{
  test.skip(browserName!=='chromium','Use Chromium native touch emulation');
  await page.goto('http://127.0.0.1:4187/');
  await expect(page.locator('#cost')).toContainText('$7.40');
  await page.locator('.sg-arrange-toggle').tap();
  const touch=await page.context().newCDPSession(page);
  const from=await page.getByRole('button',{name:'Move Solar',exact:true}).boundingBox();
  const to=await page.getByRole('button',{name:'Move Usage',exact:true}).boundingBox();
  for(let i=0;i<=6;i++){
    const y=from.y+(to.y-from.y)*i/6+20;
    await touch.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:from.x+25,y}]});
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.locator('.sg-layout-item').first()).toHaveAttribute('data-sg-key','Usage');
  await expect(page.locator('.sg-arrange-drag')).toHaveCount(0);
  const audit=await new AxeBuilder({page}).withTags([
    'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'
  ]).analyze();
  expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

for(const {kind,port} of mobile) {
  const url='http://127.0.0.1:'+(port+8)+'/';

  test(kind+' field guide preserves commands when customizing tools',async({page}, info)=>{
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.setViewportSize({width:1280,height:860});
    await page.goto(url);
    const heading=page.locator('#reader h1');
    const customize=page.locator('.sg-arrange-toggle');
    const dialog=page.locator('.sg-dialog');
    const keys=()=>page.locator('#tools .sg-layout-item').evaluateAll(items=>items.map(el=>el.dataset.sgKey));
    await expect(heading).toHaveText('West bluff',{timeout:15000});
    await expect(page.locator('html')).toHaveAttribute('data-glass-density','compact');
    await expect(page.locator('script[src*="glass-workspace"]')).toHaveCount(1);
    await expect(page.locator('#count')).toHaveText('0 of 3 saved');
    const mod=(await page.locator('#save').getAttribute('aria-keyshortcuts')).split('+')[0];
    await customize.press(mod+'+Shift+Enter');
    await expect(heading).toHaveText('Mirror marsh');
    await page.locator('#next_page').press(mod+'+Enter');
    await expect(page.locator('#count')).toHaveText('1 of 3 saved');
    await expect(page.locator('#save')).toContainText('Remove');
    await expect(page.locator('.guide-view')).toHaveJSProperty('naturalWidth',800);
    await page.screenshot({path:info.outputPath('guide.png')});
    await customize.click();
    await page.getByRole('button',{name:'Move Save',exact:true}).press('Home');
    expect(await keys()).toEqual(['Save','Previous','Next']);
    await page.getByRole('button',{name:'Show Next'}).click();
    await customize.click();
    await expect(page.locator('#next_page')).toBeHidden();
    await customize.press(mod+'+Shift+Enter');
    await expect(heading).toHaveText('Mirror marsh');
    await page.locator('.sg-open').click();
    await expect(dialog).toBeVisible();
    await page.locator('.sg-command-query').fill('Next');
    await page.keyboard.press('Enter');
    await expect(dialog).not.toBeVisible();
    await expect(heading).toHaveText('Red canyon');
    await page.locator('.sg-open').press(mod+'+/');
    await expect(page.locator('#find')).toBeFocused();
    await page.locator('#find').fill('marsh');
    await expect(heading).toHaveText('Mirror marsh');
    await page.locator('#find').fill('no such place');
    await expect(page.locator('#reader')).toContainText('No matching places');
    await page.locator('#find').fill('');
    await page.getByRole('radio',{name:'Saved'}).click();
    await expect(heading).toHaveText('Mirror marsh');
    // Firefox may restore the native radio selection across a refresh.
    // Check the empty Saved view and return to All before closing the session.
    await page.locator('#save').click();
    await expect(page.locator('#reader')).toContainText('No matching places');
    await page.getByRole('radio',{name:'All',exact:true}).click();
    await expect(heading).toHaveText('West bluff');
    await page.locator('#save').click();
    await expect(page.locator('#count')).toHaveText('1 of 3 saved');
    await page.reload();
    await expect(heading).toHaveText('West bluff');
    await expect(page.locator('#count')).toHaveText('0 of 3 saved');
    expect(await keys()).toEqual(['Save','Previous','Next']);
    await expect(page.locator('#next_page')).toBeHidden();
    await customize.click();
    await page.locator('.sg-arrange-reset').click();
    await customize.click();
    expect(await keys()).toEqual(['Previous','Next','Save']);
    await expect(page.locator('#next_page')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(kind+' field guide allows phone taps with a drawer and visible edit controls',async({page}, info)=>{
    await page.emulateMedia({colorScheme:'dark'});
    await page.goto(url);
    await expect(page.locator('#reader h1')).toHaveText('West bluff',{timeout:15000});
    for (const width of [320,390,687,768,920]) {
      await page.setViewportSize({width,height:780});
      await expect(page.locator('#next_page')).toBeVisible();
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const selector of ['.collapse-toggle','#next_page','.sg-arrange-toggle','.sg-open']) {
        const button=page.locator(selector);
        await expect(button).toBeVisible();
        await expect.poll(()=>button.evaluate(el=>{
          const b=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        })).toBe(true);
      }
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('.collapse-toggle').tap();
    await expect(page.locator('.sidebar.sg-drawer')).toBeVisible();
    await page.locator('#find').fill('canyon');
    await expect(page.locator('#reader h1')).toHaveText('Red canyon');
    await page.locator('.sg-drawer-close').tap();
    await expect(page.locator('.sidebar.sg-drawer')).toHaveCount(0);
    await page.locator('.sg-arrange-toggle').tap();
    await expect(page.locator('.sg-arrange-toggle')).toHaveText('Done');
    await page.screenshot({path:info.outputPath('customize.png')});
    const audit=await new AxeBuilder({page}).include('#guide').withTags([
      'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'
    ]).analyze();
    expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  });
}

for (const scheme of ['light','dark']) {
  test('painted '+scheme+' toolbar text clears AA over bright and dark images', async({page},info)=>{
    test.setTimeout(90000);
    const {PNG}=require('pngjs');
    const {contrast}=require('./pixel-contrast');
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    await page.setViewportSize({width:1240,height:810});
    await page.goto('http://127.0.0.1:4193/');
    await expect(page.locator('#reader h1')).toHaveText('West bluff',{timeout:20000});
    // Hide glyphs without changing the layout, ink color, or material. Measure
    // actual output behind the labels, including the hovered and pressed button.
    await page.addStyleTag({content:
      '.guide-actions button,.guide-actions button * {-webkit-text-fill-color:transparent!important;' +
      'transition:none!important;animation:none!important}.guide-actions button svg{opacity:0!important}'});
    const results=[];
    for (const scene of ['West bluff','Mirror marsh','Red canyon','white','black']) {
      if (scene==='white'||scene==='black') {
        await page.addStyleTag({content:'.guide-view{visibility:hidden}article{background:'+scene+'}'});
      } else {
        await page.getByRole('radio',{name:scene}).click();
        await expect(page.locator('#reader h1')).toHaveText(scene);
        await page.locator('.guide-view').evaluate(el=>el.decode());
      }
      const box=await page.locator('#prev_page').boundingBox();
      for (const state of ['normal','hover','press']) {
        if (state==='normal') await page.mouse.move(2,800);
        if (state==='hover') await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        if (state==='press') await page.mouse.down();
        const targets=await page.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const c=document.createElement('canvas').getContext('2d');
          return ['.sg-arrange-toggle','#prev_page','#next_page','#save','.sg-open'].map(selector=>{
            const el=document.querySelector(selector);
            const {x,y,width,height}=el.getBoundingClientRect();
            c.clearRect(0,0,1,1);
            c.fillStyle=getComputedStyle(el).color;
            c.fillRect(0,0,1,1);
            return {selector,x,y,width,height,ink:[...c.getImageData(0,0,1,1).data]};
          });
        });
        const image=PNG.sync.read(await page.screenshot({scale:'css'}));
        for(const {selector,x,y,width,height,ink} of targets) {
          let min=Infinity;
          for(let i=x+12;i<x+width-12;i+=5) {
            for(let j=y+height*.33;j<=y+height*.68;j+=3) {
              const k=4*(Math.round(j)*image.width+Math.round(i));
              min=Math.min(min,contrast(ink,Array.from(image.data.subarray(k,k+3))));
            }
          }
          expect(Number.isFinite(min)).toBe(true);
          results.push({scheme,scene,state,selector,ratio:min});
        }
      }
      await page.mouse.move(3,802);
      await page.mouse.up();
    }
    await info.attach('toolbar-contrast',{contentType:'application/json',body:JSON.stringify(results)});
    expect(results.filter(r=>r.ratio<4.5)).toEqual([]);
  });
}
