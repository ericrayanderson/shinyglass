const { test, expect } = require('@playwright/test');
const path = require('node:path');
const runtime = path.resolve(__dirname, '../../js/shiny-glass.js');

async function boot(page, mode = 'light') {
  await page.emulateMedia({ colorScheme: 'light' });
  // about:blank is an opaque origin, so localStorage throws SecurityError.
  await page.route('http://glass.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!DOCTYPE html><html><body></body></html>',
    })
  );
  await page.goto('http://glass.test/app');
  await page.setContent(`<html data-glass-mode="${mode}" data-glass-preset="light" data-glass-tint="false"><body>
    <div class="glass-theme-toggle">${['light', 'dark', 'auto'].map(m => `<button data-glass-preset-mode="${m}">${m}</button>`).join('')}</div>
    <div id="dynamic"></div></body></html>`);
  await page.addScriptTag({ path: require.resolve('jquery') });
  // A recording transport: these tests exercise the real runtime, not an R server.
  await page.evaluate(() => {
    window.sent = [];
    window.handlers = {};
    window.Shiny = {
      setInputValue: (name, value, options) => sent.push({ name, value, options }),
      addCustomMessageHandler: (name, handler) => { handlers[name] = handler; }
    };
  });
  await page.addScriptTag({ path: runtime });
  await page.evaluate(() => new Promise(resolve => $(resolve)));
}

test('initial Auto follows OS changes; explicit presets detach from OS', async ({ page }) => {
  await boot(page, 'auto');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset', 'dark');
  await page.getByRole('button', { name: 'light', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset', 'light');
  await page.getByRole('button', { name: 'auto', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset', 'dark');
});

test('first explicit slider value wins and restricted controls display clamped values', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.querySelector('#dynamic').innerHTML = `
      <div class="glass-intensity-slider" data-glass-initial-intensity="0.8"><input id="explicit" type="range" min="0" max="1" step="0.01" class="glass-intensity-range"></div>
      <div class="glass-intensity-slider" data-glass-initial-intensity="0.2"><input id="second" type="range" min="0" max="1" step="0.01" class="glass-intensity-range"></div>
      <div class="glass-intensity-slider"><input id="restricted" type="range" min="0.2" max="0.6" step="0.01" class="glass-intensity-range"></div>`;
  });
  await expect(page.locator('#explicit')).toHaveValue('0.8');
  await expect(page.locator('#second')).toHaveValue('0.8');
  await expect(page.locator('#restricted')).toHaveValue('0.6');
  expect(await page.evaluate(() => shinyglass.getIntensity())).toBe(0.8);
  await page.locator('#restricted').focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#explicit')).toHaveValue('0.2');
  await expect(page.locator('#restricted')).toHaveAttribute('aria-valuetext', '20% intensity');
});

test('keyboard toggles publish one resolved change despite duplicate server delivery', async ({ page }) => {
  await boot(page);
  await page.getByRole('button', { name: 'dark', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'dark', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => {
    handlers.shinyglass({ preset: 'dark' });
    handlers.glassPreset('dark');
  });
  const dark = await page.evaluate(() => sent.filter(x => x.name === 'glass_resolved_preset' && x.value === 'dark'));
  expect(dark).toHaveLength(1);
  expect(dark[0].options).toBeUndefined();
});

test('inserted intensity slider responds to keyboard and server updates', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.querySelector('#dynamic').innerHTML = '<div class="glass-intensity-slider"><input aria-label="Intensity" type="range" min="0" max="1" step="0.01" class="glass-intensity-range"></div>';
  });
  const slider = page.getByRole('slider', { name: 'Intensity' });
  await expect(slider).toHaveValue('0.5');
  await slider.focus();
  await page.keyboard.press('End');
  await expect.poll(() => page.evaluate(() => shinyglass.getIntensity())).toBe(1);
  await page.evaluate(() => handlers.shinyglass({ intensity: 0, primary: '#AF52DE' }));
  await expect(slider).toHaveValue('0');
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--glass-accent'))).toBe('#af52de');
});

