const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const {PNG}=require('pngjs');
const path=require('node:path');
const web=path.resolve(__dirname,'../../../web');
const bg={light:'rgb(242, 242, 247)',dark:'rgb(9, 9, 11)'};

test('the HTML package needs no script, inline CSS or external resource',async({page},info)=>{
  const requests=[];
  await page.emulateMedia({colorScheme:'dark'});
  await page.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    requests.push(file);
    if (!['example.html','glass.css','favicon.ico'].includes(file)) return route.abort();
    if (file==='favicon.ico') return route.fulfill({status:204});
    return route.fulfill({path:path.join(web,file)});
  });
  await page.goto('https://example.test/example.html');
  await expect(page.locator('body')).toHaveCSS('background-color',bg.dark);
  expect(await page.locator('script,style,[style]').count()).toBe(0);
  expect(requests.filter(x=>x!=='favicon.ico')).toEqual(['example.html','glass.css']);
  const nav=page.getByRole('navigation');
  expect(await nav.evaluate(e=>getComputedStyle(e).getPropertyValue('--sg-lens-filter'))).toContain('blur');
  await page.keyboard.press('Tab');
  const first=nav.getByRole('link').first();
  // WebKit can be configured to skip links with Tab.
  if (info.project.name==='webkit') await first.focus();
  await expect(first).toBeFocused();
  await expect(first).toHaveCSS('outline-style','solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#weather$/);
  await page.locator('summary').click();
  await expect(page.locator('details p')).toBeVisible();
  await page.emulateMedia({colorScheme:'light'});
  await expect(page.locator('body')).toHaveCSS('background-color',bg.light);
  await page.setViewportSize({width:320,height:650});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.screenshot({path:info.outputPath('html.png')});
  await page.emulateMedia({media:'print',colorScheme:'dark'});
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.locator('nav')).toBeHidden();
  expect((await page.locator('nav').evaluate(e=>getComputedStyle(e).getPropertyValue('--sg-lens-filter'))).trim()).toBe('none');
});

for (const preset of ['light','dark']) {
  test('portable '+preset+' override without backdrop support',async({page})=>{
    await page.emulateMedia({colorScheme:preset==='dark'?'light':'dark'});
    await page.route('**/*',route=>{
      const name=new URL(route.request().url()).pathname.slice(1);
      if (!['glass.css',preset+'.css','example.html'].includes(name)) return route.fulfill({status:204});
      const css=name.endsWith('.css');
      const source=fs.readFileSync(path.join(web,name),'utf8');
      return route.fulfill({contentType:css?'text/css':'text/html',
        body:css?source.replaceAll('backdrop-filter:', 'unsupported-filter:'):
          source.replace('</head>', '<link rel="stylesheet" href="'+preset+'.css"></head>')});
    });
    await page.goto('https://example.test/example.html');
    await expect(page.locator('body')).toHaveCSS('background-color',bg[preset]);
    const surface=await page.getByRole('navigation').evaluate(el=>getComputedStyle(el).backgroundColor);
    expect(surface).toBe(preset==='dark'?'rgb(28, 28, 30)':'rgb(255, 255, 255)');
  });
}

for(const [host,enabled,port] of [['R',process.env.RUN_STATIC_R,3971],['Python',process.env.RUN_PYTHON,3972]]) {
  test('external stylesheet and live host bindings in '+host,async({page},info)=>{
    test.skip(!enabled);
    const assets=[];
    page.on('response',r=>{if(r.url().includes('shinyglass')) assets.push([r.status(),r.url()]);});
    await page.emulateMedia({colorScheme:'light'});
    await page.goto('http://127.0.0.1:'+port);
    const status=page.locator('#status');
    await expect(status).toHaveText('Elm 0',{timeout:20000});
    await expect(page.locator('body')).toHaveCSS('background-color',bg.light);
    await page.locator('#tree').fill('Oak');
    await expect(status).toHaveText('Oak 0');
    await page.locator('#save').click();
    await expect(status).toHaveText('Oak 1');
    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('body')).toHaveCSS('background-color',bg.dark);
    await expect(status).toHaveCSS('color','rgb(247, 247, 250)');
    expect(assets).toEqual([[200,expect.stringMatching(/shinyglass-static.*glass\.css/)]]);
    expect(await page.evaluate(()=>Boolean(window.shinyglass))).toBe(false);
    await page.screenshot({path:info.outputPath(host+'.png')});
  });
}

