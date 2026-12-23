// Runs as a local, no-UI development plugin. Does not read other pages.
const modes:Mode[]=['Light','Dark']
function parsePaint(value:string): SolidPaint {
  const match=value.match(/^#([a-f0-9]{6})([a-f0-9]{2})?$/i)
  if (!match) throw Error('Invalid color '+value)
  const byte=(i:number)=>parseInt(match[1].slice(i,i+2),16)/255
  return { type:'SOLID', color:{r:byte(0),g:byte(2),b:byte(4)},
    opacity:match[2]?parseInt(match[2],16)/255:1 }
}

async function buildLibrary() {
  const page=figma.currentPage
  const kit=library(data)
  const existing=page.children.find(node=>node.getPluginData('shinyglass')==='kit')
  if (existing) {
    figma.viewport.scrollAndZoomIntoView([existing])
    figma.closePlugin('This page already has a shinyglass library.')
    return
  }
  // Resolve every font before adding anything to the document.
  const fonts=[...new Set(Object.values(typeScale).map(([,,font])=>font))]
  for (const style of fonts) await figma.loadFontAsync({family:'Inter',style})
  const styles={} as Record<Style,TextStyle>
  for (const key of Object.keys(typeScale) as Style[]) {
    const [size,height,style]=typeScale[key]
    const text=figma.createTextStyle()
    text.name='shinyglass/'+key
    text.fontName={family:'Inter',style}
    text.fontSize=size
    text.lineHeight={value:height,unit:'PIXELS'}
    styles[key]=text
  }
  const paints={} as Record<Mode, Record<Color,PaintStyle>>
  for (const mode of modes) {
    paints[mode]={} as Record<Color,PaintStyle>
    for (const color of Object.keys(data.palettes[mode]) as Color[]) {
      const style=figma.createPaintStyle()
      style.name='shinyglass/'+mode+'/'+color
      style.paints=[parsePaint(data.palettes[mode][color])]
      paints[mode][color]=style
    }
  }
  const parentOffset=page.children.reduce((right,n)=>Math.max(right,n.x+n.width+100),0)
  const board=figma.createFrame()
  board.name='shinyglass / Components'
  board.x=parentOffset
  board.y=0
  board.fills=[parsePaint('#e1e3ea')]
  board.resize(974,2400)
  board.clipsContent=false
  let fallback=false
  function place(parent:ChildrenMixin, node:SceneNode, x:number, y:number) {
    parent.appendChild(node)
    node.x=x
    node.y=y
  }
  async function textNode(parent:ChildrenMixin, mode:Mode, l:Extract<Layer,{kind:'text'}>) {
    const text=figma.createText()
    place(parent,text,l.x,l.y)
    await text.setTextStyleIdAsync(styles[l.style].id)
    text.characters=l.text
    text.name=l.text
    text.textAutoResize='NONE'
    text.resize(l.w,l.h)
    text.textAlignHorizontal=l.centered?'CENTER':'LEFT'
    text.textAlignVertical='CENTER'
    await text.setFillStyleIdAsync(paints[mode][l.color].id)
  }
  async function heading(title:string,x:number,y:number,w:number,style:Style='Heading') {
    const l=label(title,style,x,y,w)
    if (l.kind==='text') await textNode(board,'Light',l)
  }
  function finish(node:RectangleNode, mode:Mode, kind:Finish) {
    const dark=mode==='Dark', glass=kind==='glass'
    const shadow:DropShadowEffect={
      type:'DROP_SHADOW', visible:true, blendMode:'NORMAL',
      color:{r:0,g:0,b:0,a:dark?.22:glass?.085:.13},
      offset:{x:0,y:glass?4:1}, radius:glass?15:4, spread:0
    }
    if (!glass) { node.effects=[shadow]; return }
    const effect:GlassEffect={
      type:'GLASS', visible:true, lightIntensity:dark?.3:.65,
      lightAngle:-45, refraction:.55, depth:6, dispersion:.06, radius:14
    }
    try {
      node.effects=[effect,shadow]
      if (!node.effects.some(e=>e.type==='GLASS')) throw Error('Glass effect unavailable')
    } catch {
      node.effects=[{type:'BACKGROUND_BLUR',blurType:'NORMAL',visible:true,radius:24},shadow]
      fallback=true
    }
  }
  async function draw(part:Part,mode:Mode) {
    const component=figma.createComponent()
    component.name='Appearance='+mode+(part.state?', State='+part.state:'')
    component.description='Use '+part.helper+' in the Shiny app.'
    component.resize(part.w,part.h)
    component.fills=[]
    component.clipsContent=false
    for (const l of part.content) {
      if (l.kind==='text') await textNode(component,mode,l)
      else if (l.kind==='icon') {
        const node=figma.createNodeFromSvg(glyphSvg(data,mode,l))
        node.name=l.glyph
        place(component,node,l.x,l.y)
        node.resize(l.w,l.h)
        for (const child of node.findAll(n=>n.type==='VECTOR')) {
          if (child.type==='VECTOR' && child.strokes.length) {
            await child.setStrokeStyleIdAsync(paints[mode][l.color].id)
          }
        }
      } else {
        const rect=figma.createRectangle()
        place(component,rect,l.x,l.y)
        rect.name=l.name
        rect.resize(l.w,l.h)
        rect.cornerRadius=l.radius
        rect.cornerSmoothing=l.radius>=l.h/2?0:.6
        await rect.setFillStyleIdAsync(paints[mode][l.color].id)
        if (l.finish) finish(rect,mode,l.finish)
      }
    }
    return component
  }
  await heading('shinyglass',40,32,400,'Title')
  await heading('Light',70,86,300)
  await heading('Dark',534,86,300)
  const instances=new Map<Part,Record<Mode,ComponentNode>>()
  let top=150
  for (const name of new Set(kit.parts.map(p=>p.name))) {
    const parts=kit.parts.filter(p=>p.name===name)
    await heading(name,40,top,405)
    await heading(parts[0].helper,510,top,424,'Body')
    top+=38
    const nodes:ComponentNode[]=[]
    const spacing=parts[0].h+22
    for (const [index,part] of parts.entries()) {
      const columns={} as Record<Mode,ComponentNode>
      for (const [col,mode] of modes.entries()) {
        const node=await draw(part,mode)
        nodes.push(node)
        place(board,node,70+col*464,top+18+index*spacing)
        columns[mode]=node
      }
      instances.set(part,columns)
    }
    const set=figma.combineAsVariants(nodes,board)
    set.name='shinyglass/'+name
    set.x=40
    set.y=top
    set.fills=[]
    set.strokes=[]
    set.clipsContent=false
    set.resize(894,spacing*parts.length+14)
    nodes.forEach((node,index)=>{
      node.x=30+(index%2)*464
      node.y=18+Math.floor(index/2)*spacing
    })
    top+=set.height+28
  }
  board.resize(974,top+12)
  const screens:FrameNode[]=[]
  for (const [index,mode] of modes.entries()) {
    const screen=figma.createFrame()
    screen.name='Field guide / '+mode
    screen.resize(kit.width,kit.height)
    screen.x=board.x+board.width+80+index*(kit.width+40)
    screen.y=0
    screen.cornerRadius=38
    screen.cornerSmoothing=.6
    screen.clipsContent=true
    await screen.setFillStyleIdAsync(paints[mode].canvas.id)
    const art=figma.createNodeFromSvg(data.landscape)
    art.name='Mirror marsh'
    place(screen,art,0,0)
    art.rescale(kit.heroHeight/art.height)
    art.x=(kit.width-art.width)/2
    for (const {part,x,y} of kit.example) {
      const instance=instances.get(part)![mode].createInstance()
      place(screen,instance,x,y)
    }
    screens.push(screen)
  }
  board.setPluginData('shinyglass','kit')
  page.selection=screens
  figma.viewport.scrollAndZoomIntoView(screens)
  figma.closePlugin('Created the shinyglass library with '+(fallback?'background blur.':'glass effects.'))
}

buildLibrary().catch(error=>figma.closePlugin('Could not build the library. '+String(error)))
