import {byId as el,copy} from '../studio.js';
import {readProfile,serialize} from '../designer/profiles.js';

const selected=name=>document.querySelector('input[name="'+name+'"]:checked').value;
const slug=/^[a-z][a-z0-9-]*$/;
const system=matchMedia('(prefers-color-scheme: dark)');
const entries=[];
let chosen=false;

function showMode(followOS=false) {
  if (followOS&&!chosen) {
    document.querySelector('input[value="'+(system.matches?'dark':'light')+'"]').checked=true;
  }
  for (const {item,article} of entries) {
    for (const [device,width] of [['desktop',1280],['phone',390]]) {
      const a=article.querySelector('.'+device);
      const img=a.querySelector('img');
      const appearance=selected('mode');
      a.href='images/'+item.app+'-'+width+'-'+appearance+'.png';
      img.src=a.href;
      img.alt=item.alt+' ('+device+', '+appearance+')';
    }
  }
}

function code() {
  const name=JSON.stringify(el('profile').value);
  el('example').textContent=selected('language')==='r'
    ? 'theme <- shinyglass::glass_import_profile(file = '+name+')\n'+
      'shinyglass::glass_app(ui, server, config = theme)'
    : 'import shinyglass\n\ntheme = shinyglass.glass_import_profile(file='+name+')\n'+
      'app = shinyglass.glass_app(app_ui, server, config=theme)';
}

async function get(path) {
  const response=await fetch(path);
  if (!response.ok) throw Error('Could not load the example');
  return response;
}

async function load() {
  const cases=await (await get('examples.json')).json();
  const {profiles}=await (await get('../designer/engine/catalog.json')).json();
  for (const item of cases) {
    if (!slug.test(item.app) || !slug.test(item.profile)) throw Error('Unknown app');
    const file=item.profile+'.json';
    const route='presets/'+file;
    const settings=readProfile(await (await get(route)).text(),profiles);
    const article=el('item').content.firstElementChild.cloneNode(true);
    const find=s=>article.querySelector(s);
    article.id=item.app;
    const heading=find('h2');
    heading.id='title-'+item.app;
    heading.textContent=item.title;
    article.setAttribute('aria-labelledby',heading.id);
    article.style.setProperty('--tint',settings.primary);
    find('.swatch span').style.backgroundColor=settings.primary;
    find('.swatch strong').textContent=item.color+' · '+settings.primary;
    find('.summary').textContent=item.summary;
    find('.original').href='https://github.com/dreamRs/shinyapps/tree/master/'+item.app;
    find('.adapted').href='https://github.com/ericrayanderson/shinyglass/blob/main/inst/shinyapps/'+item.app+'/app-glass.R';
    find('.customize').href='../designer/index.html#theme='+encodeURIComponent(serialize(settings,profiles));
    find('.save').href=route;
    find('.save').download=file;
    for (const link of article.querySelectorAll('.description a')) {
      link.setAttribute('aria-label',link.textContent+' for '+item.title);
    }
    find('.save').addEventListener('click',()=>{
      el('profile').value=file;
      code();
    });
    el('profile').add(new Option(file,file));
    entries.push({article,item});
  }
  for (const {article} of entries) el('work').append(article);
  el('status').hidden=true;
  showMode(true);
  code();
  system.addEventListener('change',()=>showMode(true));
  for(const name of ['language','mode']) {
    for(const input of document.querySelectorAll('input[name="'+name+'"]')) {
      input.addEventListener('change',()=>{
        if (name==='mode') {chosen=true; showMode();}
        else code();
      });
    }
  }
  el('profile').addEventListener('change',code);
  el('copy').addEventListener('click',()=>copy(el('example').textContent,'Copied code'));
  const current=location.hash.slice(1);
  if (entries.some(({item})=>item.app===current)) el(current).scrollIntoView();
}

load().catch(()=>{
  el('status').textContent='Could not load the examples. Reload this page or use the app sources linked below.';
});
