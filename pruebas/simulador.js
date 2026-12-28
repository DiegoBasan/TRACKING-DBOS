/* Firebase simulado en memoria, con datos inventados. Solo lo usa la prueba de la app de Windows (windows/prueba.mjs) */
(function(){
const store={};const subs=[];
const clone=o=>JSON.parse(JSON.stringify(o));
const fire=()=>setTimeout(()=>subs.forEach(s=>s()),0);
function DocRef(path){return{path,id:path.split('/').pop(),collection:n=>ColRef(path+'/'+n),
 set(d,o){store[path]=o&&o.merge?{...(store[path]||{}),...clone(d)}:clone(d);window.__writes.push(['set',path,clone(d)]);fire();return Promise.resolve()},
 update(d){return this.set(d,{merge:true})},delete(){delete store[path];window.__writes.push(['del',path]);fire();return Promise.resolve()},
 get:()=>Promise.resolve({exists:!!store[path],id:path.split('/').pop(),data:()=>store[path]}),
 onSnapshot(o,cb){if(typeof o==='function')cb=o;const f=()=>cb({exists:!!store[path],data:()=>store[path]});subs.push(f);setTimeout(f,0);return()=>{}}}}
function ColRef(path,ob){const depth=path.split('/').length+1;
 const docs=()=>{let r=Object.keys(store).filter(k=>k.startsWith(path+'/')&&k.split('/').length===depth).map(k=>({id:k.split('/').pop(),data:()=>clone(store[k])}));if(ob)r=r.filter(d=>d.data()[ob]!=null).sort((a,b)=>(a.data()[ob]>b.data()[ob]?1:-1));return r};
 const snap=()=>({docs:docs(),empty:!docs().length,metadata:{fromCache:false,hasPendingWrites:false}});
 return{path,doc:id=>DocRef(path+'/'+(id||Math.random().toString(36).slice(2))),where(){return this},orderBy(k){return ColRef(path,k)},limit(){return this},add(d){const id='x'+Math.random().toString(36).slice(2);return DocRef(path+'/'+id).set(d)},
 get:()=>Promise.resolve(snap()),onSnapshot(o,cb){if(typeof o==='function')cb=o;let ul='';const f=()=>{const q=snap(),j=JSON.stringify(q.docs.map(d=>d.data())),ig=j===ul;q.docChanges=()=>ig?[]:[1];ul=j;cb(q)};subs.push(f);setTimeout(f,0);return()=>{}}}}
window.__writes=[];window.__store=store;
const mkdb=()=>({collection:n=>ColRef(n),enablePersistence:()=>Promise.resolve(),batch(){const ops=[];return{set:(r,d,o)=>ops.push(()=>r.set(d,o)),delete:r=>ops.push(()=>r.delete()),commit(){ops.forEach(f=>f());return Promise.resolve()}}}});
const DB=mkdb();const fs=()=>DB;fs.FieldValue={serverTimestamp:()=>Date.now()};
const user={uid:'u1',email:'demo@ejemplo.com',refreshToken:'r'};
const auth={getRedirectResult:()=>Promise.resolve(),onAuthStateChanged:f=>setTimeout(()=>f(user),20),signOut:()=>Promise.resolve()};
window.firebase={initializeApp:()=>({auth:()=>auth,firestore:()=>DB}),firestore:fs,auth:()=>auth,messaging:()=>({getToken:()=>Promise.resolve('t'),onMessage(){}})};
firebase.auth.GoogleAuthProvider=function(){this.setCustomParameters=()=>{}};
/* ---- datos inventados ---- */
const p2=n=>String(n).padStart(2,'0'),day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const A='tracking-dbos/app/';let k=0;
const act=(t,i,f,o={})=>{const id='A'+(100+k++);store[A+'actividades/'+id]={id,titulo:t,inicio:day(i),fin:day(f),estado:'Pendiente',tipo:'simple',notas:'',categoria:'',icono:'',orden:'',fuente:'',...o}};
act('Comprar pintura',0,0);act('Junta de vecinos',0,0,{hora:'09:00',horaFin:'10:00'});act('Regar plantas',0,0);act('Llamar al dentista',0,0,{hora:'17:00'});
act('Armar librero',-1,2,{tipo:'tracker',etapas:[['Medir',-1,1],['Cortar',0,0],['Barnizar',2,0]].map(([t,d,c],i)=>({id:'e'+i,titulo:t,fecha:day(d),completada:!!c,completadaEn:c?day(d):''}))});
act('Preparar maleta',1,1);act('Viaje al lago',2,4);act('Pagar luz',3,3);act('Lavar coche',0,0,{estado:'Completada'});
[['Lista del súper\n- Leche\n- Pan\n- Café','#bfdbfe'],['Clave del wifi en el refri','#fde68a'],['Ideas para el jardín\n- Lavanda\n- Romero','#bbf7d0'],['Llamar a la tía Lola','#fbcfe8']].forEach(([texto,color],i)=>store[A+'postits/p'+i]={texto,color,creado:i+1});
['Probar receta nueva'].forEach((texto,i)=>store[A+'notas/n'+i]={texto,creado:i+1});
store['tracking-dbos/app']={rutinasSeeded:true,propositosSeeded:true};
window.fetch=((of)=>(u,o)=>{u=String(u);if(u.includes('workers.dev'))return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true,opciones:[]})});return of(u,o)})(window.fetch);
})();
