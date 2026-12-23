const {adoptionUrl} = require('./adoption-hosts');
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const fs = require('node:fs');
test.skip(!process.env.RUN_ADOPTION,'Set RUN_ADOPTION=1 with Shiny installed');

async function visit(page,host) {
  await page.goto(adoptionUrl(host));
  await expect(page.locator('#heading')).toContainText('1973',{timeout:20000});
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.evaluate(()=>document.fonts.ready);
  if (host === 'bslib') {
    // Wait for native binding, including on a network-delayed page.
    await expect(page.locator('i[role="presentation"][aria-label]:not([aria-hidden="true"])')).toHaveCount(0);
    const resize = page.locator('.bslib-sidebar-resize-handle[role="separator"]');
    if (await resize.count()) await expect(resize).toHaveAttribute('aria-valuenow',/^\d/);
  }
}

async function audit(page,info,id) {
  const results = await new AxeBuilder({page}).withTags([
    'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'
  ]).analyze();
  const path = info.outputPath('axe-'+id+'.json');
  fs.writeFileSync(path,JSON.stringify({
    url:results.url,engine:results.testEngine,violations:results.violations,
    incomplete:results.incomplete,passes:results.passes.map(p=>p.id)
  },null,2));
  await info.attach('axe-'+id,{path,contentType:'application/json'});
  expect(results.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}

test('slider focus preserves value and arrows step exactly once after a resize',async({page})=>{
  await visit(page,'ranges');
  const thumb=page.getByRole('slider',{name:'Change in price'});
  const current=page.locator('#percent_value');
  await expect(current).toHaveText('0');
  for(const width of [390,1280,320,910]) {
    await page.setViewportSize({width,height:830});
    await thumb.focus();
    await expect(thumb).toHaveAttribute('aria-valuenow','0');
    await page.keyboard.press('ArrowRight');
    await expect(current).toHaveText('1');
    await expect(thumb).toBeFocused();
    await expect(thumb).toHaveAttribute('aria-valuetext','1%');
    await page.keyboard.press('ArrowLeft');
    await expect(current).toHaveText('0');
    await page.keyboard.press('ArrowDown');
    await expect(current).toHaveText('-1');
    await page.keyboard.press('ArrowUp');
    await expect(current).toHaveText('0');
    await page.locator('#reset').focus();
  }
});

test('a resized slider fits its price labels before the next frame without changing the input',async({page})=>{
  await page.setViewportSize({width:900,height:840});
  await visit(page,'ranges');
  const thumb=page.getByRole('slider',{name:'Maximum price'});
  await expect(thumb).toHaveAttribute('aria-valuenow','500000');
  await thumb.focus();
  const result=await page.locator('#budget').evaluate(async input=>{
    const host=input.previousElementSibling;
    const control=input.closest('.shiny-input-container');
    const changed=[];
    window.jQuery(input).on('input change',e=>changed.push(e.type));
    const measurements=[];
    for(const width of [640,300,600,280]){
      // Resize just the card, not the viewport. Read the frame following
      // the resize, before the slider's idle timer gets another chance.
      await new Promise(done=>requestAnimationFrame(()=>{
        control.style.width=width+'px';
        requestAnimationFrame(done);
      }));
      const labels=[...host.querySelectorAll('.irs-grid-text')]
        .filter(node=>getComputedStyle(node).visibility==='visible')
        .map(node=>node.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
      const gap=Math.min(...labels.slice(1).map((box,i)=>box.left-labels[i].right));
      measurements.push({width,actual:host.offsetWidth,labels:labels.length,gap});
    }
    return {changed,measurements};
  });
  expect(result.changed).toEqual([]);
  for(const m of result.measurements){
    expect(m.actual).toBe(m.width);
    expect(m.labels).toBeGreaterThan(1);
    expect(m.gap,JSON.stringify(m)).toBeGreaterThanOrEqual(0);
  }
  expect(result.measurements[0].labels).toBeGreaterThan(result.measurements[1].labels);
  await expect(thumb).toBeFocused();
  await expect(thumb).toHaveAttribute('aria-valuenow','500000');
  await page.keyboard.press('ArrowRight');
  await expect(thumb).toHaveAttribute('aria-valuenow','505000');
});

test('keyboard access to single and double sliders survives reactive changes',async({page},info)=>{
  await visit(page,'ranges');
  const slider=name=>page.getByRole('slider',{name,exact:true});
  const month=slider('Month'), lower=slider('Days, minimum'), upper=slider('Days, maximum');
  await expect(month).toHaveAttribute('aria-valuenow','7');
  await month.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#heading')).toContainText('August');
  await expect(month).toHaveAttribute('aria-valuetext','8');
  await page.keyboard.press('Home');
  await expect(month).toHaveAttribute('aria-valuenow','5');
  await page.keyboard.press('Tab');
  await expect(lower).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(lower).toBeFocused();
  await expect(upper).toHaveAttribute('aria-valuemin','11');
  await page.keyboard.press('Tab');
  await expect(upper).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(lower).toHaveAttribute('aria-valuemax','19');
  await expect(page.locator('#selection')).toHaveText('11 to 19');
  await page.keyboard.press('Home');
  await expect(page.locator('#selection')).toHaveText('11 to 11');
  await page.keyboard.press('End');
  await expect(page.locator('#selection')).toHaveText('11 to 31');
  await page.locator('#reset').click();
  await expect(lower).toHaveAttribute('aria-valuenow','2');
  await expect(upper).toHaveAttribute('aria-valuenow','24');
  await page.locator('#append').click();
  const amount=slider('Amount');
  await expect(amount).toHaveAttribute('aria-valuenow','0.3');
  await amount.focus();
  await page.keyboard.press('PageUp');
  await expect(amount).toHaveAttribute('aria-valuenow','0.8');
  await audit(page,info,'ranges');
});

for (const scheme of ['light','dark']) {
  test('native pages at normal and zoomed sizes in '+scheme,async({page},info)=>{
    test.setTimeout(100000);
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    for (const host of ['shiny','bslib']) {
      await page.setViewportSize({width:1280,height:960});
      await visit(page,host);
      await audit(page,info,host+'-desktop');
      // A 1280 CSS pixel desktop reflows at these sizes with 200% and
      // 400% browser zoom. This is separate from increasing the font size.
      for(const width of [640,320]) {
        await page.setViewportSize({width,height:width*3/4});
        const overflow=await page.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return document.documentElement.scrollWidth-innerWidth;
        });
        expect(overflow).toBeLessThanOrEqual(1);
        await expect(page.locator('#heading')).toBeVisible();
        // A collapsed zero-height grid can still expose text nodes to
        // accessibility APIs. Verify painted content has usable space.
        await expect.poll(()=>page.locator('#trend').evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(150);
        if(host==='bslib'){
          await expect(page.locator('#mean')).toBeInViewport();
          await expect(page.locator('.collapse-toggle')).toHaveAttribute('aria-expanded','false');
        }
        await page.screenshot({path:info.outputPath(host+'-'+width+'.png')});
      }
      await page.setViewportSize({width:390,height:844});
      await audit(page,info,host+'-phone');
      if (host==='shiny') {
        await page.locator('.sg-panel-toggle').click();
        await expect(page.locator('.sg-drawer-close')).toBeFocused();
        await audit(page,info,'form-panel');
        await page.keyboard.press('Escape');
        await expect(page.locator('.sg-panel-toggle')).toBeFocused();
      }
    }
    await page.locator('.collapse-toggle').click();
    await expect(page.locator('.sg-drawer-close')).toBeFocused();
    await audit(page,info,'settings');
    await page.keyboard.press('Escape');
    await expect(page.locator('.collapse-toggle')).toBeFocused();
    await page.setViewportSize({width:1280,height:960});
    await expect(page.locator('.collapse-toggle')).toHaveAttribute('aria-expanded','true');
    await page.locator('.collapse-toggle').click();
    await expect(page.locator('.collapse-toggle')).toHaveAttribute('aria-expanded','false');
    await page.setViewportSize({width:390,height:844});
    await expect(page.locator('.sg-phone-nav')).toBeVisible();
    await page.setViewportSize({width:1280,height:960});
    await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
    await expect(page.locator('.collapse-toggle')).toHaveAttribute('aria-expanded','false');
  });
}

test('high contrast, forced colors, larger type and keyboard focus',async({page,browserName},info)=>{
  test.skip(browserName!=='chromium','OS color simulation in Chromium');
  await visit(page,'bslib');
  await page.emulateMedia({contrast:'more',forcedColors:'active'});
  await expect(page.locator('html')).toHaveAttribute('data-glass-forced-colors','active');
  await expect(page.locator('.sidebar')).toHaveCSS('backdrop-filter','none');
  await page.addStyleTag({content:'html {font-size:200% !important}'});
  await page.getByRole('checkbox',{name:'Show average'}).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#station')).toBeFocused();
  await expect(page.locator('#station')).toHaveCSS('outline-style','solid');
  await page.screenshot({path:info.outputPath('forced-colors.png')});
  await page.emulateMedia({contrast:'no-preference',forcedColors:'none'});
  await page.evaluate(()=>window.shinyglass.configure({transparency:'reduce'}));
  await expect(page.locator('.sidebar')).toHaveCSS('backdrop-filter','none');
});


test('a fresh small tablet has visible data and respects the mobile sidebar setting',async({page})=>{
  await page.setViewportSize({width:640,height:480});
  await visit(page,'bslib');
  await expect(page.locator('.collapse-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#mean')).toBeInViewport();
  await expect(page.locator('#trend img')).toBeVisible({timeout:20000});
  await expect(page.locator('#mean')).toContainText('83.9');
  await expect(page.locator('.shiny-output-error')).toHaveCount(0);
});

test.describe('native choices',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  for(const scheme of ['light','dark']) {
    test('labels, selection and keyboard in '+scheme,async({page},info)=>{
      test.setTimeout(75000);
      await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
      await page.goto(adoptionUrl('choices'));
      const summary=page.locator('#journey');
      await expect(summary).toContainText('Market Street',{timeout:20000});
      const choices=page.locator('.shiny-options-group label');
      await expect(choices).toHaveCount(21);
      const ticket=page.locator('#ticket label.radio-inline');
      const lines=()=>ticket.evaluateAll(labels=>new Set(labels.map(el=>el.getBoundingClientRect().top)).size);
      await expect.poll(lines).toBe(1);
      const short=await choices.evaluateAll(labels=>labels.filter(label=>{
        const rect=label.getBoundingClientRect();
        return rect.height<44 || rect.width<44;
      }).map(label=>label.textContent.trim()));
      expect(short).toEqual([]);
      await expect(page.locator('#regions input:checked')).toHaveCount(0);
      const empty=await page.locator('#regions input').evaluateAll(nodes=>nodes.every(el=>
        getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)' &&
        getComputedStyle(el,'::before').content==='none'));
      expect(empty).toBeTruthy();
      await audit(page,info,'choices');
      await page.locator('#transit label').filter({hasText:'Bike'}).locator('span').tap();
      await expect(summary).toContainText('Tram, Bike');
      await page.locator('#ticket input:checked').focus();
      await page.keyboard.press('ArrowRight');
      await expect(summary).toContainText('Weekly');
      await expect(page.locator('#ticket input:checked')).toBeFocused();
      await page.locator('#activities input').first().focus();
      await page.keyboard.press('Space');
      await expect(summary).toContainText('Walking');
      await page.locator('#change').tap();
      const next=page.locator('#regions input');
      await expect(next).toHaveCount(2);
      await next.last().tap();
      await expect(summary).toContainText('Lake');
      await page.setViewportSize({width:320,height:720});
      await page.evaluate(()=>document.documentElement.setAttribute('data-sg-text','larger'));
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      await expect.poll(lines).toBe(3);
      const rtl=await page.locator('#ar label.checkbox-inline').first().evaluate(el=>
        el.querySelector('input').getBoundingClientRect().left>el.querySelector('span').getBoundingClientRect().left);
      expect(rtl).toBeTruthy();
      await page.screenshot({path:info.outputPath('choices.png'),fullPage:true,animations:'disabled'});
    });
  }
});
