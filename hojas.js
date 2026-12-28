/* Órbita v4 · HOJAS: captura, detalle, formulario, repaso, enfoque, vista y ajustes.
   En el celular suben desde abajo (al alcance del pulgar); en la compu se abren a la derecha sin tapar el calendario */
function openSheet(html,cls=''){const s=$('sheet'),ya=s.classList.contains('show');s.innerHTML='<div class="grab"></div>'+html;s.className='sheet '+cls+(ya?' show':'');if(!ya){s.scrollTop=0;ABRIO=Date.now();$('toast').classList.remove('show')}
  void s.offsetWidth;s.classList.add('show'); /* al momento: iPhone solo abre el teclado si el campo ya es visible en el toque */
  $('ov').classList.add('show');$('ov').classList.toggle('fuerte',/capta|repaso/.test(cls));document.body.classList.add('hoja');
  const c=s.querySelector('[data-close]');if(c)c.onclick=closeSheet}
function closeSheet(){if(document.activeElement?.closest?.('#sheet'))document.activeElement.blur();$('ov').classList.remove('show');$('sheet').classList.remove('show');document.body.classList.remove('hoja');if(typeof REG_OPEN!=='undefined')REG_OPEN=false;recMic?.stop?.()}
/* El mismo toque que abre la hoja no debe cerrarla ni oprimir algo dentro de ella */
let ABRIO=0;const recien=()=>Date.now()-ABRIO<320;
$('ov').onclick=()=>{if(!recien())closeSheet()};
$('sheet').addEventListener('click',e=>{if(recien()&&e.isTrusted){e.stopPropagation();e.preventDefault()}},true);
/* Celular: jala la hoja hacia abajo para cerrarla; y con el teclado abierto, la hoja se sube con él */
{let y0=null,dy=0;const s=$('sheet');
  s.addEventListener('touchstart',e=>{y0=!isDesk()&&(s.scrollTop<=0||e.target.closest('.grab,.shead'))&&!e.target.closest('input,textarea,select,.wheel,.mcg')?e.touches[0].clientY:null;dy=0},{passive:true});
  s.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>8&&s.scrollTop<=0){s.style.transition='none';s.style.transform=`translate(-50%,${dy}px)`}},{passive:true});
  s.addEventListener('touchend',()=>{if(y0==null)return;s.style.transition=s.style.transform='';if(dy>110&&s.scrollTop<=0)closeSheet();y0=null});
  const vv=window.visualViewport;if(vv){const f=()=>document.documentElement.style.setProperty('--tec',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px');vv.addEventListener('resize',f);vv.addEventListener('scroll',f)}}
const cabeza=(t,der='',ico='x')=>`<div class="shead"><button class="rnd" data-close aria-label="Cerrar">${ic(ico)}</button><h3>${t}</h3>${der||'<span class="hue"></span>'}</div>`;

/* =========================================================
   CAPTURA: un solo campo para crear (entiende fechas y horas) y para buscar
   ========================================================= */
const norm2=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
let recMic=null;
const cuandoTxt=r=>(relDia(r.inicio)||sh(r.inicio)).toLowerCase()+(r.hora?' '+hhmm(r.hora):'');
/* Guarda lo que entendió parseRapido en Mías, Notion o Elia */
async function crearRapida(r,dest){
  LS.set('dest',dest);const cu=cuandoTxt(r);
  if(dest==='notion'){const j=await(await fetch(FN+'notion-crear',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({titulo:r.titulo,inicio:r.inicio,fin:r.fin,hora:r.hora,horaFin:r.horaFin,status:'HOY',notas:''})})).json();if(!j.ok)throw new Error(j.error);toast(`En Notion para ${cu}`)}
  else if(dest==='elia'){await eliaCrearEvento({title:r.titulo,type:'plan',date:r.inicio,endDate:r.fin,allDay:!r.hora,time:r.hora,endTime:r.horaFin,repeat:'no',place:'',note:'',remind:['7d','1d','0d','1h']});toast(`En Nuestros Planes para ${cu}`)}
  else{const id='A'+Date.now().toString(36).toUpperCase();const o=Object.fromEntries(FIELDS.map(k=>[k,'']));saveAct({...o,id,titulo:r.titulo,inicio:r.inicio,fin:r.fin,estado:'Pendiente',tipo:'simple',hora:r.hora,horaFin:r.horaFin,alarma:r.alarma},[],null,true);toast(`Agregada para ${cu}`,()=>borrar(id,true))}
}
function openCaptura(dia,preDest){
  const ELIA_OK=typeof eliaListo==='function'&&eliaListo();
  let dest=preDest||LS.get('dest','mine');if(dest==='elia'&&!ELIA_OK)dest='mine';let manual=!!preDest;
  const base=dia&&dia>=TODAY?dia:TODAY,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  openSheet(`<div class="cbx"><div class="cres" id="cRes"></div>
    <div class="cprev" id="cPrev"></div>
    <div class="cin"><textarea id="cIn" rows="1" placeholder="${base===TODAY?'Dentista mañana 5pm…':'¿Qué hay el '+sh(base)+'?'}" enterkeyhint="done" autocomplete="off"></textarea>${SR?`<button class="cmic" id="cMic" aria-label="Dictar">${ic('mic')}</button>`:''}</div>
    <div class="cbar"><div class="cdest">${[['mine','Mías'],['notion','Notion']].concat(ELIA_OK?[['elia','Elia']]:[]).map(([k,n])=>`<button data-cd="${k}" style="--c:${ORIGIN[k]}"><i></i>${n}</button>`).join('')}</div><button class="tb" id="cMas" aria-label="Más opciones" title="Más opciones">${ic('sliders')}</button><button class="cok" id="cOk" aria-label="Guardar">${ic('send')}</button></div></div>`,'capta');
  const s=$('sheet'),inp=$('cIn');
  const lee=()=>{const r=parseRapido(inp.value,TODAY);if(r.sinFecha){r.inicio=r.fin=base}if(r.dest&&(r.dest!=='elia'||ELIA_OK)&&!manual)dest=r.dest;return r};
  const pinta=()=>{
    inp.style.height='auto';inp.style.height=Math.min(140,inp.scrollHeight)+'px';
    const r=lee(),t=inp.value.trim(),cat=detectCat(r.titulo),ico=detectIcon(r.titulo)||CATS[cat].i;
    s.querySelectorAll('[data-cd]').forEach(b=>b.classList.toggle('on',b.dataset.cd===dest));
    $('cPrev').innerHTML=t?`<span class="ico cn" style="--c:${dest==='mine'?CATS[cat].c:ORIGIN[dest]}">${ic(ico)}</span><span class="ct"><b>${esc(r.titulo||'Sin título')}</b><small><em>${r.inicio===r.fin?cap(relDia(r.inicio)?relDia(r.inicio)+' · '+sh(r.inicio):DIAS[P(r.inicio).getDay()]+' '+sh(r.inicio)):sh(r.inicio)+' – '+sh(r.fin)}</em>${r.hora?`<em>${hhmm(r.hora)}${r.horaFin?'–'+hhmm(r.horaFin):''}</em>`:''}${r.alarma?'<em class="mal">Alarma</em>':''}${dest==='mine'?`<em>${CATS[cat].n}</em>`:''}</small></span>`
      :`<p class="note">Escribe normal: <b>“Junta con Javi lunes 9am”</b>, <b>“Viaje del 5 al 8 de enero”</b>. También busca entre tus tareas.</p>`;
    $('cOk').disabled=!r.titulo;
    /* Búsqueda en todo (Notion, mías y Elia), sin importar los filtros */
    const q=norm2(t),pal=norm2(r.titulo).split(' ').filter(x=>x.length>2);
    const res=q.length<2?[]:RAW.concat(ELIA).map(a=>{const n=norm2(a.titulo+' '+(a.notas||''));return{a,p:n.includes(q)?2:pal.length&&pal.every(w=>n.includes(w))?1:0}}).filter(x=>x.p).sort((x,y)=>y.p-x.p||Math.abs(dd(TODAY,x.a.inicio))-Math.abs(dd(TODAY,y.a.inicio))).slice(0,isDesk()?8:5);
    $('cRes').innerHTML=res.map(({a})=>`<button data-qid="${esc(a.id)}" class="${hecha(a)?'x':''}" style="--c:${colorOf(a)}"><i></i><span>${esc(a.titulo)}</span><small>${relDia(a.inicio)||sh(a.inicio)}</small></button>`).join('');
  };
  const guarda=async()=>{
    const r=lee();if(!r.titulo){inp.focus();return}const b=$('cOk');b.disabled=true;
    try{await crearRapida(r,dest);closeSheet()}catch(e){b.disabled=false;toast('No se pudo: '+e.message)}
  };
  inp.oninput=pinta;inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();guarda()}};
  $('cOk').onclick=guarda;
  $('cMas').onclick=()=>{const r=lee();openForm(null,r.inicio,dest,{titulo:r.titulo,inicio:r.inicio,fin:r.fin,hora:r.hora,horaFin:r.horaFin,alarma:r.alarma})};
  s.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{dest=b.dataset.cd;manual=true;pinta();inp.focus()});
  $('cRes').onclick=e=>{const b=e.target.closest('[data-qid]');if(b)irATarea(b.dataset.qid)};
  if(SR)$('cMic').onclick=()=>{if(recMic){recMic.stop();return}const r=recMic=new SR();r.lang='es-MX';r.interimResults=true;$('cMic').classList.add('rec');
    r.onresult=e=>{inp.value=[...e.results].map(x=>x[0].transcript).join('');pinta()};r.onend=()=>{recMic=null;$('cMic')?.classList.remove('rec')};r.onerror=()=>toast('No pude escuchar');try{r.start()}catch(_){recMic=null}};
  pinta();inp.focus();setTimeout(()=>inp.focus(),80);
}
/* Lleva a la tarea en el plan y la resalta; si está oculta por un filtro, abre su detalle */
function irATarea(id){
  const a=RAW.concat(ELIA).find(x=>x.id===id);if(!a)return;closeSheet();
  if(!ACTS.some(x=>x.id===id)){ACTS.push(a);openDetail(id);applyFilter();return}
  selDia(a.inicio);S.view=S.plan='cal';if(S.cmode==='full')S.cmode='mes';S.hl=id;S.hlScroll=true;render();setTimeout(()=>{S.hl=null;document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'))},3200);
}
function borrar(id,quieto){
  const a=RAW.concat(ACTS).find(x=>x.id===id),st=stOf(id).map(x=>({...x}));ACTS=ACTS.filter(x=>x.id!==id);RAW=RAW.filter(x=>x.id!==id);STAGES=STAGES.filter(x=>x.actividadId!==id);render();
  COL.doc(id).delete().then(()=>{agendaPing();if(!quieto)toast('Tarea eliminada',()=>saveAct(a,st,null,true))}).catch(e=>toast('Error: '+e.message));
}

/* =========================================================
   REPASO: lo atrasado, una por una
   ========================================================= */
function openRepaso(){
  let L=lateList().sort((a,b)=>b.fin.localeCompare(a.fin)).map(a=>a.id),tot=L.length,i=0;if(!tot){toast('Nada atrasado');return}
  const sig=()=>{i++;pinta()};
  const pinta=()=>{
    const a=ACTS.find(x=>x.id===L[i]);
    if(i>=tot){openSheet(`<div class="rfin"><i class="orbi"></i><h3>Listo</h3><p class="note">Repasaste ${tot} tarea${tot===1?'':'s'}.</p><button class="big" data-close>Volver a mi día</button></div>`,'repaso');render();return}
    if(!a)return sig();
    openSheet(`${cabeza(`${i+1} de ${tot}`,`<button class="tb tx" data-todas>Todas a hoy</button>`)}
      <div class="rcard" style="--c:${colorOf(a)}"><span class="ico cn">${ic(iconOf(a))}</span><b>${esc(a.titulo)}</b><small>Venció el ${sh(a.fin)} · hace ${dd(a.fin,TODAY)} día${dd(a.fin,TODAY)===1?'':'s'}</small>${mdots(a)}</div>
      <div class="rops"><button data-r="man">${ic('luego')}Mañana</button><button data-r="fecha">${ic('cal')}Otro día<input type="date" id="rF" min="${TODAY}" aria-label="Elegir fecha"></button><button data-r="hoy">${ic('target')}Hoy</button><button data-r="ok" class="lleno">${ic('check')}Ya la hice</button></div>
      <button class="masb cen" data-r="deja">Dejarla así por ahora</button>`,'repaso');
    const s=$('sheet'),mv=d=>{moverQ(a,d);sig()};
    s.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const k=b.dataset.r;navigator.vibrate?.(8);if(k==='ok'){setState(a,'Completada');sig()}else if(k==='hoy')mv(TODAY);else if(k==='man')mv(Y(addD(P(TODAY),1)));else if(k==='deja')sig();else $('rF').showPicker?.()});
    $('rF').onclick=e=>e.stopPropagation();$('rF').onchange=()=>$('rF').value&&mv($('rF').value);
    s.querySelector('[data-todas]').onclick=()=>{const r=L.slice(i).map(id=>({...ACTS.find(x=>x.id===id)})).filter(x=>x.id);r.forEach(x=>moverQ(ACTS.find(y=>y.id===x.id),TODAY));closeSheet();render();toast(`${r.length} pasada${r.length===1?'':'s'} a hoy`,()=>{r.forEach(o=>{const x=ACTS.find(y=>y.id===o.id);if(x)cambiarFechas(x,o.inicio,o.fin,true)});render()})};
  };
  /* Al traer algo vencido se acorta a un día: lo que importa es cuándo lo harás */
  const moverQ=(a,d)=>cambiarFechas(a,d,d,true);
  pinta();
}

