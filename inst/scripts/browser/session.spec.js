const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');

test.skip(!process.env.RUN_SESSIONS,'Set RUN_SESSIONS=1 to test real session storage');
const stores={url:3974,server:3975};
const app=store=>'http://127.0.0.1:'+stores[store]+'/';
async function open(page,store='url') {
  await page.goto(app(store));
  await expect(page.locator('#summary')).toHaveText('Zürich Côte 3',{timeout:20000});
  await expect(page.locator('html')).toHaveAttribute('lang','de');
}
async function snapshot(page) {
  return JSON.parse(await page.locator('#snapshot').textContent());
}
async function choose(page,id,value) {
  await page.locator('#'+id+'-selectized').click();
  await page.locator('.selectize-dropdown:visible .option').filter({hasText:value}).first().click();
}

for(const store of Object.keys(stores)) {
  test(store+' bookmarks restore native, namespaced and RTL input values in a new session',async({page,context},info)=>{
    test.setTimeout(100000);
    await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
    await open(page,store);
    const initial=await snapshot(page);
    await page.locator('#station-title').fill('São Tomé & Köln');
    await page.locator('#station-note').fill('Überprüfung\n水位');
    await choose(page,'station-region','Montagne');
    await choose(page,'station-flags','C');
    await page.locator('#station-visits').fill('21');
    await page.locator('#station-visits').press('Tab');
    await page.locator('#station-valid').uncheck();
    await page.locator('#station-samples input[value="B"]').check();
    await page.locator('#station-kind input[value="Monat"]').check();
    const handles=page.locator('.shiny-input-container:has(#station-bounds) .irs-handle');
    await handles.first().press('ArrowRight');
    await handles.last().press('ArrowLeft');
    await page.locator('#source').fill('بيروت');
    await page.locator('#enabled').uncheck();
    await page.locator('#unit input[value="قدم"]').check();
    const calendar=page.locator('.datepicker-dropdown:visible td.day:not(.old):not(.new)');
    await page.locator('#day input').click();
    await calendar.filter({hasText:/^16$/}).click();
    await page.locator('#period input').first().click();
    await calendar.filter({hasText:/^7$/}).click();
    await page.locator('#pin').fill('private-test-value');
    await page.locator('#attachment').setInputFiles({name:'qa.txt',mimeType:'text/plain',buffer:Buffer.from('tag')});
    await expect(page.locator('#filename')).toHaveText('qa.txt');
    const expected={...initial,title:'São Tomé & Köln',note:'Überprüfung\n水位',region:'Montagne',
      flags:['A','C'],visits:21,valid:false,samples:['A','B'],kind:'Monat',bounds:[21,79],
      source:'بيروت',unit:'قدم',enabled:false,day:'2025-03-16',period:['2025-02-07','2025-03-01']};
    await expect.poll(()=>snapshot(page)).toEqual(expected);
    await page.getByRole('button',{name:'Lesezeichen'}).click();
    const link=page.locator('#saved');
    await expect(link).toBeVisible();
    const url=await link.getAttribute('href');
    expect(url).toContain(store==='url'?'_inputs_':'_state_id_');
    expect(url).not.toContain('private-test-value');
    expect(url).not.toContain('qa.txt');
    const restored=await context.newPage();
    try {
      await restored.emulateMedia({colorScheme:'light'});
      await restored.goto(url);
      await expect(restored.locator('#summary')).toContainText(expected.title,{timeout:20000});
      await expect.poll(()=>snapshot(restored)).toEqual(expected);
      await expect(restored.locator('#pin')).toHaveValue('');
      await expect(restored.locator('#attachment')).toHaveValue('');
      await expect(restored.locator('html')).toHaveAttribute('data-glass-preset','light');
      await expect(restored.locator('#source')).toHaveCSS('direction','rtl');
      await expect(restored.locator('#unit input[value="قدم"]')).toBeChecked();
      await restored.locator('#clear').click();
      await expect(restored.locator('#summary')).toHaveText('Zürich Montagne 21');
      await expect(page.locator('#summary')).toHaveText('São Tomé & Köln Montagne 21');
      await restored.screenshot({path:info.outputPath('restored-'+store+'.png')});
    } finally {
      await restored.close();
    }
  });
}