test('reconnect leaves the host hook intact and routes each object once',async({page})=>{
  await boot(page);
  const result=await page.evaluate(async()=>{
    const hostCalls=[], primary=[];
    const handler=message=>hostCalls.push(message.other);
    Shiny.oncustommessage=handler;
    for(let i=0;i<3;i++) {
      $(document).trigger('shiny:connected');
      $(document).trigger('shiny:disconnected');
    }
    $(document).trigger('shiny:connected');
    document.documentElement.addEventListener('shinyglass:primary',e=>primary.push(e.detail.primary));
    const msg={shinyglass:{preset:'dark',intensity:.8,primary:'#927e41'},other:'keep'};
    const event=$.Event('shiny:message',{message:{custom:msg}});
    $(document).trigger(event);
    Shiny.oncustommessage(msg);
    handlers.shinyglass(msg.shinyglass);
    await Promise.resolve();
    return [hostCalls,primary,Shiny.oncustommessage===handler,window.__shinyglassHookInterval];
  });
  await expect(page.locator('html')).toHaveAttribute('data-glass-preset','dark');
  expect(await page.evaluate(()=>shinyglass.getIntensity())).toBe(.8);
  expect(result.slice(0,3)).toEqual([['keep'],['#927e41'],true]);
  expect(result[3]).toBeFalsy();
});

test('the message fallback respects cancellation and survives missing handlers',async({page})=>{
  await boot(page);
  const modes=await page.evaluate(async()=>{
    const fire=(preset)=>{
      const event=$.Event('shiny:message',{message:{custom:{shinyglass:{preset}}}});
      $(document).trigger(event);
    };
    $(document).one('shiny:message',e=>e.preventDefault());
    fire('dark');
    await Promise.resolve();
    const before=shinyglass.getPreset();
    fire('dark');
    await Promise.resolve();
    return [before,shinyglass.getPreset()];
  });
  expect(modes).toEqual(['light','dark']);
});

test('reactive text updates do not sample unchanged media or rewrite widget styles', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.querySelector('#dynamic').innerHTML = '<div class="Reactable">table</div><div class="stati"><span class="stati-value">42</span></div><div id="text-output"></div><canvas width="10" height="10"></canvas>';
    const ctx = document.querySelector('canvas').getContext('2d');
    ctx.fillStyle = 'red'; ctx.fillRect(0, 0, 10, 10);
    window.readbacks = 0;
    const original = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...args) {
      readbacks++;
      return original.apply(this, args);
    };
    shinyglass.setTint(true);
  });
  await expect.poll(() => page.evaluate(() => readbacks)).toBeGreaterThan(0);
  // Allow the initialization and one coalesced observer frame to settle.
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.styleWrites = 0;
    window.beforeReads = readbacks;
    window.styleObserver = new MutationObserver(records => { styleWrites += records.length; });
    for (const widget of document.querySelectorAll('.Reactable, .stati')) {
      styleObserver.observe(widget, { attributes: true, attributeFilter: ['style'], subtree: true });
    }
    const output = document.querySelector('#text-output');
    for (let i = 0; i < 100; i++) {
      output.textContent = String(i);
      $(output).trigger('shiny:value');
    }
  });
  // Exceeds the tint debounce interval: catches delayed work as well.
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => readbacks - beforeReads)).toBe(0);
  expect(await page.evaluate(() => styleWrites)).toBe(0);
  // Genuine widget changes must still be corrected.
  await page.evaluate(() => document.querySelector('.Reactable').style.setProperty('color', 'red', 'important'));
  await expect.poll(() => page.evaluate(() => document.querySelector('.Reactable').style.color)).toBe('inherit');
});

