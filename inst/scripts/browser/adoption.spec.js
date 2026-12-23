const {adoptionUrl,watchAlias,openStationDialog} = require('./adoption-hosts');
const { test, expect } = require('@playwright/test');

test.skip(!process.env.RUN_ADOPTION, 'Set RUN_ADOPTION=1');
test.use({hasTouch:true});
const errors = new WeakMap();
test.beforeEach(async ({page})=>{
  const problems = [];
  errors.set(page,problems);
  page.on('pageerror',e=>problems.push(e.stack||e.message));
  page.on('response',r=>{
    if(r.request().resourceType()==='script' && r.status()>=400) problems.push(r.status()+' '+r.url());
  });
  page.on('requestfailed',r=>{
    if(r.resourceType()==='script') problems.push(r.url()+' '+r.failure()?.errorText);
  });
});
test.afterEach(async ({page})=>{
  expect(errors.get(page)).toEqual([]);
});
async function open(page,host,width=390) {
  await page.setViewportSize({width,height:844});
  await page.goto(adoptionUrl(host));
  await expect(page.locator('#heading')).toContainText('July 1973',{timeout:20000});
  // A completed but failed image also reports complete. Wait for the
  // first decoded plot with the same startup allowance as the other outputs.
  await expect.poll(()=>page.locator('#trend img').evaluateAll(images=>
    images.some(img=>img.complete && img.naturalWidth>0)),{timeout:20000}).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-glass-design','adaptive');
  expect(await page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(3);
}

for (const host of ['bslib','navbar']) {
  test(host+' needs no glass UI widgets for phone tabs or input bindings',async({page},info)=>{
    await open(page,host);
    const bar=page.locator('.sg-phone-nav');
    await expect(bar.locator('button')).toHaveCount(3);
    await expect(bar.getByText('Overview')).toHaveAttribute('aria-current','page');
    await expect(bar.locator('button > i')).toHaveCount(3);
    // A decoded image can still be clipped by a collapsed host grid row.
    await expect(page.locator('#trend img')).toBeInViewport({ratio:.75});
    const kpi=page.locator('.value-box-value');
    expect(await kpi.first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(17);
    const ys=await kpi.evaluateAll(items=>items.map(el=>el.getBoundingClientRect().top));
    expect(Math.max(...ys)-Math.min(...ys)).toBeLessThan(1);
    expect(await page.locator('.card').first().evaluate(el=>getComputedStyle(el).backdropFilter)).toBe('none');
    await page.screenshot({path:info.outputPath('native-'+host+'-phone.png')});
    await bar.getByText('Readings').tap();
    await expect(page.locator('#all tbody tr')).toHaveCount(31);
    // Record the previous image when the hidden plot becomes visible again.
    // A final screenshot alone can miss a crop while the server redraws it.
    const crop=await page.locator('#trend').evaluateHandle(output=>{
      const state={bottom:0,frames:0};
      const observer=new ResizeObserver(()=>{
        const img=output.querySelector('img');
        if(!img?.naturalWidth || !output.clientHeight) return;
        state.frames++;
        state.bottom=Math.max(state.bottom,
          img.getBoundingClientRect().bottom-output.getBoundingClientRect().bottom);
      });
      observer.observe(output);
      observer.observe(output.querySelector('img'));
      return ()=>{observer.disconnect();return state;};
    });
    await page.setViewportSize({width:1150,height:800});
    await expect(bar).toHaveCount(0);
    const nav=page.locator('.navbar-nav');
    await expect(nav).toBeVisible();
    // Let desktop padding settle before Playwright tries to scroll the
    // moving tab into view. A real pointer click leaves the page at the top.
    await nav.evaluate(el=>Promise.allSettled(el.closest('.navbar')
      .getAnimations({subtree:true})
      .filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime))
      .map(a=>a.finished)));
    expect((await nav.boundingBox()).width).toBeLessThan(810);
    await nav.getByText('Overview').click();
    await expect(page.locator('#mean')).toBeVisible();
    await expect.poll(()=>page.locator('#trend').evaluate(output=>{
      const img=output.querySelector('img');
      return !!img?.complete && img.naturalHeight>0 &&
        Math.abs(img.naturalWidth/img.naturalHeight*output.clientHeight-output.clientWidth)<3;
    }),{timeout:20000}).toBe(true);
    const measured=await crop.evaluate(finish=>finish());
    await crop.dispose();
    expect(measured.frames).toBeGreaterThan(0);
    expect(measured.bottom).toBeLessThanOrEqual(1);
    expect(await page.evaluate(()=>window.scrollY)).toBe(0);
    await page.screenshot({path:info.outputPath('native-'+host+'-desktop.png')});
  });
}

