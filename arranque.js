/* Órbita v4 · ARRANQUE: botones fijos, ventana flotante, atajos y datos en vivo */
const VERSION='v5.0.0';
let LISTO=false;
applyTheme();
$('btnBuscar').onclick=()=>openCaptura();
$('btnCfg').onclick=$('rCfg').onclick=openSettings;
$('btnPanel').onclick=()=>{const n=document.body.classList.toggle('noside');LS.set('noside',n?'1':'0')};
document.body.classList.toggle('noside',LS.get('noside')==='1');
/* Ancho del panel lateral: se arrastra la línea entre calendario y panel */
{const w=LS.get('sideW');if(w)document.documentElement.style.setProperty('--sideW',w)}
document.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.sidegrip');if(!g)return;e.preventDefault();const sx=e.clientX,sw=g.parentElement.querySelector('.side').getBoundingClientRect().width;
  const mv=ev=>document.documentElement.style.setProperty('--sideW',Math.max(280,Math.min(640,sw-(ev.clientX-sx)))+'px');
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);LS.set('sideW',getComputedStyle(document.documentElement).getPropertyValue('--sideW').trim())};
  addEventListener('pointermove',mv);addEventListener('pointerup',up)});
/* Compu: alto de la barra para los encabezados pegajosos. En el celular es una medida fija del CSS */
{const f=()=>{if(isDesk())document.documentElement.style.setProperty('--topH',$('top').offsetHeight+'px');else document.documentElement.style.removeProperty('--topH')};f();addEventListener('resize',f,{passive:true})}

/* Notion: fuerza la sincronización */
async function traerNotion(b){b.disabled=true;b.classList.add('gira');
  try{const j=await(await fetch(FN+'notion-ahora',{method:'POST'})).json();if(!j.ok)throw new Error(j.error||'sin respuesta');toast(j.cambiadas?`Notion: ${j.cambiadas} cambio${j.cambiadas>1?'s':''}`:'Notion al día')}
  catch(e){toast('No se pudo actualizar: '+e.message)}b.disabled=false;b.classList.remove('gira')}
$('btnRefresh').onclick=()=>traerNotion($('btnRefresh'));

/* Ventana flotante de hoy (Chrome/Edge en la compu) */

const pipList=()=>enDia(TODAY).filter(a=>!hecha(a)).sort(byDia);
function pipRender(){if(PIP_W)pipPinta(PIP_W.document);if(ESCR)flotaSync()}
function pipPinta(d){const L=pipList(),h=L.map(a=>`<div class="pf ${barCls(a)}" data-id="${esc(a.id)}" style="--c:${colorOf(a)}"><span data-g title="Arrastra para ordenar">${ic('grip')}</span>${ic(iconOf(a),'ii')}<span class="tx">${a.hora?`<b class="bh">${hhmm(a.hora)}</b>`:''}${esc(a.titulo)}${mdots(a)}</span><button data-pok="${esc(a.id)}" class="okb" style="--v:${prog(a).pct}" aria-label="Terminar">${CHK}</button></div>`).join('')||'<p class="empty">Nada pendiente hoy</p>';
  const b=d.getElementById('pipBody');if(b&&b.dataset.h!==h){b.innerHTML=h;b.dataset.h=h}d.getElementById('pipN').textContent=L.length||''}
function applyOrden(ids){const b=db.batch();ids.forEach((id,k)=>{const a=ACTS.find(x=>x.id===id);if(a){a.orden=(k+1)*10;b.set(COL.doc(id),{orden:a.orden},{merge:true})}});
  b.commit().catch(e=>toast('Error: '+e.message));render();pipRender()}
