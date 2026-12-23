const { test, expect } = require('@playwright/test');
test.skip(!process.env.RUN_MOBILE, 'Set RUN_MOBILE=1');
test.use({viewport:{width:390,height:844}, hasTouch:true});
test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:'+(process.env.GLASS_MOBILE_PORT||3953)+'/');
  await expect(page.locator('#visits')).toHaveText('239',{timeout:25000});
});

test('sidebar and appearance have independent touch targets in the phone title',async ({page},info)=>{
  const toggle=page.locator('.collapse-toggle').first();
  const appearance=page.getByRole('button',{name:'Appearance'});
  await expect(page.locator('script[src*="/glass-appearance.js"]')).toHaveCount(1);
  await expect(page.locator('.sg-phone-nav')).toBeVisible();
  for(const direction of ['ltr','rtl']) {
    await page.evaluate(d=>document.documentElement.dir=d,direction);
    for(const width of [320,390,620]) {
      await page.setViewportSize({width,height:780});
      await expect.poll(()=>page.evaluate(()=>{
        const elements=['.collapse-toggle','.sg-appearance'].map(sel=>document.querySelector(sel));
        const rects=elements.map(el=>el.getBoundingClientRect());
        return rects.every((r,i)=>r.width>=44&&r.height>=44&&r.x>=0&&r.right<=innerWidth&&
          elements[i].contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))&&
          (rects[0].right+6<=rects[1].x||rects[1].right+6<=rects[0].x);
      })).toBe(true);
    }
  }
  await page.evaluate(()=>document.documentElement.dir='ltr');
  await page.setViewportSize({width:390,height:844});
  await appearance.tap();
  const dialog=page.locator('dialog.sg-preferences');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Scene').selectOption('daylight');
  await expect(page.locator('html')).toHaveAttribute('data-sg-phase',/dawn|day|sunset|night/);
  await page.screenshot({path:info.outputPath('phone-appearance.png')});
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await toggle.tap();
  await expect(page.locator('.sg-drawer')).toBeVisible();
});
test('phone sheets preserve Shiny input, focus and live tabs',async ({page},info) => {
  const bar = page.locator('.sg-phone-nav');
  await expect(bar.locator('button')).toHaveCount(3);
  const toggle = page.locator('.collapse-toggle').first();
  await expect(toggle).toBeVisible();
  await page.screenshot({path:info.outputPath('mobile-initial.png')});
  await toggle.tap();
  await expect(page.locator('.sg-drawer')).toBeVisible();
  await expect(page.locator('.sg-drawer-close')).toBeFocused();
  const rect = await page.locator('.sg-drawer').boundingBox();
  expect(rect.y+rect.height).toBeGreaterThan(810);
  expect(rect.width).toBeGreaterThan(344);
  await page.screenshot({path:info.outputPath('mobile-sheet.png')});
  await page.getByLabel('Marsh').check();
  await expect(page.locator('#visits')).toHaveText('141');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sg-drawer')).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await page.locator('#view').tap();
  await expect(bar.getByText('Log')).toHaveAttribute('aria-current','page');
  await expect(page.locator('#log')).toContainText('Marsh');
  await page.screenshot({path:info.outputPath('mobile-table.png')});
  await bar.getByText('About').tap();
  await expect(page.locator('#current')).toHaveText('About Marsh');
  await bar.getByText('Today').tap();
  await expect(page.locator('#visits')).toHaveText('141');
  await expect(page.locator('#path')).toHaveCount(1);
  await page.setViewportSize({width:1120,height:768});
  await expect(bar).toHaveCount(0);
  await expect(page.locator('.navbar-nav')).toBeVisible();
  await expect(page.locator('#visits')).toHaveText('141');
});
test('gesture works on a panel, leaves controls alone and responds to rotation', async ({page}) => {
  await page.evaluate(() => {
    const el = document.querySelector('.trail-swipe');
    for (const [type,x] of [['touchstart',290],['touchend',90]]) {
      const e = new Event(type,{bubbles:true});
      const point = {clientX:x,clientY:310};
      Object.assign(e,{touches:type==='touchend' ? []:[point],changedTouches:[point]});
      el.dispatchEvent(e);
    }
  });
  await expect(page.locator('#log')).toBeVisible();
  await page.setViewportSize({width:320,height:568});
  await expect(page.locator('.sg-phone-nav')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await page.setViewportSize({width:740,height:368});
  await expect(page.locator('.sg-sticky')).toHaveCSS('position','static');
  await page.setViewportSize({width:810,height:1080});
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await page.setViewportSize({width:375,height:812});
  await expect(page.locator('.sg-phone-nav button[aria-current]')).toHaveText('Log');
  await expect(page.locator('.sg-phone-nav')).toHaveCount(1);
});
for (const scheme of ['light','dark']) {
  test('soft scroll edge, icon layout and stationary labels in '+scheme, async ({page},info) => {
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    await page.setViewportSize({width:375,height:620});
    const bar = page.locator('.sg-phone-nav');
    await expect(bar.locator('svg.sg-icon')).toHaveCount(3);
    await bar.getByText('Log').click();
    await expect(page.locator('#log')).toContainText('River');
    await expect(bar.getByText('Log')).toHaveAttribute('aria-current','page');
    await expect.poll(() => bar.evaluate(nav => {
      const pill = nav.querySelector('.sg-phone-selection').getBoundingClientRect();
      const item = nav.querySelector('[aria-current]').getBoundingClientRect();
      return Math.abs(pill.x-item.x) + Math.abs(pill.width-item.width);
    })).toBeLessThan(2);
    const gap = await bar.evaluate(nav => nav.getBoundingClientRect().top -
      document.querySelector('.sg-appearance').getBoundingClientRect().bottom);
    expect(gap).toBeGreaterThanOrEqual(0);
    await expect(page.locator('#log')).toHaveCSS('display','block');
    expect(await page.locator('#log').evaluate(el =>
      el.querySelector('table').offsetWidth / el.clientWidth)).toBeGreaterThan(.88);
    expect(await page.locator('#log').evaluate(el => getComputedStyle(el,'::before').display)).toBe('none');
    await expect(page.locator('.sg-edge-bottom')).toBeVisible();
    await expect(page.locator('.sg-edge-bottom')).toHaveCSS('pointer-events','none');
    await page.evaluate(() => window.scrollTo(0,150));
    await expect(page.locator('.sg-edge-top')).toBeVisible();
    await page.screenshot({path:info.outputPath('soft-edge-'+scheme+'.png')});
    const navbar=page.locator('.navbar.sg-nav-host');
    const transparent='rgba(0, 0, 0, 0)';
    await expect(navbar).toHaveCSS('background-color',transparent);
    await page.evaluate(() => shinyglass.setScrollEdge(false));
    await expect(page.locator('.sg-scroll-boundary:visible')).toHaveCount(0);
    await expect(navbar).not.toHaveCSS('background-color',transparent);
    await page.evaluate(() => shinyglass.setScrollEdge(true));
    await expect(page.locator('.sg-edge-bottom')).toBeVisible();
    await page.evaluate(() => shinyglass.configure({transparency:'reduce'}));
    await expect(page.locator('.sg-scroll-boundary:visible')).toHaveCount(0);
    await expect(navbar).not.toHaveCSS('background-color',transparent);
  });
}


test('appearance previews, undoes and resizes without altering Shiny inputs',async({page},info)=>{
  test.setTimeout(90000);
  const {AxeBuilder}=require('@axe-core/playwright');
  const root=page.locator('html');
  const launch=page.getByRole('button',{name:'Appearance',exact:true});
  await launch.tap();
  const sheet=page.getByRole('dialog',{name:'Appearance'});
  await expect(sheet).toBeVisible();
  const mode=sheet.getByRole('radiogroup',{name:'Mode'});
  const selected=mode.locator('[aria-checked=true]');
  const undo=sheet.getByRole('button',{name:'Undo appearance changes'});
  await expect(undo).toBeDisabled();
  await expect(selected).toHaveCount(1);
  await selected.focus();
  await page.keyboard.press('End');
  await expect(selected).toHaveText('Dark');
  await expect(root).toHaveAttribute('data-glass-preset','dark');
  await page.keyboard.press('ArrowLeft');
  await expect(selected).toHaveText('Light');
  await expect(selected).toBeFocused();
  await expect(root).toHaveAttribute('data-glass-preset','light');
  await page.keyboard.press('End');
  const amount=sheet.getByRole('slider',{name:'Intensity'});
  await amount.focus();
  await page.keyboard.press('Home');
  await expect(amount).toHaveAttribute('aria-valuetext','0%');
  const grip=sheet.locator('.sg-grip');
  const height=(await sheet.boundingBox()).height;
  await grip.focus();
  await page.keyboard.press('Space');
  await expect(grip).toHaveAttribute('aria-expanded','false');
  await expect.poll(async()=>(await sheet.boundingBox()).height).toBeLessThan(height*.8);
  await page.screenshot({path:info.outputPath('appearance-medium.png')});
  await grip.tap();
  await expect(grip).toHaveAttribute('aria-expanded','true');
  await sheet.getByLabel('Text size').selectOption('larger');
  await page.setViewportSize({width:320,height:700});
  await sheet.getByRole('switch',{name:'Motion'}).uncheck();
  await expect(root).toHaveAttribute('data-glass-motion','false');
  await expect.poll(()=>sheet.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(2);
  await page.screenshot({path:info.outputPath('appearance-large-type.png')});
  const audit=await new AxeBuilder({page}).include('.sg-preferences')
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  await undo.tap();
  await expect(undo).toBeDisabled();
  await expect(root).toHaveAttribute('data-sg-text','system');
  await expect(root).toHaveAttribute('data-glass-motion','true');
  await expect(root).toHaveAttribute('data-glass-mode','auto');
  await expect(amount).toHaveAttribute('aria-valuetext','50%');
  await sheet.getByRole('button',{name:'Close appearance'}).tap();
  await expect(launch).toBeFocused();
  await expect(page.locator('#visits')).toHaveText('239');
  await launch.tap();
  await expect(sheet.locator('.sg-grip')).toHaveCount(1);
  const bounds=await grip.boundingBox();
  const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y+320,{steps:5});
  await page.mouse.up();
  await expect(sheet).not.toBeVisible();
  await expect(launch).toBeFocused();
});

test('appearance reading area stays stable as content changes behind it', async ({page})=>{
  const {PNG}=require('pngjs');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.sg-appearance').tap();
  const sheet=page.locator('.sg-preferences');
  await sheet.locator('.sg-grip').tap();
  await expect(sheet).toHaveClass(/sg-half/);
  const legend=await sheet.locator('legend').first().boundingBox();
  expect(legend.y).toBeLessThan(844);
  await page.evaluate(()=>{
    const test=document.createElement('div');
    test.id='test-paper';
    test.style.cssText='position:fixed;inset:0;z-index:99999;pointer-events:none';
    document.body.append(test);
  });
  async function painted(color) {
    await page.locator('#test-paper').evaluate((el,fill)=>el.style.background=fill,color);
    return PNG.sync.read(await page.screenshot({scale:'css',animations:'disabled'}));
  }
  const black=await painted('black'), white=await painted('white');
  expect(white.data[0]-black.data[0]).toBeGreaterThan(100);
  let max=0;
  for(let y=Math.ceil(legend.y);y<legend.y+legend.height;y++) {
    for(let x=Math.ceil(legend.x);x<legend.x+legend.width;x++){
      const i=(y*white.width+x)*4;
      max=Math.max(max, Math.abs(white.data[i]-black.data[i]));
    }
  }
  expect(max).toBeLessThanOrEqual(2);
});

test('late label sizing realigns the selected tab without a viewport resize',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const nav=page.locator('.sg-phone-nav');
  await nav.getByText('Log').tap();
  await expect(nav.getByText('Log')).toHaveAttribute('aria-current','page');
  const before=await nav.boundingBox();
  await page.addStyleTag({content:'.sg-phone-nav button:first-child{min-width:160px!important;min-height:74px!important}'});
  await expect.poll(async()=> (await nav.boundingBox()).height).toBeGreaterThan(before.height);
  await expect.poll(()=>nav.evaluate(el=>{
    const pill=el.querySelector('.sg-phone-selection').getBoundingClientRect();
    const selected=el.querySelector('[aria-current]').getBoundingClientRect();
    return Math.abs(pill.x-selected.x)+Math.abs(pill.width-selected.width);
  })).toBeLessThan(2);
  await expect.poll(()=>nav.evaluate(el=>
    parseFloat(getComputedStyle(document.body).paddingBottom)-el.offsetHeight)).toBeGreaterThanOrEqual(20);
});

