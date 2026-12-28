/* Prueba de la app en un Windows real, con datos inventados (pruebas/simulador.js). node windows/prueba.mjs <Tracker.exe> <carpeta de salida> */
import {chromium} from 'playwright-core';
import {spawn,execFileSync} from 'node:child_process';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
const [exe,out]=process.argv.slice(2).map(p=>path.resolve(p)),raiz=path.resolve(import.meta.dirname,'..'),datos=fs.mkdtempSync(path.join(os.tmpdir(),'trk'));fs.mkdirSync(out,{recursive:true});
let fallas=0;const log=[],ok=(n,b,x='')=>{if(!b)fallas++;const l=`${b?'bien ':'FALLA'} ${n} ${x===''?'':JSON.stringify(x)}`;log.push(l);console.log(l)},dt=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webmanifest':'application/json'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(raiz,p);if(!f.startsWith(raiz)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  let b=fs.readFileSync(f);if(p==='/index.html')b=b.toString().replace(/<script defer src="https:\/\/www\.gstatic\.com\/firebasejs\/[^"]*-app-compat\.js"><\/script>/,'<script defer src="pruebas/simulador.js"></script>').replace(/<script defer src="https:\/\/www\.gstatic[^>]*><\/script>/g,'');
  r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)}).listen(8123);