test('app styles, multilingual text, RTL and printable output survive appearance changes',async({page,browserName},info)=>{
  await open(page);
  for (const colorScheme of ['light','dark']) {
    await page.emulateMedia({colorScheme});
    await expect(page.locator('html')).toHaveAttribute('data-glass-preset',colorScheme);
    await expect(page.locator('.partner-mark')).toHaveCSS('background-color','rgb(145, 66, 38)');
    await expect(page.locator('.partner-mark')).toHaveCSS('color','rgb(255, 255, 255)');
    await expect(page.locator('#source')).toHaveCSS('direction','rtl');
    const positions=await page.locator('#unit label').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().x));
    expect(positions[0]).toBeGreaterThan(positions[1]);
    for (const width of [1440,768,375,320]) {
      await page.setViewportSize({width,height:840});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      const input=page.locator('#source');
      await expect(input).toHaveValue('الإسكندرية');
      await expect(input).toBeVisible();
      await page.screenshot({path:info.outputPath('layout-'+colorScheme+'-'+width+'.png')});
    }
  }
  await page.setViewportSize({width:1200,height:920});
  await page.emulateMedia({media:'print'});
  const blur=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>{
    const css=getComputedStyle(el);
    return el.getClientRects().length && (css.backdropFilter||css.webkitBackdropFilter||'none')!=='none';
  }).map(el=>el.id||el.className).slice(0,10));
  expect(blur).toEqual([]);
  if(browserName==='chromium') {
    const path=info.outputPath('report.pdf');
    const pdf=await page.pdf({path,format:'A4',printBackground:true});
    expect(pdf.subarray(0,5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(10000);
    const content=execFileSync('pdftotext',[path,'-'],{encoding:'utf8'});
    for (const label of ['Messstation','Zürich','Données vérifiées','pressure']) expect(content).toContain(label);
    const samples=require('./pdf-contrast').inkContrast(path,'pressure');
    fs.writeFileSync(info.outputPath('pdf.json'),JSON.stringify({bytes:pdf.length,validatedLabels:4,samples}));
    expect(samples.length).toBeGreaterThan(0);
    for (const sample of samples) expect(sample.ratio,'table heading on page '+sample.page).toBeGreaterThanOrEqual(4.5);
  }
});

test('moving and rebinding controls preserves them and removing them disposes plugins',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await open(page);
  await page.locator('#change').click();
  await expect(page.locator('#dynamic_type.shiny-bound-input')).toHaveCount(1);
  const result=await page.evaluate(async()=>{
    const el=document.getElementById('dynamic');
    const $=window.jQuery;
    const select=el.querySelector('select');
    const range=el.querySelector('.js-range-slider');
    const picker=select.selectize;
    const slider=$(range).data('ionRangeSlider');
    const same=()=>select.selectize===picker && slider.input===range;
    const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
    Shiny.unbindAll(el);
    await tick();
    const connected=same();
    await Shiny.bindAll(el);
    Shiny.unbindAll(el);
    const card=$(el).children().detach();
    await tick();
    const detached=same();
    card.appendTo(el);
    await Shiny.bindAll(el);
    picker.setValue('Schnee');
    slider.update({from:25});
    window.released=()=>!select.selectize && !slider.input;
    return {connected,detached,rebound:same()};
  });
  expect(result).toEqual({connected:true,detached:true,rebound:true});
  await expect(page.locator('#dynamic_type')).toHaveValue('Schnee');
  await expect(page.locator('#dynamic_range')).toHaveValue('25;70');
  // The Selectize dropdown can still cover the button while it closes.
  // Exercise real keyboard activation without depending on its screen position.
  await page.locator('#change').press('Enter');
  await expect(page.locator('#dynamic_note.shiny-bound-input')).toHaveValue('Messung 2');
  await page.waitForFunction(()=>window.released(),null,{timeout:4000});
  await choose(page,'dynamic_type','Schnee');
  await expect(page.locator('#dynamic_type')).toHaveValue('Schnee');
  expect(errors).toEqual([]);
});