test('tall display cutouts keep the top edge and last row clear',async({page,browserName},info)=>{
  test.skip(browserName!=='chromium','The safe area override is part of the Chromium protocol');
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:59,bottom:34,left:0,right:0}});
  await page.setViewportSize({width:393,height:660});
  const tabs=page.locator('.sg-phone-nav');
  await tabs.getByText('Log').tap();
  await expect(page.locator('#log')).toContainText('River');
  const title=page.locator('.navbar.sg-nav-host');
  await expect(title).toHaveCSS('top','59px');
  await expect(tabs).toHaveCSS('bottom','34px');
  await page.evaluate(()=>window.scrollTo(0,165));
  await expect(page.locator('.sg-edge-top')).toBeVisible();
  await expect.poll(async()=> (await title.boundingBox()).y).toBeGreaterThanOrEqual(59);
  await page.screenshot({path:info.outputPath('tall-cutout.png')});
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect.poll(async()=>{
    const last=await page.locator('#log tbody tr').last().boundingBox();
    return (await tabs.boundingBox()).y-last.y-last.height;
  }).toBeGreaterThan(0);
  await page.screenshot({path:info.outputPath('last-row.png')});
});

test('the tab bar floats inside the phone and keeps the last row reachable',async({page},info)=>{
  const nav=page.locator('.sg-phone-nav');
  await expect(nav).toBeVisible();
  for(const [width,height,inset] of [[390,844,26],[320,568,21],[740,368,8]]) {
    await page.setViewportSize({width,height});
    await expect.poll(()=>nav.evaluate((bar,inset)=>{
      const box=bar.getBoundingClientRect();
      const gap=innerHeight-box.bottom;
      return Math.abs(gap-inset)<1 && box.x>=20 && innerWidth-box.right>=20 &&
        Math.abs(innerWidth-box.right-box.x)<1 &&
        parseFloat(getComputedStyle(document.body).paddingBottom)>=bar.offsetHeight+gap+10 &&
        [...bar.querySelectorAll('button')].every(el=>el.offsetHeight>=44 && el.offsetWidth>=44);
    },inset)).toBe(true);
    await page.screenshot({path:info.outputPath('bar-'+width+'.png')});
  }
});