test('a standard sidebar opens and closes from the title row',async ({page},info)=>{
  await open(page,'bslib');
  const toggle=page.locator('.collapse-toggle');
  expect((await toggle.boundingBox()).y).toBeLessThan(35);
  await toggle.tap();
  await expect(page.locator('.sg-drawer-close')).toBeFocused();
  await page.screenshot({path:info.outputPath('native-sheet.png')});
  await page.locator('#station').fill('Airport');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#heading')).toContainText('Airport');
  await page.setViewportSize({width:320,height:600});
  await expect(page.locator('#heading')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:info.outputPath('native-compact.png')});
});

test('a custom template keeps its bindings without introducing Bootstrap',async ({page})=>{
  await page.goto(adoptionUrl('custom-template'));
  await expect(page.locator('#selected_site')).toHaveText('Harbor');
  await page.getByRole('textbox',{name:'Station'}).fill('Pier');
  await expect(page.locator('#selected_site')).toHaveText('Pier');
  await expect(page.locator('html')).toHaveAttribute('data-sg-bootstrap','host');
  await expect(page.locator('link[href*="/overlay.css"]')).toHaveCount(1);
  await expect(page.locator('link[href*="bootstrap"],script[src*="bootstrap"]')).toHaveCount(0);
});

test('fluidPage keeps its Shiny and Bootstrap controls',async ({page},info)=>{
  const sentAlias=watchAlias(page);
  await open(page,'shiny',1150);
  await expect(page.locator('#rows tbody tr')).toHaveCount(5);
  await page.getByRole('radio',{name:'First half'}).check();
  await expect(page.locator('#rows tbody tr').last().locator('td').first()).toHaveText('15');
  const alias=await openStationDialog(page);
  await expect(alias).toBeVisible();
  await expect(alias).toHaveValue('LaGuardia');
  await alias.fill('Brooklyn');
  await expect(alias).toHaveValue('Brooklyn');
  await expect.poll(sentAlias).toBe('Brooklyn');
  await page.locator('#save.shiny-bound-input').click();
  await expect(alias).toHaveCount(0);
  await expect(page.locator('#station')).toHaveValue('Brooklyn');
  await expect(page.locator('#heading')).toContainText('Brooklyn');
  await page.screenshot({path:info.outputPath('native-shiny.png')});
});

for (const scheme of ['light','dark']) {
  test('native controls retain bindings, gestures and focus in '+scheme,async({page},info)=>{
    await page.emulateMedia({colorScheme:scheme});
    await open(page,'bslib',1194);
    const sw=page.getByRole('checkbox',{name:'Show average'});
    await expect(sw).toBeChecked();
    await sw.focus();
    await page.keyboard.press('Space');
    await expect(sw).not.toBeChecked();
    await page.getByText('Show average',{exact:true}).click();
    await expect(sw).toBeChecked();
    expect((await sw.boundingBox()).width).toBeGreaterThan(40);
    const first=page.getByRole('radio',{name:'Full month'});
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio',{name:'First half'})).toBeChecked();
    await expect(page.locator('#total')).toHaveText('15');
    await page.locator('.selectize-input').first().click();
    const option=page.locator('.selectize-dropdown .option[data-value="Wind"]');
    await expect(option).toBeVisible();
    await page.screenshot({path:info.outputPath('menu-'+scheme+'.png')});
    await option.click();
    await expect(page.locator('#mean')).toContainText('mph');
    const knob=page.locator('.irs-handle').first();
    const pos=await knob.boundingBox();
    await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);
    await page.mouse.down();
    await page.mouse.move(pos.x+75,pos.y+pos.height/2,{steps:12});
    await page.mouse.up();
    await expect(page.locator('#heading')).not.toContainText('July');
    const alias=await openStationDialog(page);
    await expect(alias).toBeVisible();
    await page.screenshot({path:info.outputPath('dialog-'+scheme+'.png')});
    await page.locator('#save').click();
    await expect(page.locator('#alias')).toHaveCount(0);
    await page.locator('#refresh').click();
    await expect(page.locator('.shiny-notification')).toContainText('Readings updated');
  });
}

test('short navigation stays directly accessible on a tablet in portrait',async({page},info)=>{
  await open(page,'bslib',810);
  const tab=page.locator('.navbar-nav').getByText('Readings');
  await expect(tab).toBeVisible();
  for(const width of [810,1280,810]) {
    await page.setViewportSize({width,height:844});
    await expect.poll(()=>tab.evaluate(el=>{
      const css=getComputedStyle(el);
      return Math.min(parseFloat(css.paddingLeft),parseFloat(css.paddingRight));
    })).toBeGreaterThanOrEqual(12);
    if (await page.evaluate(()=>matchMedia('(any-pointer:coarse)').matches)) {
      expect(Math.round((await tab.boundingBox()).height)).toBeGreaterThanOrEqual(44);
    }
  }
  await expect(page.locator('.navbar-toggle')).toBeHidden();
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('tablet-portrait.png')});
  await tab.click();
  await expect(page.locator('#all')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('.sg-phone-nav').getByText('Readings')).toHaveAttribute('aria-current','page');
  await page.setViewportSize({width:768,height:1024});
  await expect(tab).toBeVisible();
  await expect(page.locator('.sg-phone-nav')).toHaveCount(0);
  await expect(page.locator('#all')).toBeVisible();
});

