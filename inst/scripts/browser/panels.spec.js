const {adoptionUrl} = require('./adoption-hosts');
const {test,expect} = require('@playwright/test');
test.skip(!process.env.RUN_ADOPTION,'Set RUN_ADOPTION=1 for native sidebar tests');
test.use({hasTouch:true,viewport:{width:390,height:844}});
async function open(page,host) {
  await page.goto(adoptionUrl(host));
  await expect(page.locator('#heading')).toContainText('1973',{timeout:20000});
}
for (const host of ['shiny','bs3','bs4']) {
  test(host+' sidebar form stays bound through resizing, nested modals and rotation',async({page},info)=>{
    test.setTimeout(70000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await open(page,host);
    const toggle=page.locator('.sg-panel-toggle');
    const input=page.locator('#station');
    const sheet=page.locator('form.sg-drawer');
    const grip=sheet.getByRole('button',{name:'Sheet size'});
    const close=sheet.getByRole('button',{name:'Close'});
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    await expect(input).toBeHidden();
    await expect(page.locator('#trend')).toBeInViewport({ratio:.95});
    const el=await input.elementHandle();
    await toggle.tap();
    await expect(close).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded','true');
    await input.fill('York');
    await expect(page.locator('#heading')).toContainText('York');
    await grip.focus();
    await page.keyboard.press('Enter');
    await expect(grip).toHaveAttribute('aria-expanded','false');
    await expect.poll(async()=>Math.round((await sheet.boundingBox()).height)).toBe(422);
    await grip.tap();
    await expect(grip).toHaveAttribute('aria-expanded','true');
    await expect.poll(async()=>(await sheet.boundingBox()).height).toBeGreaterThan(460);
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await toggle.click();
    await expect(input).toHaveValue('York');
    await page.locator('#detail').click();
    await expect(sheet).toHaveCount(0);
    await page.locator('#alias').fill('Junction');
    await page.locator('#save').click();
    await expect(page.locator('#heading')).toContainText('Junction');
    await expect(page.locator('.modal')).toHaveCount(0);
    await toggle.click();
    await expect(close).toBeVisible();
    await page.screenshot({path:info.outputPath(host+'-panel.png')});
    await page.setViewportSize({width:970,height:500});
    await expect(toggle).toHaveCount(0);
    await expect(sheet).toHaveCount(0);
    await expect(page.locator('form.well')).toHaveAttribute('role','complementary');
    await expect(page.locator('form.well')).not.toHaveAttribute('id',/.+/);
    await expect(input).toBeVisible();
    await expect(input).toHaveValue('Junction');
    expect(await input.evaluate((input,orig)=>input===orig,el)).toBe(true);
    await page.setViewportSize({width:390,height:844});
    await expect(toggle).toHaveCount(1);
    await toggle.tap();
    await close.tap();
    await expect(toggle).toBeFocused();
    expect(errors).toEqual([]);
  });
}
test('drag or keyboard can resize or dismiss the settings sheet',async({page})=>{
  await open(page,'bslib');
  const toggle=page.locator('.collapse-toggle').first();
  await toggle.click();
  const grip=page.locator('.sg-grip');
  await expect(grip).toBeVisible();
  // Pointer coordinates must be measured at rest on a moving sheet.
  await grip.click({trial:true});
  for (const delta of [115,-85,125,160]) {
    // Move a real primary pointer through both resting heights.
    const rect=await grip.boundingBox();
    const x=rect.x+rect.width/2, y=rect.y+rect.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+delta,{steps:6});
    await page.mouse.up();
    if (delta===160) break;
    await expect(grip,'drag '+delta+'px').toHaveAttribute('aria-expanded',delta<0 ? 'true':'false');
    await page.locator('.sg-drawer').evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
  }
  await expect(grip).toHaveCount(0);
  await expect(toggle).toBeFocused();
});
test('the page language supplies default names and explicit inline layouts stay intact',async({page})=>{
  test.setTimeout(90000);
  for (const host of ['custom','nested','inline']) {
    await open(page,host);
    await expect(page.locator('.sg-panel-toggle')).toHaveCount(0);
    await expect(page.locator('#station')).toBeVisible();
  }
  await open(page,'fr');
  await page.getByRole('button',{name:'Réglages'}).tap();
  await expect(page.getByRole('button',{name:'Fermer'})).toBeFocused();
  await page.evaluate(()=>window.shinyglass.configure({design:'classic'}));
  await expect(page.locator('.sg-panel-toggle')).toHaveCount(0);
  await expect(page.locator('#station')).toBeVisible();
  await page.evaluate(()=>window.shinyglass.configure({design:'adaptive'}));
  await expect(page.locator('.sg-panel-toggle')).toHaveCount(1);
});