for(const name of ['dashboard','report']) {
  test('Quarto '+name+' uses the extension stylesheet',async({page},info)=>{
    test.skip(!process.env.RUN_PORTABLE_SITES);
    await page.goto('http://127.0.0.1:3973/'+name+'.html');
    await expect(page.locator('link[href*="shinyglass/glass.css"]')).toHaveCount(1);
    await expect(page.locator('table').first()).toBeVisible();
    for(const colorScheme of ['light','dark']) {
      await page.emulateMedia({colorScheme});
      await expect(page.locator('body')).toHaveCSS('background-color',bg[colorScheme]);
      await page.screenshot({path:info.outputPath(name+'-'+colorScheme+'.png')});
    }
  });
}

test('Shinylive renders in WebAssembly and changes trees',async({page},info)=>{
  test.skip(!process.env.RUN_PORTABLE_SITES);
  test.setTimeout(150000);
  if (info.project.name==='firefox') {
    // With Playwright's connection active the Shinylive service worker can
    // reload indefinitely. Drive the identical Firefox binary over Marionette.
    const run=require('node:util').promisify(require('node:child_process').execFile);
    const {firefox}=require('@playwright/test');
    await run('python',['../../../tools/firefox_webr.py',firefox.executablePath(),
      info.outputPath('shinylive.png')], {timeout:140000});
    return;
  }
  await page.goto('http://127.0.0.1:3988/');
  const app=page.frameLocator('iframe').first();
  await expect(app.locator('#heading')).toHaveText('Tree 1 growth',{timeout:100000});
  await app.locator('#next_tree').click();
  await expect(app.locator('#heading')).toHaveText('Tree 2 growth');
  await expect(app.locator('#readings tbody tr')).toHaveCount(7);
  // The worker can replace the iframe before WebKit paints it. Wait for
  // actual pixels in the empty top-left margin, then check the CSS too.
  const screenshot = info.outputPath('shinylive.png');
  await expect.poll(async()=>{
    const image=PNG.sync.read(await page.screenshot({path:screenshot}));
    const start=(image.width*4+4)*4;
    return Array.from(image.data.subarray(start,start+4));
  }, {timeout:10000}).toEqual([242,242,247,255]);
  await expect(app.locator('body')).toHaveCSS('background-color',bg.light);
});

test('the editor link opens both source files and a live R app', async({page,browserName}, info)=>{
  test.skip(!process.env.RUN_PORTABLE_SITES || browserName!=='chromium');
  test.setTimeout(150000);
  const examples=path.resolve(__dirname,'../../examples');
  const launch=fs.readFileSync(path.join(__dirname,'../../../pkgdown/assets/playground/index.html'),'utf8');
  const url=new URL(launch.match(/<a href="([^"]+)"/)[1]);
  expect(launch).toContain('content="0; url='+url.href+'"');
  expect(url.origin+url.pathname).toBe('https://shinylive.io/r/editor/');
  const code=new URLSearchParams(url.hash.slice(1)).get('code');
  const files=JSON.parse(require('lz-string').decompressFromEncodedURIComponent(code));
  expect(files).toEqual(['app.R','www/glass.css'].map(name=>({
    name,content:fs.readFileSync(path.join(examples,'shinylive-glass',name),'utf8')
  })));

  // Use the official editor locally. Pass the same hash used by the
  // public link, with no app.json fallback and no call to a remote host.
  await page.route('**/editor-test.html', async route=>{
    const response=await route.fetch({url:'http://127.0.0.1:3988/'});
    const html=(await response.text())
      .replace('import { runExportedApp }','import { runApp }')
      .replace(/runExportedApp\(\{[^}]+\}\);/,
        'runApp(document.getElementById("root"), "editor-viewer", { allowCodeUrl: true }, "r");');
    await route.fulfill({response,body:html});
  });
  // Follow the local equivalent of the published entry point.
  const localEditor='http://127.0.0.1:3988/editor-test.html'+url.hash;
  await page.route('**/playground/index.html', route=>route.fulfill({
    contentType:'text/html',body:launch.replaceAll(url.href,()=>localEditor)
  }));
  await page.goto('http://127.0.0.1:3988/playground/index.html');
  await page.waitForURL(localEditor);
  const app=page.frameLocator('iframe[src*="app_"]').first();
  await expect(app.locator('#heading')).toHaveText('Tree 1 growth',{timeout:100000});
  await expect(app.locator('body')).toHaveCSS('background-color',bg.light);
  await expect(page.locator('.cm-editor').first()).toBeVisible();
  await app.locator('#next_tree').click();
  await expect(app.locator('#heading')).toHaveText('Tree 2 growth');
  await page.screenshot({path:info.outputPath('editor.png')});
});