/* =========================================================
   ENFOQUE: pantalla completa, una tarea y un tiempo
   ========================================================= */
let FOC=null;
function openFoco(id){
  const a=ACTS.find(x=>x.id===id);if(!a)return;closeSheet();
  const f=$('foco');let min=+LS.get('foco','25');FOC={id,fin:0,resta:min*60,min,t:0};
  f.style.setProperty('--c',colorOf(a));
  f.innerHTML=`<button class="rnd" data-fx aria-label="Salir">${ic('x')}</button><div class="fdisco"><svg viewBox="0 0 200 200"><circle class="a" cx="100" cy="100" r="92"/><circle class="p" cx="100" cy="100" r="92" pathLength="100"/></svg><i></i><b id="fT0"></b></div><h2>${esc(a.titulo)}</h2><div class="mseg" id="fMin">${[15,25,50].map(m=>`<button data-m="${m}">${m} min</button>`).join('')}</div><div class="abot"><button class="vidrio" data-fok>${ic('check')} Ya quedó</button><button class="lleno" data-fgo></button></div>`;
  const q=s=>f.querySelector(s),pin=()=>{
    if(FOC.fin){FOC.resta=Math.max(0,Math.round((FOC.fin-Date.now())/1000));if(!FOC.resta){FOC.fin=0;clearInterval(FOC.t);navigator.vibrate?.([200,100,200]);toast('Tiempo. Buen trabajo.');try{if(Notification.permission==='granted'&&document.hidden)getReg().then(r=>r.showNotification('Terminó tu enfoque',{body:a.titulo,icon:'icons/icon-192.png'}))}catch(e){}FOC.resta=FOC.min*60}}
    $('fT0').textContent=`${Math.floor(FOC.resta/60)}:${String(FOC.resta%60).padStart(2,'0')}`;f.style.setProperty('--v',100-FOC.resta/(FOC.min*60)*100);if(ESCR)setTimeout(flotaSync,0);
    q('[data-fgo]').textContent=FOC.fin?'Pausar':FOC.resta<FOC.min*60?'Seguir':'Empezar';f.classList.toggle('corre',!!FOC.fin);q('#fMin').hidden=!!FOC.fin;q('#fMin').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.m===FOC.min))};
  q('[data-fx]').onclick=cerrarFoco;q('[data-fok]').onclick=()=>{cerrarFoco();if(!hecha(a))setState(ACTS.find(x=>x.id===id),'Completada')};
  q('[data-fgo]').onclick=()=>{clearInterval(FOC.t);if(FOC.fin){FOC.fin=0}else{FOC.fin=Date.now()+FOC.resta*1000;FOC.t=setInterval(pin,500);const x=ACTS.find(y=>y.id===id);if(x&&status(x)==='Pendiente'&&!isTrk(x)&&x.fuente!=='elia')saveAct({...x,estado:'En curso'},[],null,true)}pin()};
  q('#fMin').onclick=e=>{const m=+e.target.dataset?.m;if(m){FOC.min=m;FOC.resta=m*60;LS.set('foco',m);pin()}};
  if(ESCR){const b=document.createElement('button');b.className='tb tx ffl';b.innerHTML=ic('ext')+' Flotar';b.onclick=flotaFoco;f.append(b)}
  pin();f.classList.add('show');
}
function cerrarFoco(){if(FOC)clearInterval(FOC.t);FOC=null;if(ESCR&&VENT.has('foco'))aHost('cerrar',{k:'foco'});$('foco').classList.remove('show','corre')}

