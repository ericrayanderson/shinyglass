// Size budgets and minified, framework-independent browser artifacts.
import { minify } from 'terser';
import LZString from 'lz-string';
import CleanCSS from 'clean-css';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

const check = process.argv.includes('--check');
const prod = '../../js/min';
function serve(path,code) {
  if (check) {
    if (!fs.existsSync(path) || fs.readFileSync(path,'utf8') !== code + '\n') {
      throw Error('Rebuild ' + path + ' with node assets.mjs');
    }
  } else {
    fs.writeFileSync(path,code + '\n');
  }
}
if (!check) fs.mkdirSync(prod + '/lens', {recursive:true});
// Posit's editor accepts a URL fragment of LZ-string compressed text
// files. Always encode the actual app and its versioned local stylesheet.
const orchard = ['app.R','www/glass.css'].map(name=>({
  name, content:fs.readFileSync('../../examples/shinylive-glass/'+name,'utf8')
}));
// The encoded example exceeds R's 10,000-byte name limit for the URL
// checker. Keep it on the website, behind a short link in the vignette.
const editor='https://shinylive.io/r/editor/#code='+
  LZString.compressToEncodedURIComponent(JSON.stringify(orchard));
const playground='../../../pkgdown/assets/playground';
if (!check) fs.mkdirSync(playground, {recursive:true});
// pkgdown moves the first h1 into its Markdown version. Mark just the
// heading as the page header so it is moved once on standalone pages too.
serve(playground+'/index.html',[
  '<!doctype html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="utf-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1">',
  '  <meta name="robots" content="noindex">',
  '  <title>Orchard survey · shinyglass</title>',
  '  <meta http-equiv="refresh" content="0; url='+editor+'">',
  '</head>',
  '<body>',
  '  <main>',
  '    <div class="page-header"><h1>Orchard survey</h1></div>',
  '    <p><a href="'+editor+'">Open the Shiny for R example in the Shinylive editor</a></p>',
  '    <p><a href="../articles/playground.html">Read the instructions</a></p>',
  '  </main>',
  '</body>',
  '</html>'
].join('\n'));

const out = '../../../frontend/dist';
fs.mkdirSync(out, {recursive:true});
const report = {};
function write(name, code, budget) {
  const bytes = gzipSync(code).length;
  if (bytes > budget) throw Error(name + ' exceeds gzip budget ' + budget);
  report[name] = {gzip: bytes, budget};
  fs.writeFileSync(out + '/' + name, code + '\n');
}
for (const [name,budget] of [['shiny-glass',22000],['glass-ios27',14000],['glass-lens',5000],['glass-mobile',6000],['glass-appearance',3800],['glass-workspace',5500],['glass-diagnostics',8500],['shinyglass-react',9000]]) {
  const code = fs.readFileSync('../../js/' + name + '.js','utf8');
  const bundle = await minify(code,{module:name==='shinyglass-react', compress:{passes:2}});
  write(name+'.min.js',bundle.code,budget);
  serve(prod + '/' + (name==='glass-lens' ? 'lens/render' : name) + '.js', bundle.code);
}
// Include each trailing newline and account for per-file transfer encoding,
// just as the live htmlDependency download test does.
const defaults=['shiny-glass','glass-ios27','glass-mobile'].map(name=>
  fs.readFileSync(out+'/'+name+'.min.js'));
const raw=defaults.reduce((total,file)=>total+file.length,0);
const compressed=defaults.reduce((total,file)=>total+gzipSync(file).length,0);
if(raw>=110000 || compressed>=35000) {
  throw Error('Default scripts exceed the 110 kB / 35 kB gzip budgets: '+raw+' / '+compressed);
}
console.log('Default scripts (raw / gzip):',raw,compressed);
for (const [name,source,budget] of [
  ['glass-workspace','workspace/layout.css',2000],
  ['glass-diagnostics','diagnostics/panel.css',2300]
]) {
  const style = new CleanCSS({level:1, rebase:false}).minify(
    fs.readFileSync('../../../frontend/'+source,'utf8'));
  if (style.errors.length) throw Error(style.errors.join('\n'));
  write(name+'.min.css',style.styles,budget);
  serve(prod+'/'+name+'.css',style.styles);
}
const loader = await minify(fs.readFileSync('../../../frontend/delivery/lens-loader.js','utf8'));
write('lens-loader.min.js',loader.code,1000);
serve(prod + '/lens/glass-lens.js',loader.code);
const path = '../../../python/src/shinyglass/static/glass-rules-light.css';
const result = new CleanCSS({level:1, rebase:false}).minify(fs.readFileSync(path,'utf8'));
if (result.errors.length) throw Error(result.errors.join('\n'));
write('shinyglass.min.css', result.styles, 60000);
fs.writeFileSync(out + '/sizes.json', JSON.stringify(report,null,2)+'\n');
console.log(report);
