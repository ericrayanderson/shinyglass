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
  const [file]=await Promise.all([
    page.waitForEvent('download'),
    page.locator(link).click()
  ]);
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


const studio=base+'designer/';
async function designer(page,params=''){
  page.setDefaultTimeout(12000);
  await page.goto(studio+params);
  const preview=page.frameLocator('#app');
  await expect(preview.locator('#name')).toHaveText('Mirror marsh');
  await expect.poll(()=>page.locator('#app').evaluate(f=>!!f.contentWindow.shinyglass?.getState)).toBe(true);
  return preview;
}

test('designer changes the running app and generates both launchers',async({page},info)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const preview=await designer(page);
  const html=preview.locator('html');
  await expect(html).toHaveAttribute('data-glass-design','adaptive');
  await page.locator('#get-code').click();
  await expect(page.locator('#code')).toHaveText('shinyglass::glass_app(ui, server)');
  await page.keyboard.press('Escape');
  await preview.getByRole('button',{name:'Next place',exact:true}).last().click();
  await expect(preview.locator('#name')).toHaveText('Red canyon');
  await page.locator('#profile').selectOption('ocean');
  await expect(html).toHaveAttribute('data-glass-scene','harbor');
  await expect(html).toHaveAttribute('data-glass-intensity','0.58');
  await page.getByRole('radio',{name:'Dark'}).check();
  await expect(html).toHaveAttribute('data-glass-preset','dark');
  await page.locator('#intensity').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#percent')).toHaveText('59%');
  await expect(html).toHaveAttribute('data-glass-intensity','0.59');
  await page.getByRole('radio',{name:'Phone'}).check();
  await expect(preview.locator('#name')).toHaveText('Red canyon');
  const tabs=preview.locator('.sg-phone-nav button');
  await tabs.nth(1).click();
  await preview.locator('#material').selectOption('elevated');
  await expect(preview.locator('#material-code')).toContainText('"elevated"');
  await page.screenshot({path:info.outputPath('studio-materials.png')});
  await tabs.nth(2).click();
  await expect(preview.locator('#metrics')).toContainText('weight');
  await page.locator('#expand').click();
  await expect(page.locator('#preview')).toHaveClass(/wide/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#preview')).not.toHaveClass(/wide/);
  await page.getByText('Layout and motion',{exact:true}).click();
  await page.locator('#motion').uncheck();
  await expect(html).toHaveAttribute('data-glass-motion','false');
  await expect(page.locator('#press')).toBeDisabled();
  await page.locator('#code-bottom').click();
  await expect(page.locator('#code')).toContainText('motion = FALSE');
  await page.getByRole('radio',{name:'Python'}).check();
  await expect(page.locator('#code')).toContainText('motion=False');
  await expect(page.locator('#code')).toContainText('intensity=0.59');
  await page.keyboard.press('Escape');
  // Switching the mobile runtime reloads the frame. An empty document also
  // has zero tabs, so wait for the new preview before checking its controls.
  const readyWithMobile=enabled=>expect.poll(()=>page.locator('#app').evaluate(frame=>{
    const doc=frame.contentDocument;
    if(doc?.readyState==='complete' && frame.contentWindow.shinyglass?.getState) {
      return doc.documentElement.dataset.glassMobile;
    }
  })).toBe(String(enabled));
  await page.locator('#mobile').uncheck();
  await readyWithMobile(false);
  await expect(tabs).toHaveCount(0);
  await page.locator('#reset').click();
  await readyWithMobile(true);
  await expect(tabs).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('designer respects portable profile boundaries and local logo colors',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.clip=text}}}));
  await designer(page,'?profile=orchid');
  await expect(page.locator('#profile')).toHaveValue('orchid');
  const PNG=require('pngjs').PNG;
  const png=new PNG({width:4,height:4});
  png.data.fill(255);
  for (let i=0; i<12;i+=4) png.data.set([142,69,15,255],i);
  const external=[];
  page.on('request',request=>{if (!request.url().startsWith(base)&&!request.url().startsWith('blob:')) external.push(request.url());});
  await page.locator('#logo').setInputFiles({name:'private.png',mimeType:'image/png',buffer:PNG.sync.write(png)});
  await expect(page.locator('#hex')).toHaveValue('#8E450F');
  await expect(page.locator('#profile')).toHaveValue('custom');
  await page.locator('#share').click();
  const link=await page.evaluate(()=>window.clip);
  expect(link).not.toContain('private.png');
  expect(link).not.toContain('data:');
  expect(link).toContain('#theme=');
  await page.locator('#reset').click();
  await page.goto(link);
  await expect(page.locator('#hex')).toHaveValue('#8E450F');
  await page.locator('#exchange summary').click();
  const saved=JSON.parse(await download(page,'#download','shinyglass.json'));
  expect(saved).toEqual({version:1,settings:{primary:'#8E450F',scene:'dusk',intensity:.44}});
  const upload=text=>page.locator('#import').setInputFiles({name:'profile.json',mimeType:'application/json',buffer:Buffer.from(text)});
  await page.locator('#reset').click();
  await upload(JSON.stringify(saved));
  await expect(page.locator('#hex')).toHaveValue('#8E450F');
  const profileLink=page.locator('#download');
  const validURL=await profileLink.getAttribute('href');
  for (const bad of [
    '{"version":1,"settings":{"density":"compact","density":"auto"}}',
    '{"version":1,"settings":{"scene":"dusk","__proto__":{"motion":true}}}',
    '{"version":1,"settings":{"intensity":"1"}}',
    '{"version":1,"settings":{"primary":"url(https://example.com/"}}',
    '{"version":1,"settings":{"wallpaper":"https://example.com/"}}',
    '{"version":1,"settings":{"motion":true}}'+' '.repeat(16384)
  ]){
    await upload(bad);
    await expect(page.locator('#error')).toBeVisible();
    await expect(profileLink).toHaveAttribute('href',validURL);
    expect(await profileLink.evaluate(async a=>(await fetch(a.href)).json())).toEqual(saved);
    await upload(JSON.stringify(saved));
    await expect(page.locator('#error')).toBeHidden();
    await expect(profileLink).toHaveAttribute('href',validURL);
  }
  expect(JSON.parse(await download(page,'#download','shinyglass.json'))).toEqual(saved);
  expect(external).toEqual([]);
});