test('persist writes preset and intensity; material and scene update live', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.documentElement.dataset.glassPersist = 'true';
    localStorage.clear();
    shinyglass.setPreset('dark');
    shinyglass.setMaterial('clear');
    shinyglass.setIntensity(0.7);
    shinyglass.setScene('dusk');
  });
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.glassMaterial)).toBe('clear');
  await expect(page.locator('html')).toHaveAttribute('data-glass-scene', 'dusk');
  const stored = await page.waitForFunction(() => {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('shinyglass:'));
    if (!keys.length) return null;
    return JSON.parse(localStorage.getItem(keys[0]));
  });
  const value = await stored.jsonValue();
  expect(value.preset).toBe('dark');
  expect(value.intensity).toBe(0.7);
  expect(value.material).toBe('clear');
  expect(value.scene).toBe('dusk');
});

test('scroll-edge stays under reduced-motion; compact does not apply', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await boot(page);
  await page.evaluate(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => window.__glassY || 0 });
    window.__glassY = 120;
    window.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-scroll-edge'))).toBe(true);
  expect(await page.evaluate(() => document.body.classList.contains('glass-nav-compact'))).toBe(false);
});

test('scroll-edge class stays while content is under the bar; compact does not', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.body.style.height = '2400px';
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => window.__glassY || 0 });
  });
  await page.evaluate(() => {
    window.__glassY = 120;
    window.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-scroll-edge'))).toBe(true);
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-nav-compact'))).toBe(true);
  await page.evaluate(() => {
    window.__glassY = 80;
    window.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-scroll-edge'))).toBe(true);
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-nav-compact'))).toBe(false);
  await page.evaluate(() => {
    window.__glassY = 10;
    window.dispatchEvent(new Event('scroll'));
  });
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('glass-scroll-edge'))).toBe(false);
});

test('Virtual Select defaults portal to body; explicit options win', async ({ page }) => {
  await boot(page);
  const result = await page.evaluate(() => {
    window.VirtualSelect = {
      _g: {},
      init(options) {
        return { ...options };
      },
      setGlobalDefaults(props) {
        this._g = { ...this._g, ...props };
      },
      getGlobalDefaults() {
        return { ...this._g };
      },
    };
    const injected = window.VirtualSelect.init({ ele: '#x' });
    const explicit = window.VirtualSelect.init({
      ele: '#y',
      dropboxWrapper: 'self',
      position: 'auto',
      zIndex: 5,
    });
    const alwaysOpen = window.VirtualSelect.init({ ele: '#z', keepAlwaysOpen: true });
    return {
      defaults: window.VirtualSelect.getGlobalDefaults(),
      injected,
      explicit,
      alwaysOpen,
    };
  });
  expect(result.defaults.dropboxWrapper).toBe('body');
  expect(result.defaults.zIndex).toBe(1080);
  expect(result.injected.dropboxWrapper).toBe('body');
  expect(result.injected.position).toBe('bottom');
  expect(result.explicit.dropboxWrapper).toBe('self');
  expect(result.explicit.position).toBe('auto');
  expect(result.explicit.zIndex).toBe(5);
  expect(result.alwaysOpen.dropboxWrapper).toBeUndefined();

  await page.evaluate(() => {
    const host = document.createElement('div');
    host.className = 'virtual-select';
    const script = document.createElement('script');
    script.type = 'application/json';
    script.textContent = JSON.stringify({ config: { multiple: true } });
    host.appendChild(script);
    document.body.appendChild(host);
  });
  await expect.poll(() =>
    page.evaluate(() => {
      const script = document.querySelector('.virtual-select script[type="application/json"]');
      if (!script) return null;
      return JSON.parse(script.textContent).config.dropboxWrapper;
    })
  ).toBe('body');
});