/* =========================================================
   VISTA Y FILTROS
   ========================================================= */
function openVista(){
  const op=(at,cur,l)=>`<div class="ops">${l.map(([k,t,d])=>`<button data-${at}="${k}" class="${cur===k?'on':''}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`;
  openSheet(`${cabeza('Vista')}
    <span class="flbl">Mostrar</span><div class="fus">${fuentesHTML()}</div>
    <span class="flbl">De Notion</span>${op('nm',S.nmode==='all'?'all':'hoy',[['hoy','Solo HOY','Lo que marcaste para hoy'],['all','Todas','Todo el Task Tracker']])}
    <span class="flbl">Color de las tareas</span>${op('colm',COLMODE,[['rojo','Prioridad','HOY en rojo, Priority en amarillo'],['normal','Por origen','Azul, naranja y morado'],['activas','Activas','Resalta lo que falta'],['verde','Avance','Lo hecho se pone verde']])}
    <span class="flbl">Tamaño</span>${densHTML()}
    <button class="big ghost" data-selm>${ic('checklist')} Elegir varias tareas</button>`);
  const s=$('sheet');
  s.querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{const k=b.dataset.src;S.hide.has(k)?S.hide.delete(k):S.hide.add(k);LS.set('hide',JSON.stringify([...S.hide]));applyFilter();render();b.classList.toggle('off',S.hide.has(k))});
  const on=(at,f)=>s.querySelectorAll(`[data-${at}]`).forEach(b=>b.onclick=()=>{f(b.dataset[at]);s.querySelectorAll(`[data-${at}]`).forEach(x=>x.classList.toggle('on',x===b));render()});
  on('nm',k=>{S.nmode=k;LS.set('nmode',k);applyFilter()});on('colm',k=>{COLMODE=k;LS.set('colm',k)});bindDens(s);
  s.querySelector('[data-selm]').onclick=()=>{closeSheet();if(SECC()!=='plan')ir('plan');S.selMode=true;SEL.clear();render()};
}
const densHTML=()=>`<div class="seg">${[['compacta','Compacto'],['normal','Normal'],['amplia','Grande']].map(([k,n])=>`<button data-dens="${k}" class="${LS.get('dens','normal')===k?'on':''}">${n}</button>`).join('')}</div>`;
const bindDens=s=>s.querySelectorAll('[data-dens]').forEach(b=>b.onclick=()=>{LS.set('dens',b.dataset.dens);applyTheme();s.querySelectorAll('[data-dens]').forEach(x=>x.classList.toggle('on',x===b))});
function openAtajosTeclado(){openSheet(`${cabeza('Teclado')}<div class="dcard"><div class="in">${[['N','Nueva tarea en el día elegido'],['/','Buscar o crear'],['H · P · R · C','Hoy, Plan, Ritmo, Cajón'],['1 a 5','3 días, Semana, Mes, Full, Lista'],['← →','Moverse en el tiempo'],['T','Volver a hoy'],['Clic derecho','Menú rápido de la tarea'],['Ctrl + rueda','Acercar o alejar el tiempo']].map(([k,t])=>`<div class="kv"><span>${t}</span><b><kbd>${k}</kbd></b></div>`).join('')}</div></div>`)}

/* =========================================================
   STEPPER (detalle)
   ========================================================= */
function stepper(a,inter){
  const T=i=>inter?` data-tg="${esc(a.id)}" data-i="${i}"`:'';
  const{st,n}=prog(a);if(!n)return'';
  let last=-1;st.forEach((s,i)=>{if(s.completada)last=i});
  const cur=st.findIndex(s=>!s.completada);
  const pos=i=>n===1?0:i/(n-1)*100;
  const fill=n===1?(last>=0?100:0):last<0?0:Math.min(100,(last+(last<n-1?.4:0))/(n-1)*100);
  let nodes='',labels='';
  st.forEach((s,i)=>{
    const p=pos(i),cls=s.completada?'ok':i===cur?'cur':'';
    nodes+=`<div class="nd ${cls}"${T(i)} style="left:${p}%;transform:translateX(-${p}%)">${s.completada?ic('check'):''}</div>`;
  });
  const set=new Set(n<=3?st.map((_,i)=>i):[0,n-1,cur<0?n-1:cur,last].filter(i=>i>=0));
  const idx=[...set].sort((a,b)=>a-b);
  idx.forEach((i,k)=>{
    const s=st[i],p=pos(i)/100;
    const lo=k?(p+pos(idx[k-1])/100)/2:0, hi=k<idx.length-1?(p+pos(idx[k+1])/100)/2:1;
    let place;
    if(n===1||p===0) place=`left:0;width:calc(13px + (100% - 26px) * ${hi} - 4px);text-align:left`;
    else if(p===1) place=`right:0;width:calc(13px + (100% - 26px) * ${1-lo} - 4px);text-align:right`;
    else{const h=Math.min(p-lo,hi-p);place=`left:calc(13px + (100% - 26px) * ${p-h} + 2px);width:calc((100% - 26px) * ${2*h} - 4px);text-align:center`;}
    const sub=s.completada&&s.completadaEn?'✓ '+sh(s.completadaEn):sh(s.fecha);
    labels+=`<div class="lb ${s.completada||i===cur?'':'pend'}"${T(i)} style="${place}">${esc(s.titulo)}<small>${sub}</small></div>`;
  });
  return`<div class="stp"><div class="ln"><i style="width:${fill}%"></i></div>${nodes}</div><div class="stl">${labels}</div>`;
}