for(const scheme of ['light','dark']){
  test('theme designer remains accessible in '+scheme,async({page},info)=>{
    await page.emulateMedia({colorScheme:scheme});
    const preview=await designer(page);
    await expect(preview.locator('html')).toHaveAttribute('data-glass-preset',scheme);
    for(const width of [320,390,768,991,1366]){
      await fit(page,width);
      await expect.poll(()=>preview.locator('html').evaluate(node=>node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({path:info.outputPath('designer-'+width+'.png')});
    }
    await audit(page,info,'designer-'+scheme);
    await fit(page,390);
    await page.getByText('Layout and motion',{exact:true}).click();
    await page.locator('#exchange summary').click();
    await audit(page,info,'controls-'+scheme);
  });
}

test('designer inspector shows effective values and restores focus across the frame',async({page})=>{
  const preview=await designer(page,'?profile=forest');
  const inspect=page.locator('#inspect');
  await inspect.click();
  const dialog=preview.getByRole('dialog',{name:'App diagnostics'});
  await expect(dialog).toContainText('60%');
  await dialog.getByRole('tab',{name:'Tokens'}).click();
  await dialog.getByRole('searchbox').fill('radius');
  await expect(dialog.getByText('--glass-radius',{exact:true})).toBeVisible();
  // Chromium and Firefox reserve the first Escape in a nonempty search field.
  await dialog.getByRole('searchbox').fill('');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(inspect).toBeFocused();
});

test('design downloads reflect the preview and include the local component kit',async({page},info)=>{
  const preview=await designer(page,'?profile=ocean');
  await page.locator('#exchange summary').click();
  for (const mode of ['light','dark']) {
    await page.locator('[name="preset"][value="'+mode+'"]').check({force:true});
    const root=preview.locator('html');
    await expect(root).toHaveAttribute('data-glass-preset',mode);
    const samples=await root.evaluate(n=>{
      const css=n.ownerDocument.defaultView.getComputedStyle(n);
      return ['--glass-bg','--glass-blur','--glass-intensity','--glass-accent'].map(k=>[k,css.getPropertyValue(k).trim()]);
    });
    for (const type of ['css','figma']) {
      const name='shinyglass-'+mode+'-'+type+'.json';
      const raw=await download(page,'#tokens-'+type,name);
      fs.writeFileSync(info.outputPath(name),raw);
      const tokens=JSON.parse(raw);
      expect(Object.keys(tokens).length).toBeGreaterThan(50);
      for (const [key,value] of samples) {
        expect(type==='css'?tokens[key]:tokens[key].value).toEqual(value);
      }
      if (type==='figma') {
        expect(tokens['--glass-bg'].type).toBe('color');
        expect(tokens['--glass-accent'].value.toLowerCase()).toBe('#0063b2');
        expect(tokens['--glass-radius'].type).toBe('dimension');
      }
    }
  }
  await page.locator('#kit').scrollIntoViewIfNeeded();
  for (const img of await page.locator('.design-pair img').all()) await img.evaluate(el=>el.decode());
  await page.locator('#exchange').screenshot({path:info.outputPath('downloads.png')});
  const kit=await download(page,'#kit','shinyglass-figma.zip');
  expect(kit.slice(0,2)).toBe('PK');
  for (const file of ['code.js','README.md','LICENSE','field-guide-light.svg','tokens-dark.json']) {
    expect(kit).toContain(file);
  }
});

for (const scheme of ['light','dark']) {
  test('community examples use the published profiles in '+scheme,async({page},info)=>{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.clip=text;}}});
    });
    await page.emulateMedia({colorScheme:scheme});
    await page.goto(base+'community/#ratp-traffic');
    await expect(page.locator('#ratp-traffic')).toBeInViewport();
    await expect(page.getByRole('radio',{name:scheme})).toBeChecked();
    const folder=path.join(__dirname,'../../../pkgdown/assets/community');
    const cases=require(path.join(folder,'examples.json'));
    await expect(page.getByRole('article')).toHaveCount(cases.length);
    for(const item of cases) {
      const name=item.profile+'.json';
      const original=fs.readFileSync(path.join(folder,'presets',name),'utf8');
      const hash=await page.locator('#'+item.app+' .customize').evaluate(n=>n.hash);
      expect(JSON.parse(decodeURIComponent(hash.split('=')[1]))).toEqual(JSON.parse(original));
      expect(await download(page,'#'+item.app+' .save',name)).toBe(original);
      await expect(page.locator('#profile')).toHaveValue(name);
      await expect(page.locator('#example')).toContainText('file = "'+name+'"');
      for (const [device,size] of [['desktop',1280],['phone',390]]) {
        const picture=page.locator('#'+item.app+' .'+device+' img');
        await expect(picture).toHaveAttribute('src',base+'community/images/'+item.app+'-'+size+'-'+scheme+'.png');
        await expect.poll(()=>picture.evaluate(n=>n.naturalWidth)).toBe(size);
      }
    }
    await page.locator('#profile').selectOption('ink.json');
    await page.getByRole('radio',{name:'Python'}).check();
    await expect(page.locator('#example')).toContainText('glass_import_profile(file="ink.json")');
    await page.locator('#copy').click();
    await expect.poll(()=>page.evaluate(()=>window.clip)).toBe(await page.locator('#example').textContent());
    for (const width of [1280,960,390,320]) {
      await fit(page,width);
      await page.evaluate(()=>window.scrollTo(0,0));
      if (width===1280 || width===390) {
        await page.screenshot({path:info.outputPath('community-'+width+'.png'),animations:'disabled'});
        await audit(page,info,'community-'+scheme+'-'+width);
      }
    }
    const appearance=scheme==='light'?'dark':'light';
    await page.getByRole('radio',{name:appearance}).check();
    await expect(page.locator('#ratp-traffic .phone img')).toHaveAttribute('src',new RegExp(appearance+'[.]png$'));
    await page.locator('#ratp-traffic .customize').click();
    const preview=page.frameLocator('#app');
    await expect(preview.locator('html')).toHaveAttribute('data-glass-primary',/#007763/i);
    expect(errors).toEqual([]);
  });
}