test('a vertical navlist and rolling shinyWidgets counts survive live updates',async({page},info)=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.setViewportSize({width:1160,height:830});
  await page.goto(adoptionUrl('widgets'));
  const number=page.locator('#observed');
  const digit=number.locator('svg text').first();
  const nav=page.locator('#sections');
  await expect(number).toHaveAccessibleName('127',{timeout:20000});
  await expect(digit).toBeAttached();
  const stats=page.locator('.stati').first();
  await expect(stats).toHaveCSS('box-shadow','none');
  await expect(stats).toHaveCSS('background-color','rgb(28, 28, 30)');
  expect(await digit.evaluate(n=>getComputedStyle(n).fill)).toBe(await stats.evaluate(n=>getComputedStyle(n).color));
  const bounds=await nav.boundingBox();
  const card=await stats.boundingBox();
  expect(card.x).toBeGreaterThan(bounds.x+bounds.width);
  expect(card.y).toBeLessThan(bounds.y+bounds.height);
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});
  await page.locator('#change_total').click();
  await expect(number).toHaveAccessibleName('192');
  await expect(number.locator(':scope > svg')).toBeHidden();
  await expect.poll(()=>number.evaluate(n=>getComputedStyle(n,'::before').content)).toContain('192');
  const select=page.locator('#site .vscomp-toggle-button');
  await expect(select).not.toHaveCSS('background-color','rgb(255, 255, 255)');
  await select.click();
  await page.locator('.vscomp-option:visible').filter({hasText:'Lagoon'}).first().click();
  await expect(page.locator('#selected_site')).toHaveText('Lagoon');
  await page.setViewportSize({width:390,height:844});
  const links=nav.locator('li > a');
  await expect.poll(async()=>Math.abs((await links.first().boundingBox()).y-(await links.last().boundingBox()).y)).toBeLessThan(3);
  await links.last().click();
  await expect(page.getByText('Data view')).toBeVisible();
  await expect(links.last()).toHaveClass(/active/);
  await links.first().click();
  await expect(page.locator('#selected_site')).toHaveText('Lagoon');
  await page.screenshot({path:info.outputPath('navlist.png')});
});

test('a long Bootstrap 3 brand reserves room for a wrapped title on phones',async({page})=>{
  await page.setViewportSize({width:320,height:730});
  await page.goto(adoptionUrl('bs3')+'&wrap=1');
  await expect(page.locator('.sg-phone-nav')).toBeVisible({timeout:20000});
  const brand=page.locator('.navbar-brand');
  await expect(brand).toHaveText('Le Métro parisien en 2017');
  const box=await brand.boundingBox();
  expect(await brand.evaluate(n=>n.scrollHeight-n.clientHeight)).toBeLessThanOrEqual(1);
  expect((await page.locator('#route').boundingBox()).y).toBeGreaterThanOrEqual(box.y+box.height-1);
  await page.locator('.sg-phone-nav button').last().click();
  await expect(page.getByText('More information')).toBeVisible();
});

test('Bootstrap 3 keeps its tab binding in the floating desktop navbar',async({page},info)=>{
  await page.setViewportSize({width:1200,height:800});
  await page.goto(adoptionUrl('bs3')+'&wrap=1');
  await expect(page.locator('#trip_tabs.shiny-bound-input')).toBeVisible({timeout:20000});
  const nav=page.locator('body > nav.navbar');
  const links=nav.locator('.navbar-nav > li > a');
  for (const width of [1200,768]) {
    await page.setViewportSize({width,height:800});
    await expect(nav).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(nav.locator('.navbar-nav')).toHaveCSS('border-radius','32px');
    await expect(links.last()).toHaveCSS('text-decoration-line','none');
    const brand=await nav.locator('.navbar-brand').boundingBox();
    const list=await nav.locator('.navbar-nav').boundingBox();
    expect(list.x>=brand.x+brand.width-1 || list.y>=brand.y+brand.height-1).toBeTruthy();
    await links.last().click();
    await expect(page.getByText('More information')).toBeVisible();
    const indicator=nav.locator('.glass-morph-indicator');
    await expect(indicator).toHaveCSS('position','absolute');
    await expect.poll(async()=>{
      const mark=await indicator.boundingBox();
      const selected=await links.last().boundingBox();
      return Math.max(...['x','y','width','height'].map(k=>Math.abs(mark[k]-selected[k])));
    }).toBeLessThan(1);
    await page.screenshot({path:info.outputPath('legacy-tabs-'+width+'.png')});
    await links.first().click();
    await expect(page.locator('#route')).toBeVisible();
  }
});

