// The catalog comes from the package's profiles.json. Keep launch arguments
// data-only, including when a visitor opens a shared URL from another site.
export const hex = /^#[\da-f]{6}$/i;
const own = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const versionError = 'Choose a version 1 shinyglass profile.';
const settingError = 'That profile has an unknown or invalid setting.';

export function valid(settings, catalog) {
  if (!object(settings) || !Object.keys(settings).length) return false;
  return Object.entries(settings).every(([key, value]) => {
    if (own(catalog.choices,key)) return catalog.choices[key].includes(value);
    if (catalog.flags.includes(key)) return typeof value === 'boolean';
    if (key === 'primary') return typeof value === 'string' && hex.test(value);
    return key === 'intensity' && Number.isFinite(value) && value >= 0 && value <= 1;
  });
}

export function readProfile(text, catalog) {
  if (new TextEncoder().encode(text).length > 16384) throw new Error('Profiles can be up to 16 KiB.');
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(versionError); }
  if (!object(data) || Object.keys(data).length !== 2 ||
      !own(data,'version') || data.version !== catalog.version || !own(data,'settings')) {
    throw new Error(versionError);
  }
  if (!valid(data.settings,catalog)) throw new Error(settingError);
  // JSON.parse folds duplicate keys. These profiles have one nested object
  // and only scalar values, so counting all key literals detects duplicates.
  const keys = text.match(/"(?:\\.|[^"\\])*"\s*:/g);
  if (!keys || keys.length !== Object.keys(data.settings).length + 2) {
    throw new Error('A profile can only set each option once.');
  }
  return data.settings;
}

export function serialize(settings, catalog, pretty=false) {
  if (!valid(settings,catalog)) throw new Error(settingError);
  return JSON.stringify({version:catalog.version, settings}, null, pretty ? 2 : 0);
}

export function profileName(settings, catalog) {
  return Object.keys(catalog.profiles).find(name => {
    const expected = catalog.profiles[name].settings;
    return Object.keys(expected).length === Object.keys(settings).length &&
      Object.keys(expected).every(key => expected[key] === settings[key]);
  });
}

export function effective(settings, catalog) {
  const defaults = Object.fromEntries(catalog.flags.map(key => [key, true]));
  for (const [key, choices] of Object.entries(catalog.choices)) defaults[key] = choices[0];
  const design = settings.design || 'adaptive';
  const intensity = settings.style === 'clear' ? .12 : settings.style === 'tinted' ? 1 : .5;
  return {
    ...defaults, primary:'#007AFF', floating_sidebar:false, controls:false,
    mobile:design === 'adaptive', plot_surface:design === 'classic' ? 'clear' : 'opaque',
    intensity, ...settings
  };
}

export function launcher(settings, catalog, lang) {
  if (!valid(settings,catalog)) throw new Error(settingError);
  const r = lang === 'r';
  const separator = r ? ' = ' : '=';
  const start = r ? 'shinyglass::glass_app(ui, server' : 'app = shinyglass.glass_app(app_ui, server';
  const prefix = r ? '' : 'import shinyglass\n\n';
  const name = profileName(settings,catalog);
  const args = name ? (name === 'system' ? [] : [
    'config' + separator + (r ? 'shinyglass::' : 'shinyglass.') + 'glass_profile("' + name + '")'
  ]) : Object.entries(settings)
    .filter(([key,value]) => !(key === 'design' && value === 'adaptive') && !(key === 'preset' && value === 'auto'))
    .map(([key,value]) => {
      let code = JSON.stringify(value);
      if (typeof value === 'boolean') code = value ? (r ? 'TRUE' : 'True') : (r ? 'FALSE' : 'False');
      return key + separator + code;
    });
  const line = [start, ...args].join(', ') + ')';
  if (line.length <= 90) return prefix + line;
  return prefix + start + ',\n  ' + args.join(',\n  ') + '\n)';
}

export function tokensForFigma(values) {
  const rows = Object.entries(values).map(([key,value]) => {
    const type = /^(#|rgba?\(|hsla?\()/.test(value) ? 'color' :
      /^[0-9.]+(px|rem|em)$/.test(value) ? 'dimension' : 'other';
    return [key,{value,type}];
  });
  return Object.fromEntries(rows);
}

function rgb(color) {
  if (!hex.test(color)) throw new Error('Use a six-digit hex color.');
  return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
}
function color(rgb) {
  return '#' + rgb.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('').toUpperCase();
}
function luminance(rgb) {
  const [r,g,b] = rgb.map(v => v/255 <= .04045 ? v/255/12.92 : ((v/255+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}
export function contrast(a,b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y)+.05) / (Math.min(x,y)+.05);
}
function ink(background) {
  const black = [0,0,0], white = [255,255,255];
  return contrast(background,black) >= contrast(background,white) ? black : white;
}
function mix(a,b,i,n) {
  return a.map((c,j)=>Math.round((c*(n-i)+b[j]*i)/n));
}

// Same sRGB interpolation and ties as glass_brand() in R and Python.
export function palette(primary, background, target=4.5) {
  const base = rgb(primary), paper = rgb(background), end = ink(paper);
  for (let i=0;i<=255;i++) {
    const text = mix(base,end,i,255);
    const ratio = contrast(text,paper);
    if (ratio >= target) {
      return { primary:color(base), on_primary:color(ink(base)), background,
        text:color(text), ratio, tints:Array.from({length:6},(_,j)=>color(mix(paper,text,j,5))) };
    }
  }
  throw new Error('This background cannot reach the requested ratio.');
}

export function dominant(data,width,height) {
  let visible = 0;
  for (let i=3;i<data.length;i+=4) if (data[i] > 127) visible++;
  if (!visible) throw new Error('Choose a logo with visible pixels.');
  const stride = Math.ceil(visible / 50000);
  const groups = new Map();
  let n = 0;
  // Read in column order to match PNG matrices in the package.
  for (let x=0;x<width;x++) {
    for (let y=0;y<height;y++) {
      const i = 4*(y*width+x);
      if (data[i+3] <= 127 || n++ % stride) continue;
      const c = [data[i],data[i+1],data[i+2]];
      const id = c.reduce((sum,v) => sum*16+Math.floor(v*15/255),0);
      const group = groups.get(id) || {id,score:0,count:0,sum:[0,0,0]};
      group.score += .025+((Math.max(...c)-Math.min(...c))/255)**2;
      c.forEach((v,k)=>{group.sum[k] += v;});
      group.count++;
      groups.set(id,group);
    }
  }
  const first = [...groups.values()].sort((a,b)=>b.score-a.score || a.id-b.id)[0];
  return color(first.sum.map(v=>v/first.count));
}

export async function logoAccent(file) {
  if (file.size > 16*1024*1024) throw new Error('Use a PNG no larger than 16 MiB.');
  const header = new DataView(await file.slice(0,24).arrayBuffer());
  if (header.byteLength !== 24 || header.getUint32(0)!==0x89504e47 ||
      header.getUint32(4)!==0x0d0a1a0a || header.getUint32(12)!==0x49484452) {
    throw new Error('Choose a PNG logo.');
  }
  const width = header.getUint32(16), height = header.getUint32(20);
  if (!width || !height || width*height>8000000) throw new Error('Use a logo up to eight megapixels.');
  const url=URL.createObjectURL(new Blob([file],{type:'image/png'}));
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    if (image.naturalWidth!==width || image.naturalHeight!==height) throw new Error('Invalid logo size.');
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    return dominant(ctx.getImageData(0,0,width,height).data,width,height);
  } finally {
    URL.revokeObjectURL(url);
  }
}
