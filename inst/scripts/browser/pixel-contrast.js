// WCAG relative luminance and text contrast after alpha compositing.
function luminance(rgb) {
  const [r,g,b]=rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return r*.2126+g*.7152+b*.0722;
}
function contrast(ink,paper) {
  const a=luminance(paper);
  const b=luminance(paper.map((c,i)=>c+(ink[i]-c)*ink[3]/255));
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

module.exports={luminance,contrast};
