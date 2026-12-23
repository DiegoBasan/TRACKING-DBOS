/* Órbita v4 · GESTOS: mantener presionado, deslizar, pellizcar, arrastrar, reordenar y teclado */
/* =========================================================
   REORDENAR (arrastrar ⠿ con el mouse)
   ========================================================= */
let DRAG=null;
function bindReorder(list){
  list.querySelectorAll('[data-grip]').forEach(g=>{
    g.addEventListener('pointerdown',e=>{
      e.stopPropagation();e.preventDefault();
      const row=g.closest('.row'),rows=[...list.querySelectorAll('.row')];
      const rects=rows.map(r=>r.getBoundingClientRect());
      DRAG={list,row,rows,rects,from:rows.indexOf(row),to:rows.indexOf(row),y0:e.clientY,h:rects[rows.indexOf(row)].height};
      row.classList.add('dragging');rows.forEach(r=>{if(r!==row)r.classList.add('shift')});
      g.setPointerCapture(e.pointerId);navigator.vibrate?.(10);
    });
    g.addEventListener('pointermove',e=>{
      if(!DRAG)return;const D=DRAG,dy=e.clientY-D.y0;
      D.row.style.transform=`translateY(${dy}px)`;
      const cy=D.rects[D.from].top+D.h/2+dy;
      let to=D.rects.findIndex(r=>cy<r.top+r.height/2);if(to<0)to=D.rows.length-1;
      if(to!==D.to){D.to=to;navigator.vibrate?.(5);
        D.rows.forEach((r,i)=>{if(r===D.row)return;let s=0;
          if(D.from<D.to&&i>D.from&&i<=D.to)s=-D.h;if(D.from>D.to&&i<D.from&&i>=D.to)s=D.h;
          r.style.transform=s?`translateY(${s}px)`:''})}
    });
    const end=()=>{
      if(!DRAG)return;const D=DRAG;DRAG=null;
      const ids=D.rows.map(r=>r.dataset.rid);const [m]=ids.splice(D.from,1);ids.splice(D.to,0,m);
      D.rows.forEach(r=>{r.style.transform='';r.classList.remove('dragging','shift')});
      if(D.from===D.to)return;
      const b=db.batch();
      ids.forEach((id,i)=>{const a=ACTS.find(x=>x.id===id);if(a){a.orden=(i+1)*10;b.set(COL.doc(id),{orden:a.orden},{merge:true})}});
      render();b.commit().catch(e=>toast('Error: '+e.message));
    };
    g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
  });
}

/* Mueve la tarea conservando su duración */
function moverActividad(a,nuevoInicio){
  const shift=dd(a.inicio,nuevoInicio);
  cambiarFechas(a,nuevoInicio,Y(addD(P(a.fin),shift)));
}
/* Cambia la hora (mismo campo hora/horaFin que usa Entrada). En Notion también se manda al Task Tracker */
function cambiarHora(a,hora,horaFin){
  hora=hora||'';horaFin=hora?(horaFin||''):'';if(horaFin&&horaFin<=hora)horaFin='';
  if((a.hora||'')===hora&&(a.horaFin||'')===horaFin)return;
  saveAct({...a,hora,horaFin},stOf(a.id),a.id,true);
  toast(hora?'Hora: '+hhmm(hora)+(horaFin?'–'+hhmm(horaFin):''):'Sin hora');
  if(srcOf(a)==='notion'&&a.notionId)
    fetch(FN+'notion-fecha',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notionId:a.notionId,inicio:a.inicio,fin:a.fin,hora,horaFin})})
      .then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error)}).catch(e=>toast('Notion no se actualizó: '+e.message));
}
/* Cambia inicio/fin: Notion (vía Worker, con vista optimista) o tareas propias (Firestore) */
function cambiarFechas(a,inicio,fin,quiet){
  if(srcOf(a)==='notion'){
    const up=x=>x.id===a.id?{...x,inicio,fin}:x;
    RAW=RAW.map(up);applyFilter();if(!quiet)render();
    fetch(FN+'notion-fecha',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notionId:a.notionId,inicio,fin,hora:a.hora||'',horaFin:a.horaFin||''})})
      .then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error);if(!quiet)toast('Movida en Notion a '+(inicio===fin?sh(inicio):sh(inicio)+' – '+sh(fin)),()=>{const x=ACTS.find(y=>y.id===a.id);if(x)cambiarFechas(x,a.inicio,a.fin)})})
      .catch(e=>{RAW=RAW.map(x=>x.id===a.id?a:x);applyFilter();render();toast('No se pudo mover: '+e.message)});
    return;
  }
  const o={i:a.inicio,f:a.fin};
  saveAct({...a,inicio,fin},stOf(a.id),null,true);
  if(quiet)return;
  toast(inicio===fin?'Movida a '+(relDia(inicio)||sh(inicio)).toLowerCase():sh(inicio)+' – '+sh(fin),()=>{const x=ACTS.find(y=>y.id===a.id);if(x)cambiarFechas(x,o.i,o.f)});
}

