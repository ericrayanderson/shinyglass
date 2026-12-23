// Render a silent proof or a narrated cut of the two live R apps.
// From this folder run node walkthrough.mjs <output folder> [audio file].
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const out=path.resolve(process.argv[2]||'test-results/walkthrough');
const narration=process.argv[3];
const fps=30;
const duration=45;
const frames=path.join(out,'frames');
fs.mkdirSync(frames,{recursive:true});
const web=http.createServer((req,res)=>{
  if(req.url==='/inter.woff2'){
    res.setHeader('Content-Type','font/woff2');
    res.end(fs.readFileSync('../../fonts/inter/InterVariable-latin.woff2'));
  } else if(req.url==='/'){
    res.setHeader('Content-Type','text/html; charset=UTF-8');
    res.end(fs.readFileSync('walkthrough.html'));
  } else {res.writeHead(404);res.end();}
});
const apps=[];
async function start(version,port){
  const child=spawn('Rscript',['starter-host.R','maps',version,String(port)],{stdio:['ignore','inherit','pipe']});
  apps.push(child);
  let err='';
  child.stderr.on('data',b=>{err+=b;});
  for(let i=0;i<800;i++){
    if(child.exitCode!==null)throw new Error(err);
    if(err.includes('Listening on http://127.0.0.1:'+port))return;
    await pause(100);
  }
  throw new Error('Shiny failed to start. '+err);
}

async function capture(browser){
  const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1.2,
    colorScheme:'light',hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('http://127.0.0.1:4263/');
  const plain=page.frameLocator('#plain');
  const glass=page.frameLocator('#glass');
  for(const app of [plain,glass]){
    await app.getByText('45 min to the lookout',{exact:true}).waitFor({timeout:60000});
    await app.locator('body').evaluate(()=>document.fonts.ready);
  }
  await page.evaluate(()=>document.fonts.ready);
  const menu=plain.getByRole('button',{name:'Toggle navigation'});
  const tabs=glass.locator('.sg-phone-nav');
  const pace=tabs.getByRole('button',{name:'Pace'});
  const route=tabs.getByRole('button',{name:'Route'});
  const brisk=glass.getByText('Brisk',{exact:true});
  const next=glass.locator('#next_stop');
  const touches=[
    [5.4,menu,plain.locator('.navbar-nav').getByText('Pace')],
    [8,menu],
    [23.45,pace,glass.getByText('45 min remaining',{exact:true})],
    [29.3,brisk,glass.getByText('36 min remaining',{exact:true})],
    [31.55,route,glass.getByText('36 min to the lookout',{exact:true})],
    [33.8,next,glass.getByText('25 min to the lookout',{exact:true})]
  ];
  const slides=[8.45,18.2,22.67,26.6,31,36.6,41.67];
  const events=new Set([0,4,5.9,9,12,14,15.6,18.9,21.5,24.7,27,30.2,32.25,34.35,35.8,37.7,39.7,43]);
  const steps=new Set();
  // Hold static frames without repeatedly rasterizing identical text.
  function motion(lo,hi){
    if(narration)for(let i=Math.floor(lo*fps);i<=Math.ceil(hi*fps);i++)steps.add(i);
  }
  slides.forEach(t=>motion(t-.25,t+.48));
  motion(11.5,15.1);
  motion(18.3,18.95);
  motion(34.48,37.62);
  motion(38.2,39.42);
  for(const [t] of touches){
    motion(t-.25,t+.84);
    events.add(t-.18);events.add(t);events.add(t+.15);
  }
  events.add(38.55);
  for(const t of events)steps.add(Math.round(t*fps));
  const times=[...steps].sort((a,b)=>a-b);
  let tap,night=false,minutes=45;
  const cuts=[];
  for(const [idx,i] of times.entries()){
    const t=i/fps;
    if(t>=38.54&&!night){
      await page.emulateMedia({colorScheme:'dark'});
      await glass.locator('html[data-glass-preset="dark"]').waitFor();
      night=true;
    }
    if(!tap&&touches.length&&t>=touches[0][0]-.22){
      const [target,control,updated]=touches.shift();
      const pos=await control.boundingBox();
      assert.ok(pos,'Missing tap target for '+target);
      tap={t:target,x:pos.x+pos.width/2,y:pos.y+pos.height/2,updated};
    }
    if(tap&&!tap.done&&t>=tap.t-.001){
      await page.touchscreen.tap(tap.x,tap.y);
      if(tap.updated)await tap.updated.waitFor({timeout:7000});
      tap.done=true;
      if(tap.t===29.3){
        minutes=parseInt(await glass.locator('#duration').innerText());
        assert.equal(minutes,36);
      }
    }
    if(tap&&t>tap.t+.49)tap=null;
    if(t>=34.48&&t<=37.75){
      await glass.locator('body').evaluate((_,t)=>{
        const s=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)));
        window.scrollTo({top:(s((t-34.5)/.8)-s((t-36.65)/.9))*230,behavior:'instant'});
      },t);
    }
    if(!narration)await pause(220);
    await page.evaluate(state=>window.draw(state),{t,time:minutes,tap:tap&&{t:tap.t,x:tap.x,y:tap.y}});
    const file=String(i).padStart(4,'0')+'.png';
    const frameFile=path.join(frames,file);
    await page.screenshot({path:frameFile});
    if(i===21.5*fps)fs.copyFileSync(frameFile,path.join(out,'poster.png'));
    const hold=((times[idx+1]??duration*fps)-i)/fps;
    cuts.push('file frames/'+file+'\noption framerate '+fps+'\nduration '+hold.toFixed(7));
    if(idx%60===0)console.log('Recorded '+idx+' of '+times.length+' frames');
  }
  assert.deepEqual(errors,[]);
  assert.equal(touches.length,0);
  assert.equal(await glass.locator('#stop').inputValue(),'Market');
  fs.writeFileSync(path.join(out,'timeline.txt'),cuts.join('\n')+'\n'+cuts.at(-1)+'\n');
}

let browser;
try{
  web.listen(4263,'127.0.0.1');
  await once(web,'listening');
  await Promise.all([start('plain',4261),start('glass',4262)]);
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:JSON.parse(process.env.CHROME_ARGS||'[]')});
  await capture(browser);
} finally {
  if(browser)await browser.close();
  web.close();
  for(const app of apps)if(app.exitCode===null)app.kill();
}

if(narration) {
  const run=args=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'});
  const source=['-f','concat','-safe','0','-i',path.join(out,'timeline.txt'),
    '-i',narration,'-t',String(duration),'-map','0:v','-map','1:a','-threads','3',
    '-af','loudnorm=I=-17:LRA=8:TP=-1.5','-ar','48000'];
  run([...source,'-vf','fps='+fps+',format=yuv420p','-c:v','libx264','-crf','16',
    '-preset','medium','-ac','2','-c:a','aac','-b:a','128k','-movflags','+faststart',path.join(out,'trail-guide.mp4')]);
  run([...source,'-vf','fps='+fps+',scale=1536:864:flags=lanczos,format=yuv420p',
    '-c:v','libvpx-vp9','-b:v','0','-crf','26','-cpu-used','4','-row-mt','1','-tile-columns','1',
    '-g','180','-ac','1','-c:a','libopus','-b:a','72k',path.join(out,'trail-guide.webm')]);
  run(['-i',path.join(out,'poster.png'),'-vf','scale=1536:864:flags=lanczos','-frames:v','1',
    '-c:v','libwebp','-quality','93','-compression_level','6',path.join(out,'poster.webp')]);
}