for(const scheme of ['light','dark']){
  test('walkthrough works before playback in '+scheme,async({page},info)=>{
    const videoRequests=[];
    page.on('request',req=>{
      if(/\.(mp4|webm)$/.test(req.url()))videoRequests.push(req.url());
    });
    if(scheme==='light') {
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.clip=text}}}));
    } else {
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:null}));
    }
    await page.emulateMedia({colorScheme:scheme});
    await page.goto(base+'walkthrough/');
    const play=page.getByRole('button',{name:'Play · 0:45 — Trail guide walkthrough'});
    await expect(play).toBeVisible();
    await expect(page.locator('video')).toHaveCount(0);
    await expect.poll(()=>play.locator('img').evaluate(img=>img.naturalWidth)).toBe(1536);
    for(const width of [1366,815,390,320]){
      await fit(page,width);
      await page.screenshot({path:info.outputPath('watch-'+width+'.png')});
    }
    await audit(page,info,'walkthrough-'+scheme);
    expect(videoRequests).toEqual([]);
    const copy=page.getByRole('button',{name:'Copy R code'});
    await copy.focus();
    await page.keyboard.press('Enter');
    const launcher='shinyglass::glass_app(ui, server)';
    if(scheme==='light'){
      await expect.poll(()=>page.evaluate(()=>window.clip)).toBe(launcher);
    } else {
      await expect(page.getByRole('dialog').locator('textarea')).toHaveValue(launcher);
      await page.keyboard.press('Escape');
      await expect(copy).toBeFocused();
    }
    await page.getByText('Read transcript').click();
    await expect(page.locator('#transcript')).toBeInViewport();
    await expect(page.locator('#transcript')).toContainText(launcher);
    const cc=await page.request.get(base+'walkthrough/trail-guide.vtt');
    expect(await cc.text()).toContain('00:00:41.800 --> 00:00:44.600');
  });
}