test('custom tab icons keep one visible label and live changes preserve focus',async({page})=>{
  const tab=page.locator('.sg-nav-source > li a').first();
  const proxy=page.locator('.sg-phone-nav > button').first();
  await expect(proxy).toHaveText('Today');
  await proxy.focus();
  await tab.evaluate(el=>{
    el.innerHTML='<svg id="route-pin" viewBox="0 0 24 24" fill="currentColor"><title>Map pin</title><path d="M1 1H18V18Z"/></svg>Route';
    el.setAttribute('aria-label','Route today');
  });
  await expect(proxy).toHaveText('Route');
  await expect(proxy).toHaveAccessibleName('Route today');
  await expect(proxy.locator('svg')).toHaveAttribute('aria-hidden','true');
  await expect(page.locator('#route-pin')).toHaveCount(1);
  await expect(proxy).toBeFocused();
  await tab.evaluate(el=>{
    el.lastChild.data='Walk';
    el.removeAttribute('aria-label');
    el.querySelector('path').setAttribute('d','M0 0H18V20Z');
  });
  await expect(proxy).toHaveAccessibleName('Walk');
  await expect(proxy.locator('path')).toHaveAttribute('d','M0 0H18V20Z');
  await expect(proxy).toBeFocused();
  await tab.evaluate(el=>el.lastChild.remove());
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Toggle navigation'})).toBeVisible();
});

