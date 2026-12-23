// Build a single network-free plugin script. The plugin contains only
// package artwork, values extracted from the theme, and the compiled source.
import fs from 'node:fs';
import vm from 'node:vm';
import {tokensForFigma} from '../pkgdown/assets/designer/profiles.js';

const read=file=>fs.readFileSync(file,'utf8');
const write=(name,value)=>fs.writeFileSync('dist/'+name,value+'\n');
const surfaces=read('../frontend/styles/30-surfaces.scss');
const controls=read('../frontend/styles/33-native-controls.scss');
const packs=JSON.parse(read('../python/src/shinyglass/_packs.py').split('PACKS = ')[1]);

function bytes(value) {
  if (/^#[0-9a-f]{3}$/i.test(value)) value=value.replace(/[^#]/g,'$&$&');
  if (value.startsWith('#')) return value.slice(1).match(/../g).map(s=>parseInt(s,16)).concat([1]);
  if (!value.startsWith('rgba(')) throw Error('Not a color '+value);
  return value.slice(5,-1).split(',').map(Number);
}
function hex([r,g,b,a]) {
  return '#'+[r,g,b,...(a<1?[a*255]:[])].map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
}
function surface(name,mode) {
  const values=Array.from(surfaces.matchAll(new RegExp('--sg-'+name+': ([^;]+);','g')),m=>m[1]);
  return values[mode==='dark'?1:0]||values[0];
}
// Match the live renderer for the default blue on the slider, button,
// and selected labels. Only the pure accent calculation is called here.
const accentInk=vm.runInNewContext(read('../frontend/runtime/02-intensity.js')+
  read('../frontend/runtime/04-accent.js')+'\naccentInk');
function defaultBlue(dark,ratio) {
  const css=accentInk({r:0,g:122,b:255},dark,ratio);
  return hex(css.match(/\d+/g).map(Number));
}
function colors(mode) {
  const get=name=>surface(name,mode);
  const paper=bytes(get('paper'));
  const weight=parseFloat(get('chrome-base'))/100;
  const fill=bytes(packs[mode]['--glass-bg']);
  // The CSS color-mix interpolates premultiplied channels.
  const alpha=weight+fill[3]*(1-weight);
  const chrome=paper.slice(0,3).map((c,i)=>(c*weight+fill[i]*fill[3]*(1-weight))/alpha);
  const entries=['ink','paper','canvas','muted','rule','track','plate'].map(k=>[k,hex(bytes(get(k)))]);
  const accent='#007aff';
  const tint=mode==='dark'?defaultBlue(true,6.25):defaultBlue(false,5.5);
  for (const key of ['switch-on','switch-track']) {
    const values=Array.from(controls.matchAll(new RegExp('--sg-'+key+': (#[a-f0-9]+);','g')));
    entries.push([key,values[mode==='dark'?1:0][1]]);
  }
  return {...Object.fromEntries(entries), tint, chrome:hex([...chrome,alpha]),
    white:'#ffffff', accent, action:defaultBlue(false,4.65)};
}

// Some SVG importers ignore local <use> references. Resolve the reused bird
// and rush paths so all the geometry is editable in a Figma document.
function artwork() {
  let art=read('../inst/projects/desktop/marsh.svg').trim();
  const defs={};
  art=art.replace(/<path id="([^"]+)" d="([^"]+)"\/>/g,(_,id,d)=>{ defs[id]=d;return ''; });
  return art.replace(/<use href="#([^"]+)"/g,(_,id)=>'<path d="'+defs[id]+'"');
}

const data={
  palettes:{Light:colors('light'),Dark:colors('dark')},
  icons:JSON.parse(read('../inst/icons/outline.json')),
  landscape:artwork(),
  cardRadius:16*parseFloat(packs.light['--glass-radius']),
  bar:16*parseFloat(surface('bar','light')),
};
const source=read('dist/runtime.js');
const runner=source.lastIndexOf('buildLibrary().catch');
if (runner<0) throw Error('Missing plugin entry point');
const {kit,glyphSvg,typeScale}=vm.runInNewContext(source.slice(0,runner)+
  '\n({kit:library(data),glyphSvg,typeScale})',{data});
const license='// shinyglass | GPL-3.0 | github.com/ericrayanderson/shinyglass/tree/main/figma';
write('code.js',license+'\n"use strict";\nconst data='+JSON.stringify(data)+';\n'+source);

function svg(mode) {
  const {width,height,heroHeight,example}=kit;
  const colors=data.palettes[mode];
  const artWidth=800*heroHeight/360;
  const art=data.landscape.replace('width="800" height="360"',
    'x="'+((width-artWidth)/2)+'" width="'+artWidth+'" height="'+heroHeight+'"');
  const body=example.map(({part,x,y})=>{
    const layers=part.content.map(l=>{
      const move='transform="translate('+l.x+' '+l.y+')"';
      if (l.kind==='icon') return '<g '+move+'>'+glyphSvg(data,mode,l)+'</g>';
      const fill='fill="'+colors[l.color]+'"';
      if (l.kind==='plate') {
        const effect=l.finish==='glass'?' stroke="'+colors.plate+'" stroke-width="1"':
          l.finish==='selected'?' stroke="#202030" stroke-opacity=".16" stroke-width="1"':'';
        return '<rect '+move+' width="'+l.w+'" height="'+l.h+'" rx="'+l.radius+'" '+fill+effect+'/>';
      }
      const [size,line,style]=typeScale[l.style];
      const weight={'Semi Bold':600,Bold:700,Regular:400}[style];
      const align=l.centered?' text-anchor="middle" x="'+l.w/2+'"':'';
      return '<text '+move+align+' y="'+(line/2+size*.35)+'" font-size="'+size+
        '" font-weight="'+weight+'" '+fill+'>'+l.text+'</text>';
    });
    return '<g transform="translate('+x+' '+y+')"><title>'+part.name+'</title>\n'+layers.join('\n')+'\n</g>';
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+
    '" viewBox="0 0 '+width+' '+height+'" font-family="Inter,Arial,sans-serif">\n'+
    '<title>Field guide · '+mode+'</title>\n<rect width="100%" height="100%" fill="'+colors.canvas+'"/>\n'+
    art+'\n'+body.join('\n')+'\n</svg>';
}
for (const mode of ['Light','Dark']) {
  const key=mode.toLowerCase();
  write('field-guide-'+key+'.svg',svg(mode));
  write('tokens-'+key+'.json',JSON.stringify(tokensForFigma(packs[key]),null,2));
}
console.log(kit.parts.length*2,'variants and two example screens');
