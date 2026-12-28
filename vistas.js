/* Órbita v4 · VISTAS: marco (barra, tira, dock, riel), Hoy, Plan (3 días · Semana · Mes · Full · Lista) y Cajón */
const HIDE_ELIA=()=>!ELIA.length&&!S.hide.has('elia');
const SECC=()=>S.view==='hoy'?'hoy':S.view==='cal'||S.view==='list'?'plan':S.view==='caj'?'caj':'rit';
const enDia=ds=>ACTS.filter(a=>a.inicio<=ds&&a.fin>=ds);
const hecha=a=>status(a)==='Completada';
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const relDia=ds=>{const k=dd(TODAY,ds);return k===0?'Hoy':k===1?'Mañana':k===-1?'Ayer':''};
const nomDia=ds=>{const d=P(ds);return relDia(ds)||`${DIAS[d.getDay()]} ${d.getDate()}`};
Object.assign(ICONS,{
  orbe:'<circle cx="12" cy="12" r="8.5"/><path d="M5.2 17.2C9.5 15.8 16 11 18.6 6.6"/>',
  capas:'<rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="14" width="10" height="6" rx="2"/><path d="M18 17h2"/>',
  ritmo:'<path d="M20.5 12a8.5 8.5 0 1 1-4-7.2"/><path d="M21 4.5 12.3 13l-3-3"/>',
  cajon:'<path d="M4 13 6.2 5.4A2 2 0 0 1 8.1 4h7.8a2 2 0 0 1 1.9 1.4L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13h4.5l1.3 2.5h4.4l1.3-2.5H20"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  foco:'<circle cx="12" cy="12" r="3.2"/><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/>',
  luego:'<path d="M5 5v14l7-7zM13 5v14l7-7z"/>',
  flota:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><rect x="12" y="11.5" width="6" height="5.5" rx="1"/>'
});

/* =========================================================
   IR A UNA VISTA
   ========================================================= */
function ir(v,op={}){
  if(v==='plan')v=S.plan;if(v==='rit')v=S.ritmo;
  const igual=S.view===v;S.view=v;
  if(v==='cal'||v==='list'){S.plan=v;LS.set('plan',v)}
  if(v==='rut'||v==='prop'){S.ritmo=v;LS.set('ritmo',v)}
  LS.set('view',v);
  if(v==='hoy'&&!op.dia)S.sel=TODAY;
  if(op.dia)selDia(op.dia);
  if(v==='cal'&&!op.quieto){if(igual||S.cmode==='full'){S.sel=TODAY;mesDe(TODAY)}S.jump=true}
  S.selMode=false;SEL.clear();
  entra();render();if(!(v==='cal'&&S.jump))scrollTo({top:0,behavior:igual?'smooth':'auto'});
}
function mesDe(ds){const d=P(ds);S.month=new Date(d.getFullYear(),d.getMonth(),1)}
function selDia(ds){S.sel=ds;mesDe(ds)}
function zoom(m){
  if(m==='list'){ir('list');return}
  S.cmode=m;LS.set('cmode',m);S.view=S.plan='cal';LS.set('plan','cal');LS.set('view','cal');S.jump=true;entra();render();
}
/* Pequeña animación de entrada solo al cambiar de vista (no en cada repintado) */
function entra(dir){const v=$('view');v.classList.remove('entra','de-izq','de-der');void v.offsetWidth;v.classList.add(dir==='i'?'de-izq':dir==='d'?'de-der':'entra')}
/* Avanza o regresa en el tiempo según la vista */
function mover(n){
  if(S.view==='hoy')S.sel=Y(addD(P(S.sel),n));
  else if(S.view!=='cal'||S.cmode==='full')return;
  else if(S.cmode==='mes'){S.month=new Date(S.month.getFullYear(),S.month.getMonth()+n,1);const t=P(TODAY);S.sel=t.getMonth()===S.month.getMonth()&&t.getFullYear()===S.month.getFullYear()?TODAY:Y(S.month)}
  else selDia(Y(addD(P(S.sel),n*(S.cmode==='sem'?7:1))));
  entra(n<0?'i':'d');render();
}

/* =========================================================
   MARCO
   ========================================================= */
