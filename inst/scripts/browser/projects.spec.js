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