/* Pausas de una tarea */
/* Pausas: días en que la tarea no avanza. Formato "AAAA-MM-DD|AAAA-MM-DD;..." En el calendario la barra se corta y se une con línea discontinua */
function pausasOf(a){const raw=srcOf(a)==='mine'?(a.pausas||''):(PAUSAS_LOCAL[a.id]||'');return raw.split(';').filter(Boolean).map(x=>{const[s,e]=x.split('|');return{s,e:e||s}}).filter(p=>p.s&&p.e>=p.s).sort((x,y)=>x.s<y.s?-1:1)}
function piezasSemana(a,wsS,weS){
  const ini=a.inicio>wsS?a.inicio:wsS,fin=a.fin<weS?a.fin:weS;
  const prev=s=>Y(addD(P(s),-1)),next=s=>Y(addD(P(s),1));
  let out=[{s:ini,e:fin}];
  pausasOf(a).forEach(p=>{out=out.flatMap(q=>{if(p.e<q.s||p.s>q.e)return[q];const r=[];if(p.s>q.s)r.push({s:q.s,e:prev(p.s)});if(p.e<q.e)r.push({s:next(p.e),e:q.e});return r})});
  return out.filter(q=>q.s<=q.e);
}
/* Selector de pausas tipo mini calendario: tocas los días sin avance dentro de la tarea */
function pausaDias(a){const out=new Set();pausasOf(a).forEach(p=>{let d=P(p.s);const e=P(p.e);for(let k=0;k<400&&d<=e;k++){out.add(Y(d));d=addD(d,1)}});return out}
function openPausas(a,id){
  const sel=pausaDias(a),ini=P(a.inicio),fin=P(a.fin);
  const months=[];let mo=new Date(ini.getFullYear(),ini.getMonth(),1);const last=new Date(fin.getFullYear(),fin.getMonth(),1);
  while(mo<=last&&months.length<12){months.push(mo);mo=new Date(mo.getFullYear(),mo.getMonth()+1,1)}
  const grids=months.map(m=>{
    const n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
    let cells='';for(let i=0;i<m.getDay();i++)cells+='<span></span>';
    for(let d=1;d<=n;d++){const ds=Y(new Date(m.getFullYear(),m.getMonth(),d)),inR=ds>=a.inicio&&ds<=a.fin;
      cells+=`<button data-dd="${ds}" class="${sel.has(ds)?'on':''}" ${inR?'':'disabled'}>${d}</button>`}
    return`<div class="pm"><b>${MES[m.getMonth()]} ${m.getFullYear()}</b><div class="pg">${['D','L','M','M','J','V','S'].map(x=>`<i>${x}</i>`).join('')}${cells}</div></div>`;
  }).join('');
  openSheet(`<div style="--c:${colorOf(a)}">
    <div class="shead"><button class="rnd" data-pback>${ic('back')}</button><h3>Pausas</h3><span style="width:40px"></span></div>
    <p class="note">Toca los días en que la tarea no avanza. Los huecos se pintan con línea discontinua.</p>
    ${grids}
    <button class="big" data-psave>Guardar pausas</button></div>`);
  const root=$('sheet');
  root.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{const d=b.dataset.dd;if(sel.has(d)){sel.delete(d);b.classList.remove('on')}else{sel.add(d);b.classList.add('on')}});
  root.querySelector('[data-pback]').onclick=()=>openDetail(id);
  root.querySelector('[data-psave]').onclick=()=>{
    const rs=[];[...sel].sort().forEach(d=>{const r=rs[rs.length-1];if(r&&Y(addD(P(r.e),1))===d)r.e=d;else rs.push({s:d,e:d})});
    const v=rs.map(r=>r.s+'|'+r.e).join(';');
    if(srcOf(a)==='mine')saveAct({...a,pausas:v},stOf(a.id),id,true);
    else{setPausaLocal(a.id,v);render();openDetail(id)}};
}
/* Ideas de regalo: sección oculta, con contraseña sencilla (no es seguridad real). Se guarda en la nube */
const REG_COL=ROOT.collection('regalos');
let REGS=[],REG_OK=false,REG_UNSUB=null,REG_OPEN=false;
const regPass=()=>{try{return localStorage.getItem('tracker-regpass')||'3'}catch(e){return'3'}};
function openRegalosGate(){
  if(REG_OK)return openRegalos();
  openSheet(`<div><div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>Ideas de regalo</h3><span style="width:40px"></span></div>
    <span class="flbl">Contraseña</span><input id="regPw" type="password" inputmode="numeric" style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit">
    <button class="big" id="regEntrar" style="margin-top:12px">Entrar</button></div>`);
  const pw=$('sheet').querySelector('#regPw');
  const entrar=()=>{if(pw.value===regPass()){REG_OK=true;openRegalos()}else{toast('Contraseña incorrecta');pw.value=''}};
  $('sheet').querySelector('#regEntrar').onclick=entrar;pw.onkeydown=e=>{if(e.key==='Enter')entrar()};
  pw.focus();
}
function comprimirFoto(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,480/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.7))};img.onerror=rej;img.src=URL.createObjectURL(file)})}
function regHTML(){
  const lista=REGS.filter(r=>r.id!=='_nota').sort((a,b)=>(a.hecho?1:0)-(b.hecho?1:0)||(a.creado||0)-(b.creado||0));
  return lista.length?lista.map(r=>`<div class="scard" style="display:flex;gap:10px;align-items:flex-start;padding:10px;margin-bottom:8px;border-radius:14px;background:var(--card)">
    <button data-rhecho="${esc(r.id)}" style="width:22px;height:22px;flex:none;border-radius:50%;border:2px solid var(--mut);background:${r.hecho?'var(--mut)':'transparent'};color:#fff;margin-top:2px">${r.hecho?'✓':''}</button>
    <div style="flex:1;min-width:0;${r.hecho?'opacity:.55;text-decoration:line-through':''}">
      <b style="font-size:15px">${esc(r.titulo||'')}</b>
      ${r.nota?`<div style="font-size:12.5px;color:var(--mut)">${esc(r.nota)}</div>`:''}
      ${r.link?`<a href="${esc(r.link)}" target="_blank" rel="noopener" style="font-size:12.5px">Ver producto ${ic('ext')}</a>`:''}
      ${r.foto?`<img src="${r.foto}" alt="" style="display:block;margin-top:6px;max-width:100%;max-height:160px;border-radius:10px">`:''}
    </div>
    <button data-rdel="${esc(r.id)}" title="Borrar" style="flex:none">${ic('x')}</button></div>`).join(''):'<div class="empty" style="padding:8px 0">Aún no hay ideas</div>';
}
function openRegalos(){
  REG_OPEN=true;
  if(!REG_UNSUB)REG_UNSUB=REG_COL.orderBy('creado').onSnapshot(q=>{REGS=q.docs.map(d=>({id:d.id,...d.data()}));if(REG_OPEN&&$('regList'))refreshRegalos()},()=>{});
  openSheet(`<div>
    <div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>Ideas de regalo</h3><button class="rnd" id="regPass" title="Cambiar contraseña">${ic('edit')}</button></div>
    <div id="regList">${regHTML()}</div>
    <span class="flbl">Notas generales</span>
    <textarea id="regNota" rows="5" placeholder="Anotaciones rápidas sobre los regalos…" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit;margin-bottom:8px">${esc((REGS.find(r=>r.id==='_nota')||{}).texto||'')}</textarea>
    <span class="flbl">Nueva idea</span>
    <input id="rTit" placeholder="Qué regalo" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit;margin-bottom:6px">
    <input id="rNota" placeholder="Nota (talla, color, etc.)" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit;margin-bottom:6px">
    <input id="rLink" placeholder="Link de la tienda (opcional)" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit;margin-bottom:6px">
    <input id="rFoto" type="file" accept="image/*" style="margin-bottom:8px;font-size:12px">
    <button class="big" id="rAdd">Agregar idea</button></div>`);
  const sh=$('sheet');
  sh.querySelector('[data-close]').onclick=()=>{REG_OPEN=false;closeSheet()};
  const nt=sh.querySelector('#regNota');let ntm;nt.oninput=()=>{clearTimeout(ntm);ntm=setTimeout(()=>REG_COL.doc('_nota').set({texto:nt.value,titulo:'_nota',creado:0,hecho:false}),600)};
  sh.querySelector('#regPass').onclick=()=>{const n=prompt('Nueva contraseña');if(n&&n.trim()){try{localStorage.setItem('tracker-regpass',n.trim())}catch(e){}toast('Contraseña cambiada')}};
  sh.querySelector('#rAdd').onclick=async()=>{
    const titulo=sh.querySelector('#rTit').value.trim();if(!titulo){toast('Escribe el regalo');return}
    let foto='';const f=sh.querySelector('#rFoto').files[0];if(f){try{foto=await comprimirFoto(f)}catch(e){toast('No se pudo leer la foto')}}
    const id='r'+Date.now().toString(36);
    REG_COL.doc(id).set({titulo,nota:sh.querySelector('#rNota').value.trim(),link:sh.querySelector('#rLink').value.trim(),foto,hecho:false,creado:Date.now()}).then(()=>toast('Agregada')).catch(e=>toast('Error: '+e.message));
    sh.querySelector('#rTit').value='';sh.querySelector('#rNota').value='';sh.querySelector('#rLink').value='';sh.querySelector('#rFoto').value='';
  };
  bindRegalos();
}
function refreshRegalos(){const l=$('regList');if(!l)return;l.innerHTML=regHTML();bindRegalos()}
function bindRegalos(){
  const sh=$('sheet');
  sh.querySelectorAll('[data-rhecho]').forEach(b=>b.onclick=()=>{const r=REGS.find(x=>x.id===b.dataset.rhecho);REG_COL.doc(b.dataset.rhecho).set({hecho:!(r&&r.hecho)},{merge:true})});
  sh.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=()=>{if(confirm('¿Borrar esta idea?'))REG_COL.doc(b.dataset.rdel).delete()});
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#btnRegalos')){e.preventDefault();openRegalosGate()}});

/* =========================================================
   DETALLE
   ========================================================= */