test('play the captioned walkthrough from the keyboard',async({page},info)=>{
  // The simple Python test server lacks byte ranges. Match GitHub Pages
  // for media requests so browsers can buffer, seek and update captions.
  await page.route(/\/walkthrough\/trail-guide\.(mp4|webm)$/,async route=>{
    const request=route.request();
    const file=path.basename(new URL(request.url()).pathname);
    const contentType=file.endsWith('.mp4')?'video/mp4':'video/webm';
    const data=fs.readFileSync(path.join(__dirname,'../../../pkgdown/assets/walkthrough',file));
    const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers().range||'');
    const headers={'Accept-Ranges':'bytes'};
    if(!range)return route.fulfill({contentType,headers,body:data});
    const start=Number(range[1]);
    const end=Math.min(data.length-1,Number(range[2]||data.length-1));
    headers['Content-Range']='bytes '+start+'-'+end+'/'+data.length;
    await route.fulfill({status:206,contentType,headers,body:data.subarray(start,end+1)});
  });
  await page.goto(base+'walkthrough/');
  const play=page.getByRole('button',{name:'Play · 0:45 — Trail guide walkthrough'});
  await play.focus();
  await page.keyboard.press('Enter');
  const film=page.locator('video[controls][playsinline]');
  await expect(film).toBeFocused();
  await expect(film.locator('track[default][kind="captions"][srclang="en"]')).toHaveCount(1);
  await expect.poll(()=>film.evaluate(v=>v.error?.message||v.currentTime),{timeout:15000}).toBeGreaterThan(.4);
  // WebKit follows the system subtitle setting even for a default track.
  await film.evaluate(v=>{v.textTracks[0].mode="showing";});
  await expect.poll(()=>film.evaluate(v=>v.textTracks[0].cues?.length)).toBe(12);
  expect(await film.evaluate(v=>v.duration)).toBeCloseTo(45,1);
  await film.evaluate(v=>{v.currentTime=29.6;});
  await expect.poll(()=>film.evaluate(v=>!v.seeking && v.readyState>=2 && v.currentTime>=29.85),
    {timeout:15000,intervals:[50,100]}).toBe(true);
  await film.evaluate(v=>v.pause());
  await expect.poll(()=>film.evaluate(v=>v.textTracks[0].activeCues[0]?.text)).toContain('45 minutes to 36.');
  await page.screenshot({path:info.outputPath('watch-captions.png')});
});