// Read the paint color through the canvas parser so sRGB, wide gamut and
// rgb() strings from the different engines can be compared on one scale.
async function sheetOpacity(sheet) {
  return sheet.evaluate(el=>{
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.fillStyle=getComputedStyle(el).backgroundColor;
    ctx.fillRect(0,0,1,1);
    return ctx.getImageData(0,0,1,1).data[3]/255;
  });
}

for(const [host,width] of [['bslib',390],['bslib',612],['right',390],['right',650]]) {
  test(host+' preserves the content behind its sheet at '+width,async({page},info)=>{
    test.setTimeout(85000);
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:'reduce',colorScheme:host==='right'?'dark':'light'});
    await open(page,host);
    await expect(page.locator('#rows tbody tr')).toHaveCount(5);
    const main=page.locator('.bslib-sidebar-layout > .main').first();
    const plot=page.locator('#trend');
    const toggle=page.locator('.collapse-toggle').first();
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    await expect(page.locator('#trend img')).toBeVisible();
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const before=await plot.boundingBox();
    await toggle.tap();
    const sheet=page.locator('aside.sg-drawer');
    const grip=sheet.locator('.sg-grip');
    await expect(grip).toBeVisible();
    await expect(main).toHaveCSS('opacity','1');
    await expect(sheet).toHaveCSS('transition-duration','0s');
    const large=await sheetOpacity(sheet);
    await grip.tap();
    await expect(grip).toHaveAttribute('aria-expanded','false');
    const half=await sheetOpacity(sheet);
    const glass=await page.evaluate(()=>document.documentElement.dataset.sgLight!=='true' &&
      CSS.supports('color','color-mix(in srgb, black, white)') &&
      (CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)')));
    if(glass) {
      expect(half).toBeGreaterThan(.5);
      expect(half).toBeLessThan(large-.01);
    }
    await expect(main).toHaveCSS('opacity','1');
    const after=await plot.boundingBox();
    for(const key of ['x','y','width','height']) expect(Math.abs(before[key]-after[key]),key).toBeLessThan(2);
    await page.screenshot({path:info.outputPath('half.png')});
    await page.evaluate(()=>window.shinyglass.configure({transparency:'reduce'}));
    await expect.poll(()=>sheetOpacity(sheet)).toBe(1);
    await expect(sheet).toHaveCSS('backdrop-filter','none');
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded','false');
    await expect(main).toHaveCSS('opacity','1');
  });
}

test('inline, excluded and always-open bslib sidebars retain their host behavior',async({page})=>{
  test.setTimeout(80000);
  for(const host of ['stay','optout','sidebar']) {
    await open(page,host);
    const layout=page.locator('.bslib-sidebar-layout');
    if(host==='optout') await expect(layout).toHaveAttribute('data-glass-no-mobile','');
    if(host==='stay') await expect(page.locator('.sg-mobile-options')).toHaveAttribute('data-sidebar','inline');
    if(host!=='sidebar') {
      const toggle=page.locator('.collapse-toggle');
      await toggle.tap();
      await expect(toggle).toHaveAttribute('aria-expanded','true');
      await expect(layout).not.toHaveClass(/transitioning/);
    } else {
      await expect(layout).toHaveAttribute('data-collapsible-mobile','false');
    }
    await expect(page.locator('.sg-drawer'),host).toHaveCount(0);
    await expect(page.locator('#station')).toBeVisible();
  }
});