function openDetail(id){
  S.hl=null;const a=ACTS.find(x=>x.id===id);if(!a)return;
  if(a.fuente==='elia'){eliaDetail(a);return}
  const p=prog(a),t=isTrk(a),s=status(a),cat=CATS[catOf(a)],nxt=p.st.find(x=>!x.completada),mia=srcOf(a)==='mine',n=dd(a.inicio,a.fin)+1;
  openSheet(`<div style="--c:${colorOf(a)}">
    ${cabeza(mia?cat.n:'Notion',`<button class="rnd" data-edit aria-label="Editar">${ic('edit')}</button>`)}
    <div class="dtit"><span class="ico ${stCls(s)}">${ic(iconOf(a))}</span><div><h2>${esc(a.titulo)}</h2><p>${a.inicio===a.fin?cap(relDia(a.inicio)||DIAS[P(a.inicio).getDay()])+' · '+shY(a.inicio):sh(a.inicio)+' – '+shY(a.fin)+` · ${n} días`}${atras(a)?` · <span class="mal">atrasada ${dd(a.fin,TODAY)} d</span>`:''}</p></div></div>
    ${a.notas?`<p class="dnota">${esc(a.notas)}</p>`:''}
    <div class="est" role="radiogroup">${STATES.map(x=>`<button data-est="${x}" class="${s===x?'on':''} e-${stCls(x)}">${x==='Completada'?'Hecha':x}</button>`).join('')}</div>
    ${t&&p.n?`<div class="card dav">${stepper(a)}${nxt?`<button class="big" data-next>${ic('check')} ${esc(nxt.titulo)}</button>`:''}<div class="tl">${p.st.map((x,i)=>`<div class="tli ${x.completada?'ok':''}" data-stage="${i}"><span class="ck">${x.completada?ic('check'):''}</span><span class="tx">${esc(x.titulo)}</span><small>${x.completada&&x.completadaEn?'✓ '+sh(x.completadaEn):sh(x.fecha)}</small></div>`).join('')}</div></div>`:''}
    <span class="flbl">Mover</span><div class="mvs">${[['0','Hoy'],['1','Mañana'],['7','+1 semana']].map(([k,x])=>`<button data-mv="${k}">${x}</button>`).join('')}<label>${ic('cal')} Fecha<input type="date" id="dF" value="${a.inicio}" aria-label="Mover a otra fecha"></label></div>
    <div class="dcard"><div class="in">
      <div class="tg"><div>Hora</div><div class="dhr"><input type="time" id="dH1" value="${esc(a.hora||'')}" aria-label="Empieza"><span>a</span><input type="time" id="dH2" value="${esc(a.horaFin||'')}" aria-label="Termina" ${a.hora?'':'disabled'}>${a.hora?`<button class="mtxt" data-hx aria-label="Quitar hora">${ic('x')}</button>`:''}</div></div>
      ${mia?`<div class="tg"><div>Alarma<small>Se pone en rojo y va primero</small></div><label class="sw"><input type="checkbox" id="dAl" ${a.alarma==='1'?'checked':''}><i></i></label></div>`:''}
      <div class="tg"><div>Fijar<small>Sube en “Sigue” y lleva un pin</small></div><label class="sw"><input type="checkbox" id="dPin" ${isPin(a)?'checked':''}><i></i></label></div>
      ${n>1||pausasOf(a).length?`<div class="tg"><div>Pausas<small>${pausasOf(a).length?pausasOf(a).map(q=>q.s===q.e?sh(q.s):sh(q.s)+' – '+sh(q.e)).join(', '):'Días en que no avanza'}</small></div><button class="mtxt" data-pausa>Editar</button></div>`:''}
    </div></div>
    ${a.fuente==='notion'&&a.notionId?`<span class="flbl">Status en Notion</span><div class="cats" id="dNst">${NST.length?nstChips(a.notionStatus,'data-dnst'):'<span class="note">Cargando…</span>'}</div>`:''}
    ${a.fuente==='notion'&&a.notionUrl?`<a class="nlink" href="${esc(a.notionUrl)}" target="_blank" rel="noopener">Abrir en Notion ${ic('ext')}</a>`:''}
    <div class="acts"><button data-foc>${ic('foco')} Enfocar</button><button class="del" data-del>${ic('trash')} Eliminar</button></div></div>`);
  const S_=$('sheet'),q=x=>S_.querySelector(x);
  if(a.fuente==='notion'&&a.notionId){
    const bind=()=>S_.querySelectorAll('[data-dnst]').forEach(b=>b.onclick=async()=>{const st=b.dataset.dnst;S_.querySelectorAll('[data-dnst]').forEach(x=>x.classList.toggle('on',x===b));
      try{const j=await(await fetch(FN+'notion-estado',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notionId:a.notionId,status:st})})).json();if(!j.ok)throw new Error(j.error);toast('Notion: '+st)}catch(e){toast('No se pudo: '+e.message)}});
    if(NST.length)bind();else cargarNST().then(()=>{const d=$('dNst');if(d){d.innerHTML=nstChips(a.notionStatus,'data-dnst');bind()}});
  }
  q('[data-edit]').onclick=()=>openForm(a.id);
  S_.querySelectorAll('[data-est]').forEach(b=>b.onclick=()=>{navigator.vibrate?.(10);setState(a,b.dataset.est,id)});
  const setStage=(i,val)=>{const st=p.st.map(x=>({...x}));st[i].completada=val;st[i].completadaEn=val?TODAY:'';saveAct({...a,estado:autoEstado(st)},st,id,true)};
  if(q('[data-next]'))q('[data-next]').onclick=()=>setStage(p.st.indexOf(nxt),true);
  S_.querySelectorAll('[data-stage]').forEach(e=>e.onclick=()=>{const i=+e.dataset.stage;setStage(i,!p.st[i].completada)});
  S_.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{closeSheet();moverActividad(a,b.dataset.mv==='7'?Y(addD(P(a.inicio),7)):Y(addD(P(TODAY),+b.dataset.mv)))});
  q('#dF').onchange=()=>{const v=q('#dF').value;if(v&&v!==a.inicio){closeSheet();moverActividad(a,v)}};
  q('#dPin').onchange=()=>{const v=q('#dPin').checked;if(mia)saveAct({...a,pin:v?'1':''},stOf(a.id),id,true);else{setPinLocal(id,v);render()}};
  q('#dH1').onchange=()=>cambiarHora(a,q('#dH1').value,q('#dH2').value);q('#dH2').onchange=()=>cambiarHora(a,q('#dH1').value,q('#dH2').value);
  if(q('[data-hx]'))q('[data-hx]').onclick=()=>cambiarHora(a,'','');
  if(q('#dAl'))q('#dAl').onchange=()=>saveAct({...a,alarma:q('#dAl').checked?'1':''},stOf(a.id),id,true);
  if(q('[data-pausa]'))q('[data-pausa]').onclick=()=>openPausas(a,id);
  q('[data-foc]').onclick=()=>openFoco(id);
  q('[data-del]').onclick=()=>{closeSheet();borrar(id)};
}

/* =========================================================
   FORMULARIO
   ========================================================= */