test('theme switch hides stale plot ink until the image src changes', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const wrap = document.createElement('div');
    wrap.className = 'shiny-plot-output';
    const img = document.createElement('img');
    img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    wrap.appendChild(img);
    document.body.appendChild(wrap);
  });
  await page.evaluate(() => shinyglass.setPreset('dark'));
  expect(await page.evaluate(() => document.documentElement.classList.contains('glass-theme-settling'))).toBe(true);
  await page.evaluate(() => {
    document.querySelector('.shiny-plot-output img').src =
      'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
  });
  await expect.poll(
    () => page.evaluate(() => document.documentElement.classList.contains('glass-theme-settling'))
  ).toBe(false);
});

test('accent wells apply primary immediately', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    document.querySelector('#dynamic').innerHTML = `
      <div class="glass-accent-input" data-glass-accent-input="glass_accent">
        <button class="glass-accent-well" data-glass-primary="#AF52DE" data-glass-accent-input="glass_accent">purple</button>
      </div>`;
  });
  await page.locator('.glass-accent-well').click();
  expect(await page.evaluate(() => shinyglass.getPrimary().toLowerCase())).toBe('#af52de');
  await expect(page.locator('.glass-accent-well')).toHaveClass(/is-selected/);
});

test('specular highlights stay static when the pointer moves', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const card = document.createElement('div');
    card.className = 'card';
    document.body.appendChild(card);
    window.layoutReads = 0;
    card.getBoundingClientRect = () => {
      layoutReads++;
      return { left: 0, top: 0, width: 100, height: 100 };
    };
    for (let i = 0; i < 100; i++) {
      card.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: i, clientY: 20 }));
    }
  });
  await page.waitForTimeout(50);
  expect(await page.evaluate(() => layoutReads)).toBe(0);
  expect(await page.evaluate(() => document.querySelector('.card').style.getPropertyValue('--glass-specular-x'))).toBe('');
});

test('the live protocol returns an immutable snapshot and ignores unknown fields',async({page})=>{
  await boot(page,'auto');
  await page.addStyleTag({path:path.resolve(__dirname,'../../../python/src/shinyglass/static/glass-rules-light.css')});
  const results=await page.evaluate(()=>{
    const api=window.shinyglass, root=document.documentElement;
    const events=[];
    root.addEventListener('shinyglass:change',e=>events.push(e.detail));
    const first=api.update({
      text_size:'larger',contrast:'more',transparency:'reduce',specular:false,nav_morph:false,
      primary:'rebeccapurple',density:'comfortable',performance:'light',design:'adaptive',
      intensity:0,tokens:{radius:'22px'},future_field:'ignored'
    });
    const height=getComputedStyle(root).fontSize;
    api.update({intensity:2,density:'huge',press:'no',primary:'not-a-color'});
    const next=api.update({preset:'dark',contrast:'system',material:'clear',intensity:.75});
    return {
      version:api.protocolVersion,first,next,events,frozen:Object.isFrozen(first),
      radius:root.style.getPropertyValue('--glass-radius'),height,
      reduced:root.dataset.glassReducedTransparency
    };
  });
  expect(results.version).toBe(1);
  expect(results.frozen).toBe(true);
  expect(results.first).toMatchObject({
    preset:'auto',resolved_preset:'light',text_size:'larger',contrast:'more',transparency:'reduce',
    intensity:0,primary:'#663399',specular:false,nav_morph:false,density:'comfortable',light_rendering:true
  });
  expect(results.first).not.toHaveProperty('future_field');
  expect(results.next).toMatchObject({preset:'dark',contrast:'system',intensity:.75,primary:'#663399'});
  expect(results.events).toHaveLength(2);
  expect(results.radius).toBe('22px');
  expect(parseFloat(results.height)).toBeGreaterThanOrEqual(22);
  expect(results.reduced).toBe('reduce');
});

test('an OS accessibility setting overrides a live request for system defaults',async({page})=>{
  await boot(page);
  await page.emulateMedia({contrast:'more'});
  await page.evaluate(()=>shinyglass.update({contrast:'system',intensity:.82}));
  await expect(page.locator('html')).toHaveAttribute('data-glass-contrast','more');
  await expect(page.locator('html')).toHaveAttribute('data-sg-contrast','system');
});


