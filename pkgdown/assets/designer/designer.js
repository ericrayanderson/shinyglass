import {announce,byId as el,copy,fileLink} from '../studio.js';
import {effective,hex,launcher,logoAccent,palette,profileName,readProfile,serialize,tokensForFigma} from './profiles.js';

const read = name => document.querySelector('input[name="'+name+'"]:checked').value;
const title = name => name[0].toUpperCase()+name.slice(1).replaceAll('_',' ');
const labels = {
  density:'Density', font:'Font', performance:'Rendering', icon_style:'Icons',
  style:'Starting intensity', plot_surface:'Plot background', controls:'Appearance button',
  mobile:'Phone layout', motion:'Motion', refraction:'Refraction', specular:'Highlights',
  pointer_specular:'Follow pointer', tint:'Adaptive tint', nav_pill:'Navigation pill',
  minimize_tabs:'Minimize tabs', floating_sidebar:'Floating sidebar', scroll_edge:'Soft scroll edges',
  ambient_motion:'Ambient motion', morph:'Transform selection', nav_morph:'Navigation motion',
  press:'Press response'
};
const motionFlags=['press','nav_morph','morph','pointer_specular','minimize_tabs','ambient_motion','nav_pill'];

function options(catalog) {
  for (const [key,label] of Object.entries(labels)) {
    const row=document.createElement('label');
    row.className='option';
    const text=document.createElement('span');
    text.textContent=label;
    const choices=catalog.choices[key];
    const input=document.createElement(choices?'select':'input');
    input.name=key;
    input.id=key;
    if (choices) {
      for (const name of choices) input.add(new Option(title(name),name));
    } else input.type='checkbox';
    row.append(text,input);
    el('options').append(row);
  }
}

function warn(message) {
  el('error').hidden=!message;
  el('error').textContent=message||'';
  if (message) el('error').scrollIntoView({block:'nearest'});
}

function colors(primary) {
  const holder=el('palette');
  if (holder.dataset.primary===primary) return;
  holder.dataset.primary=primary;
  holder.replaceChildren();
  for (const [name,bg] of [['Light','#FFFFFF'],['Dark','#1C1C1E']]) {
    const result=palette(primary,bg);
    const item=document.createElement('div');
    const label=document.createElement('span');
    label.textContent=name;
    const ramp=document.createElement('div');
    ramp.className='ramp';
    const ratio=document.createElement('span');
    ratio.textContent=result.ratio.toFixed(2)+'∶1';
    for (const shade of result.tints) {
      const swatch=document.createElement('span');
      swatch.style.backgroundColor=shade;
      swatch.title=shade;
      ramp.append(swatch);
    }
    const color=document.createElement('button');
    color.type='button';
    color.className='link';
    color.textContent=result.text;
    color.setAttribute('aria-label','Copy '+name.toLowerCase()+' text color '+result.text);
    color.addEventListener('click',()=>copy(result.text,'Copied '+result.text));
    item.append(label,ramp,color,ratio);
    holder.append(item);
  }
  const note=document.createElement('p');
  note.className='note';
  note.textContent='Text contrast on white and #1C1C1E. Select a hex value to copy it.';
  holder.append(note);
}