function openForm(id,day,preDest,pre){
  const src=id?ACTS.find(x=>x.id===id):null;
  const a=src?{...src}:{id:'',titulo:'',inicio:day||TODAY,fin:day||TODAY,estado:'Pendiente',tipo:'simple',notas:'',categoria:'',icono:'',...(pre||{})};
  let draft=id?stOf(id).map(s=>({...s})):[];
  let tipo=a.tipo,showIcons=false,mas=!!id&&!!(a.categoria||a.icono||a.alarma==='1'),dest=preDest||'mine',nst='HOY';
  const ev={type:'plan',allDay:!(pre&&pre.hora),time:pre?.hora||'',endTime:pre?.horaFin||'',place:'',repeat:'no',remind:['7d','1d','0d','1h']};
  const ELIA_OK=!id&&typeof eliaListo==='function'&&eliaListo();
  if(dest==='elia'&&!ELIA_OK)dest='mine';
  if(!id&&!NST.length)cargarNST().then(()=>{if(dest==='notion')repaintX()});let repaintX=()=>{},enfocado=false;
  const pk={s:a.inicio,e:a.fin,m:new Date(P(a.inicio).getFullYear(),P(a.inicio).getMonth(),1),pending:false};

  const catNow=()=>CATS[a.categoria]?a.categoria:detectCat(autoText(a));
  const icoNow=()=>(a.icono&&ICONS[a.icono])?a.icono:(detectIcon(autoText(a))||CATS[catNow()].i);

  const paint=()=>{
    const cat=catNow(),c=CATS[cat].c,autoCat=detectCat(autoText(a));
    const stI=STATES.indexOf(tipo==='tracker'&&draft.length?autoEstado(draft):a.estado);
    openSheet(`<div style="--c:${c}" id="fwrap">
    <div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>${id?'Editar tarea':'Nueva tarea'}</h3><span style="width:40px"></span></div>
    <label class="f"><input id="fT" class="ttl-in" value="${esc(a.titulo)}" placeholder="¿Qué hay que hacer?"></label>
    <div class="det" id="fDet"></div>
    ${!id?`<span class="flbl">Guardar en</span><div class="seg dest"><button data-dest="mine" class="${dest==='mine'?'on':''}"><i class="dt" style="background:${ORIGIN.mine}"></i> Mías</button><button data-dest="notion" class="${dest==='notion'?'on':''}"><i class="dt" style="background:${ORIGIN.notion}"></i> Notion</button>${ELIA_OK?`<button data-dest="elia" class="${dest==='elia'?'on':''}"><i class="dt" style="background:${ORIGIN.elia}"></i> Elia</button>`:''}</div><div style="height:10px"></div>`:''}
    ${dest==='notion'?`<span class="flbl">Status en Notion</span><div class="cats">${NST.length?nstChips(nst,'data-fnst'):'<span class="note">Cargando status…</span>'}</div>`:''}
    ${dest==='elia'?`<span class="flbl">Tipo</span><div class="cats">${eliaTipos().map(([k,n])=>`<button class="chip ${ev.type===k?'on':''}" data-etype="${k}" style="--c:${ORIGIN.elia}"><i class="dt"></i>${esc(n)}</button>`).join('')}</div>
      <div class="tg" style="margin-top:8px"><div>Todo el día</div><label class="sw"><input type="checkbox" id="eAll" ${ev.allDay?'checked':''}><i></i></label></div>
      ${ev.allDay?'':`<div class="etimes"><label class="f"><span>Empieza</span><input type="time" id="eT1" value="${ev.time}"></label><label class="f"><span>Termina</span><input type="time" id="eT2" value="${ev.endTime}"></label></div>`}
      <label class="f"><span>Lugar</span><input id="ePl" value="${esc(ev.place)}" placeholder="Opcional"></label>
      <span class="flbl">Se repite</span><div class="seg">${[['no','No'],['semanal','Semana'],['mensual','Mes'],['anual','Año']].map(([k,n])=>`<button data-erep="${k}" class="${ev.repeat===k?'on':''}">${n}</button>`).join('')}</div>
      <span class="flbl">Avisar</span><div class="cats">${[['7d','1 semana antes'],['1d','1 día antes'],['0d','El mismo día'],['1h','1 hora antes']].map(([k,n])=>`<button class="chip ${ev.remind.includes(k)?'on':''}" data-erem="${k}" style="--c:${ORIGIN.elia}"><i class="dt"></i>${n}</button>`).join('')}</div>`:''}
    ${dest==='mine'?`<div class="seg"><button data-tipo="simple" class="${tipo==='simple'?'on':''}">${ic('task')} Simple</button><button data-tipo="tracker" class="${tipo==='tracker'?'on':''}">${ic('route')} Con avances</button></div>

    <div class="strow"><div class="lb2">Estado<small>${tipo==='tracker'&&draft.length?'Automático según avances':'Desliza ↑ ↓ o toca'}</small></div>
      <div class="wheel ${tipo==='tracker'&&draft.length?'dis':''}" id="fW"><div class="wt">${STATES.map((s,i)=>`<div class="wi s${i} ${i===stI?'on':''}"><i></i>${s}</div>`).join('')}</div></div></div>`:''}

    <span class="flbl">Fechas</span>
    <div class="mc" id="mc"></div>
    ${dest!=='elia'?`<span class="flbl">Hora (opcional)</span><div class="etimes"><label class="f"><span>Empieza</span><input type="time" id="fH1" value="${esc(a.hora||'')}"></label><label class="f"><span>Termina</span><input type="time" id="fH2" value="${esc(a.horaFin||'')}"></label></div>`:''}

    ${dest==='mine'?`<button class="masb" data-mas aria-expanded="${mas}">${ic(mas?'down':'right')} Categoría, ícono y alarma</button><div ${mas?'':'hidden'}><span class="flbl">Categoría</span>
    <div class="cats" id="fCats">
      <button class="chip ${!CATS[a.categoria]?'on':''}" data-cat="" style="--c:${CATS[autoCat].c}">${ic('sparkle')} Auto · ${CATS[autoCat].n}</button>
      ${CAT_ORDER.concat('general').map(k=>`<button class="chip ${a.categoria===k?'on':''}" data-cat="${k}" style="--c:${CATS[k].c}"><i class="dt"></i>${CATS[k].n}</button>`).join('')}
    </div>

    <div class="ipick">
      <button class="iph" data-ipt><div class="ico cp" id="fIco">${ic(icoNow())}</div><div class="t">Ícono<small>${a.icono?'Elegido por ti':'Automático según el texto'}</small></div>${ic(showIcons?'down':'right')}</button>
      ${showIcons?`<div class="igrid"><div class="igl"><button data-ico="" class="${!a.icono?'on':''}" title="Auto">${ic('sparkle')}</button></div>
        ${ICON_GROUPS.map(([g,list])=>`<div class="igrp">${g}</div><div class="igl">${list.map(k=>`<button data-ico="${k}" class="${a.icono===k?'on':''}">${ic(k)}</button>`).join('')}</div>`).join('')}</div>`:''}
    </div>
    <div class="tg"><div>Alarma<small>La tarea se pone en rojo</small></div><label class="sw"><input type="checkbox" id="fAl" ${a.alarma==='1'?'checked':''}><i></i></label></div></div>`:''}
    ${dest==='mine'&&tipo==='tracker'?`<div class="f"><span>Avances (paradas del tracker)</span>
      ${draft.map((s,i)=>`<div class="stg"><button class="ckb ${s.completada?'ok':''}" data-ck="${i}">${s.completada?ic('check'):''}</button><input data-st="${i}" value="${esc(s.titulo)}" placeholder="Avance ${i+1}"><input type="date" data-sd="${i}" value="${s.fecha||''}"><button class="rm" data-rm="${i}">${ic('x')}</button></div>`).join('')}
      <button class="addst" data-addst>${ic('plus')} Agregar avance</button></div>`:''}
    <label class="f"><span>Notas</span><textarea id="fN" rows="2" placeholder="Opcional">${esc(a.notas)}</textarea></label>
    <button class="big" data-save>${ic('check')} Guardar</button></div>`);
    const s=$('sheet');
    s.querySelector('[data-close]').onclick=closeSheet;
    const grab=()=>{a.titulo=$('fT').value;a.notas=$('fN').value;if($('fAl'))a.alarma=$('fAl').checked?'1':'';
      if($('fH1')){a.hora=$('fH1').value||'';a.horaFin=a.hora?($('fH2').value||''):''}
      if(dest==='elia'){ev.place=$('ePl')?.value||'';if($('eT1')){ev.time=$('eT1').value;ev.endTime=$('eT2').value}}
      s.querySelectorAll('[data-st]').forEach(e=>draft[+e.dataset.st].titulo=e.value);s.querySelectorAll('[data-sd]').forEach(e=>draft[+e.dataset.sd].fecha=e.value)};
    const repaint=()=>{grab();const y=s.scrollTop;paint();$('sheet').scrollTop=y};repaintX=repaint;
    s.querySelectorAll('[data-dest]').forEach(b=>b.onclick=()=>{grab();dest=b.dataset.dest;if(dest==='notion')cargarNST().then(()=>repaintX());repaint()});
    s.querySelectorAll('[data-fnst]').forEach(b=>b.onclick=()=>{grab();nst=b.dataset.fnst;repaint()});
    s.querySelectorAll('[data-etype]').forEach(b=>b.onclick=()=>{grab();ev.type=b.dataset.etype;repaint()});
    s.querySelectorAll('[data-erep]').forEach(b=>b.onclick=()=>{grab();ev.repeat=b.dataset.erep;repaint()});
    s.querySelectorAll('[data-erem]').forEach(b=>b.onclick=()=>{grab();const k=b.dataset.erem;ev.remind=ev.remind.includes(k)?ev.remind.filter(x=>x!==k):ev.remind.concat(k);repaint()});
    if($('eAll'))$('eAll').onchange=()=>{grab();ev.allDay=$('eAll').checked;repaint()};
    const live=()=>{ // detección en vivo sin repintar
      a.titulo=$('fT').value;a.notas=$('fN').value;
      const cat=catNow(),ac=detectCat(autoText(a));
      $('fwrap').style.setProperty('--c',CATS[cat].c);
      if($('fIco'))$('fIco').innerHTML=ic(icoNow());
      $('fDet').innerHTML=a.titulo.trim()?`<i class="dt"></i>${CATS[cat].n} ${ic(icoNow())} <span>${CATS[a.categoria]?'(elegida)':'(automático)'}</span>`:'';
      const ab=s.querySelector('[data-cat=""]');if(ab){ab.style.setProperty('--c',CATS[ac].c);ab.innerHTML=ic('sparkle')+' Auto · '+CATS[ac].n}
    };
    $('fT').oninput=live;$('fN').oninput=live;live();
    if(!id&&!enfocado&&!a.titulo){enfocado=true;setTimeout(()=>$('fT')?.focus(),60)}
    s.querySelectorAll('[data-tipo]').forEach(b=>b.onclick=()=>{grab();tipo=b.dataset.tipo;if(tipo==='tracker'&&!draft.length)draft=[{titulo:'',fecha:pk.s,completada:false},{titulo:'',fecha:pk.e,completada:false}];repaint()});
    s.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{grab();a.categoria=b.dataset.cat;repaint()});
    if(s.querySelector('[data-mas]'))s.querySelector('[data-mas]').onclick=()=>{grab();mas=!mas;repaint()};
    if(s.querySelector('[data-ipt]'))s.querySelector('[data-ipt]').onclick=()=>{grab();showIcons=!showIcons;repaint()};
    s.querySelectorAll('[data-ico]').forEach(b=>b.onclick=()=>{grab();a.icono=b.dataset.ico;repaint()});
    s.querySelectorAll('[data-ck]').forEach(b=>b.onclick=()=>{grab();const d=draft[+b.dataset.ck];d.completada=!d.completada;d.completadaEn=d.completada?TODAY:'';repaint()});
    s.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{grab();draft.splice(+b.dataset.rm,1);repaint()});
    const ad=s.querySelector('[data-addst]');if(ad)ad.onclick=()=>{grab();draft.push({titulo:'',fecha:pk.e,completada:false});repaint();const ins=$('sheet').querySelectorAll('[data-st]');ins[ins.length-1]?.focus()};
    if($('fW'))wheel($('fW'),STATES.indexOf(a.estado),i=>{a.estado=STATES[i]});
    miniCal($('mc'),pk);
    s.querySelector('[data-save]').onclick=()=>{
      grab();
      if(!a.titulo.trim()){toast('Ponle un título');$('fT').focus();return}
      a.inicio=pk.s;a.fin=pk.e;
      if(dest==='notion'){const b=s.querySelector('[data-save]');b.disabled=true;
        fetch(FN+'notion-crear',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({titulo:a.titulo.trim(),inicio:a.inicio,fin:a.fin,hora:a.hora||'',horaFin:a.horaFin||'',status:nst,notas:a.notas})}).then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error);closeSheet();toast('Creada en Notion ✓')}).catch(e=>{b.disabled=false;toast('No se pudo: '+e.message)});return}
      if(dest==='elia'){const b=s.querySelector('[data-save]');b.disabled=true;
        eliaCrearEvento({title:a.titulo.trim(),type:ev.type,date:a.inicio,endDate:a.fin,allDay:ev.allDay||!ev.time,time:ev.time,endTime:ev.endTime,repeat:ev.repeat,place:ev.place,note:a.notas,remind:ev.remind}).then(()=>{closeSheet();toast('Agregado a Nuestros Planes ✓')}).catch(e=>{b.disabled=false;toast('No se pudo: '+e.message)});return}
      const st=tipo==='tracker'?draft.filter(x=>x.titulo.trim()):[];
      const obj={...a,id:a.id||'A'+Date.now().toString(36).toUpperCase(),tipo,titulo:a.titulo.trim()};
      if(tipo==='tracker'&&st.length)obj.estado=autoEstado(st);
      closeSheet();saveAct(obj,st);
      /* Tarea de Notion: si cambiaron fechas u hora, también se cambian en el Task Tracker (si no, Notion las regresaría) */
      if(src&&srcOf(src)==='notion'&&src.notionId&&['inicio','fin','hora','horaFin'].some(k=>(src[k]||'')!==(obj[k]||'')))
        fetch(FN+'notion-fecha',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notionId:src.notionId,inicio:obj.inicio,fin:obj.fin,hora:obj.hora||'',horaFin:obj.horaFin||''})})
          .then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error)}).catch(e=>toast('Notion no se actualizó: '+e.message));
    };
  };
  paint();
}

