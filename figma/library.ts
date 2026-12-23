// The same vector geometry drives the Figma components and both standalone
// examples. Coordinates are CSS pixels at the default 16 px base type size.
type Mode = 'Light' | 'Dark'
type Color = 'paper' | 'canvas' | 'ink' | 'muted' | 'tint' | 'rule' | 'track' |
  'plate' | 'chrome' | 'switch-on' | 'switch-track' | 'white' | 'accent' | 'action'
type Palette = Record<Color, string>
interface KitData {
  palettes: Record<Mode, Palette>
  icons: Record<string, string>
  landscape: string
  cardRadius: number
  bar: number
}
declare const data: KitData

const typeScale = {
  Title: [30, 36, 'Bold'],
  Heading: [20, 26, 'Semi Bold'],
  Body: [16, 22, 'Regular'],
  Action: [16, 22, 'Semi Bold'],
  Label: [14, 20, 'Regular'],
  Segment: [14, 20, 'Semi Bold'],
  Tab: [11, 14, 'Semi Bold'],
} as const
type Style = keyof typeof typeScale
type Finish = 'glass' | 'selected'
type LayerBounds = { x:number, y:number, w:number, h:number }
type Layer = LayerBounds & (
  { kind:'plate', radius:number, color:Color, finish?:Finish, name:string } |
  { kind:'icon', glyph:string, color:Color } |
  { kind:'text', text:string, style:Style, color:Color, centered:boolean }
)
interface Part {
  name: string
  helper: string
  w: number
  h: number
  content: Layer[]
  state?: string
}
interface Placement { part: Part, x:number, y:number }

const plate = (name:string, x:number, y:number, w:number, h:number,
               radius:number, color:Color, finish?:Finish): Layer =>
  ({kind:'plate', name, x, y, w, h, radius, color, finish})
const icon = (glyph:string, x:number, y:number, w=22, color:Color='ink'): Layer =>
  ({kind:'icon', glyph, x, y, w, h:w, color})
const label = (text:string, style:Style, x:number, y:number, w:number,
               color:Color='ink', centered=false): Layer =>
  ({kind:'text', text, style, x, y, w, h:typeScale[style][1], color, centered})

function library(input:KitData) {
  const {bar,cardRadius} = input
  const parts: Part[] = []
  const example: Placement[] = []
  function add(name:string, helper:string, w:number, h:number, content:Layer[], state?:string) {
    const part={name, helper, w, h, content, state}
    parts.push(part)
    return part
  }
  function place(part:Part, x:number, y:number) { example.push({part, x, y}) }
  place(add('Back','glass_navigation_stack()',bar,bar,[
    plate('Backplate',0,0,bar,bar,bar/2,'chrome','glass'),icon('back',11,11)
  ]),16,18)
  place(add('Toolbar','glass_toolbar()',bar*3,bar,[
    plate('Action group',0,0,bar*3,bar,bar/2,'chrome','glass'),
    icon('heart',12,12,20),icon('share',bar+11,11),icon('more',2*bar+11,11)
  ]),390-16-3*bar,18)
  place(add('Summary','bslib::card()',358,160,[
    plate('Reading surface',0,0,358,160,cardRadius,'paper'),
    label('Mirror marsh','Title',20,17,318),
    icon('location',20,63,18,'muted'),label('4.2 km','Label',42,62,78,'muted'),
    icon('clock',124,63,18,'muted'),label('65 min','Label',148,62,132,'muted'),
    label('Follow the boardwalk to the reeds.','Body',20,96,318),
    label('Look for herons at dusk.','Body',20,118,318)
  ]),16,223)
  place(add('Search','glass_search_field()',358,bar,[
    plate('Field',0,0,358,bar,bar/2,'track'),icon('search',14,12,20,'muted'),
    label('Find a trail','Body',44,11,292,'muted')
  ]),16,399)
  for (const selected of [0,1]) {
    const picker=add('Segmented control','glass_segmented_control()',358,bar,[
      plate('Track',0,0,358,bar,bar/2,'track'),
      plate('Selection',3+176*selected,3,176,bar-6,(bar-6)/2,'plate','selected'),
      label('Kilometers',selected===0?'Segment':'Label',3,12,176,'ink',true),
      label('Miles',selected===1?'Segment':'Label',179,12,176,'ink',true)
    ],selected===0?'Kilometers':'Miles')
    if (!selected) place(picker,16,455)
  }
  for (const on of [true,false]) {
    const item=add('Switch','glass_switch()',358,62,[
      plate('Settings row',0,0,358,62,22,'paper'),
      label('Show trail notes','Body',18,20,248),
      plate('Track',290,16,50,30,15,on?'switch-on':'switch-track'),
      plate('Thumb',on?310:293,18.5,27,25,12.5,'white','selected')
    ],on?'On':'Off')
    if (on) place(item,16,511)
  }
  place(add('Slider','glass_slider()',358,90,[
    plate('Settings row',0,0,358,90,22,'paper'),
    label('Maximum distance','Body',18,13,230),
    label('12 km','Label',290,14,56,'muted'),
    plate('Track',20,57,318,6,3,'track'),plate('Value',20,57,190,6,3,'accent'),
    plate('Thumb',194,48,32,24,12,'white','selected')
  ]),16,585)
  place(add('Button','shiny::actionButton()',358,48,[
    plate('Prominent',0,0,358,48,24,'action'),
    label('View route','Action',0,13,358,'white',true)
  ]),16,695)
  for (let selected=0;selected<3;selected++) {
    const tabs=['Explore','Map','Saved']
    const layers:Layer[]=[
      plate('Tab bar',0,0,302,66,33,'chrome','glass'),
      plate('Selection',4+98*selected,4,98,58,29,'track')
    ]
    tabs.forEach((text,index)=>{
      const color=index===selected?'tint':'ink'
      layers.push(icon(['leaf','map','heart'][index],42+98*index,11,22,color),
        label(text,'Tab',4+98*index,39,98,color,true))
    })
    const part=add('Tab bar','glass_tabbar()',302,66,layers,tabs[selected])
    if (!selected) place(part,44,766)
  }
  add('Sheet','glass_bottom_sheet()',358,180,[
    plate('Sheet',0,0,358,180,32,'chrome','glass'),
    plate('Grabber',159,8,40,5,2.5,'muted'),
    label('Trail options','Heading',22,28,272), icon('close',312,30,22),
    icon('map',22,80,20), label('Open map','Body',56,79,276),
    plate('Separator',56,117,278,1,0,'rule'),
    icon('share',22,135,20),label('Share route','Body',56,134,276)
  ])
  return {parts,example,width:390,height:854,heroHeight:203}
}

function glyphSvg(data:KitData, mode:Mode, layer:Extract<Layer,{kind:'icon'}>) {
  const path=data.icons[layer.glyph]
  if (!path) throw Error('Unknown outline '+layer.glyph)
  const stroke=data.palettes[mode][layer.color]
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+layer.w+'" height="'+layer.h+
    '" viewBox="0 0 24 24"><path stroke="'+stroke+'" fill="none" stroke-width="1.8" '+
    'stroke-linecap="round" stroke-linejoin="round" d="'+path+'"/></svg>'
}
