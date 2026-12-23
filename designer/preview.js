(() => {
  const el = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  let current = 0;
  const places = [
    {name:'Mirror marsh',scene:'marsh',alt:'Sunset reflected on a quiet lake',distance:4.2,time:65,
      note:'Follow the boardwalk to the reeds. Look for herons at dusk.'},
    {name:'Red canyon',scene:'canyon',alt:'Sunlit cliffs rising above a winding river',distance:7.5,time:115,
      note:'Walk along the rim of the canyon. The river comes into view at the bend.'}
  ];
  const saved = new Set();
  function refresh() {
    const place=places[current];
    const miles=document.querySelector('input[value="mi"]').checked;
    el('name').textContent=place.name;
    el('view').src='engine/'+place.scene+'.svg';
    el('view').alt=place.alt;
    const distance=miles ? (place.distance/1.609344).toFixed(1)+' mi' : place.distance+' km';
    el('distance').textContent=distance+' · '+place.time+' min';
    el('note').textContent=place.note;
    el('note').hidden=!el('details').checked;
    el('save').setAttribute('aria-pressed',String(saved.has(current)));
  }
  el('save').addEventListener('click',()=>{
    if (saved.has(current)) saved.delete(current);
    else saved.add(current);
    refresh();
  });
  for (const id of ['previous','next','visit']) {
    el(id).addEventListener('click',()=>{
      current=(current + (id==='previous'?-1:1) + places.length)%places.length;
      refresh();
    });
  }
  for (const id of ['units','details']) el(id).addEventListener('change',refresh);

  const materials={
    regular:'Keep related controls together on a floating surface.',
    clear:'Let artwork show through a short group of actions.',
    elevated:'Separate a menu or a sheet from the content below.',
    prominent:'Give one action visual priority.',
    content:'Keep charts and longer text on a steady surface.',
    subtle:'Set a group apart without drawing attention.',
    canvas:'Use the page background as a continuous base.',
    solid:'Give a dense plot an opaque background.',
    plain:'Keep an existing widget in charge of its own styling.'
  };
  for (const key of Object.keys(materials)) {
    el('material').add(new Option(key[0].toUpperCase()+key.slice(1),key));
  }
  function material() {
    const select=el('material');
    const key=select.value;
    const sample=el('sample');
    sample.dataset.sgMaterial=key;
    if (['plain','solid','content','canvas','subtle'].includes(key)) sample.dataset.glassNoRefract='true';
    else delete sample.dataset.glassNoRefract;
    el('samples').classList.toggle('neutral',key==='plain');
    el('material-name').textContent=select.selectedOptions[0].textContent;
    el('material-note').textContent=materials[key];
    el('material-code').textContent='glass_surface(..., material = "'+key+'")';
    window.shinyglass?._scheduleIos27?.();
  }
  el('material').addEventListener('change',material);
  material();

  function measure() {
    if (el('type').hidden) return;
    const metrics=el('metrics');
    metrics.replaceChildren();
    const show=(name,value)=>{
      const term=document.createElement('dt'), out=document.createElement('dd');
      term.textContent=name;
      out.textContent=value;
      metrics.append(term,out);
    };
    for (const [tag,label] of [['h1','Title'],['h2','Heading'],['h3','Subheading'],['p','Body'],['small','Small']]) {
      const style=getComputedStyle(document.querySelector('#type '+tag));
      show(label,style.fontSize+' · '+style.fontWeight+' weight');
    }
    const box=document.querySelector('#type .card');
    show('Card radius',getComputedStyle(box).borderTopLeftRadius);
    show('Padding',getComputedStyle(box.querySelector('.card-body')).paddingLeft);
    show('Type scale',getComputedStyle(document.documentElement).fontSize+' base');
  }
  function activate(tab) {
    tabs.forEach(item=>{
      const active=item===tab;
      item.setAttribute('aria-selected',String(active));
      item.tabIndex=active?0:-1;
      item.classList.toggle('active',active);
      const panel=el(item.getAttribute('aria-controls'));
      panel.classList.toggle('active',active);
      panel.hidden=!active;
    });
    window.scrollTo(0,0);
    measure();
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>activate(tab));
    tab.addEventListener('keydown',event=>{
      const go={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:tabs.length-1};
      if (!Object.hasOwn(go,event.key)) return;
      event.preventDefault();
      const next=tabs[(go[event.key]+tabs.length)%tabs.length];
      activate(next);
      next.focus();
    });
  });
  window.addEventListener('resize',measure);
  document.addEventListener('shinyglass:change',measure);
  window.addEventListener('shinyglass:preferences',measure);
})();