/* Rueda de estado: desliza ↑ = avanzar, ↓ = regresar, toca = siguiente */
function wheel(el,idx,onChange){
  const track=el.querySelector('.wt'),items=[...el.querySelectorAll('.wi')],H=28,C=25;
  let i=Math.max(0,idx),y0=null,moved=false;
  const set=(n,anim=true)=>{i=Math.max(0,Math.min(items.length-1,n));track.style.transition=anim?'':'none';track.style.transform=`translateY(${C-i*H}px)`;items.forEach((x,k)=>x.classList.toggle('on',k===i))};
  set(i,false);
  el.addEventListener('pointerdown',e=>{y0=e.clientY;moved=false;el.setPointerCapture(e.pointerId);track.style.transition='none'});
  el.addEventListener('pointermove',e=>{if(y0==null)return;const dy=e.clientY-y0;if(Math.abs(dy)>4)moved=true;track.style.transform=`translateY(${C-i*H+dy}px)`});
  const up=e=>{if(y0==null)return;const dy=e.clientY-y0;y0=null;
    const n=moved?i-Math.round(dy/H):(i+1)%items.length;
    if(n!==i)navigator.vibrate?.(8);set(n);onChange(i)};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
}

/* Mini calendario: toca inicio y fin (o un solo día) · mantén y desliza para extender */
function miniCal(el,pk){
  const draw=()=>{
    const m=pk.m,first=new Date(m.getFullYear(),m.getMonth(),1),lastD=new Date(m.getFullYear(),m.getMonth()+1,0);
    const start=addD(first,-first.getDay()),end=addD(lastD,6-lastD.getDay());
    let cells='';for(let d=start;d<=end;d=addD(d,1)){const ds=Y(d);cells+=`<div class="mcd ${d.getMonth()!==m.getMonth()?'out':''} ${ds===TODAY?'tod':''}" data-d="${ds}"><span>${d.getDate()}</span></div>`}
    el.innerHTML=`<div class="mch"><button data-mm="-1">${ic('left')}</button><b>${MES[m.getMonth()]} ${m.getFullYear()}</b><button data-mm="1">${ic('right')}</button></div>
      <div class="mcw"><span>D</span><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span></div>
      <div class="mcg">${cells}</div><div class="mcs" id="mcs"></div>`;
    el.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{pk.m=new Date(pk.m.getFullYear(),pk.m.getMonth()+Number(b.dataset.mm),1);draw()});
    bind();paint();
  };
  const paint=()=>{
    el.querySelectorAll('[data-d]').forEach(c=>{const d=c.dataset.d;c.classList.toggle('rs',d===pk.s);c.classList.toggle('re',d===pk.e);c.classList.toggle('rm',d>pk.s&&d<pk.e)});
    const n=dd(pk.s,pk.e)+1,d=P(pk.s);
    $('mcs').innerHTML=n===1?`<span>${DIAS[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]}</span><small>${pk.pending?'Toca otro día para el fin':'Solo este día'}</small>`
      :`<span>${sh(pk.s)} → ${sh(pk.e)}</span><small>${n} días</small>`;
  };
  const bind=()=>{
    const g=el.querySelector('.mcg');let drag=null;
    g.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-d]');if(!c)return;drag={anchor:c.dataset.d,moved:false};g.setPointerCapture(e.pointerId)});
    g.addEventListener('pointermove',e=>{if(!drag)return;const c=document.elementFromPoint(e.clientX,e.clientY)?.closest('.mcd');if(!c||!g.contains(c))return;const d=c.dataset.d;
      if(d!==drag.anchor||drag.moved){if(!drag.moved)navigator.vibrate?.(8);drag.moved=true;pk.s=d<drag.anchor?d:drag.anchor;pk.e=d<drag.anchor?drag.anchor:d;pk.pending=false;paint()}});
    const up=()=>{if(!drag)return;const d=drag.anchor;
      if(!drag.moved){
        if(!pk.pending){pk.s=pk.e=d;pk.pending=true}
        else{if(d<pk.s){pk.e=pk.s;pk.s=d}else pk.e=d;pk.pending=false}
        paint();
      }drag=null};
    g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
  };
  draw();
}

/* =========================================================
   NOTIFICACIONES (Firebase Cloud Messaging)
   ========================================================= */
const VAPID_DEFAULT='BBsqk9d9k3AmZ4FpB21-aIFriFzMkohRAcRKw0mRTc7xpcZS8UGK2b74oFs4Z8HOWmyerZn4CpKj0TORdfftd0w';
let VAPID=VAPID_DEFAULT,DEVICE=null;
let DEVICE_ID;try{DEVICE_ID=localStorage.getItem('tracker-device')}catch(e){}
if(!DEVICE_ID){DEVICE_ID='D'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);try{localStorage.setItem('tracker-device',DEVICE_ID)}catch(e){}}
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushSupported=()=>'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;
let swReg=null;
async function getReg(){if(swReg)return swReg;swReg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;return swReg}
async function enablePush(){
  if(!pushSupported()){toast(isIOS&&!standalone?'Primero agrégala a la pantalla de inicio':'Este navegador no soporta notificaciones');return false}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('Permiso de notificaciones denegado');return false}
  const reg=await getReg();
  const token=await firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg});
  const base={token,ua:navigator.userAgent.slice(0,160),actualizado:TS()};
  if(!DEVICE)Object.assign(base,{creado:TS(),resumen:true,horaResumen:8,recordatorios:true,rutinas:true,nombre:isIOS?'iPhone':'Navegador'});
  await DEV.doc(DEVICE_ID).set(base,{merge:true});
  DEVICE={...(DEVICE||{resumen:true,horaResumen:8,recordatorios:true}),token};
  return true;
}
function setPref(k,v){DEVICE={...DEVICE,[k]:v};return DEV.doc(DEVICE_ID).set({[k]:v,actualizado:TS()},{merge:true}).catch(e=>toast('Error: '+e.message))}