for(const mode of ['light','dark']) {
  test('icon library copies accessible code and SVG in '+mode,async({page},info)=>{
    await page.emulateMedia({colorScheme:mode});
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.clip=value;}}}));
    await page.goto(base+'icons/');
    const icons=JSON.parse(fs.readFileSync(path.join(__dirname,'../../icons/outline.json'),'utf8'));
    const buttons=page.locator('#library button');
    await expect(buttons).toHaveCount(Object.keys(icons).length);
    expect(await buttons.evaluateAll(nodes=>Object.fromEntries(nodes.map(b=>[
      b.innerText,b.querySelector('path').getAttribute('d')
    ])))).toEqual(icons);
    for(const width of [1340,780,390,320]) {
      await fit(page,width);
      await page.screenshot({path:info.outputPath('symbols-'+width+'.png')});
    }
    await audit(page,info,'icons-'+mode);
    const field=page.getByRole('searchbox',{name:'Find an icon'});
    await field.fill('does-not-exist');
    await expect(page.getByText('No matches')).toBeVisible();
    await page.getByRole('button',{name:'Show all icons'}).click();
    await expect(field).toBeFocused();
    await field.fill('cloud sun');
    await expect(page.getByText('1 icon',{exact:true})).toBeVisible();
    await field.press('Enter');
    const dialog=page.getByRole('dialog',{name:'cloud-sun'});
    const close=dialog.getByRole('button',{name:'Close icon'});
    await expect(close).toBeFocused();
    await audit(page,info,'icon-detail-'+mode);
    const copyR=dialog.getByRole('button',{name:'Copy R code'});
    await copyR.click();
    await expect.poll(()=>page.evaluate(()=>window.clip)).toBe('shinyglass::glass_icon("cloud-sun")');
    const title='Wind "NW" & <rain> 🌱';
    await dialog.getByRole('textbox',{name:/Accessible label/}).fill(title);
    await dialog.getByRole('radio',{name:'Python'}).check();
    await dialog.getByRole('button',{name:'Copy Python code'}).click();
    await expect.poll(()=>page.evaluate(()=>window.clip)).toBe(
      'from shinyglass import glass_icon\n\nglass_icon("cloud-sun", label='+JSON.stringify(title)+')');
    const xml=await download(page,'#save','shinyglass-cloud-sun.svg');
    const data=await page.evaluate(xml=>{
      const doc=new DOMParser().parseFromString(xml,'image/svg+xml');
      const svg=doc.documentElement;
      return [svg.localName,svg.getAttribute('aria-label'),svg.getAttribute('role'),
        svg.querySelector('path').getAttribute('d'),svg.children.length];
    },xml);
    expect(data).toEqual(['svg',title,'img',icons['cloud-sun'],1]);
    for(const width of [320,390,1280]){
      await fit(page,width);
      expect(await dialog.evaluate(d=>d.scrollWidth-d.clientWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({path:info.outputPath('symbol-detail-'+width+'.png')});
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'cloud-sun'})).toBeFocused();
  });
}