/* Arrastrar dentro de la ventana flotante */
function pipDrag(w){const body=w.document.body;let D=null;
  body.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-g]');if(!g)return;e.preventDefault();D={row:g.closest('[data-id]')};D.row.style.opacity='.5'});
  body.addEventListener('pointermove',e=>{if(!D)return;const box=D.row.parentNode;let placed=false;
    for(const k of [...box.querySelectorAll('[data-id]')]){if(k===D.row)continue;const r=k.getBoundingClientRect();if(e.clientY<r.top+r.height/2){box.insertBefore(D.row,k);placed=true;break}}
    if(!placed)box.appendChild(D.row)});
  const up=()=>{if(!D)return;const row=D.row;D=null;row.style.opacity='';const ids=[...body.querySelectorAll('#pipBody [data-id]')].map(x=>x.dataset.id);applyOrden(ids)};
  body.addEventListener('pointerup',up);body.addEventListener('pointercancel',up)}
async function pipHoy(){
  if(ESCR)return flotaDia();
  if(PIP_W){PIP_W.close();PIP_W=null;return}
  if(!('documentPictureInPicture' in window)){toast('Tu navegador no tiene ventana flotante (usa Chrome o Edge en la compu)');return}
  const w=await documentPictureInPicture.requestWindow({width:250,height:420});
  const l=w.document.createElement('link');l.rel='stylesheet';l.href=new URL('estilos.css',location.href).href;w.document.head.append(l);
  Object.assign(w.document.documentElement.dataset,document.documentElement.dataset);w.document.title='Hoy';w.document.body.className='pip';
  w.document.body.innerHTML='<div class="piph">Hoy <b id="pipN"></b></div><div id="pipBody"></div>';
  w.document.body.addEventListener('click',e=>{const b=e.target.closest('[data-pok]');if(b)terminar(b.dataset.pok)});
  pipDrag(w);PIP_W=w;pipRender();w.addEventListener('pagehide',()=>{PIP_W=null});
}
$('btnPip').onclick=pipHoy;if(!ESCR&&!('documentPictureInPicture' in window))$('btnPip').hidden=true;
/* El minuto avanza: la órbita, "ahora" y lo que sigue se actualizan solos */
setInterval(()=>{pipRender();if(S.view==='hoy'&&!document.hidden&&!(LP||DSL||DRAG)&&!document.activeElement?.closest?.('#view input,#view textarea'))render()},60000);

// Link rápido para Atajos: …/TRACKING-DBOS/#nueva  (o #nueva-mia, #nueva-notion, #nueva-elia)
function linkRapido(){const h=location.hash.toLowerCase();if(!h.startsWith('#nueva'))return;
  const d={'#nueva-mia':'mine','#nueva-personal':'mine','#nueva-notion':'notion','#nueva-trabajo':'notion','#nueva-elia':'elia'}[h]||'mine';
  history.replaceState(null,'',location.pathname);
  const go=()=>openCaptura(TODAY,d);
  if(d==='elia'&&typeof eliaListo==='function'&&!eliaListo()){let n=0;const t=setInterval(()=>{if(eliaListo()||++n>16){clearInterval(t);go()}},250)}else setTimeout(go,400)}