test('daylight follows local boundaries, resumes across sleep and resets cleanly', async ({page}) => {
  const time = await page.evaluate(() => new Date(2026, 5, 21, 16, 59, 45).getTime());
  await page.clock.install({time: new Date(time)});
  await boot(page);
  await page.addStyleTag({path:path.resolve(__dirname,'../../../python/src/shinyglass/static/glass-rules-light.css')});
  const scene = value => page.evaluate(v=>window.shinyglass.setScene(v), value);
  const html = page.locator('html');
  await scene('daylight');
  await expect(html).toHaveAttribute('data-sg-phase', 'day');
  const image = () => page.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage);
  const day = await image();
  expect(day).toContain('radial-gradient');
  await page.clock.fastForward(16000);
  await expect(html).toHaveAttribute('data-sg-phase','sunset');
  expect(await image()).not.toBe(day);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(4*60*60*1000);
  await expect(html).toHaveAttribute('data-sg-phase','sunset');
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(html).toHaveAttribute('data-sg-phase','night');
  await scene('seasonal');
  await expect(html).toHaveAttribute('data-sg-phase','summer');
  await scene('southern');
  await expect(html).toHaveAttribute('data-sg-phase','winter');
  await scene('constructor');
  await expect(html).toHaveAttribute('data-glass-scene','default');
  await expect(html).not.toHaveAttribute('data-sg-phase',/.+/);
});

for (const host of ['theme','overlay']) {
  test('wallpaper is isolated from content and stops in high-contrast mode on '+host,async({page})=>{
    await boot(page);
    await page.setViewportSize({width:520,height:400});
    await page.addStyleTag({path:path.resolve(__dirname,host==='theme'
      ? '../../../python/src/shinyglass/static/glass-rules-light.css' : '../../css-overlay/overlay.css')});
    await page.evaluate(()=>{
      const root = document.documentElement;
      root.dataset.glassControls='false';
      document.body.innerHTML='<h1>Field notes</h1><button class="btn btn-primary">Save</button>';
      window.shinyglass.update({scene:'procedural', design:'adaptive', performance:'full',
        tokens:{'--glass-mesh-at-1':'18% 5%', '--glass-mesh-color-1':'#008899',
          '--glass-wallpaper-blur':'18px','--glass-wallpaper-brightness':'0.8'}});
    });
    const surface = () => page.evaluate(()=>{
      const css=getComputedStyle(document.body,'::before');
      return {image:css.backgroundImage,display:css.display,filter:css.filter,
        child:getComputedStyle(document.querySelector('button')).filter};
    });
    const look=await surface();
    expect(look.image).toContain('radial-gradient');
    expect(look.image).toContain('18% 5%');
    expect(look.filter).toContain('18px');
    expect(look.filter).toContain('0.8');
    expect(look.child).not.toContain('blur(');
    expect(look.display).not.toBe('none');
    await page.screenshot({path:test.info().outputPath('mesh.png')});
    await page.evaluate(()=>{
      const root = document.documentElement;
      root.dataset.glassWallpaper='true';
      root.style.setProperty('--glass-wallpaper','linear-gradient(red,blue)');
    });
    expect((await surface()).image).toContain('linear-gradient');
    await page.evaluate(()=>window.shinyglass.update({transparency:'reduce'}));
    expect((await surface()).display).toBe('none');
    await page.evaluate(()=>window.shinyglass.update({transparency:'system',contrast:'more'}));
    expect((await surface()).display).toBe('none');
    await page.evaluate(()=>window.shinyglass.update({contrast:'system',performance:'light'}));
    expect((await surface()).filter).toBe('none');
  });
}