/* =========================================================
   MANTENER PRESIONADO → MENÚ RADIAL VERTICAL
   Celular: mantén, desliza ↑/↓ y suelta. Compu: clic derecho = menú; mantener y arrastrar = mover de día
   ========================================================= */
let LP=null;const SEL=new Set();
function opciones(a){
  const s=status(a),o=[];
  o.push({t:'Hecha',k:'Completada',i:'check'},{t:'En curso',k:'En curso',i:'orbe'},{t:'Pendiente',k:'Pendiente',i:'circle'});
  o.forEach(x=>{x.on=x.k===s;x.f=()=>{if(!x.on)setState(a,x.k)}});
  if(a.fin!==TODAY||a.inicio!==TODAY)o.push({t:'Pasar a hoy',i:'target',f:()=>moverActividad(a,TODAY)});
  const m=Y(addD(P(TODAY),1));if(a.inicio!==m)o.push({t:'Pasar a mañana',i:'luego',f:()=>moverActividad(a,m)});
  o.push({t:'Enfocar',i:'foco',f:()=>openFoco(a.id)});
  return o;
}
/* Una escucha para todas las tareas (antes eran dos por tarea) */
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest?.('#view [data-lp]');if(!el||e.button>0||e.target.closest('[data-grip],[data-ok],[data-tg]'))return;
  if(el.dataset.rid)desliza(el,e);
  if(S.selMode){LP={el,id:el.dataset.lp,x0:e.clientX,y0:e.clientY,active:false,pick:true,timer:0};return}
  if(fino()&&el.classList.contains('bar')){const edge=barEdge(el,e);if(edge){lpResize(el,e,edge);return}}
  LP={el,id:el.dataset.lp,x0:e.clientX,y0:e.clientY,active:false,timer:setTimeout(lpActivate,fino()?220:320)};el.classList.add('pressing');
});
document.addEventListener('contextmenu',e=>{
  const el=e.target.closest?.('#view [data-lp]');if(!el)return;e.preventDefault();if(!fino())return;
  lpCancel();LP={el,id:el.dataset.lp,x0:e.clientX,y0:e.clientY,active:false,click:true};lpActivate();
  if(!LP)return;const L=LP;
  L.bub.querySelectorAll('.lpi').forEach((x,i)=>{x.onmouseenter=()=>L.bub.querySelectorAll('.lpi').forEach((y,k)=>y.classList.toggle('on',k===i));x.onclick=()=>{lpClose();L.ops[i].f()}});
  L.ov.onclick=lpClose;L.ov.oncontextmenu=ev=>{ev.preventDefault();lpClose()};
});
function lpClose(){if(!LP)return;LP.bub?.remove();LP.ov?.remove();LP.el.classList.remove('pressing');LP=null}
function lpCancel(){if(!LP)return;clearTimeout(LP.timer);LP.el.classList.remove('pressing');LP=null}
/* Día bajo el puntero, en cualquier vista (celda del mes, columna de la semana o de 3 días) */
function dayAt(x,y){return document.elementsFromPoint(x,y).find(el=>el.dataset&&el.dataset.dia)||null}
/* Asas: en los extremos de una barra (compu) se arrastra para extender o acortar */
const barEdge=(el,e)=>{const r=el.getBoundingClientRect();if(r.width<24)return null;if(e.clientX-r.left<=8)return'l';if(r.right-e.clientX<=8)return'r';return null};
let HOVB=null;
document.addEventListener('pointermove',e=>{
  if(LP||!fino())return;
  const b=e.target.closest?.('.bar[data-lp]')||null,edge=b&&barEdge(b,e)?b:null;
  if(HOVB&&HOVB!==edge)HOVB.classList.remove('edge');if(edge)edge.classList.add('edge');HOVB=edge;
},{passive:true});
function lpResize(el,e,edge){
  const a=ACTS.find(x=>x.id===el.dataset.lp);if(!a||a.fuente==='elia'){toast('Esta tarea no se puede extender aquí');return}
  LP={el,id:a.id,a,x0:e.clientX,y0:e.clientY,active:true,resize:edge,timer:null};el.classList.add('resizing');
}
function lpActivate(){
  if(!LP)return;
  const a=ACTS.find(x=>x.id===LP.id);if(!a||a.fuente==='elia'){lpCancel();return}
  LP.active=true;LP.a=a;navigator.vibrate?.(12);
  if(!LP.click&&fino()){
    LP.drag=true;LP.el.classList.add('dragging');
    const g=LP.el.cloneNode(true);g.classList.remove('pressing','dragging');g.classList.add('dghost');
    g.style.width=Math.min(300,LP.el.offsetWidth)+'px';g.style.left=LP.x0+'px';g.style.top=LP.y0+'px';document.body.append(g);LP.ghost=g;return;
  }
  const ops=LP.ops=opciones(a),cur=Math.max(0,ops.findIndex(o=>o.on));LP.cur=cur;LP.sel=cur;
  const ov=document.createElement('div');ov.className='lpov';const b=document.createElement('div');b.className='lpb';b.style.setProperty('--c',colorOf(a));
  b.innerHTML=`<div class="lpt">${esc(a.titulo)}</div>`+ops.map((o,i)=>`${i===3?'<hr>':''}<div class="lpi ${o.on?'es':''} ${i===cur&&!LP.click?'on':''}">${ic(o.i)}<span>${o.t}</span></div>`).join('');
  document.body.append(ov,b);
  const h=b.offsetHeight,w=b.offsetWidth,it=b.querySelectorAll('.lpi')[cur],iy=it.offsetTop+it.offsetHeight/2;
  /* El menú se acomoda para que la opción actual quede justo arriba del dedo, sin taparla */
  const top=LP.click?LP.y0:LP.y0-74-iy;
  b.style.top=Math.max(10,Math.min(top,innerHeight-h-10))+'px';b.style.left=Math.max(10,Math.min(LP.click?LP.x0:LP.x0-w/2,innerWidth-w-10))+'px';
  LP.bub=b;LP.ov=ov;
}
function lpMove(e){
  if(!LP||LP.click)return;const dx=e.clientX-LP.x0,dy=e.clientY-LP.y0;
  if(!LP.active){if(Math.hypot(dx,dy)>10)lpCancel();return}
  if(LP.resize||LP.drag){
    if(LP.drag){LP.ghost.style.left=e.clientX+'px';LP.ghost.style.top=e.clientY+'px'}
    const dEl=dayAt(e.clientX,e.clientY);if(dEl!==LP.over){LP.over?.classList.remove('dropover');LP.over=dEl;dEl?.classList.add('dropover')}return;
  }
  const sel=Math.max(0,Math.min(LP.ops.length-1,LP.cur+Math.round(dy/34)));
  if(sel!==LP.sel){LP.sel=sel;navigator.vibrate?.(6);LP.bub.querySelectorAll('.lpi').forEach((x,i)=>x.classList.toggle('on',i===sel))}
}
function lpEnd(e){
  if(!LP||LP.click)return;const L=LP;clearTimeout(L.timer);L.el.classList.remove('pressing');LP=null;
  if(L.pick){if(e.type==='pointerup'&&Math.hypot(e.clientX-L.x0,e.clientY-L.y0)<9){SEL.has(L.id)?SEL.delete(L.id):SEL.add(L.id);render()}return}
  if(L.resize){
    L.el.classList.remove('resizing');L.over?.classList.remove('dropover');const n=dayAt(e.clientX,e.clientY)?.dataset.dia;
    if(n){let i=L.a.inicio,f=L.a.fin;if(L.resize==='r')f=n<i?i:n;else i=n>f?f:n;if(i!==L.a.inicio||f!==L.a.fin)cambiarFechas(L.a,i,f)}return;
  }
  if(L.drag){L.ghost.remove();L.el.classList.remove('dragging');L.over?.classList.remove('dropover');const n=dayAt(e.clientX,e.clientY)?.dataset.dia;if(n&&n!==L.a.inicio)moverActividad(L.a,n);return}
  if(L.active){L.bub.remove();L.ov.remove();if(L.sel!==L.cur)L.ops[L.sel].f()}
  else if(e.type==='pointerup'&&Math.hypot(e.clientX-L.x0,e.clientY-L.y0)<9)openDetail(L.id);
}
document.addEventListener('pointermove',lpMove,{passive:true});
document.addEventListener('pointerup',lpEnd);
document.addEventListener('pointercancel',()=>{if(LP&&(LP.active||LP.click))return;lpCancel()});
/* Solo se detiene el scroll mientras el menú de una tarea está abierto; deslizar filas y pellizcar los resuelve touch-action en el CSS */
$('view').addEventListener('touchmove',e=>{if(LP&&LP.active)e.preventDefault()},{passive:false});