function start({profiles:catalog,scenes,packs}) {
  const frame=el('app');
  const profiles=catalog.profiles;
  const profile=el('profile');
  const system=profiles.system.settings;
  let settings={...system}, mounted='', ready=false;
  let reading=0, previous=null, fileContents='';
  for (const name of Object.keys(profiles)) profile.add(new Option(title(name),name));
  const custom=new Option('Custom','custom');
  custom.disabled=true;
  profile.add(custom);
  for (const [value,label] of Object.entries(scenes)) el('scene').add(new Option(label,value));
  options(catalog);

  function applyPreview() {
    const live=effective(settings,catalog);
    const setup=JSON.stringify([live.mobile,live.controls]);
    if (mounted!==setup) {
      mounted=setup;
      ready=false;
      previous=null;
      frame.src='preview.html';
      return;
    }
    if (!ready) return;
    const api=frame.contentWindow.shinyglass;
    if (!api?.update) {
      warn('The preview engine could not load. Refresh the page to try again.');
      return;
    }
    frame.contentDocument.documentElement.dataset.glassFont=live.font;
    if (!live.motion) for (const key of motionFlags) live[key]=false;
    // During a slider drag, leave scene, motion and system listeners alone.
    const onlyIntensity=previous && Object.keys(live).every(key=>key==='intensity'||live[key]===previous[key]);
    api.update(onlyIntensity ? {intensity:live.intensity} : live);
    previous=live;
  }

  window.studioPreview=()=>effective(settings,catalog);
  frame.addEventListener('load',()=>{
    if (!frame.hasAttribute('src') || frame.contentWindow.location.href==='about:blank') return;
    ready=true;
    applyPreview();
  });
  new ResizeObserver(()=>{el('size').textContent=frame.clientWidth+' px';}).observe(frame);

  function code() {
    const lang=read('lang');
    el('code').textContent=launcher(settings,catalog,lang);
    el('how').textContent=lang==='r'
      ? 'Replace shinyApp(ui, server) with this call. Keep any extra launch arguments.'
      : 'Import shinyglass and update your App call. Keep the original UI and server names.';
  }

  function show(next) {
    const json=serialize(next,catalog,true);
    settings={...next};
    warn('');
    const name=profileName(settings,catalog);
    const value=effective(settings,catalog);
    profile.value=name||'custom';
    el('profile-note').textContent=profiles[name]?.label||'Your settings override the app defaults.';
    for (const key of ['design','preset']) {
      for (const field of document.getElementsByName(key)) field.checked=field.value===value[key];
    }
    el('intensity').value=value.intensity;
    el('percent').textContent=Math.round(100*value.intensity)+'%';
    el('intensity').setAttribute('aria-valuetext',el('percent').textContent);
    el('accent').value=value.primary;
    el('hex').value=value.primary.toUpperCase();
    el('hex').removeAttribute('aria-invalid');
    el('inherit').disabled=!settings.primary;
    colors(value.primary);
    el('scene').value=value.scene;
    el('scene-note').textContent=value.design==='minimal'
      ? 'Minimal hides the wallpaper.' : value.scene==='default'
        ? 'The default keeps the focus on your content.' : scenes[value.scene]+' behind the app.';
    for (const key of Object.keys(labels)) {
      const input=el(key);
      input.disabled=motionFlags.includes(key) && !value.motion;
      if (catalog.choices[key]) input.value=value[key];
      else input.checked=!input.disabled && value[key];
    }
    // Re-importing an unchanged profile must keep an in-flight download
    // valid. Revoke the old object URL only when the actual file changes.
    if (json!==fileContents) {
      fileLink(el('download'),json+'\n','shinyglass.json','application/json');
      fileContents=json;
    }
    code();
    applyPreview();
  }

  function change(key,value) {
    reading++;
    const next={...settings,[key]:value};
    if (key==='style') delete next.intensity;
    if (key==='intensity') delete next.style;
    if (key==='primary' && !value) delete next.primary;
    const without={...next};
    delete without[key];
    if (effective(without,catalog)[key]===value && !['primary','font','mobile','plot_surface'].includes(key)) {
      delete next[key];
    }
    if (next.design==='adaptive' || !next.design) delete next.design;
    if (next.preset==='auto') delete next.preset;
    show(Object.keys(next).length?next:system);
  }

  function setColor() {
    const input=el('hex');
    const value=input.value.trim();
    if (!hex.test(value)) {
      input.setAttribute('aria-invalid','true');
      warn('Enter # followed by six hexadecimal digits.');
      return;
    }
    change('primary',value.toUpperCase());
  }
  el('hex').addEventListener('change',setColor);
  el('hex').addEventListener('keydown',event=>{
    if(event.key==='Enter') el('hex').blur();
  });
  el('inherit').addEventListener('click',()=>change('primary',null));
  el('accent').addEventListener('input',event=>change('primary',event.target.value.toUpperCase()));
  el('intensity').addEventListener('input',event=>change('intensity',event.target.valueAsNumber));
  el('settings').addEventListener('change',event=>{
    const target=event.target;
    if (!target.name) return;
    change(target.name,target.type==='checkbox'?target.checked:target.value);
  });
  profile.addEventListener('change',()=>{reading++;show(profiles[profile.value].settings);});
  el('reset').addEventListener('click',()=>{
    reading++;
    show(system);
    history.replaceState(null,'',location.pathname);
    announce('Restored the default theme');
  });

  for (const id of ['import','logo']) {
    el(id).addEventListener('change',async event=>{
      const file=event.target.files[0];
      if (!file) return;
      const token=++reading;
      event.target.value='';
      try {
        if (id==='import') {
          if (file.size>16384) throw new Error('Profiles can be up to 16 KiB.');
          const next=readProfile(await file.text(),catalog);
          if (reading!==token) return;
          show(next);
          announce('Loaded profile');
        } else {
          const primary=await logoAccent(file);
          if (reading!==token) return;
          change('primary',primary);
          announce('Found '+primary+' in the logo');
        }
      } catch(error) {
        if (reading===token) warn(error instanceof DOMException ? 'Could not read that file.' : error.message);
      }
    });
  }
  el('share').addEventListener('click',()=>{
    const url=new URL(location.pathname,location.origin);
    const name=profileName(settings,catalog);
    if(name) url.searchParams.set('profile',name);
    else url.hash='theme='+encodeURIComponent(serialize(settings,catalog));
    copy(url.href,'Copied theme link');
  });
  el('copy').addEventListener('click',()=>copy(el('code').textContent,'Copied code',el('copy-status')));
  for (const id of ['get-code','code-bottom']) el(id).addEventListener('click',()=>el('output').showModal());
  el('output').addEventListener('change',code);

  function snapshot(format) {
    if (!ready) return announce('The preview is still loading');
    const root=frame.contentDocument.documentElement;
    const mode=root.dataset.glassPreset==='dark'?'dark':'light';
    const style=frame.contentWindow.getComputedStyle(root);
    const values={};
    // Only read names from the theme pack and the public accent variables.
    // Imported snapshots must pass the same URL-free grammar in R and Python.
    for (const name of [...Object.keys(packs[mode]),'--glass-primary','--glass-on-primary','--glass-accent']) {
      const value=style.getPropertyValue(name).trim();
      if (/^[a-zA-Z0-9 ,./%#()*+_-]+$/.test(value) &&
          !/(url|image|image-set|expression)\s*\(|\/\*/i.test(value)) values[name]=value;
    }
    if (!Object.keys(values).length) return warn('No theme values found. Reload the preview.');
    const tokens=format==='figma'?tokensForFigma(values):values;
    const link=document.createElement('a');
    fileLink(link,JSON.stringify(tokens,null,2)+'\n','shinyglass-'+mode+'-'+format+'.json','application/json');
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  for (const format of ['css','figma']) {
    el('tokens-'+format).addEventListener('click',()=>snapshot(format));
  }

  el('inspect').addEventListener('click',()=>{
    const diagnostics=frame.contentWindow.shinyglassDiagnostics;
    if (!ready || !diagnostics) return announce('The preview is still loading');
    frame.scrollIntoView({block:'nearest'});
    diagnostics.open(el('inspect'));
  });
  const expand=el('expand');
  function toggle(wide) {
    el('preview').classList.toggle('wide',wide);
    for(const sibling of document.querySelectorAll('body>.mast,body>footer,.title-row,#settings,body>.skip')) {
      sibling.inert=wide;
    }
    expand.setAttribute('aria-expanded',String(wide));
    expand.title=wide?'Close expanded preview':'Expand preview';
    expand.setAttribute('aria-label',expand.title);
    expand.focus({preventScroll:true});
  }
  expand.addEventListener('click',()=>toggle(!el('preview').classList.contains('wide')));
  function escape(event) {
    if (event.key==='Escape' && !event.defaultPrevented && el('preview').classList.contains('wide')) toggle(false);
  }
  window.addEventListener('keydown',escape);
  frame.addEventListener('load',()=>frame.contentWindow.addEventListener('keydown',event=>{
    if (!frame.contentDocument.querySelector('dialog[open]')) escape(event);
  }));

  function fromURL() {
    const fragment=location.hash.slice(1);
    const name=new URLSearchParams(location.search).get('profile');
    try {
      if (fragment.startsWith('theme=')) {
        show(readProfile(decodeURIComponent(fragment.slice(6)),catalog));
      } else if (name && Object.hasOwn(profiles,name)) show(profiles[name].settings);
      else show(system);
    } catch {
      show(system);
      warn('The shared profile could not be read. Showing the default theme.');
    }
  }
  window.addEventListener('hashchange',()=>{
    if (location.hash.startsWith('#theme=')) fromURL();
  });
  el('designer').hidden=false;
  el('loading').hidden=true;
  fromURL();
}

fetch('engine/catalog.json').then(r=>r.json()).then(start).catch(()=>{
  el('loading').hidden=false;
  el('loading').textContent='The designer could not start. Reload or open the design guide above.';
});
