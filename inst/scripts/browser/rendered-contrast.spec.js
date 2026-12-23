const {adoptionUrl} = require('./adoption-hosts');
// Compare actual painted pixels, including backgrounds composed by the
// browser, with the computed ink. A background declaration alone misses
// translucency, gradients, compositing and inherited Bootstrap styles.
const { test, expect } = require('@playwright/test');
const { PNG } = require('pngjs');
const fs = require('node:fs');
test.skip(!process.env.RUN_ADOPTION, 'Set RUN_ADOPTION=1 with the native Shiny fixture');

const {contrast}=require('./pixel-contrast');

const colors=['#007aff','#ffcc00','#aa22dd','#005e43','#9b0012','#ffffff','#000000','#797979','#00ffff'];
for (const hostName of ['bslib','bs3','bs4']) for (const scheme of ['light','dark']) {
  test('rendered accent contrast over live '+scheme+' controls in '+hostName,async({page},info)=>{
    test.setTimeout(90000);
    await page.setViewportSize({width:1180,height:830});
    await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
    await page.goto(adoptionUrl(hostName));
    await expect(page.locator('#heading')).toContainText('1973',{timeout:20000});
    await page.evaluate(()=>{
      const host=document.createElement('section');
      host.id='accent-samples';
      host.innerHTML=`
        <button class="btn btn-primary" data-kind="action">Update</button>
        <button class="btn btn-default action-button btn-outline-primary" data-kind="outline">Rename</button>
        <div class="nav nav-pills"><a class="nav-link active" data-kind="pill">Explore</a></div>
        <div class="pagination"><span class="page-item active"><a class="page-link" data-kind="page">2</a></span></div>
        <div class="sg-surface" data-sg-material="prominent" data-kind="surface">Invite</div>
        <div class="bg-primary" data-kind="solid">Order</div>
        <div class="dropdown-menu show"><a class="dropdown-item active" data-kind="menu">Selected</a></div>
        <a href="#heading" data-kind="link">Details</a>
        <button class="glass-button glass-button-primary" data-kind="react">Export</button>
        <a href="#" class="btn btn-default shiny-download-link" data-kind="download"><i class="fa fa-download"></i>Save PNG</a>
        <a href="#" class="shiny-download-link" data-kind="download-link">CSV</a>
        <a href="#" class="btn btn-primary shiny-download-link" data-kind="download-primary">Save</a>
        ${['success','danger','warning','info'].map(type=>`
          <button class="btn btn-default action-button btn-${type}" data-kind="${type}">Confirm</button>
          <button class="btn btn-default action-button btn-outline-${type}" data-kind="outline-${type}">Preview</button>
          <a href="#" class="btn btn-default shiny-download-link btn-${type}" data-kind="download-${type}">Save</a>
        `).join('')}
        <div class="radio-group-buttons"><input class="btn-check" type="radio" hidden checked id="pick"><label class="btn btn-outline-primary" data-kind="checked" for="pick">Today</label></div>
        <div class="btn-group"><button class="btn btn-default btn-outline-danger active" data-kind="active">Remove</button></div>
        <button class="btn btn-default btn-outline-warning" aria-pressed="true" data-kind="pressed">Review</button>
      `;
      document.body.append(host);
    });
    await page.addStyleTag({content:`
      #accent-samples {display:grid;grid-template-columns:repeat(3,1fr);gap:20px;position:fixed;
        z-index:10000;top:85px;left:100px;width:855px;padding:28px;background:var(--sg-paper);}
      #accent-samples > *, #accent-samples .page-item {position:static;display:grid;align-items:center;
        width:100%;margin:0;}
      #accent-samples [data-kind]{box-sizing:border-box;display:block;width:100%;margin:0;
        text-align:center;min-height:48px;padding:12px;}
    `});
    for (const kind of ['pressed','active','checked']) {
      await expect(page.locator('[data-kind="'+kind+'"]')).toHaveCSS('text-decoration-line','underline');
    }
    const results=[];
    for (const color of colors) {
      const layout=await page.evaluate(async color=>{
        window.shinyglass.setPrimary(color);
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const c=document.createElement('canvas').getContext('2d');
        const root=document.querySelector('#accent-samples').getBoundingClientRect();
        return [...document.querySelectorAll('#accent-samples [data-kind]')].map(el=>{
          const rect=el.getBoundingClientRect();
          c.clearRect(0,0,1,1);
          c.fillStyle=getComputedStyle(el).color;
          c.fillRect(0,0,1,1);
          const ink=[...c.getImageData(0,0,1,1).data];
          const icon=el.querySelector('i');
          if(icon) {
            c.clearRect(0,0,1,1);
            c.fillStyle=getComputedStyle(icon).color;
            c.fillRect(0,0,1,1);
          }
          return {kind:el.dataset.kind,ink,icon:icon?[...c.getImageData(0,0,1,1).data]:null,
            y:Math.round(rect.y-root.y+rect.height/2),
            left:Math.round(rect.left-root.left+rect.width*.17),
            right:Math.round(rect.right-root.left-rect.width*.17)};
        });
      },color);
      const screenshot=await page.locator('#accent-samples').screenshot({animations:'disabled',scale:'css',
        path:info.outputPath(scheme+'-'+color.slice(1)+'.png')});
      const image=PNG.sync.read(screenshot);
      for(const {ink,icon,kind,y,left,right} of layout) {
        const sides=[left,right].map(x=>{
          const i=4*(image.width*y+x);
          return Array.from(image.data.subarray(i,i+3));
        });
        results.push({scheme,color,kind,ink,sides,ratio:Math.min(...sides.map(side=>contrast(ink,side)))});
        if(icon) results.push({scheme,color,kind:kind+'-icon',ink:icon,sides,ratio:Math.min(...sides.map(side=>contrast(icon,side)))});
      }
    }
    const path=info.outputPath('contrast-'+scheme+'.json');
    fs.writeFileSync(path,JSON.stringify(results,null,2));
    await info.attach('rendered-'+scheme,{path,contentType:'application/json'});
    expect(results.filter(x=>x.ratio<4.5).map(({color,kind,ratio})=>[color,kind,ratio])).toEqual([]);
  });
}

test('opaque paper follows the appearance and hides the backdrop behind Shiny plots',async({page})=>{
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await page.goto(adoptionUrl('bslib'));
  const chart=page.locator('#trend');
  await expect(chart.locator('img')).toBeVisible({timeout:20000});
  // Isolate the host from the pixels generated by the R graphics device.
  await page.addStyleTag({content:'#trend img{visibility:hidden} *:has(> #trend){background:#ff00ff!important}'});
  for(const [mode,color] of [['light',[255,255,255]],['dark',[28,28,30]]]){
    await page.emulateMedia({colorScheme:mode,reducedMotion:'reduce'});
    await expect(page.locator('html')).toHaveAttribute('data-glass-preset',mode);
    await expect(chart).toHaveCSS('background-color','rgb('+color.join(', ')+')');
    const screenshot=PNG.sync.read(await chart.screenshot({animations:'disabled'}));
    const index=4*(Math.floor(screenshot.height/2)*screenshot.width+Math.floor(screenshot.width/2));
    expect(Array.from(screenshot.data.subarray(index,index+4))).toEqual([...color,255]);
  }
  await page.evaluate(()=>window.shinyglass.update({plot_surface:'clear'}));
  await expect(page.locator('html')).toHaveAttribute('data-glass-plot-surface','clear');
  await expect(chart).not.toHaveCSS('background-color','rgb(28, 28, 30)');
});
