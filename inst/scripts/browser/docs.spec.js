const {test,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const fs=require('node:fs');
const path=require('node:path');

test.skip(!process.env.RUN_DOCS,'Set RUN_DOCS=1 to check the documentation tools');
test.setTimeout(95000);
const base='http://127.0.0.1:4199/';
const gallery=base+'gallery/';

async function audit(page,info,label){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  await info.attach(label,{body:JSON.stringify(result.violations),contentType:'application/json'});
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
}

async function download(page,link,expected){
  const pending=page.waitForEvent('download');
  await page.locator(link).click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe(expected);
  return fs.readFileSync(await file.path(),'utf8');
}

async function fit(page,width,height=844){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>document.fonts.ready);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
}

test('gallery downloads are the actual app plus a single launcher edit',async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(gallery+'?q=Trail#app-maps');
  await expect(page.locator('#title')).toHaveText('Trail guide');
  await expect(page.locator('#grid a')).toHaveCount(20);
  for(const [lang,folder,ext,glass,original] of [
    ['R','inst/starters','R','shinyglass::glass_app(ui, server)','shinyApp(ui, server)'],
    ['Python','python/src/shinyglass/starters','py','from shinyglass import glass_app as App','from shiny import App']
  ]){
    const code=fs.readFileSync(path.join(__dirname,'../../..',folder,'maps.'+ext),'utf8');
    await page.getByRole('radio',{name:lang,exact:true}).check();
    await page.getByRole('radio',{name:'Dark'}).check();
    await expect(page.locator('#plus')).toHaveText(glass);
    await expect(page.locator('#minus')).toHaveText(original);
    await expect(page.locator('#shot')).toHaveAttribute('src',lang.toLowerCase()+'/maps-1280-dark.webp');
    expect(await download(page,'#download','app.'+ext)).toBe(code);
    await page.getByRole('radio',{name:'Original'}).check();
    expect(await download(page,'#download','app.'+ext)).toBe(code.replace(glass,original));
    await page.locator('#source').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#code')).toHaveText(code.replace(glass,original));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.getByRole('radio',{name:'Phone'}).check();
  await page.reload();
  await expect(page.locator('#shot')).toHaveAttribute('src','python/maps-390-plain.webp');
  await page.locator('#zoom').click();
  await expect.poll(()=>page.locator('#large').evaluate(img=>img.naturalWidth)).toBe(390);
  await page.getByRole('button',{name:'Done'}).click();
  const filter=page.getByRole('searchbox');
  await filter.fill('field');
  await expect(page.locator('#grid a:visible')).toHaveCount(1);
  await filter.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveText('Field log');
  await expect(page.locator('#title')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#title')).toHaveText('Trail guide');
  await filter.fill('unavailable');
  await page.locator('#clear').click();
  await expect(page.locator('#grid a:visible')).toHaveCount(20);
  expect(errors).toEqual([]);
});

test('copying a line and a permalink works with or without clipboard access',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.blocked) throw new Error('Blocked');
      window.clip=text;
    }}});
  });
  await page.goto(gallery+'?app=field&device=phone&lang=r');
  await expect(page.locator('#title')).toHaveText('Field log');
  await page.locator('#copy').click();
  expect(await page.evaluate(()=>window.clip)).toBe('shinyglass::glass_app(ui, server)');
  await page.locator('#share').click();
  const link=new URL(await page.evaluate(()=>window.clip));
  expect(link.searchParams.get('app')).toBe('field');
  expect(link.searchParams.get('device')).toBe('phone');
  await page.evaluate(()=>window.blocked=true);
  await page.locator('#copy').click();
  const manual=page.getByRole('textbox',{name:'Copy the selected text'});
  await expect(manual).toBeFocused();
  await expect(manual).toHaveValue('shinyglass::glass_app(ui, server)');
  await page.keyboard.press('Escape');
  await expect(manual).toHaveCount(0);
});

for(const scheme of ['light','dark']){
  test('gallery reflows and passes axe in '+scheme,async({page},info)=>{
    await page.emulateMedia({colorScheme:scheme});
    await page.setViewportSize({width:390,height:844});
    await page.goto(gallery+'?app=enterprise');
    await expect(page.locator('#shot')).toHaveAttribute('src','r/enterprise-390-'+scheme+'.webp');
    await page.locator('#shot').evaluate(img=>img.decode());
    for(const width of [320,375,768,960,1280]){
      await fit(page,width);
      await page.screenshot({path:info.outputPath('gallery-'+width+'.png')});
    }
    await page.getByRole('radio',{name:'Phone'}).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('radio',{name:'Desktop'})).toBeChecked();
    await audit(page,info,'gallery-'+scheme);
    await fit(page,320);
    await page.locator('#source').click();
    await audit(page,info,'source-'+scheme);
  });
}
