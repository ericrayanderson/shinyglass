import {byId as el,copy,fileLink} from '../studio.js';

const ns='http://www.w3.org/2000/svg';
const picker=el('picker');
const library=el('library');
const search=el('find');
let selected,paths,opener;

function icon(name,label=''){
  const svg=document.createElementNS(ns,'svg');
  const data={
    viewBox:'0 0 24 24',width:'24',height:'24',fill:'none',stroke:'currentColor',
    'stroke-linecap':'round','stroke-linejoin':'round','stroke-width':name==='more'?'3.5':'1.9',
    focusable:'false',...(label?{role:'img','aria-label':label}:{'aria-hidden':'true'}),
  };
  for(const [key,value] of Object.entries(data)) svg.setAttribute(key,value);
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}

function render(){
  const r=document.querySelector('input[name=lang]:checked').value==='r';
  const label=el('name').value.trim();
  const code=(r?'shinyglass::':'from shinyglass import glass_icon\n\n')+
    'glass_icon('+JSON.stringify(selected)+
    (label?(r?', label = ':', label=')+JSON.stringify(label):'')+')';
  el('snippet').textContent=code;
  el('copy').textContent=r?'Copy R code':'Copy Python code';
  el('feedback').textContent='';
  const file=new XMLSerializer().serializeToString(icon(selected,label));
  fileLink(el('save'),file+'\n','shinyglass-'+selected+'.svg','image/svg+xml');
}

function select(name,button){
  selected=name;
  opener=button;
  el('title').textContent=name;
  el('name').value='';
  el('sample').replaceChildren(button.firstElementChild.cloneNode(true));
  render();
  picker.showModal();
  picker.querySelector('.body').scrollTop=0;
}

function filter(){
  const term=search.value.toLowerCase().trim().replaceAll(' ','-');
  for(const button of library.children) button.hidden=!button.textContent.includes(term);
  const count=library.querySelectorAll('button:not([hidden])').length;
  el('count').textContent=count+(count===1?' icon':' icons');
  el('empty').hidden=count!==0;
}

async function init(){
  const response=await fetch('../designer/engine/outline.json');
  if(!response.ok)throw Error('Icon data unavailable');
  paths=await response.json();
  for(const name of Object.keys(paths).sort()){
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-haspopup','dialog');
    const preview=icon(name);
    preview.classList.add('glyph');
    preview.dataset.name=name;
    button.append(preview,name);
    button.addEventListener('click',()=>select(name,button));
    library.append(button);
  }
  search.disabled=false;
  filter();
}

search.addEventListener('input',filter);
search.addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.isComposing){
    event.preventDefault();
    library.querySelector('button:not([hidden])')?.click();
  }
});
el('clear').addEventListener('click',()=>{
  search.value='';
  filter();
  search.focus();
});
el('name').addEventListener('input',render);
picker.querySelector('fieldset').addEventListener('change',render);
picker.addEventListener('close',()=>opener.focus({preventScroll:true}));
el('copy').addEventListener('click',()=>copy(el('snippet').textContent,'Code copied'));
init().catch(()=>{ el('count').textContent='Could not load the icons. Try reloading this page.'; });