test('a changing title uses only the room left by visible sidebar buttons',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page,'bslib');
  const title=page.locator('.navbar-brand');
  const bar=page.locator('.sg-phone-nav');
  await expect(bar).toBeVisible();
  const lines=()=>title.evaluate(el=>{
    const range=document.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length;
  });
  await title.evaluate(n=>n.textContent='Business review');
  await expect.poll(lines).toBe(1);
  const toggle=page.locator('.bslib-sidebar-layout .collapse-toggle').first();
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:844});
    await expect.poll(async()=>{
      const button=await toggle.boundingBox();
      const box=await title.boundingBox();
      return box.x+box.width<button.x;
    }).toBe(true);
  }
  await bar.getByText('About').tap();
  await expect(toggle).toBeHidden();
  await expect.poll(()=>title.evaluate(el=>getComputedStyle(el).getPropertyValue('--sg-title-sidebar').trim())).toBe('0px');
  await expect.poll(lines).toBe(1);
  await page.screenshot({path:info.outputPath('title-without-sidebar.png')});
  await title.evaluate(n=>n.textContent='Öffentliche Verkehrsmittel im Zentrum');
  await expect.poll(lines).toBeGreaterThan(1);
  expect(await title.evaluate(n=>n.scrollHeight-n.clientHeight)).toBeLessThanOrEqual(1);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThan(2);
});

test('phone tabs remember the scroll position of each page and retap goes to the top',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page,'bslib');
  const tabs=page.locator('.sg-phone-nav button');
  await page.setViewportSize({width:390,height:680});
  const top=async y=>page.evaluate(value=>scrollTo({top:value,behavior:'instant'}),y);
  const near=async y=>expect.poll(()=>page.evaluate(value=>Math.abs(scrollY-value),y)).toBeLessThan(2);
  const title=page.locator('.sg-nav-host .navbar-brand');
  await top(138);
  await expect(title).toHaveCSS('font-size','17px');
  await expect.poll(()=>title.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    const nav=el.closest('nav').getBoundingClientRect();
    const side=document.querySelector('.collapse-toggle').getBoundingClientRect();
    return Math.abs(rect.x+rect.width/2-innerWidth/2)<1.5 && nav.height<58 &&
      Math.abs(nav.height/2-(side.y+side.height/2))<2;
  })).toBe(true);
  await near(138);
  await page.screenshot({path:info.outputPath('phone-title-inline.png')});
  await tabs.nth(1).tap();
  await expect(page.locator('#all table')).toBeVisible();
  await near(0);
  await top(240);
  await expect(title).toHaveCSS('font-size','17px');
  await near(240);
  await tabs.first().tap();
  await near(138);
  await tabs.first().tap();
  await near(0);
  await expect.poll(()=>title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(30);
  await tabs.nth(1).tap();
  await near(240);
});

test('a wrapped title stays clear of actions without oscillating at the scroll threshold',async({page},info)=>{
  await open(page,'bslib',320);
  const title=page.locator('.sg-nav-host .navbar-brand');
  await title.evaluate(el=>el.textContent='Business review of four different countries');
  for (const [direction,motion] of [['ltr','no-preference'],['rtl','reduce']]) {
    await page.emulateMedia({reducedMotion:motion});
    await page.evaluate(dir=>{
      document.documentElement.dir=dir;
      scrollTo({top:0,behavior:'instant'});
    },direction);
    await expect.poll(()=>title.evaluate(el=>el.offsetHeight)).toBeGreaterThan(80);
    const series=await page.evaluate(async()=>{
      const readings=[];
      const nav=document.querySelector('.sg-nav-host');
      const before=nav.offsetHeight;
      const height=document.documentElement.scrollHeight;
      scrollTo({top:70,behavior:'instant'});
      for(let i=0;i<20;i++){
        await new Promise(requestAnimationFrame);
        if(i>2) readings.push([nav.offsetHeight<before,Math.abs(scrollY-70),
          Math.abs(document.documentElement.scrollHeight-height)]);
      }
      return readings;
    });
    expect(series.filter(([small,y,height])=>!small||y>1||height>1)).toEqual([]);
    const box=await title.boundingBox();
    const side=await page.locator('.collapse-toggle').boundingBox();
    if(direction==='ltr') expect(box.x+box.width).toBeLessThan(side.x);
    else expect(box.x).toBeGreaterThan(side.x+side.width);
    expect(await title.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThan(2);
    await page.screenshot({path:info.outputPath('phone-wrapped-'+direction+'.png')});
  }
});
