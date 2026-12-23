// Exercise the compiled plugin against an in-memory Figma API model. Check
// the native-effect path and the fallback independently of the SVG output.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const script=fs.readFileSync('dist/code.js','utf8');
const api=fs.readFileSync('../NAMESPACE','utf8');

function host({glass=true,font=true}={}) {
  const nodes=[],styles=[],messages=[];
  function create(kind) {
    const item={
      kind, children:[], meta:{},
      appendChild(child) {
        if (child.parent) child.parent.children=child.parent.children.filter(c=>c!==child);
        this.children.push(child);
        child.parent=this;
      },
      resize(width,height) {Object.assign(this,{width,height});},
      rescale(factor) {this.resize(this.width*factor,this.height*factor);},
      setPluginData(key,value){this.meta[key]=value;},
      getPluginData(key){return this.meta[key];},
      createInstance() {return Object.assign(create('instance'),{component:this,width:this.width,height:this.height});},
      set effects(list) {
        if (!glass && list.some(e=>e.type==='GLASS')) throw Error('No glass');
        this.applied=list;
      },
      get effects() {return this.applied||[];},
      async setTextStyleIdAsync(id){this.style=styles[id];},
      async setFillStyleIdAsync(id){this.fill=styles[id];},
      async setStrokeStyleIdAsync(id){this.stroke=styles[id];},
      findAll(filter) {return this.children.filter(filter);}
    };
    nodes.push(item);
    return item;
  }
  const page=create('page');
  const shape=kind=>()=>{const n=create(kind);page.appendChild(n);return n;};
  const style=()=>{const s={id:styles.length};styles.push(s);return s;};
  const figma={
    currentPage:page, closePlugin:text=>messages.push(text),
    viewport:{scrollAndZoomIntoView(nodes){this.visible=nodes;}},
    async loadFontAsync() {if (!font) throw Error('Missing font');},
    createTextStyle:style, createPaintStyle:style,
    createFrame:shape('frame'), createRectangle:shape('rect'),
    createText:shape('text'), createComponent:shape('component'),
    createNodeFromSvg(svg) {
      const node=shape('svg')();
      node.resize(Number(svg.match(/width="(\d+)"/)[1]),Number(svg.match(/height="(\d+)"/)[1]));
      const v=create('vector');
      v.type='VECTOR';
      v.strokes=[{}];
      node.appendChild(v);
      return node;
    },
    combineAsVariants(nodes,parent) {
      const group=create('set');
      for (const node of nodes) group.appendChild(node);
      parent.appendChild(group);
      return group;
    }
  };
  return {run:()=>vm.runInNewContext(script,{figma}),page,nodes,styles,messages};
}

for (const glass of [true,false]) {
  test('builds linked, named variants with '+(glass?'glass':'blur'),async()=>{
    const {run,page,nodes,styles,messages}=host({glass});
    await run();
    assert.match(messages[0],glass?/with glass effects/:/with background blur/);
    assert.equal(page.children.length,3);
    assert.equal(page.selection.length,2);
    assert.equal(nodes.filter(n=>n.kind==='set').length,10);
    assert.equal(nodes.filter(n=>n.kind==='component').length,28);
    assert.equal(nodes.filter(n=>n.kind==='instance').length,18);
    assert.equal(new Set(styles.map(s=>s.name)).size,styles.length);
    for (const node of nodes) {
      if (node.kind==='text') assert.ok(node.style && node.fill);
      if (node.kind==='rect') assert.ok(node.fill);
      if (node.kind==='set') {
        const names=node.children.map(c=>c.name);
        assert.equal(new Set(names).size,names.length);
        assert.ok(names.some(n=>n.includes('Appearance=Light')));
        assert.ok(names.some(n=>n.includes('Appearance=Dark')));
      }
      if (node.kind==='component') {
        const helper=node.description.split(' ')[1].replace('()','');
        if (!helper.includes('::')) assert.ok(api.includes('export('+helper+')'));
      }
      if (node.kind==='rect' && node.name==='Tab bar') assert.equal(node.effects[0].type,glass?'GLASS':'BACKGROUND_BLUR');
      if (node.name==='Reading surface') assert.equal(node.effects.length,0);
      if (node.kind==='instance') {
        const mode=node.parent.name.split(' / ')[1];
        assert.ok(node.component.name.startsWith('Appearance='+mode));
      }
      if (node.parent?.kind==='component'||node.kind==='instance'||node.kind==='component') {
        assert.ok(node.x>=0 && node.y>=0);
        assert.ok(node.x+node.width<=node.parent.width && node.y+node.height<=node.parent.height);
      }
    }
    const count=nodes.length;
    await run();
    assert.match(messages[1],/already has/);
    assert.equal(nodes.length,count);
  });
}
test('unavailable fonts leave the page untouched',async()=>{
  const {run,page,styles,messages}=host({font:false});
  await run();
  assert.match(messages[0],/Missing font/);
  assert.equal(styles.length,0);
  assert.equal(page.children.length,0);
});
test('screens do not contain script or remote content',()=>{
  for (const mode of ['light','dark']) {
    const svg=fs.readFileSync('dist/field-guide-'+mode+'.svg','utf8');
    assert.ok(svg.includes('Mirror marsh'));
    assert.doesNotMatch(svg,/href=|<script|<image|undefined|NaN/);
  }
});
