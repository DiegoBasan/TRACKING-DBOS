/* Tracker para Windows · puente con la app (carpeta windows/).
   La app abre esta misma página; cada ventana flotante es un window.open('about:blank', clave) que la app convierte en
   ventana sin barra. Todas comparten estos datos, así que no abren otra conexión a Firebase.
   Fuera de la app ESCR es false y nada de esto corre. */
const ESCR=!!window.chrome?.webview;
const VENT=new Map();       // clave → {w, pinta, clase, fija}
let ESC_INFO={},ESC_PEND=null;
const aHost=(t,o={})=>{if(ESCR)window.chrome.webview.postMessage({t,...o})};
const claveDe=id=>'post_'+id;

function flota(k,o){
  let v=VENT.get(k);if(v&&!v.w.closed){aHost('enfocar',{k});return v}
  const w=window.open('about:blank',k,`popup=1,width=${o.w},height=${o.h}`);if(!w)return null;
  v={w,fija:true,...o,w};VENT.set(k,v);viste(k);
  /* Si el navegador cambia el documento en blanco después de abrirlo, se vuelve a vestir */
  [40,200,700].forEach(ms=>setTimeout(()=>{try{if(VENT.get(k)===v&&!w.closed&&w.document.body?.dataset.vf!==k)viste(k)}catch(e){}},ms));
  if(o.activa)aHost('enfocar',{k});
  return v;
}
/* Los estilos se copian ya leídos: la ventana sale vestida desde el primer cuadro y también sin internet */
let CSS_APP='';
const cssApp=()=>CSS_APP||(CSS_APP=[...document.styleSheets].flatMap(s=>{try{return[...s.cssRules].map(r=>r.cssText)}catch(e){return[]}}).join('\n').replace(/url\("?(fuentes\/[^")]+)"?\)/g,(_,u)=>`url(${new URL(u,location.href).href})`));
function viste(k){
  /* document.write deja el documento en modo estándar y con la dirección de la app, para que carguen estilos y letra */
  const v=VENT.get(k),d=v.w.document;
  d.open();d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${cssApp()}</style></head><body></body></html>`);d.close();
  d.title=v.titulo||'Tracker';Object.assign(d.documentElement.dataset,document.documentElement.dataset);
  d.body.dataset.vf=k;d.body.className='vf '+v.clase;
  d.body.innerHTML=v.html()+['n','s','e','w','ne','nw','se','sw'].map(x=>`<i class="vfr vfr-${x}" data-r="${x}"></i>`).join('');
  d.body.addEventListener('pointerdown',e=>{
    if(e.button)return;const r=e.target.closest('[data-r]');
    if(r){e.preventDefault();aHost('tam',{k,d:r.dataset.r});return}
    if(!e.target.closest('button,textarea,input,audio,[data-g],[data-nomueve]')){e.preventDefault();d.activeElement?.blur?.();aHost('mover',{k})}});
  d.body.addEventListener('click',e=>{const b=e.target.closest('[data-vx],[data-vp]');if(!b)return;
    if('vx' in b.dataset)aHost('cerrar',{k});else{v.fija=!v.fija;b.classList.toggle('on',v.fija);aHost('fijar',{k,on:v.fija})}});
  d.addEventListener('contextmenu',e=>{if(!e.target.closest('textarea,input'))e.preventDefault()});
  v.w.addEventListener('focus',()=>{if(d.activeElement?.tagName==='BUTTON')d.activeElement.blur()});
  v.monta?.(d,v);v.pinta?.(d,v);
}
const bFija=v=>`<button data-vp class="${v.fija?'on':''}" title="Siempre encima"><svg class="i" viewBox="0 0 24 24"><path d="M12 17v5M9 10.8V4h6v6.8l2.6 2.6c.5.5.8 1.1.8 1.8V17H5.6v-1.8c0-.7.3-1.3.8-1.8zM7.5 4h9"/></svg></button>`;
const bCierra=`<button data-vx title="Quitar del escritorio">${ic('x')}</button>`;

/* ---------- Post-it ---------- */
function flotaPost(id,activa){
  const p=POSTS.find(x=>x.id===id);if(!p)return;
  const v=flota(claveDe(id),{w:220,h:200,clase:'vf-post',titulo:'Post-it',activa,id,
    html(){return`<textarea spellcheck="false" placeholder="Escribe…"></textarea><div class="vfau" data-nomueve></div><div class="vfb"><button data-a="color" class="pcol" title="Cambiar color"></button><button data-a="voz" title="Nota de voz">${MIC_SVG}</button><button data-a="nuevo" title="Otro post-it">${ic('plus')}</button><span class="esp"></span>${bFija(this)}${bCierra}</div>`},
    monta(d){
      const t=d.querySelector('textarea');let r=0;const yo=()=>POSTS.find(x=>x.id===id);
      const guarda=()=>{clearTimeout(r);const q=yo();if(q&&q.texto!==t.value){q.texto=t.value;POST_COL.doc(id).set({texto:t.value},{merge:true}).catch(e=>toast('Error: '+e.message))}};
      t.oninput=()=>{clearTimeout(r);r=setTimeout(guarda,600)};t.onblur=guarda;d.defaultView.addEventListener('pagehide',guarda);
      t.onkeydown=e=>{listaEnter(e,t)};
      d.body.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;const q=yo();
        if(a==='color'&&q){q.color=POST_COLORS[(POST_COLORS.indexOf(q.color||POST_COLORS[0])+1)%POST_COLORS.length];POST_COL.doc(id).set({color:q.color},{merge:true});flotaSync()}
        if(a==='voz')toggleRec(id);if(a==='nuevo')flotaNuevoPost()});
      if(activa)setTimeout(()=>t.focus(),120);
    },
    pinta(d){
      const q=POSTS.find(x=>x.id===id);if(!q)return;const t=d.querySelector('textarea');if(!t)return;
      if(d.activeElement!==t&&t.value!==(q.texto||''))t.value=q.texto||'';
      const c=q.color||POST_COLORS[0];if(d.body.dataset.c!==c){d.body.dataset.c=c;d.body.style.setProperty('--pc',c);aHost('color',{k:claveDe(id),c})}
      const au=d.querySelector('.vfau'),h=q.audio?`<audio controls preload="none" src="${q.audio}"></audio>${q.transcripcion?`<small>${esc(q.transcripcion)}</small>`:''}`:'';if(au.dataset.n!==String(h.length)){au.dataset.n=h.length;au.innerHTML=h}
      d.querySelector('[data-a=voz]').classList.toggle('rec',!!(PREC&&PREC.id===id));
    }});
  return v;
}
function flotaNuevoPost(){const id='p'+Date.now().toString(36),c=POST_COLORS[0];POSTS.push({id,texto:'',color:c});refreshPosts();
  POST_COL.doc(id).set({texto:'',color:c,creado:Date.now()}).catch(e=>toast('Error: '+e.message));flotaPost(id,true)}

/* ---------- Mi día ---------- */
function flotaDia(){flota('dia',{w:270,h:420,clase:'vf-dia pip',titulo:'Mi día',
  html(){return`<div class="piph">Hoy <b id="pipN"></b><span class="esp"></span><span class="vfh"><button data-a="mas" title="Nueva tarea">${ic('plus')}</button>${bFija(this)}${bCierra}</span></div><div id="pipBody"></div>`},
  monta(d,v){pipDrag(v.w);aHost('color',{k:'dia',c:colorFondo()});
    d.body.addEventListener('click',e=>{const b=e.target.closest('[data-pok]');if(b)return terminar(b.dataset.pok);if(e.target.closest('[data-a=mas]'))return flotaCaptura();
      const r=e.target.closest('.pf');if(r&&!e.target.closest('[data-g]')){aHost('mostrar');openDetail(r.dataset.id)}});
    d.getElementById('pipBody').setAttribute('data-nomueve','')},
  pinta(d){pipPinta(d)}})}

/* ---------- Captura rápida ---------- */
function flotaCaptura(){
  let dest=LS.get('dest','mine');if(dest==='elia')dest='mine';
  flota('captura',{w:520,h:104,clase:'vf-cap',titulo:'Nueva tarea',activa:true,
  html(){return`<input placeholder="Dentista mañana 5pm…" autocomplete="off" spellcheck="false"><div class="vfp"><span></span><span class="esp"></span>${[['mine','Mías'],['notion','Notion']].map(([k,n])=>`<button data-d="${k}" style="--c:${ORIGIN[k]}"><i></i>${n}</button>`).join('')}</div>`},
  monta(d){const i=d.querySelector('input'),s=d.querySelector('.vfp span');let manual=false;aHost('color',{k:'captura',c:colorFondo()});
    const lee=()=>{const r=parseRapido(i.value,TODAY);if(r.sinFecha)r.inicio=r.fin=TODAY;if((r.dest==='mine'||r.dest==='notion')&&!manual)dest=r.dest;return r};
    const ve=()=>{const r=lee();s.textContent=i.value.trim()?`${r.titulo||'Sin título'} · ${cuandoTxt(r)}`:'Enter guarda, Esc cierra';d.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',b.dataset.d===dest))};
    i.oninput=ve;d.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{dest=b.dataset.d;manual=true;ve();i.focus()});
    d.addEventListener('keydown',async e=>{if(e.key==='Escape')return aHost('cerrar',{k:'captura'});if(e.key!=='Enter')return;e.preventDefault();
      const r=lee();if(!r.titulo||i.disabled)return;i.disabled=true;s.textContent='Guardando…';
      try{await crearRapida(r,dest);aHost('cerrar',{k:'captura'})}catch(x){i.disabled=false;s.textContent='No se pudo: '+x.message}});
    ve();setTimeout(()=>i.focus(),120)}})}

/* ---------- Enfoque ---------- */
function flotaFoco(){if(!FOC)return;const a=ACTS.find(x=>x.id===FOC.id);if(!a)return;$('foco').classList.remove('show');
  flota('foco',{w:300,h:76,clase:'vf-foc',titulo:'Enfoque',
  html(){return`<b class="vft"></b><span class="vfn">${esc(a.titulo)}</span><button data-a="go"></button><button data-a="ok" title="Ya quedó">${CHK}</button><button data-a="amp" title="Volver al tracker">${ic('x')}</button><i class="vfl"></i>`},
  monta(d){d.body.style.setProperty('--c',colorOf(a));aHost('color',{k:'foco',c:colorFondo()});
    d.body.addEventListener('click',e=>{const k=e.target.closest('[data-a]')?.dataset.a,f=$('foco');
      if(k==='go')f.querySelector('[data-fgo]').click();if(k==='ok')f.querySelector('[data-fok]').click();
      if(k==='amp'){f.classList.add('show');aHost('cerrar',{k:'foco'});aHost('mostrar')}})},
  pinta(d){if(!FOC)return;const t=d.querySelector('.vft');if(!t)return;t.textContent=$('fT0')?.textContent||'';const g=d.querySelector('[data-a=go]'),on=!!FOC.fin;
    if(g.dataset.on!==String(on)){g.dataset.on=on;g.title=on?'Pausar':'Empezar';g.innerHTML=on?'<svg class="i" viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>':'<svg class="i" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>'}
    d.body.style.setProperty('--v',$('foco').style.getPropertyValue('--v')+'%')}})}

/* ---------- Mantenerlas al día ---------- */
const colorFondo=()=>getComputedStyle(document.documentElement).getPropertyValue('--solid').trim();
function flotaSync(){
  if(!ESCR)return;
  if(ESC_PEND&&POSTS.length){const l=ESC_PEND;ESC_PEND=null;l.forEach(k=>flotaPost(k.slice(5)))}
  for(const[k,v]of VENT){if(v.w.closed){VENT.delete(k);continue}
    if(v.id&&POSTS.length&&!POSTS.some(p=>p.id===v.id)){aHost('cerrar',{k});continue}
    try{v.pinta?.(v.w.document,v)}catch(e){}}
}
function flotaTema(){
  if(!ESCR)return;const r=document.documentElement,cs=getComputedStyle(r),q=n=>cs.getPropertyValue(n).trim();
  for(const v of VENT.values())try{Object.assign(v.w.document.documentElement.dataset,r.dataset)}catch(e){}
  const corp=r.dataset.estilo==='corp';aHost('tema',{fondo:corp?q('--card'):q('--bg'),texto:q('--ink'),oscuro:r.dataset.theme==='dark'});
}
if(ESCR){
  document.documentElement.dataset.app='win';
  window.chrome.webview.addEventListener('message',({data:m})=>{
    if(m.t==='hola'){ESC_INFO=m;const l=m.abiertas||[];if(l.includes('dia'))flotaDia();ESC_PEND=l.filter(k=>k.startsWith('post_'));flotaSync()}
    if(m.t==='estado'){const v=VENT.get(m.k);if(v){v.fija=m.fija;v.w.document.querySelector('[data-vp]')?.classList.toggle('on',m.fija)}}
    if(m.t==='cerrada'){VENT.delete(m.k);if(m.k==='foco'&&FOC&&!$('foco').classList.contains('show'))$('foco').classList.add('show')}
    if(m.t==='cmd'){if(m.c==='post')flotaNuevoPost();if(m.c==='captura')flotaCaptura();if(m.c==='dia')flotaDia()}
  });
}
