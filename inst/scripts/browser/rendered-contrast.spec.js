const {adoptionUrl} = require('./adoption-hosts');
// Compare actual painted pixels, including backgrounds composed by the
// browser, with the computed ink. A background declaration alone misses
// translucency, gradients, compositing and inherited Bootstrap styles.
const { test, expect } = require('@playwright/test');
const { PNG } = require('pngjs');
const fs = require('node:fs');
test.skip(!process.env.RUN_ADOPTION, 'Set RUN_ADOPTION=1 with the native Shiny fixture');

function luminance(rgb) {
  const [r,g,b]=rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return r*.2126+g*.7152+b*.0722;
}
function contrast(ink,paper) {
  const a=luminance(paper);
  const b=luminance(paper.map((c,i)=>c+(ink[i]-c)*ink[3]/255));
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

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
        <button class="btn btn-outline-primary" data-kind="outline">Rename</button>
        <div class="nav nav-pills"><a class="nav-link active" data-kind="pill">Explore</a></div>
        <div class="pagination"><span class="page-item active"><a class="page-link" data-kind="page">2</a></span></div>
        <div class="sg-surface" data-sg-material="prominent" data-kind="surface">Invite</div>
        <div class="bg-primary" data-kind="solid">Order</div>
        <div class="dropdown-menu show"><a class="dropdown-item active" data-kind="menu">Selected</a></div>
        <a href="#heading" data-kind="link">Details</a>
        <button class="glass-button glass-button-primary" data-kind="react">Export</button>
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
          return {kind:el.dataset.kind,ink:[...c.getImageData(0,0,1,1).data],
            y:Math.round(rect.y-root.y+rect.height/2),
            left:Math.round(rect.left-root.left+rect.width*.17),
            right:Math.round(rect.right-root.left-rect.width*.17)};
        });
      },color);
      const screenshot=await page.locator('#accent-samples').screenshot({animations:'disabled',scale:'css',
        path:info.outputPath(scheme+'-'+color.slice(1)+'.png')});
      const image=PNG.sync.read(screenshot);
      for(const {ink,kind,y,left,right} of layout) {
        const sides=[left,right].map(x=>{
          const i=4*(image.width*y+x);
          return Array.from(image.data.subarray(i,i+3));
        });
        results.push({scheme,color,kind,ink,sides,ratio:Math.min(...sides.map(side=>contrast(ink,side)))});
      }
    }
    const path=info.outputPath('contrast-'+scheme+'.json');
    fs.writeFileSync(path,JSON.stringify(results,null,2));
    await info.attach('rendered-'+scheme,{path,contentType:'application/json'});
    expect(results.filter(x=>x.ratio<4.5).map(({color,kind,ratio})=>[color,kind,ratio])).toEqual([]);
  });
}