/* =========================================================
   DESLIZAR UNA FILA: → hecha · ← mañana
   ========================================================= */
let DSL=null,ZW=0;
function desliza(row,e){if(e.pointerType==='mouse'||S.selMode)return;const a=ACTS.find(x=>x.id===row.dataset.rid);if(a&&a.fuente!=='elia')DSL={row,a,x:e.clientX,y:e.clientY,on:false,dx:0}}
document.addEventListener('pointermove',e=>{
  if(!DSL||(LP&&LP.active))return;const D=DSL,dx=e.clientX-D.x,dy=e.clientY-D.y;
  if(!D.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){DSL=null;return}if(Math.abs(dx)<14)return;D.on=true;lpCancel();D.row.classList.add('dsz')}
  const w=D.row.offsetWidth,lim=w*.3;D.dx=Math.abs(dx)>lim?Math.sign(dx)*(lim+(Math.abs(dx)-lim)*.35):dx;
  D.row.querySelector('.rin').style.transform=`translateX(${D.dx}px)`;const ya=Math.abs(dx)>lim;
  if(ya!==D.ya){D.ya=ya;navigator.vibrate?.(ya?10:4)}
  D.row.classList.toggle('di',dx>0);D.row.classList.toggle('dd',dx<0);D.row.classList.toggle('ya',ya);
},{passive:true});
const finDsl=e=>{if(!DSL)return;const D=DSL;DSL=null;if(!D.on)return;D.row.querySelector('.rin').style.transform='';
  setTimeout(()=>D.row.classList.remove('dsz','di','dd','ya'),200);
  if(e.type==='pointerup'&&D.ya)setTimeout(()=>D.dx>0?terminar(D.a.id):moverActividad(D.a,Y(addD(P(TODAY),1))),120)};