test('closing a transient modal releases its Bootstrap instance and restores focus',async({page})=>{
  await open(page);
  // Bootstrap ignores dismissals until the opening transition completes.
  await page.evaluate(()=>{
    window.modalShown=new Promise(resolve=>window.jQuery(document).one('shown.bs.modal',()=>resolve(true)));
  });
  await page.locator('#details').focus();
  await page.locator('#details').press('Enter');
  await expect(page.locator('#inside')).toBeVisible();
  await page.evaluate(()=>window.modalShown);
  expect(await page.evaluate(()=>{
    const modal=document.getElementById('shiny-modal');
    window.modalInstance=()=>Boolean(bootstrap.Modal.getInstance(modal));
    return window.modalInstance();
  })).toBe(true);
  await page.getByRole('button',{name:'Schließen',exact:true}).click();
  await expect(page.locator('#inside')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>window.modalInstance())).toBe(false);
  await expect(page.locator('#details')).toBeFocused();
});

test('small forms retain date endpoints, RTL switches and the native chooser',async({page},info)=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:850});
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);
  const start=page.getByRole('textbox',{name:'Zeitraum Beginn'});
  const end=page.getByRole('textbox',{name:'Zeitraum Ende'});
  await expect(start).toHaveValue('2025-02-01');
  await expect(end).toHaveValue('2025-03-01');
  const file=page.locator('#attachment');
  const button=page.locator('.btn-file:has(#attachment)');
  for (const colorScheme of ['light','dark']) {
    await page.emulateMedia({colorScheme});
    await expect(page.locator('html')).toHaveAttribute('data-glass-preset',colorScheme);
    const dates=await page.locator('#period input').evaluateAll(items=>items.map(input=>({
      y:input.getBoundingClientRect().y,
      height:input.offsetHeight,
      clipped:input.scrollWidth>input.clientWidth+1
    })));
    expect(dates).toHaveLength(2);
    expect(dates[0].y).toBeCloseTo(dates[1].y,0);
    expect(dates.every(item=>!item.clipped&&item.height>=44)).toBe(true);
    const box=await button.boundingBox();
    const target=await file.boundingBox();
    expect(target.height).toBeGreaterThanOrEqual(42);
    expect(Math.abs(target.y-box.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(target.width-box.width)).toBeLessThanOrEqual(3);
    const rtl=page.locator('#enabled');
    await expect(rtl).toHaveCSS('direction','rtl');
    await expect(rtl).toHaveCSS('appearance','none');
    expect((await rtl.boundingBox()).x).toBeLessThan((await page.locator('#enabled + span').boundingBox()).x);
    await page.locator('#pin').focus();
    await page.keyboard.press('Tab');
    await expect(file).toBeFocused();
    await expect(page.locator('.glass-file-scrim.is-active')).toHaveCount(0);
    await page.screenshot({path:info.outputPath('form-'+colorScheme+'.png')});
  }
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),button.click()]);
  await chooser.setFiles({name:'Düsseldorf.csv',mimeType:'text/csv',buffer:Buffer.from('value\n1')});
  await expect(page.locator('#filename')).toHaveText('Düsseldorf.csv');
  await expect(page.locator('.glass-file-scrim.is-active')).toHaveCount(0);
  await page.setViewportSize({width:260,height:850});
  await expect.poll(async()=> (await end.boundingBox()).y-(await start.boundingBox()).y).toBeGreaterThan(44);
  const overflow=await page.locator('#period').evaluate(el=>el.scrollWidth-el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