test('five common destinations remain visible at phone width in either writing direction',async({page},info)=>{
  await page.setViewportSize({width:375,height:812});
  await page.locator('.sg-nav-source').evaluate(list=>{
    const item=list.querySelector('li');
    for(const name of ['Saved','Places']) {
      const next=item.cloneNode(true);
      next.classList.remove('active');
      const tab=next.querySelector('a');
      tab.classList.remove('active');
      tab.removeAttribute('id');
      tab.setAttribute('aria-selected','false');
      tab.href='#'+name;
      tab.replaceChildren(tab.querySelector('svg'),name);
      list.append(next);
    }
  });
  const bar=page.locator('.sg-phone-nav');
  await expect(bar.locator('button')).toHaveCount(5);
  for(const direction of ['ltr','rtl']) {
    await page.evaluate(dir=>document.documentElement.dir=dir,direction);
    await expect.poll(()=>bar.evaluate(nav=>nav.scrollWidth-nav.clientWidth)).toBeLessThanOrEqual(1);
    await bar.getByText('About').tap();
    await expect(bar.getByText('About')).toHaveAttribute('aria-current','page');
    await expect.poll(()=>bar.evaluate(nav=>{
      const selected=nav.querySelector('[aria-current]').getBoundingClientRect();
      const pill=nav.querySelector('.sg-phone-selection').getBoundingClientRect();
      return Math.abs(selected.x-pill.x);
    })).toBeLessThan(1.5);
    await page.screenshot({path:info.outputPath('five-'+direction+'.png')});
    await bar.getByText('Today').tap();
  }
});