function titulos(){
  const d=P(S.sel);
  if(S.view==='hoy'){const h=new Date().getHours(),r=relDia(S.sel);
    return S.sel===TODAY?[`${DIAS[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]}`,h<5?'Buenas noches':h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches']:[r||'Tu día',`${DIAS[d.getDay()]} ${d.getDate()} ${MES3[d.getMonth()]}`]}
  if(S.view==='list')return['Plan','Todas las tareas'];
  if(S.view==='caj')return['','Cajón'];
  if(S.view==='rut'||S.view==='prop'){const t=typeof T==='function'?T():{title:'Rutinas'};return['Ritmo',S.view==='rut'?t.title:'Propósitos']}
  if(S.cmode==='full')return['De corrido',`${cap(MES[S.month.getMonth()])} ${S.month.getFullYear()}`];
  if(S.cmode==='mes')return[String(S.month.getFullYear()),cap(MES[S.month.getMonth()])];
  if(S.cmode==='foco')return[relDia(S.sel)||DIAS[d.getDay()],isDesk()?`${d.getDate()} de ${MES[d.getMonth()]}`:`${d.getDate()} ${MES3[d.getMonth()]}`];
  const a=addD(d,-d.getDay()),b=addD(a,6),k=Math.round((a-addD(P(TODAY),-P(TODAY).getDay()))/6048e5);
  return[k===0?'Esta semana':k===1?'Próxima semana':k===-1?'Semana pasada':String(b.getFullYear()),a.getMonth()===b.getMonth()?`${a.getDate()} – ${b.getDate()} ${(isDesk()?MES:MES3)[b.getMonth()]}`:`${a.getDate()} ${MES3[a.getMonth()]} – ${b.getDate()} ${MES3[b.getMonth()]}`];
}
const enHoy=()=>S.view==='hoy'||S.cmode==='foco'?S.sel===TODAY:S.cmode==='full'?false:S.cmode==='mes'?S.month.getMonth()===P(TODAY).getMonth()&&S.month.getFullYear()===P(TODAY).getFullYear():Math.abs(dd(TODAY,S.sel))<7&&dd(Y(addD(P(TODAY),-P(TODAY).getDay())),S.sel)>=0&&dd(Y(addD(P(TODAY),-P(TODAY).getDay())),S.sel)<7;
const seg=(attr,ops,cur)=>`<div class="mseg" role="tablist">${ops.map(([k,n])=>`<button role="tab" aria-selected="${k===cur}" data-${attr}="${k}" class="${k===cur?'on':''}">${n}</button>`).join('')}</div>`;
/* Tira contextual: en el celular vive pegada al dock (zona del pulgar); en la compu, en la barra de arriba */
function tiraHTML(){
  const s=SECC();
  if(s==='plan')return seg('zoom',[['foco','3 días'],['sem','Semana'],['mes','Mes'],['full','Full'],['list','Lista']],S.view==='list'?'list':S.cmode)+`<button class="tb ${filtrosOn()?'act':''}" data-vista aria-label="Vista y filtros" title="Vista y filtros">${ic('sliders')}</button>`;
  if(s==='rit')return seg('ritmo',[['rut',typeof T==='function'?T().tab:'Rutinas'],['prop','Propósitos']],S.view);
  if(s==='caj'&&!isDesk())return seg('caj',[['pos','Post-its'],['not','Notas'],['cum','Cumples'],['vac','Vacaciones']],S.caj);
  return'';
}
const filtrosOn=()=>S.hide.size>0||S.selMode;
function marco(){
  const s=SECC(),[su,ti]=titulos(),nl=lateList().length;
  document.body.dataset.sec=s;document.body.dataset.view=S.view;document.body.dataset.cmode=S.view==='cal'?S.cmode:'';
  if($('supra').textContent!==su)$('supra').textContent=su;if($('title').textContent!==ti)$('title').textContent=ti;
  const nav=(S.view==='cal'&&S.cmode!=='full')||S.view==='hoy';
  pon($('navf'),(nav?`<button class="tb" data-mov="-1" aria-label="Anterior">${ic('left')}</button>`:'')+(enHoy()?'':nav||S.view==='cal'?`<button class="tb tx" data-ahora>Hoy</button>`:'')+(nav?`<button class="tb" data-mov="1" aria-label="Siguiente">${ic('right')}</button>`:''));
  pon($('fuentes'),s==='plan'?fuentesHTML():'');
  $('btnPanel').hidden=S.view!=='cal';
  const th=tiraHTML(),t=$('tira'),casa=isDesk()?$('top'):document.body;if(t.parentNode!==casa)casa.append(t);if(t.dataset.h!==th){t.innerHTML=th;t.dataset.h=th}t.hidden=!th;document.body.classList.toggle('contira',!!th);
  const nv=[['hoy','orbe','Hoy'],['plan','capas','Plan'],['rit','ritmo','Ritmo'],['caj','cajon','Cajón']];
  const bt=([k,i,n])=>`<button data-ir="${k}" class="${s===k?'on':''}" ${s===k?'aria-current="page"':''}>${ic(i)}<span>${n}</span>${k==='hoy'&&nl?`<b class="tbadge">${nl>99?'99+':nl}</b>`:''}</button>`;
  const dk=nv.slice(0,2).map(bt).join('')+`<button class="mas" data-capta aria-label="Nueva tarea o buscar">${ic('plus')}</button>`+nv.slice(2).map(bt).join('');
  if($('dock').dataset.h!==dk){$('dock').innerHTML=dk;$('dock').dataset.h=dk}
  const rl=nv.map(bt).join('');if($('rnav').dataset.h!==rl){$('rnav').innerHTML=rl;$('rnav').dataset.h=rl}
  /* Celular: los días de la semana viven dentro de la barra fija; así nada se recoloca al deslizar */
  const dias=S.view==='cal'&&(S.cmode==='mes'||S.cmode==='full')&&!isDesk();document.body.classList.toggle('condias',dias);
  if(dias){const dw=P(S.sel).getDay();document.body.style.setProperty('--cols',lente(dw));const h=dowHTML(dw);if($('dias').dataset.h!==h){$('dias').innerHTML=h;$('dias').dataset.h=h}}
  renderSel();
}
const fuentesHTML=()=>[['notion','Notion'],['mine','Mías'],['elia','Elia']].filter(([k])=>k!=='elia'||!HIDE_ELIA()).map(([k,n])=>`<button data-src="${k}" class="fu ${S.hide.has(k)?'off':''}" aria-pressed="${!S.hide.has(k)}" style="--c:${ORIGIN[k]}"><i></i>${n}</button>`).join('');

const pon=(e,h)=>{if(e.dataset.h!==h){e.innerHTML=h;e.dataset.h=h}};
/* Repintado: si el resultado es idéntico al que ya está en pantalla no se toca nada.
   pide() junta varios avisos de datos en un solo repintado por cuadro */
let ULT='',PID=0;
function pide(){if(PID)return;const f=()=>{PID=0;if((LP&&LP.active)||DRAG||DSL?.on)return void setTimeout(pide,400);render()};
  /* Escondida en la bandeja no hay cuadros de pantalla: se usa un temporizador para que las flotantes sigan al día */
  if(document.hidden){PID=-1;setTimeout(()=>{if(PID===-1)f()},60)}else PID=requestAnimationFrame(f)}
function render(){
  if(PID){if(PID>0)cancelAnimationFrame(PID);PID=0}
  const nv=$('nIn')?.value||'',nf=document.activeElement?.id==='nIn',fq=document.activeElement?.id==='q';
  const html=S.view==='hoy'?hoyView():S.view==='cal'?planView():S.view==='list'?listView():S.view==='caj'?cajonView():
    S.view==='rut'?(typeof routinesView==='function'?routinesView():''):(typeof propositosView==='function'?propositosView():'');
  if(html===ULT&&$('view').firstChild){marco();remate();return}
  ULT=html;
  const keep=[...document.querySelectorAll('[data-keep]')].map(e=>[e.dataset.keep,e.scrollTop,e.scrollLeft]);
  marco();
  $('view').innerHTML=html;
  bindView();
  keep.forEach(([k,y,x])=>{const e=document.querySelector(`[data-keep="${k}"]`);if(e){e.scrollTop=y;e.scrollLeft=x}});
  if(S.view==='rut'&&typeof bindRoutines==='function')bindRoutines();
  if(S.view==='prop'&&typeof bindPropositos==='function')bindPropositos();
  if(typeof bindCumples==='function')bindCumples();
  const ni=$('nIn');if(ni&&nv)ni.value=nv;if(ni&&nf)ni.focus();
  if(fq&&$('q')){const q=$('q');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
  remate();
}
function remate(){
  if(S.jump&&S.view==='cal'){S.jump=false;irAHoy()}
  if(S.hlScroll){S.hlScroll=false;setTimeout(()=>document.querySelector('.hl')?.scrollIntoView({block:'center',behavior:'smooth'}),0)}
  if(typeof pipRender==='function')pipRender();
  vigilaMes();
}
/* Deja el día de hoy a la vista: centrado en Full, arriba en Semana si queda fuera de pantalla */
function irAHoy(){
  const t=document.querySelector('#view .esHoy');if(!t){scrollTo({top:0});return}
  const r=t.getBoundingClientRect(),top=$('top').offsetHeight+12;
  if(S.cmode==='full')scrollTo({top:scrollY+r.top-innerHeight*.28});
  else if(r.top<top||r.top>innerHeight*.6)scrollTo({top:Math.max(0,scrollY+r.top-top-(S.cmode==='mes'?26:0))});
}

/* =========================================================
   PIEZAS
   ========================================================= */
const CHK='<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="a" cx="12" cy="12" r="9.5"/><circle class="p" cx="12" cy="12" r="9.5" pathLength="100"/><path d="m7.8 12.4 2.8 2.8 5.6-6"/></svg>';
/* Botón redondo: un toque termina la tarea; el aro muestra cuánto lleva */
const okBtn=a=>{const s=status(a),p=prog(a),pc=s==='Completada'?100:p.n?p.pct:s==='En curso'?50:0;
  return a.fuente==='elia'&&a.eKind==='evento'?'':`<button class="okb ${s==='Completada'?'on':''}" data-ok="${esc(a.id)}" style="--v:${pc}" aria-label="${s==='Completada'?'Reabrir':'Terminar'}: ${esc(a.titulo)}">${CHK}</button>`};
const atras=a=>a.fuente!=='elia'&&late(a);
function meta(a){
  const p=prog(a),x=[];
  if(horaTxt(a))x.push(`<span class="hr">${horaTxt(a)}</span>`);
  if(atras(a))x.push(`<span class="mal">hace ${dd(a.fin,TODAY)} d</span>`);
  else if(a.inicio!==a.fin)x.push(rangeTxt(a));
  x.push(a.fuente==='elia'?esc(a.ePlace||a.eTipo||'Elia'):a.fuente==='notion'&&a.notionStatus?esc(a.notionStatus):CATS[catOf(a)].n);
  if(p.n)x.push(`${p.d} de ${p.n}`);
  return x.join(' · ');
}
function rowHTML(a,op={}){
  const s=status(a);
  return`<div class="row ${s==='Completada'?'isdone':''} ${S.hl===a.id?'hl':''}" data-lp="${esc(a.id)}" data-rid="${esc(a.id)}" data-desliza style="--c:${colorOf(a)}">
    <span class="dsl i">${ic('check')}</span><span class="dsl d">Mañana ${ic('luego')}</span>
    <div class="rin">${op.grip&&a.fuente!=='elia'&&fino()?`<span class="grip" data-grip title="Arrastra para ordenar">${ic('grip')}</span>`:''}<div class="ico ${stCls(s)}">${ic(isPin(a)?'pin':iconOf(a))}</div>
    <div class="t"><b>${a.alarma==='1'?'<i class="al"></i>':''}${esc(a.titulo)}</b><small>${op.fecha&&a.inicio===a.fin?sh(a.inicio)+' · ':''}${meta(a)}</small>${mdots(a)}</div>${okBtn(a)}</div></div>`;
}
/* Ficha: la tarea en Semana y 3 días */
function ficha(a,ds){
  const p=prog(a),n=dd(a.inicio,a.fin)+1,sigue=a.inicio<ds;
  return`<div class="fi ${barCls(a)} ${sigue?'sigue':''} ${n>1&&a.fin>ds?'va':''} ${S.hl===a.id?'hl':''} ${SEL.has(a.id)?'sel':''}" style="--c:${colorOf(a)}" data-lp="${esc(a.id)}">
    <span class="tx"><span class="nw">${ic(isPin(a)?'pin':iconOf(a),'ii')}${a.hora?`<b class="bh">${hhmm(a.hora)}</b></span> `:'</span>'}${esc(a.titulo)}</span>${n>1?`<small class="nd2">${dd(a.inicio,ds)+1}/${n}</small>`:''}${p.n?`<i class="fp" style="width:${p.pct}%"></i>`:''}</div>`;
}
const cumFi=ds=>typeof cumsDelDia==='function'?cumsDelDia(ds).map(c=>`<div class="fi cumi" style="--c:${CUM_COLOR}" data-cumopen="${esc(c.id)}"><span class="tx">${ic('cake','ii')}${esc(c.nombre)}${cumEdad(c,ds)?` · ${cumEdad(c,ds)}`:''}</span></div>`).join(''):'';

/* =========================================================
   HOY
   ========================================================= */
function semanaTira(){
  const d=P(S.sel),ws=addD(d,-d.getDay());let h='';
  for(let i=0;i<7;i++){const x=addD(ws,i),ds=Y(x),L=enDia(ds),ab=L.filter(a=>!hecha(a)).length;
    h+=`<button data-hdia="${ds}" class="${ds===S.sel?'on':''} ${ds===TODAY?'tod':''}" aria-label="${DIAS[x.getDay()]} ${x.getDate()}, ${ab} por hacer"><small>${DIAS[x.getDay()].slice(0,3)}</small><b>${x.getDate()}</b><i class="cg">${'<u></u>'.repeat(Math.min(4,Math.ceil(ab/2)))}</i></button>`}
  return`<div class="stira">${h}</div>`;
}
/* El día como órbita: medianoche abajo, mediodía arriba. El arco claro es el tiempo que ya pasó; los de color, lo que tiene hora */
const minD=h=>{const[a,b]=String(h).split(':').map(Number);return a*60+(b||0)};
function orbita(){
  const C=130,R=104,pt=(m,r)=>{const t=(m/1440*360+90)*Math.PI/180;return[C+r*Math.cos(t),C+r*Math.sin(t)]};
  const arco=(m0,m1,r)=>{const[a,b]=pt(m0,r),[c,d]=pt(m1,r);return`M${a.toFixed(1)} ${b.toFixed(1)}A${r} ${r} 0 ${m1-m0>720?1:0} 1 ${c.toFixed(1)} ${d.toFixed(1)}`};
  const L=enDia(S.sel).filter(a=>a.eKind!=='evento'),n=L.filter(a=>!hecha(a)).length,hoy=S.sel===TODAY,now=new Date(),mn=now.getHours()*60+now.getMinutes();
  const ev=enDia(S.sel).filter(a=>a.hora).map(a=>{const m=minD(a.hora),f=a.horaFin?Math.max(m+20,minD(a.horaFin)):m+34;return`<path class="ev ${hecha(a)?'x':''}" data-abre="${esc(a.id)}" style="--c:${colorOf(a)}" d="${arco(m,Math.min(1438,f),R+13)}"><title>${esc(hhmm(a.hora)+' '+a.titulo)}</title></path>`}).join('');
  let ru='';if(typeof RUTS!=='undefined'&&S.sel<=TODAY)RUTS.forEach(r=>slotsFor(r,S.sel).forEach((w,i)=>{const h=w.ini||w.fin;if(!h)return;const[x,y]=pt(minD(h),R-13);ru+=`<circle class="ru ${isDone(S.sel,r.id+'_'+i)?'on':''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" style="--c:${r.color}"/>`}));
  const[kx,ky]=pt(mn,R),tk=[[360,'6'],[720,'12'],[1080,'18']].map(([m,t])=>{const[x,y]=pt(m,R-30);return`<text x="${x}" y="${y+3.5}">${t}</text>`}).join('');
  const pd=lateList().length,hechas=L.length-n;
  return`<div class="orb"><div class="fl"><b>${hechas}</b><small>${hechas===1?'hecha':'hechas'}</small></div>
    <svg viewBox="0 0 260 260" class="dial" role="img" aria-label="${n} por hacer, ${hechas} hechas"><circle class="pista" cx="130" cy="130" r="${R}"/>${hoy?`<path class="ido" d="${arco(1,Math.max(6,mn),R)}"/>`:''}${ev}${ru}${tk}${hoy?`<circle class="perla" cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="6.5"/>`:''}
      <text class="num" x="130" y="${n?139:136}">${n||'✓'}</text><text class="lab" x="130" y="163">${n?'por hacer':L.length?'todo listo':'día libre'}</text></svg>
    ${pd?`<button class="fl mal" data-repaso><b>${pd}</b><small>${pd===1?'atrasada':'atrasadas'}</small></button>`:`<div class="fl"><b>${enDia(S.sel).filter(a=>a.hora&&!hecha(a)).length}</b><small>con hora</small></div>`}</div>`;
}
/* Qué sigue: lo que está pasando o empieza pronto › alarma › HOY/NOW › en curso › el resto en tu orden */
let SALTA=new Set();
function queSigue(){
  const now=new Date(),mn=now.getHours()*60+now.getMinutes();
  const L=enDia(TODAY).filter(a=>!hecha(a)&&a.eKind!=='evento');if(!L.length)return null;
  const pts=a=>{let v=0;if(a.hora){const m=minD(a.hora),f=a.horaFin?minD(a.horaFin):m+45;v=mn>=m-30&&mn<=f?1000:mn<m?-200-(m-mn)/10:60}
    if(a.alarma==='1')v+=300;if(notionHue(a)===HOT||/^(TF )?NOW$/i.test(a.notionStatus||''))v+=/NOW/i.test(a.notionStatus)?220:90;if(isPin(a))v+=120;if(status(a)==='En curso')v+=70;if(a.fin===TODAY)v+=40;return v};
  let C=L.filter(a=>!SALTA.has(a.id));if(!C.length){SALTA.clear();C=L}
  return C.sort((a,b)=>pts(b)-pts(a)||byDia(a,b))[0];
}
function ahoraCard(){
  const a=queSigue();if(!a)return'';
  const p=prog(a),nx=p.st.find(x=>!x.completada),mn=new Date().getHours()*60+new Date().getMinutes();
  let cu='Sigue';if(a.hora){const k=minD(a.hora)-mn,f=a.horaFin?minD(a.horaFin):minD(a.hora)+45;cu=mn>f?'Quedó pendiente':k>0?`En ${k<60?k+' min':Math.floor(k/60)+' h'+(k%60?' '+k%60:'')}`:'Ahora'}else if(a.alarma==='1')cu='Con alarma';else if(status(a)==='En curso')cu='En curso';
  return`<section class="card ahora" style="--c:${colorOf(a)}"><div class="acab"><span class="cuan">${cu}</span><button class="tb mini2" data-salta title="Ver otra" aria-label="Ver otra">${ic('luego')}</button></div>
    <button class="atit" data-abre="${esc(a.id)}"><span class="ico cp">${ic(iconOf(a))}</span><span><b>${esc(a.titulo)}</b><small>${meta(a)}</small></span></button>
    ${p.n?`<div class="ast">${stepper(a,true)}</div>`:''}
    <div class="abot"><button class="vidrio" data-foco="${esc(a.id)}">${ic('foco')} Enfocar</button><button class="lleno" ${nx?`data-tg="${esc(a.id)}" data-i="${p.st.indexOf(nx)}"`:`data-ok="${esc(a.id)}"`}>${ic('check')} ${nx?esc(nx.titulo):'Hecha'}</button></div></section>`;
}
function rutHoy(){
  if(typeof RUTS==='undefined'||!RUT_READY)return'';
  const P0=[];RUTS.forEach(r=>slotsFor(r,TODAY).forEach((w,i)=>{const on=isDone(TODAY,r.id+'_'+i),ns=nowState(w,TODAY);P0.push({r,w,i,on,ns})}));
  if(!P0.length)return'';
  const o={late:0,now:1,'':2,soon:3},ab=P0.filter(x=>!x.on).sort((a,b)=>o[a.ns]-o[b.ns]),d=P0.length-ab.length;
  return`<section class="card rh"><div class="sect"><button data-ir="rit">${T().title}</button><small>${d} ${T().de} ${P0.length}</small></div>
    <div class="rhl">${ab.length?ab.map(({r,w,i,ns})=>`<button class="rhc ${ns}" data-rk="${esc(r.id)}" data-i="${i}" style="--c:${r.color};--w:${r.grosor||2}"><span class="ck2">${checkSVG(r)}</span><span>${esc(rName(r))}<small>${esc(winTxt(w)||T().hoy)}</small></span></button>`).join(''):`<p class="listo">${ic('check')} ${T().listo}</p>`}</div></section>`;
}
function cumPronto(){
  if(typeof CUMS==='undefined'||!CUMS.length)return'';
  const L=CUMS.map(c=>({c,k:dd(TODAY,cumProx(c))})).filter(x=>x.k<=10).sort((a,b)=>a.k-b.k).slice(0,3);
  return L.length?`<section class="card cp0"><div class="sect"><span>Cumpleaños cerca</span></div>${L.map(({c,k})=>`<button class="cumrow ${k<=1?'soon':''}" data-cumopen="${esc(c.id)}"><div class="cumd"><b>${P(cumProx(c)).getDate()}</b><small>${MES3[P(cumProx(c)).getMonth()]}</small></div><div class="t"><b>${esc(c.nombre)}</b><small>${faltaTxt(k)}</small></div></button>`).join('')}</section>`:'';
}
let VERH=false;
function hoyView(){
  const ds=S.sel,hoy=ds===TODAY,L=enDia(ds),nl=hoy?lateList().length:0;
  const ch=L.filter(a=>a.hora&&!hecha(a)).sort(byHora),sh0=L.filter(a=>!a.hora&&!hecha(a)).sort(byDia),he=L.filter(hecha).sort(byDia);
  const mn=new Date().getHours()*60+new Date().getMinutes();let linea=!hoy;
  const itin=ch.map(a=>{let x='';if(!linea&&minD(a.hora)>mn){linea=true;x='<div class="nowl"><span>ahora</span></div>'}return x+rowHTML(a)}).join('')+(hoy&&!linea&&ch.length?'<div class="nowl"><span>ahora</span></div>':'');
  return`<div class="hoy"><div class="hc1">${semanaTira()}${orbita()}${hoy?ahoraCard():''}</div>
  <div class="hc2">
    ${nl?`<button class="aviso" data-repaso>${ic('clock')}<span><b>${nl} atrasada${nl===1?'':'s'}</b><small>Repásalas en unos segundos</small></span>${ic('right')}</button>`:''}
    ${typeof cumpleDayLine==='function'?cumpleDayLine(ds):''}
    ${ch.length?`<section class="card"><div class="sect"><span>Con hora</span><small>${ch.length}</small></div>${itin}</section>`:''}
    <section class="card"><div class="sect"><span>${ch.length?'En cualquier momento':'Tareas'}</span><small>${sh0.length||''}</small></div><div id="dlist">${sh0.map(a=>rowHTML(a,{grip:true})).join('')||`<div class="empty">${L.length?'Nada pendiente sin hora':'Nada programado este día'}</div>`}</div>
      <button class="dash" data-addday>${ic('plus')} Agregar ${hoy?'para hoy':'este día'}</button></section>
    ${he.length?`<section class="card hech ${VERH?'':'cerr'}"><button class="sect" data-verh><span>Hechas</span><small>${he.length} ${ic(VERH?'down':'right')}</small></button>${VERH?he.map(a=>rowHTML(a)).join(''):''}</section>`:''}
  </div>
  <div class="hc3">${hoy?rutHoy():''}${hoy?cumPronto():''}${isDesk()?notesCard():''}</div></div>`;
}

/* =========================================================
   PLAN
   ========================================================= */
function planView(){
  const c=S.cmode==='sem'?weekView():S.cmode==='foco'?focoView():calView();
  return`<div class="calwrap"><div class="lienzo">${c}</div><div class="sidegrip" title="Arrastra para cambiar el ancho"></div><aside class="side" data-keep="side">${isDesk()?sideHTML():''}</aside></div>`;
}
function sideHTML(){
  const o=[['tar','Día'],['pos','Post-its'],['not','Notas'],['cum','Cumples'],['vac','Vacaciones']],k=o.some(x=>x[0]===S.sside)?S.sside:'tar';
  return seg('sside',o,k)+(k==='tar'?dayPanel():k==='pos'?postitsCard():k==='not'?notesCard():k==='cum'?(typeof cumplesCard==='function'?cumplesCard():''):vacCard());
}
const vacCard=()=>`<div class="card notes"><h2>Vacaciones del equipo</h2><p class="sub">Desliza hacia los lados para ver todas las fechas</p><div class="vac" data-keep="vac"><img src="vacaciones.png" alt="Tabla de vacaciones del equipo"></div></div>`;
function dayPanel(){
  const d=P(S.sel),L=enDia(S.sel).sort(byDia),n=L.filter(a=>!hecha(a)).length;
  return`<div class="card dp"><h2>${DIAS[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]}</h2><p class="sub">${n?`${n} por hacer`:'Nada pendiente'}${L.length-n?` · ${L.length-n} hechas`:''}</p>
    ${typeof cumpleDayLine==='function'?cumpleDayLine(S.sel):''}<div id="dlist">${L.map(a=>rowHTML(a,{grip:true})).join('')||'<div class="empty">Nada programado este día</div>'}</div>
    <button class="dash" data-addday>${ic('plus')} Agregar este día</button></div>`;
}
/* Lente (celular): la columna del día elegido se ensancha para leerse, sin perder el resto del mes */
const dowHTML=dw=>DIAS.map((n,i)=>`<span class="${i===dw?'on':''}">${isDesk()?n.slice(0,3):n[0]}</span>`).join('');
const lente=dow=>isDesk()?'':Array.from({length:7},(_,i)=>`minmax(0,${i===dow?2.15:1}fr)`).join(' ');
function calView(){
  /* Full: desde 5 meses antes hasta 3 meses después del mes actual, todo seguido para desplazarse */
  const full=S.cmode==='full',T0=P(TODAY);
  const m=full?new Date(T0.getFullYear(),T0.getMonth(),1):S.month;
  const first=new Date(m.getFullYear(),m.getMonth()+(full?-5:0),1),lastD=new Date(m.getFullYear(),m.getMonth()+(full?4:1),0);
  const start=addD(first,-first.getDay()),end=addD(lastD,6-lastD.getDay()+(full?0:14));
  let weeks='';
  for(let ws=start;ws<=end;ws=addD(ws,7)){
    const wsS=Y(ws),weS=Y(addD(ws,6));
    /* Acomodo sin huecos: primero las barras de varios días (por inicio y las más largas primero, en el primer carril libre),
       luego las de un día, cada una sube al primer espacio libre de su columna */
    const cOf=a=>[Math.max(0,dd(wsS,a.inicio)),Math.min(6,dd(wsS,a.fin))],multi=a=>{const[c0,c1]=cOf(a);return c1>c0};
    const ev=ACTS.filter(a=>a.inicio&&a.inicio<=weS&&a.fin>=wsS)
      .sort((x,y)=>{const mx=multi(x),my=multi(y);if(mx!==my)return my-mx;if(mx){const[a0,a1]=cOf(x),[b0,b1]=cOf(y);if(a0!==b0)return a0-b0;if(a1-a0!==b1-b0)return(b1-b0)-(a1-a0)}return byHora(x,y)||byOrderCal(x,y)});
    const lanes=[],segs=[],gaps=[];
    ev.forEach(a=>{
      const[c0,c1]=cOf(a);
      let l=lanes.findIndex(o=>!o.slice(c0,c1+1).some(Boolean));if(l<0){l=lanes.length;lanes.push(Array(7).fill(false))}
      for(let c=c0;c<=c1;c++)lanes[l][c]=true;
      const pz=pausasOf(a).length?piezasSemana(a,wsS,weS):[{s:a.inicio>wsS?a.inicio:wsS,e:a.fin<weS?a.fin:weS}];
      pz.forEach(q=>segs.push({a,c0:Math.max(0,dd(wsS,q.s)),c1:Math.min(6,dd(wsS,q.e)),l,cl:q.s===wsS&&a.inicio<wsS,cr:q.e===weS&&a.fin>weS}));
      pausasOf(a).forEach(p=>{if(p.s<=a.inicio||p.e>=a.fin)return;const s=p.s>wsS?p.s:wsS,e=p.e<weS?p.e:weS;if(s>e)return;gaps.push({a,c0:dd(wsS,s),c1:dd(wsS,e),l})});
    });
    let h=`<div class="week" data-ws="${wsS}" style="grid-template-rows:var(--numH) repeat(${Math.max(2,lanes.length)},minmax(var(--laneH),auto)) 5px">`;
    for(let i=0;i<7;i++){
      const d=addD(ws,i),ds=Y(d);
      h+=`<button class="day ${!full&&d.getMonth()!==m.getMonth()?'out':''} ${full&&d.getMonth()%2?'alt':''} ${ds===TODAY?'tod esHoy':''} ${ds===S.sel?'sel':''} ${ds<TODAY?'pas':''}" style="grid-column:${i+1}" data-day="${ds}" data-dia="${ds}"><span class="n">${d.getDate()}</span>${d.getDate()===1?`<em>${MES3[d.getMonth()]}</em>`:''}${typeof cumpleMark==='function'?cumpleMark(ds):''}</button>`;
    }
    segs.forEach(({a,c0,c1,l,cl,cr})=>{
      h+=`<div class="bar ${barCls(a)} ${c1>c0?'lg':''} ${cl?'cl':''} ${cr?'cr':''} ${S.hl===a.id?'hl':''} ${SEL.has(a.id)?'sel':''}" style="--c:${colorOf(a)};grid-column:${c0+1}/${c1+2};grid-row:${l+2}" data-lp="${esc(a.id)}"><span class="tx"><span class="nw">${ic(isPin(a)?'pin':iconOf(a),'ii')}${a.hora?`<b class="bh">${hhmm(a.hora)}</b></span> `:'</span>'}${esc(a.titulo)}</span>${c1>c0?mdots(a):''}</div>`;
    });
    gaps.forEach(({a,c0,c1,l})=>{h+=`<div class="gapln" style="--c:${colorOf(a)};grid-column:${c0+1}/${c1+2};grid-row:${l+2}"></div>`});
    weeks+=h+'</div>';
  }
  const dw=P(S.sel).getDay();
  return`<div class="cal ${full?'full':''}">${isDesk()?`<div class="dow">${dowHTML(dw)}</div>`:''}${weeks}</div>`;
}
/* Semana. Celular: un bloque por día con TODAS sus tareas en fichas que fluyen. Compu: siete columnas para arrastrar entre días */
function weekView(){
  const sel=P(S.sel),ws=addD(sel,-sel.getDay());let h='';
  for(let i=0;i<7;i++){const d=addD(ws,i),ds=Y(d),L=enDia(ds).sort(byDia),n=L.filter(a=>!hecha(a)).length;
    h+=`<section class="sd ${ds===TODAY?'esHoy tod':''} ${ds===S.sel?'sel':''} ${ds<TODAY?'pas':''}" data-dia="${ds}">
      <button class="sdh" data-day="${ds}"><small>${DIAS[d.getDay()].slice(0,3)}</small><b>${d.getDate()}</b><i>${n||''}</i></button>
      <div class="sch" ${isDesk()?`data-keep="s${i}"`:''}>${cumFi(ds)+L.map(a=>ficha(a,ds)).join('')||'<span class="libre">Libre</span>'}</div>
      <button class="sdm" data-addon="${ds}" aria-label="Agregar el ${DIAS[d.getDay()]}">${ic('plus')}</button></section>`}
  return`<div class="sem">${h}</div>`;
}
function focoView(){
  const sel=P(S.sel);let h='';
  for(let i=-1;i<=1;i++){const d=addD(sel,i),ds=Y(d),L=enDia(ds).sort(byDia);
    h+=`<section class="fcol ${ds===TODAY?'tod':''} ${i===0?'mid':''} ${ds<TODAY?'pas':''}" data-dia="${ds}"><button class="fhead" data-day="${ds}"><small>${relDia(ds)||DIAS[d.getDay()]}</small><b>${d.getDate()}</b></button>
      <div class="sch">${cumFi(ds)+L.map(a=>ficha(a,ds)).join('')||'<span class="libre">Libre</span>'}<button class="sdm" data-addon="${ds}" aria-label="Agregar">${ic('plus')}</button></div></section>`}
  return`<div class="foco">${h}</div>`;
}

/* =========================================================
   LISTA: agrupada por día, con lo atrasado arriba
   ========================================================= */
function listView(){
  const q=norm2(S.q),f=S.filter;
  /* Las de Elia que se repiten cada semana no salen aquí; sí siguen en el calendario */
  let L=ACTS.filter(a=>!(a.fuente==='elia'&&a.eRepeat==='semanal')&&(!q||norm2(a.titulo+' '+a.notas+' '+CATS[catOf(a)].n).includes(q)));
  const used=[...new Set(L.map(catOf))];
  const chips=[['all','Por hacer'],['prog','En curso'],['trk','Con avances'],['late','Atrasadas'],['done','Hechas']];
  const rank=a=>a.alarma==='1'?0:isPin(a)?1:status(a)==='En curso'?2:3;
  if(f==='done')L=L.filter(a=>hecha(a)&&a.fin>=Y(addD(P(TODAY),-45)));
  else if(!q)L=L.filter(a=>!hecha(a));
  if(f==='prog')L=L.filter(a=>status(a)==='En curso');if(f==='trk')L=L.filter(isTrk);if(f==='late')L=L.filter(atras);if(CATS[f])L=L.filter(a=>catOf(a)===f);
  const g=new Map(),pon=(k,a)=>{if(!g.has(k))g.set(k,[]);g.get(k).push(a)};
  if(f==='done'||q)[...L].sort((a,b)=>b.fin.localeCompare(a.fin)).forEach(a=>pon(a.fin,a));
  else{L=L.filter(a=>a.fuente!=='elia'||a.fin>=TODAY).sort((a,b)=>(a.inicio<TODAY?TODAY:a.inicio).localeCompare(b.inicio<TODAY?TODAY:b.inicio)||byHora(a,b)||rank(a)-rank(b)||ordKey(a)-ordKey(b)||a.titulo.localeCompare(b.titulo));
    L.filter(atras).forEach(a=>pon('late',a));L.filter(a=>!atras(a)).forEach(a=>pon(a.inicio<TODAY?TODAY:a.inicio,a))}
  const tit=k=>{if(k==='late')return'Atrasadas';const d=P(k),r=relDia(k);return`${r?r+' · ':''}${DIAS[d.getDay()]} ${d.getDate()} ${MES3[d.getMonth()]}`};
  return`<div class="lista"><label class="search">${ic('search')}<input id="q" placeholder="Filtrar esta lista" value="${esc(S.q)}" autocomplete="off"></label>
  <div class="chips" data-keep="chips">${chips.map(([k,t])=>`<button class="chip ${f===k?'on':''}" data-f="${k}">${t}</button>`).join('')}${CAT_ORDER.concat('general').filter(k=>used.includes(k)||f===k).map(k=>`<button class="chip ${f===k?'on':''}" data-f="${k}" style="--c:${CATS[k].c}"><i class="dt"></i>${CATS[k].n}</button>`).join('')}</div>
  <div class="grupos">${[...g].map(([k,l])=>`<section class="card gr ${k==='late'?'gl':''}"><div class="sect"><span>${tit(k)}</span>${k==='late'?`<button class="lk" data-repaso>Repasar</button>`:`<small>${l.length}</small>`}</div>${l.map(a=>rowHTML(a)+(f==='trk'?`<div class="tcs" style="--c:${colorOf(a)}">${stepper(a,true)}</div>`:'')).join('')}</section>`).join('')||'<div class="card empty">Nada por aquí</div>'}</div></div>`;
}

/* =========================================================
   CAJÓN: lo que no es tarea (todavía)
   ========================================================= */
function cajonView(){
  const cum=typeof cumplesCard==='function'?cumplesCard():'';
  if(isDesk())return`<div class="cajon"><div>${postitsCard()}</div><div>${notesCard()}${cum}</div><div class="anch">${vacCard()}</div></div>`;
  return`<div class="cajon uno">${S.caj==='not'?notesCard():S.caj==='cum'?cum:S.caj==='vac'?vacCard():postitsCard()}</div>`;
}

/* =========================================================
   SELECCIÓN MÚLTIPLE
   ========================================================= */
function renderSel(){
  const sb=$('selBar');if(!(S.selMode&&SECC()==='plan')){sb.hidden=true;return}
  sb.hidden=false;const n=SEL.size,x=n?'':'disabled';
  sb.innerHTML=`<b>${n?`${n} elegida${n===1?'':'s'}`:'Toca las tareas'}</b><button data-smov="hecha" ${x}>Hechas</button><button data-smov="hoy" ${x}>Hoy</button><button data-smov="man" ${x}>Mañana</button><label class="fch ${n?'':'dis'}">${ic('cal')}<input type="date" id="selDate" ${x} aria-label="Mover a otra fecha"></label><button data-smov="cancel" aria-label="Cancelar">${ic('x')}</button>`;
}
function moverSel(destino){
  const lista=ACTS.filter(a=>SEL.has(a.id)&&a.fuente!=='elia'),saltadas=SEL.size-lista.length;
  const antes=lista.map(a=>({...a}));
  lista.forEach(a=>{const k=dd(a.inicio,destino);cambiarFechas(a,destino,Y(addD(P(a.fin),k)),true)});
  S.selMode=false;SEL.clear();render();
  toast(`${lista.length} movida${lista.length===1?'':'s'} a ${sh(destino)}`+(saltadas?` · ${saltadas} de Elia no se mueven`:''),()=>{antes.forEach(o=>{const a=ACTS.find(x=>x.id===o.id);if(a)cambiarFechas(a,o.inicio,o.fin,true)});render()});
}

/* =========================================================
   EVENTOS
   ========================================================= */
function terminar(id){
  const a=ACTS.find(x=>x.id===id);if(!a)return;navigator.vibrate?.(12);
  if(a.fuente==='elia'){if(a.eKind==='pendiente')eliaHecho(a.id.replace('elia:pe:',''),!hecha(a)).then(()=>toast('Listo en Nuestros Planes')).catch(e=>toast('No se pudo: '+e.message));return}
  setState(a,hecha(a)?'Pendiente':'Completada');
}
function bindView(){
    const dl=$('dlist');if(dl)bindReorder(dl);
  bindNotes();bindPosts();
  const q=$('q');if(q)q.oninput=()=>{S.q=q.value;render()};
}
/* Un solo escucha para todos los botones con data-*: así un repintado nunca deja botones muertos */
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-ir],[data-zoom],[data-ritmo],[data-caj],[data-sside],[data-mov],[data-ahora],[data-vista],[data-capta],[data-src],[data-hdia],[data-ok],[data-tg],[data-abre],[data-salta],[data-foco],[data-repaso],[data-verh],[data-addday],[data-addon],[data-day],[data-f],[data-rk],[data-smov]');
  if(!b||b.disabled||!b.closest('#app,#dock,#tira,#selBar'))return;const d=b.dataset;
  if('ok'in d){b.classList.add('pop');setTimeout(()=>terminar(d.ok),90);return}
  if('tg'in d){e.stopPropagation();navigator.vibrate?.(8);if(b.classList.contains('nd'))b.classList.toggle('ok');setTimeout(()=>toggleStage(d.tg,+d.i),60);return}
  if('ir'in d)return ir(d.ir);
  if('zoom'in d)return zoom(d.zoom);
  if('ritmo'in d)return ir(d.ritmo);
  if('caj'in d){S.caj=d.caj;LS.set('caj',d.caj);entra();render();scrollTo({top:0});return}
  if('sside'in d){S.sside=d.sside;LS.set('sside',d.sside);render();return}
  if('mov'in d)return mover(+d.mov);
  if('ahora'in d){selDia(TODAY);S.jump=true;entra();render();return}
  if('vista'in d)return openVista();
  if('capta'in d)return openCaptura();
  if('src'in d){S.hide.has(d.src)?S.hide.delete(d.src):S.hide.add(d.src);LS.set('hide',JSON.stringify([...S.hide]));applyFilter();render();return}
  if('hdia'in d){S.sel=d.hdia;entra();render();return}
  if('abre'in d)return openDetail(d.abre);
  if('salta'in d){const a=queSigue();if(a)SALTA.add(a.id);render();return}
  if('foco'in d)return openFoco(d.foco);
  if('repaso'in d)return openRepaso();
  if('verh'in d){VERH=!VERH;render();return}
  if('addday'in d)return openCaptura(S.sel);
  if('addon'in d)return openCaptura(d.addon);
  if('f'in d){S.filter=S.filter===d.f&&d.f!=='all'?'all':d.f;render();return}
  if('rk'in d){const k=d.rk+'_'+d.i,val=!isDone(TODAY,k);b.classList.add('pop');navigator.vibrate?.(12);LOG[TODAY]={...(LOG[TODAY]||{}),[k]:val};LOG_COL.doc(TODAY).set({[k]:val},{merge:true}).catch(er=>toast('Error: '+er.message));setTimeout(render,220);return}
  if('smov'in d){
    if(d.smov==='cancel'){S.selMode=false;SEL.clear();render();return}
    if(d.smov==='hecha'){const l=[...SEL];S.selMode=false;SEL.clear();l.forEach(id=>{const a=ACTS.find(x=>x.id===id);if(a&&a.fuente!=='elia')setState(a,'Completada')});toast(`${l.length} hechas`);render();return}
    return moverSel(d.smov==='hoy'?TODAY:Y(addD(P(TODAY),1)))}
  if('day'in d){
    /* Tocar un día lo elige (en el celular se abre la lente); tocar otra vez el mismo abre ese día completo */
    if(S.sel===d.day&&!isDesk()){ir('hoy',{dia:d.day});return}
    S.sel=d.day;
    const cal=v0('.cal');
    if(cal&&!isDesk()){const dw=P(d.day).getDay();document.body.style.setProperty('--cols',lente(dw));cal.querySelectorAll('.day.sel').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');$('dias').querySelectorAll('span').forEach((x,i)=>x.classList.toggle('on',i===dw));$('dias').dataset.h='';ULT='';return}
    render();
  }
});
const v0=s=>$('view').querySelector(s);
document.addEventListener('change',e=>{if(e.target.id==='selDate'&&e.target.value)moverSel(e.target.value)});
/* Full: el título sigue al mes en pantalla. Lo avisa el navegador (IntersectionObserver); no se mide nada al deslizar */
let OBM=null;
function vigilaMes(){
  OBM?.disconnect();OBM=null;if(S.view!=='cal'||S.cmode!=='full')return;
  OBM=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const d=addD(P(e.target.dataset.ws),3),t=`${cap(MES[d.getMonth()])} ${d.getFullYear()}`;if($('title').textContent!==t)$('title').textContent=t;S.month=new Date(d.getFullYear(),d.getMonth(),1)}},{rootMargin:'-34% 0px -65% 0px'});
  document.querySelectorAll('.cal .week').forEach(w=>OBM.observe(w));
}
/* Celular: la tira de zoom se guarda al bajar y vuelve al subir (con margen, para que no parpadee) */
let SY=0;
let BAJA=false;
addEventListener('scroll',()=>{const y=scrollY,dy=y-SY;if(Math.abs(dy)<28)return;SY=y;const b=dy>0&&y>120;if(b!==BAJA){BAJA=b;document.body.classList.toggle('baja',b)}},{passive:true});