const ps=(que,...a)=>{const o=['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(import.meta.dirname,'prueba.ps1'),que];'abcd'.split('').forEach((k,i)=>{if(typeof a[i]==='number')o.push('-'+k,String(Math.round(a[i])))});const t=a.find(x=>typeof x==='string');if(t!=null)o.push('-txt',t);return execFileSync('powershell',o,{encoding:'utf8'}).trim()};
const lista=()=>JSON.parse(ps('lista')),foto=n=>ps('foto',path.join(out,n+'.png'));
let proc,nav,pg;
async function conecta(){pg=null;nav=null;
  for(let i=0;i<60;i++){try{nav=await chromium.connectOverCDP('http://127.0.0.1:9333');break}catch(e){await dt(500)}}
  for(let i=0;i<40&&!pg;i++){for(const p of nav?.contexts().flatMap(c=>c.pages())||[])if(await p.evaluate(()=>typeof VENT!=='undefined').catch(()=>false)){pg=p;break}await dt(300)}
  if(!pg)throw new Error('la app no abrió');pg.on('pageerror',e=>ok('error JS',false,e.message));pg.on('close',()=>log.push('· página cerrada para playwright'));nav.on('disconnected',()=>log.push('· navegador desconectado'))}
async function abre(){
  proc=spawn(exe,['--url=http://localhost:8123/','--puerto=9333','--datos='+datos]);const t0=Date.now();
  await conecta();await pg.waitForFunction(()=>typeof POSTS!=='undefined'&&POSTS.length>0);return Date.now()-t0}
const texto=i=>pg.evaluate(i=>__store['tracking-dbos/app/postits/'+i]?.texto,i);
try{
  ok('abre',true,(await abre())+' ms');await dt(1500);foto('1-principal');
  await pg.evaluate(()=>{POSTS.slice(0,4).forEach(p=>flotaPost(p.id));flotaDia()});await dt(3500);
  let v=lista(),fl=v.filter(x=>!x.barra);ok('5 flotantes a la vez',fl.length===5,v);ok('ninguna lleva barra',fl.every(x=>!x.barra&&x.encima));
  ok('estilos dentro',await pg.evaluate(()=>[...VENT.values()].every(v=>v.w.document.styleSheets.length>0&&v.w.document.compatMode==='CSS1Compat')));
  foto('2-flotantes');
  // Con la ventana principal cerrada siguen vivas
  ps('cierra',v.find(x=>x.barra).h);v=lista();ok('cerrar la principal deja las flotantes',v.length===5&&v.every(x=>!x.barra),v.length);
  await dt(1500);const bl=await(await fetch('http://127.0.0.1:9333/json/list')).json();log.push('blancos: '+bl.map(x=>x.type+' '+x.url).join(' | '));
  if(pg.isClosed()){log.push('playwright soltó la página; se reconecta');await conecta()}ok('la página sigue corriendo escondida',await pg.evaluate(()=>VENT.size===5));
  // Mover con el mouse real, desde la orilla de la nota
  const de=async id=>{const r=await pg.evaluate(k=>{const w=VENT.get(k).w;return[w.screenX,w.screenY]},id);return lista().filter(x=>!x.barra).sort((a,b)=>Math.hypot(a.x-r[0],a.y-r[1])-Math.hypot(b.x-r[0],b.y-r[1]))[0]};
  let a=await de('post_p0');ps('arrastra',a.x+40,a.y+8,a.x-460,a.y+158);let b=lista().find(x=>x.h===a.h);ok('se mueve arrastrando',Math.abs(b.x-a.x+500)<25&&Math.abs(b.y-a.y-150)<25,[a.x,a.y,b.x,b.y]);
  ps('arrastra',b.x+b.w-6,b.y+b.a-6,b.x+b.w+94,b.y+b.a+54);let c=lista().find(x=>x.h===a.h);ok('se estira de la esquina',c.w-b.w>70&&c.a-b.a>35,[b.w,b.a,c.w,c.a]);
  // Escribir con teclado real
  ps('clic',c.x+c.w/2,c.y+c.a-70);ps('teclea','^{END}{ENTER}Huevos');await dt(900);ok('se escribe y se guarda',/Huevos/.test(await texto('p0')),await texto('p0'));
  ps('mueve',c.x+c.w/2,c.y+c.a-50);foto('3-post-controles');
  // Cambios que llegan de otro lado, con la principal escondida
  await pg.evaluate(()=>POST_COL.doc('p1').set({texto:'Cambio hecho en el celular'},{merge:true}));await dt(900);ok('recibe cambios escondida',await pg.evaluate(()=>VENT.get('post_p1').w.document.querySelector('textarea').value)==='Cambio hecho en el celular');
  // Atajos globales
  const n=await pg.evaluate(()=>POSTS.length);ps('atajo',78);await dt(1500);ok('Ctrl+Alt+N crea post-it',await pg.evaluate(()=>POSTS.length)===n+1);ps('teclea','Nota nueva');await dt(900);ok('y queda listo para escribir',await pg.evaluate(()=>POSTS.at(-1).texto)==='Nota nueva',await pg.evaluate(()=>POSTS.at(-1).texto));
  ps('atajo',84);await dt(1500);ps('teclea','Dentista martes 5pm');foto('4-captura');ps('teclea','{ENTER}');await dt(1200);ok('Ctrl+Alt+T guarda la tarea',await pg.evaluate(()=>RAW.some(x=>x.titulo==='Dentista'&&x.hora==='17:00')));ok('la captura se cierra sola',!await pg.evaluate(()=>VENT.has('captura')));
  ps('atajo',72);ok('Ctrl+Alt+H esconde todo',lista().filter(x=>!x.barra).length===0);ps('atajo',72);ok('y lo regresa',lista().filter(x=>!x.barra).length===6,lista().length);
  // Enfoque
  await pg.evaluate(()=>{openFoco(ACTS.find(a=>!hecha(a)).id);document.querySelector('.ffl').click()});await dt(1500);await pg.evaluate(()=>VENT.get('foco').w.document.querySelector('[data-a=go]').click());await dt(2500);ok('enfoque corre',/^24:5/.test(await pg.evaluate(()=>VENT.get('foco').w.document.querySelector('.vft').textContent)));foto('5-enfoque');
  await pg.evaluate(()=>cerrarFoco());await dt(600);
  // Cerrar una con su botón
  await pg.evaluate(()=>VENT.get('post_p2').w.document.querySelector('[data-vx]').click());await dt(800);ok('quitar del escritorio no borra la nota',!!await texto('p2')&&!await pg.evaluate(()=>VENT.has('post_p2')));
  await pg.evaluate(()=>{LS.set('theme','dark');THEME='dark';applyTheme()});await dt(700);foto('6-oscuro');
  const ram=execFileSync('powershell',['-NoProfile','-c',"[math]::Round(((Get-Process Tracker,msedgewebview2 -ErrorAction SilentlyContinue|Measure-Object PrivateMemorySize64 -Sum).Sum)/1MB)"],{encoding:'utf8'}).trim();log.push('memoria total con 5 flotantes: '+ram+' MB');
  // Cerrar del todo y volver a abrir: regresan donde estaban
  const antes=lista().filter(x=>!x.barra).map(x=>[x.x,x.y,x.w,x.a].join()).sort();await nav.close().catch(()=>{});execFileSync('taskkill',['/F','/T','/PID',String(proc.pid)]);await dt(2500);pg=null;nav=null;await abre();await dt(3500);
  const desp=lista().filter(x=>!x.barra).map(x=>[x.x,x.y,x.w,x.a].join()).sort();ok('al reabrir vuelven en su lugar',desp.length>=4&&desp.every(x=>antes.includes(x)),[antes,desp]);foto('7-reabierta');
  // Segunda copia: solo trae la que ya está abierta
  spawn(exe,['--url=http://localhost:8123/','--datos='+datos]);await dt(2500);ok('una sola copia',execFileSync('tasklist',['/FI','IMAGENAME eq Tracker.exe','/NH'],{encoding:'utf8'}).split('Tracker.exe').length-1===1);
}catch(e){ok('la prueba terminó',false,String(e.stack||e));try{foto('error')}catch(_){}}
const err=path.join(datos,'errores.txt');if(fs.existsSync(err)){fallas++;log.push('errores.txt:\n'+fs.readFileSync(err,'utf8'))}
log.push('FALLAS '+fallas);fs.writeFileSync(path.join(out,'resultado.txt'),log.join('\n')+'\n');console.log(log.at(-1));
try{execFileSync('taskkill',['/F','/T','/IM','Tracker.exe'])}catch(e){}
process.exit(fallas?1:0);