document.addEventListener('pointerup',finDsl);document.addEventListener('pointercancel',finDsl);

/* =========================================================
   DESLIZAR LA PANTALLA (cambia de día, semana o mes) Y PELLIZCAR (acerca o aleja el tiempo)
   ========================================================= */
const ZOOMS=['foco','sem','mes','full'];let TG=null;
addEventListener('touchstart',e=>{
  if(!e.target.closest?.('#view'))return;
  if(e.touches.length===2&&S.view==='cal'){const[a,b]=e.touches;TG={p:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};lpCancel();return}
  const t=e.touches[0];TG=e.target.closest('[data-desliza],.chips,.vac,input,textarea,.post,.side,.stp')&&!e.target.closest('.stira')?null:{x:t.clientX,y:t.clientY,t:Date.now()};
},{passive:true});
addEventListener('touchmove',e=>{
  if(!TG||!TG.p||e.touches.length!==2)return;
  const[a,b]=e.touches,k=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/TG.p,i=ZOOMS.indexOf(S.cmode);
  if(k>1.28&&i>0){TG=null;navigator.vibrate?.(14);zoom(ZOOMS[i-1])}else if(k<.78&&i<3){TG=null;navigator.vibrate?.(14);zoom(ZOOMS[i+1])}
},{passive:true});
addEventListener('touchend',e=>{
  if(!TG||TG.p||(LP&&LP.active)){TG=null;return}const t=e.changedTouches[0],dx=t.clientX-TG.x,dy=t.clientY-TG.y,dt=Date.now()-TG.t;TG=null;
  if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*2&&dt<600)mover(dx<0?1:-1);
},{passive:true});
addEventListener('gesturestart',e=>e.preventDefault());
addEventListener('wheel',e=>{if(!e.ctrlKey||S.view!=='cal')return;e.preventDefault();if(ZW)return;ZW=setTimeout(()=>{ZW=0},450);const i=ZOOMS.indexOf(S.cmode),n=i+(e.deltaY>0?1:-1);if(n>=0&&n<4)zoom(ZOOMS[n])},{passive:false});

/* =========================================================
   TECLADO
   ========================================================= */
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(LP&&LP.click)lpClose();else if($('foco').classList.contains('show'))cerrarFoco();else if($('sheet').classList.contains('show'))closeSheet();else if(S.selMode){S.selMode=false;SEL.clear();render()}return}
  const ae=document.activeElement;if(ae&&(/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)||ae.isContentEditable)||e.ctrlKey&&e.key!=='k'||e.metaKey&&e.key!=='k'||e.altKey)return;
  if($('sheet').classList.contains('show')||$('foco').classList.contains('show'))return;
  const k=e.key,go=f=>{e.preventDefault();f()};
  if(k==='/'||k==='k'&&(e.ctrlKey||e.metaKey)||k==='F'&&e.shiftKey)return go(()=>openCaptura());
  if(k==='n'||k==='N'||k==='A'&&e.shiftKey)return go(()=>openCaptura(S.sel));
  if(k==='h')return go(()=>ir('hoy'));if(k==='p')return go(()=>ir('plan'));if(k==='r')return go(()=>ir('rit'));if(k==='c')return go(()=>ir('caj'));
  if(k==='t')return go(()=>{selDia(TODAY);S.jump=true;render()});
  if('12345'.includes(k)&&k)return go(()=>zoom([...ZOOMS,'list'][+k-1]));
  if(k==='ArrowLeft')return go(()=>mover(-1));if(k==='ArrowRight')return go(()=>mover(1));
  if(k==='?')return go(openAtajosTeclado);
});