test('body ink clears 4.5 over extreme photo and mesh brightness settings',async ({page})=>{
  const {PNG}=require('pngjs');
  const luminance=rgb=>{
    const [r,g,b]=rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  };
  const limits={};
  await boot(page);
  await page.setViewportSize({width:360,height:400});
  await page.addStyleTag({path:path.resolve(__dirname,'../../../python/src/shinyglass/static/theme-light.css')});
  for(const mode of ['light','dark']) for(const source of ['photo','mesh']){
    const color=await page.evaluate(({mode,source})=>{
      const root=document.documentElement, dark=mode==='dark';
      document.body.replaceChildren();
      const extreme=dark?'#fff':'#000';
      window.shinyglass.update({preset:mode,design:'adaptive',scene:source==='mesh'?'procedural':'default',
        performance:'full',motion:false});
      root.dataset.glassWallpaper=String(source==='photo');
      root.style.setProperty('--glass-wallpaper','linear-gradient('+extreme+','+extreme+')');
      root.style.setProperty('--glass-wallpaper-blur','0px');
      root.style.setProperty('--glass-wallpaper-brightness',dark?'1.6':'0.4');
      for(let i=1;i<=3;i++){
        root.style.setProperty('--glass-mesh-color-'+i, extreme);
        root.style.setProperty('--glass-mesh-at-'+i, '50% 50%');
      }
      return getComputedStyle(document.body).color.match(/\d+/g).slice(0,3).map(Number);
    },{mode,source});
    const foreground=luminance(color);
    const png=PNG.sync.read(await page.screenshot({animations:'disabled'}));
    let minimum=21;
    for(let y=10;y<png.height;y+=10) for(let x=10;x<png.width;x+=10) {
      const i=4*(png.width*y+x);
      const paper=luminance(Array.from(png.data.subarray(i,i+3)));
      minimum=Math.min(minimum,(Math.max(paper,foreground)+.05)/(Math.min(paper,foreground)+.05));
    }
    limits[mode+' '+source]=minimum;
  }
  expect(Math.min(...Object.values(limits)),JSON.stringify(limits)).toBeGreaterThanOrEqual(4.5);
});

test('mixed Bootstrap 3 widgets keep readable labels and original series colors',async({page})=>{
  await page.setContent(`<!doctype html>
    <html data-sg-bootstrap="3" data-glass-design="adaptive" data-glass-preset="light">
      <style>
        .box-header{color:#444} .list-group-item{background-color:white}
        .list-group-item-success{color:#184e1f;background-color:#cfefdd}
        .bb .bb-axis text,.bb .bb-title{fill:black}
      </style>
      <div class="box"><div class="box-header">Departures</div>
        <div class="list-group">
          <div class="list-group-item">Arrival</div>
          <div class="list-group-item list-group-item-success">On time</div>
        </div>
      </div>
      <div class="billboarder bb"><svg>
        <text class="bb-title">Passengers</text>
        <g class="bb-axis"><text>11 am</text></g>
        <path class="bb-bar" fill="#007763" d="M0 0h20v20h-20z"/>
      </svg></div>
    </html>`);
  await page.addStyleTag({path:path.resolve(__dirname,'../../css-overlay/overlay.css')});
  for (const mode of ['light','dark','light']) {
    await page.evaluate(m=>document.documentElement.dataset.glassPreset=m,mode);
    const ink=mode==='dark'?'rgb(247, 247, 250)':'rgb(22, 22, 24)';
    await expect(page.locator('.box-header')).toHaveCSS('color',ink);
    const item=page.locator('.list-group-item').first();
    await expect(item).toHaveCSS('background-color',mode==='dark'?'rgb(28, 28, 30)':'rgb(255, 255, 255)');
    await expect(item).toHaveCSS('color',ink);
    await expect(page.locator('.list-group-item-success')).toHaveCSS('background-color','rgb(207, 239, 221)');
    await expect(page.locator('.bb-title')).toHaveCSS('fill',ink);
    await expect(page.locator('.bb-axis text')).toHaveCSS('fill',ink);
    await expect(page.locator('.bb-bar')).toHaveCSS('fill','rgb(0, 119, 99)');
  }
});