/* =========================================================
   AJUSTES
   ========================================================= */
function openSettings(){
  const perm=pushSupported()?Notification.permission:'na',on=perm==='granted'&&DEVICE&&DEVICE.token;let estado;
  if(!pushSupported())estado=isIOS&&!standalone?'En iPhone: Safari → Compartir → <b>Agregar a pantalla de inicio</b>, ábrela desde el ícono y vuelve aquí.':'Este navegador no soporta notificaciones.';
  else if(perm==='denied')estado='<b class="mal">Bloqueadas.</b> Actívalas en los ajustes del sistema para esta app.';
  else if(on)estado='<b>Activas en este dispositivo.</b>';else estado='Recibe el resumen del día y recordatorios de entregas y avances.';
  const bloque=(t,i,h,ab)=>`<details class="blq" ${ab?'open':''}><summary>${ic(i)}<span>${t}</span>${ic('right','fl2')}</summary><div class="in">${h}</div></details>`;
  openSheet(`${cabeza('Ajustes')}
    <div class="seg">${[['auto','auto','Auto'],['light','sun','Claro'],['dark','moon','Oscuro']].map(([k,i,t])=>`<button data-th="${k}" class="${THEME===k?'on':''}">${ic(i)} ${t}</button>`).join('')}</div>
    <span class="flbl">Estilo</span><div class="ops">${[['corp','Corporativo','Plano, sólido y sobrio'],['vidrio','Vidrio','Translúcido, con color de fondo']].map(([k,n,d])=>`<button data-estilo-set="${k}" class="${LS.get('estilo','corp')===k?'on':''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    <span class="flbl">Color</span><div class="luces">${LUCES.map(([k,n])=>`<button data-luz-set="${k}" class="${LUZ===k?'on':''}"><i class="orbi" data-luz="${k==='auto'?luzHora():k}"></i>${n}</button>`).join('')}</div>
    <div data-solo-vidrio ${LS.get('estilo','corp')==='corp'?'hidden':''}><span class="flbl">Fondo</span><div class="seg">${[['bruma','Bruma'],['plano','Plano']].map(([k,n])=>`<button data-fondo-set="${k}" class="${LS.get('fondo','bruma')===k?'on':''}">${n}</button>`).join('')}</div></div>
    <span class="flbl">Tamaño del texto en el plan</span>${densHTML()}
    ${bloque('Notificaciones','bell',`<p class="note">${estado}</p>${on?`
      <div class="tg"><div>Resumen diario<small>Activas, entregas de hoy y atrasadas</small></div><div class="dhr"><select id="pH">${Array.from({length:17},(_,i)=>i+5).map(h=>`<option value="${h}" ${DEVICE.horaResumen==h?'selected':''}>${h}:00</option>`).join('')}</select><label class="sw"><input type="checkbox" id="pR" ${DEVICE.resumen!==false?'checked':''}><i></i></label></div></div>
      <div class="tg"><div>Recordatorios<small>9:00 lo del día, 18:00 lo de mañana</small></div><label class="sw"><input type="checkbox" id="pE" ${DEVICE.recordatorios!==false?'checked':''}><i></i></label></div>
      <div class="tg"><div>Rutinas<small>Al empezar cada horario</small></div><label class="sw"><input type="checkbox" id="pRu" ${DEVICE.rutinas!==false?'checked':''}><i></i></label></div>`:''}
      ${pushSupported()&&perm!=='denied'?`<button class="big ${on?'ghost':''}" data-push>${on?'Volver a registrar este dispositivo':'Activar notificaciones'}</button>${on?'<button class="big ghost" data-test>Probar notificación</button>':''}`:''}`,!on)}
    ${bloque('Nuestros Planes (Elia)','heart','<div id="eliaBox"></div>')}
    ${bloque('Gemini: notas a tareas','sparkle',`<label class="f"><span>API key</span><input id="gK" type="password" value="${esc(GEM.key)}" placeholder="AIza…" autocapitalize="off" autocorrect="off"></label><label class="f"><span>Modelo</span><input id="gM" value="${esc(GEM.model)}" autocapitalize="off" autocorrect="off"></label><p class="note">Se guarda solo en este dispositivo. Se consigue en aistudio.google.com → Get API key.</p>`)}
    ${bloque('Atajos de iPhone','phone','<div id="atBox"></div>')}
    <button class="big ghost" id="btnRegalos">${ic('gift')} Ideas de regalo</button>
    ${ESCR?`<div class="card" style="margin:12px 0;padding:4px 16px"><div class="tg" style="border:0"><div>Abrir al encender la compu<small>Se queda junto al reloj</small></div><label class="sw"><input type="checkbox" data-ini ${ESC_INFO.inicio?'checked':''}><i></i></label></div></div>`:isDesk()?`<a class="big ghost" style="text-decoration:none" href="https://github.com/DiegoBasan/TRACKING-DBOS/releases/latest/download/Tracker.exe">${ic('ext')} App para Windows</a>`:''}
    ${isDesk()?`<button class="big ghost" data-kbd>Atajos de teclado</button>`:`<button class="big ghost" data-sync>${ic('refresh')} Traer cambios de Notion</button>`}
    <p class="note cen">Órbita ${esc(VERSION)} · ${RAW.length} tareas · ${SYNC==='off'?'sin conexión':'en línea'}</p>`);
  const s=$('sheet');
  s.querySelectorAll('[data-luz-set]').forEach(b=>b.onclick=()=>{LUZ=b.dataset.luzSet;LS.set('luz2',LUZ);applyTheme();s.querySelectorAll('[data-luz-set]').forEach(x=>x.classList.toggle('on',x===b))});
  s.querySelectorAll('[data-estilo-set]').forEach(b=>b.onclick=()=>{const k=b.dataset.estiloSet;LS.set('estilo',k);applyTheme();s.querySelectorAll('[data-estilo-set]').forEach(x=>x.classList.toggle('on',x===b));s.querySelector('[data-solo-vidrio]').hidden=k==='corp';dispatchEvent(new Event('resize'))});
  s.querySelectorAll('[data-fondo-set]').forEach(b=>b.onclick=()=>{LS.set('fondo',b.dataset.fondoSet);applyTheme();s.querySelectorAll('[data-fondo-set]').forEach(x=>x.classList.toggle('on',x===b))});
  const ini=s.querySelector('[data-ini]');if(ini)ini.onchange=()=>{ESC_INFO.inicio=ini.checked;aHost('inicio',{on:ini.checked})};
  bindDens(s);const kb=s.querySelector('[data-kbd]');if(kb)kb.onclick=openAtajosTeclado;const sy=s.querySelector('[data-sync]');if(sy)sy.onclick=()=>traerNotion(sy);
  s.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{THEME=b.dataset.th;try{localStorage.setItem('tracker-theme',THEME)}catch(e){}applyTheme();s.querySelectorAll('[data-th]').forEach(x=>x.classList.toggle('on',x===b))});
  const pb=s.querySelector('[data-push]');
  if(pb)pb.onclick=async()=>{pb.disabled=true;pb.style.opacity=.6;
    try{if(await enablePush()){toast('Notificaciones activadas');openSettings()}}catch(e){toast('Error: '+(e.message||e))}
    pb.disabled=false;pb.style.opacity=1};
  const tb=s.querySelector('[data-test]');
  if(tb)tb.onclick=async()=>{try{const r=await getReg();await r.showNotification('Tracker',{body:'Así se verán tus avisos ✓',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'prueba'})}catch(e){toast('Error: '+(e.message||e))}};
  const sg=()=>{GEM={key:$('gK').value.trim(),model:$('gM').value.trim()||GEM_DEF};try{localStorage.setItem('tracker-gemini',JSON.stringify(GEM))}catch(e){}};
  $('gK').onchange=sg;$('gM').onchange=sg;
  const pH=$('pH');if(pH)pH.onchange=()=>setPref('horaResumen',+pH.value);
  const pR=$('pR');if(pR)pR.onchange=()=>setPref('resumen',pR.checked);
  const pE=$('pE');if(pE)pE.onchange=()=>setPref('recordatorios',pE.checked);
  const pRu=$('pRu');if(pRu)pRu.onchange=()=>setPref('rutinas',pRu.checked);
  if(typeof eliaSettings==='function')eliaSettings($('eliaBox'));
  atajosBox();
}