addEventListener('hashchange',linkRapido);addEventListener('load',linkRapido);
function atajosBox(){const b=$('atBox');if(!b)return;let k='';try{k=localStorage.getItem('tracker-atajo')||''}catch(e){}
  b.innerHTML=`<p class="note" style="margin:0 0 8px">Agrega tareas desde un atajo sin abrir la app (Personal, Trabajo o Elia).${k?` Tu clave: <b style="user-select:all;-webkit-user-select:all">${esc(k)}</b>`:''}</p>
  <button class="big ${k?'ghost':''}" style="margin:0" data-atajo>${ic('sparkle')} ${k?'Actualizar conexión (Elia)':'Activar atajos'}</button>`;
  b.querySelector('[data-atajo]').onclick=async()=>{try{
    const body={clave:k||undefined};if(typeof E!=='undefined'&&E.user&&E.cid)Object.assign(body,{eliaRefresh:E.user.refreshToken,eliaUid:E.user.uid,eliaCid:E.cid});
    const j=await(await fetch(FN+'atajos-registrar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
    if(!j.ok)throw new Error(j.error);localStorage.setItem('tracker-atajo',j.clave);atajosBox();toast(j.elia?'Atajos listos (con Elia) ✓':'Atajos listos ✓ (conecta Elia para usarla)')}catch(e){toast('No se pudo: '+e.message)}}}
let NST=[];try{NST=JSON.parse(localStorage.getItem('tracker-nst')||'[]')}catch(e){}
const NST_COL={default:'#9b9a97',gray:'#9b9a97',brown:'#a0745b',orange:'#e0802f',yellow:'#d6a72b',green:'#4c9a6a',blue:'#3b82f6',purple:'#8b5cf6',pink:'#d4537e',red:'#e24b4a'};
async function cargarNST(){try{const j=await(await fetch(FN+'notion-estados')).json();if(j.ok&&j.opciones){NST=j.opciones;localStorage.setItem('tracker-nst',JSON.stringify(NST))}}catch(e){}return NST}
const nstChips=(cur,attr)=>NST.map(o=>`<button class="chip ${o.name===cur?'on':''}" ${attr}="${esc(o.name)}" style="--c:${statusHue(o.name,NST_COL[o.color]||'#9b9a97')}"><i class="dt"></i>${esc(o.name)}</button>`).join('');

setSync('busy');
agendaPing();
aHost('lista');
/* Primero se pinta lo último que se vio (al instante); Firestore lo pone al día en segundo plano */
{const a=antes('acts');if(Array.isArray(a)&&a.length)ingest(a);
  const r=antes('rutinas'),l=antes('rutlog'),c=antes('cumples');if(Array.isArray(r)&&!RUTS.length&&r.length){RUTS=r;LOG=l||{};RUT_READY=true}if(Array.isArray(c)&&!CUMS.length)CUMS=c}
render();
COL.where('fin','>=',Y(addD(new Date(),-120))).onSnapshot({includeMetadataChanges:true},snap=>{
  setSync(snap.metadata.hasPendingWrites?'busy':snap.metadata.fromCache&&!navigator.onLine?'off':'on');
  /* Avisos que solo confirman la sincronización no traen cambios: no se repinta */
  if(LISTO&&!snap.docChanges().length)return;
  LISTO=true;const L=snap.docs.map(d=>d.data());if(!L.length&&snap.metadata.fromCache)return;
  ingest(L);recuerda('acts',L);pide();
},err=>{setSync('off');toast('Firestore: '+err.message)});
POST_COL.orderBy('creado').onSnapshot(q=>{POSTS=q.docs.map(d=>({id:d.id,...d.data()}));refreshPosts()},()=>{});
NOTES_COL.orderBy('creado').onSnapshot(q=>{NOTES=q.docs.map(d=>({id:d.id,...d.data()}));refreshNotes()},()=>{});
ROOT.onSnapshot(d=>{VAPID=(d.exists&&d.data().vapidKey)||VAPID_DEFAULT},()=>{});
DEV.doc(DEVICE_ID).get().then(d=>{if(d.exists)DEVICE=d.data()}).catch(()=>{});
addEventListener('online',()=>setSync('on'));addEventListener('offline',()=>setSync('off'));
if('serviceWorker' in navigator&&location.protocol==='https:'){
  getReg().then(async reg=>{
    if(pushSupported()&&Notification.permission==='granted'){
      await new Promise(r=>setTimeout(r,1500));
      const token=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
      if(token&&(!DEVICE||DEVICE.token!==token)){await DEV.doc(DEVICE_ID).set({token,actualizado:TS()},{merge:true});DEVICE={...(DEVICE||{}),token}}
    }
  }).catch(()=>{});
  try{firebase.messaging().onMessage(m=>{const n=m.notification||m.data||{};toast((n.title?n.title+': ':'')+(n.body||''))})}catch(e){}
}
