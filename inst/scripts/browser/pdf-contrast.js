// pdftotext uses PDF points; at 144 dpi each point spans two pixels.
// Sample actual glyphs and their background in the same small rectangle.
// Text extraction alone succeeds for black ink on a black cell.
const {execFileSync}=require('node:child_process');
const {PNG}=require('pngjs');
function inkContrast(file,word) {
  const pages=execFileSync('pdftotext',['-bbox',file,'-'],{encoding:'utf8'}).split('<page ').slice(1);
  const samples=[];
  const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  pages.forEach((page,index)=>{
    const words=[...page.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]+)<\/word>/g)];
    const hits=words.filter(m=>m[5]===word);
    if (!hits.length) return;
    const image=PNG.sync.read(execFileSync('pdftoppm',[
      '-singlefile','-f',String(index+1),'-l',String(index+1),'-r','144','-png',file
    ],{maxBuffer:16*1024*1024}));
    for(const match of hits) {
      const [left,top,right,bottom]=match.slice(1,5).map(x=>Math.round(Number(x)*2));
      const values=[];
      for(let y=top;y<bottom;y++) for(let x=left;x<right;x++) {
        const i=4*(y*image.width+x);
        values.push(.2126*linear(image.data[i]/255) + .7152*linear(image.data[i+1]/255)
          + .0722*linear(image.data[i+2]/255));
      }
      values.sort((a,b)=>a-b);
      // Ignore isolated pixels from adjacent borders and anti-aliasing.
      const quantile=q=>values[Math.floor(q*values.length)];
      samples.push({page:index+1,word,ratio:(quantile(.97)+.05)/(quantile(.03)+.05)});
    }
  });
  return samples;
}
module.exports={inkContrast};
