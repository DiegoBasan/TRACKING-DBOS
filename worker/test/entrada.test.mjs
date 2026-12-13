// Prueba sin internet de las acciones de la cola "Entrada" (Firestore y Notion simulados).
// Uso: node worker/test/entrada.test.mjs
import { generateKeyPairSync } from 'node:crypto';
import assert from 'node:assert/strict';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'x@y', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
  NOTION_TOKEN: 't', KV: { get: async () => null, put: async () => {} },
};
const DOCS = 'projects/diagram-diapp/databases/(default)/documents';
const FS = 'https://firestore.googleapis.com/v1/' + DOCS;
const ROOT = 'tracking-dbos/app';

// ---- Firestore simulado (guarda los campos tal como llegan, codificados) ----
const store = new Map();
const encV = v => v === null ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map(encV) } } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encV(x)])) } } : { stringValue: String(v) };
const decV = v => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : 'arrayValue' in v ? (v.arrayValue.values || []).map(decV) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, decV(x)])) : 'timestampValue' in v ? v.timestampValue : null;
const seed = (path, obj) => store.set(path, Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, encV(v)])));
const doc = path => { const f = store.get(path); return f && Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decV(v)])) };

// ---- Notion simulado: base Entrada ----
const ENTRADA = '433ec8e8bd53812788b6e4e5d517e73a', AGENDA = '433ec8e8bd53811fba8bf5421664714d';
let filas = [], agendaCreadas = [];
let paginaNotion = null;
const rt = s => s ? [{ plain_text: s }] : [];
function fila(o) {
  const id = 'row' + (filas.length + 1);
  filas.push({ id, properties: {
    'Título': { title: rt(o.titulo) }, Para: { select: { name: o.para || 'Personal' } }, 'Acción': { select: { name: o.accion } },
    Fecha: { date: o.fecha ? { start: o.fecha, end: o.fin || null } : null }, Tipo: { rich_text: rt(o.tipo) }, Notas: { rich_text: rt(o.notas) },
    'ID origen': { rich_text: rt(o.idOrigen) }, Estado: { select: { name: 'Nueva' } }, Resultado: { rich_text: [] },
  } });
  return id;
}
const res = id => { const f = filas.find(x => x.id === id).properties; return { estado: f.Estado.select.name, r: f.Resultado.rich_text.map(t => t.plain_text ?? t.text.content).join('') } };

globalThis.fetch = async (url, opt = {}) => {
  const ok = j => new Response(JSON.stringify(j), { status: 200 });
  if (url.startsWith('https://oauth2.googleapis.com/token')) return ok({ access_token: 'tok' });
  const body = opt.body ? JSON.parse(opt.body) : null;
  if (url === FS + ':commit') {
    for (const w of body.writes) {
      if (w.delete) { store.delete(w.delete.replace(DOCS + '/', '')); continue }
      const path = w.update.name.replace(DOCS + '/', '');
      const cur = w.updateMask ? { ...(store.get(path) || {}) } : {};
      Object.assign(cur, w.update.fields); store.set(path, cur);
    }
    return ok({});
  }
  if (url.startsWith(FS) && url.endsWith(':runQuery')) {
    const parent = url.slice(FS.length + 1, -':runQuery'.length), col = body.structuredQuery.from[0].collectionId;
    const out = [...store.keys()].filter(k => k.startsWith(`${parent}/${col}/`) && k.split('/').length === parent.split('/').length + 2)
      .map(k => ({ document: { name: `${DOCS}/${k}`, fields: store.get(k) } }));
    return ok(out.length ? out : [{}]);
  }
  if (url.startsWith(FS + '/') && (!opt.method || opt.method === 'GET')) {
    const path = url.slice(FS.length + 1), f = store.get(path);
    return f ? ok({ name: `${DOCS}/${path}`, fields: f }) : new Response('{}', { status: 404 });
  }
  if (url.startsWith('https://api.notion.com/v1/')) {
    const p = url.slice('https://api.notion.com/v1/'.length);
    if (p === `databases/${ENTRADA}/query`) return ok({ results: filas.filter(f => f.properties.Estado.select.name === 'Nueva').slice(0, body.page_size) });
    if (p === `databases/${AGENDA}/query`) return ok({ results: [], has_more: false });
    if (p === 'pages' && body.parent?.database_id === AGENDA) { agendaCreadas.push(body.properties); return ok({ id: 'ag' + agendaCreadas.length }) }
    if (p === 'databases/68baf48f9c2943ff973d460a3615664b') return ok({ properties: { STATUS: { status: { options: [{ id: 'o1', name: 'HOY' }, { id: 'o2', name: 'Done' }], groups: [{ name: 'To-do', option_ids: ['o1'] }, { name: 'Complete', option_ids: ['o2'] }] } } } });
    if (p === 'pages/abc' && opt.method === 'GET') return ok(paginaNotion);
    if (p.startsWith('pages/') && opt.method === 'PATCH') {
      const f = filas.find(x => x.id === p.slice(6)); if (f) for (const [k, v] of Object.entries(body.properties)) f.properties[k] = v;
      return ok({});
    }
  }
  throw new Error('fetch sin simular: ' + url);
};

const W = (await import(new URL('../src/index.js', import.meta.url))).default;
const correr = async () => { while (filas.some(f => f.properties.Estado.select.name === 'Nueva')) { const r = await W.fetch(new Request('https://w/entrada-ahora'), env, { waitUntil() {} }); const j = await r.json(); assert.equal(j.ok, true, JSON.stringify(j)) } };

// ---- Datos de prueba ----
seed(`${ROOT}/actividades/A1`, { id: 'A1', titulo: 'Ordenar Cuarto', inicio: '2026-12-11', fin: '2026-12-15', estado: 'Pendiente', tipo: 'simple', etapas: [], fuente: 'atajo', notas: '' });
seed(`${ROOT}/actividades/A2`, { id: 'A2', titulo: 'PALLET LOCK', inicio: '2026-12-02', fin: '2027-01-01', estado: 'En curso', tipo: 'tracker', fuente: '', notas: 'Torreta nueva',
  etapas: [{ id: 'A2-1', titulo: 'Validar Mecanismo impreso', fecha: '2026-12-08', completada: true, completadaEn: '2026-12-03' }, { id: 'A2-2', titulo: 'Imprimir Nueva torreta', fecha: '2026-12-09', completada: false, completadaEn: '' }, { id: 'A2-3', titulo: 'Validar Plug In-Out', fecha: '2026-12-09', completada: false, completadaEn: '' }, { id: 'A2-4', titulo: 'Aprobación Cotización', fecha: '2026-12-09', completada: false, completadaEn: '' }] });
seed(`${ROOT}/actividades/Nabc`, { id: 'Nabc', titulo: 'Dar de alta Nivel Kasalis', inicio: '2026-12-08', fin: '2026-12-10', estado: 'Pendiente', tipo: 'simple', etapas: [], fuente: 'notion', notionId: 'abc' });
seed(`${ROOT}/actividades/Eia`, { id: 'Eia', titulo: 'Cena', inicio: '2026-12-20', fin: '2026-12-20', fuente: 'elia' });
seed(`${ROOT}/actividades/A3`, { id: 'A3', titulo: 'Gym', inicio: '2026-12-14', fin: '2026-12-14', estado: 'Pendiente', tipo: 'simple', etapas: [], fuente: '' });
seed(`${ROOT}/actividades/A4`, { id: 'A4', titulo: 'Dentista', inicio: '2026-12-14', fin: '2026-12-14', hora: '10:00', horaFin: '11:00', estado: 'Pendiente', tipo: 'simple', etapas: [], fuente: '' });
seed(`${ROOT}/postits/pold`, { texto: 'Comprar PLA\n- negro', color: '#bfdbfe', creado: 1, orden: 0 });
seed(`${ROOT}/postits/paudio`, { texto: 'nota con audio', color: '#fde68a', creado: 2, audio: 'data:audio/webm;base64,AAAA' });

const r = {};
r.agregar1 = fila({ accion: 'Agregar avance', idOrigen: 'PA1', titulo: 'Ordenar clóset', fecha: '2026-12-11' });
r.agregar2 = fila({ accion: 'Agregar avance', idOrigen: 'PA1', titulo: 'Ordenar escritorio' });           // sin fecha → fin de la tarea
r.marcarNombre = fila({ accion: 'Marcar avance', idOrigen: 'PA2', titulo: 'imprimir nueva torreta' });  // nombre sin mayúsculas
r.marcarNum = fila({ accion: 'Marcar avance', idOrigen: 'PA2', titulo: '#3', fecha: '2026-12-12' });
r.marcarAcento = fila({ accion: 'Marcar avance', idOrigen: 'PA2', titulo: 'aprobacion cotizacion' });  // sin acentos
r.ambiguo = fila({ accion: 'Mover avance', idOrigen: 'PA2', titulo: 'validar', fecha: '2026-12-20' });
r.moverAv = fila({ accion: 'Mover avance', idOrigen: 'PA2', titulo: '2', fecha: '2027-01-05' });
r.desmarcar = fila({ accion: 'Desmarcar avance', idOrigen: 'PA2', titulo: '#3' });
r.noExiste = fila({ accion: 'Marcar avance', idOrigen: 'PA2', titulo: 'pintar' });
r.trabajoAv = fila({ accion: 'Agregar avance', para: 'Trabajo', idOrigen: 'TNabc', titulo: 'Mandar correo', fecha: '2026-12-15' });
r.trabajoRango = fila({ accion: 'Cambiar fechas', idOrigen: 'TNabc', fecha: '2026-12-14', fin: '2026-12-18' });
r.rango = fila({ accion: 'Cambiar fechas', idOrigen: 'PA1', fecha: '2026-12-12', fin: '2026-12-20' });
r.rangoMal = fila({ accion: 'Cambiar fechas', idOrigen: 'PA1', fecha: '2026-12-20', fin: '2026-12-12' });
r.elia = fila({ accion: 'Agregar avance', idOrigen: 'EEia', titulo: 'x' });
r.completarTrk = fila({ accion: 'Completar', idOrigen: 'PA2' });
r.mover = fila({ accion: 'Mover', idOrigen: 'PA1', fecha: '2026-12-13' });
r.postit = fila({ accion: 'Crear post-it', titulo: 'Para la boda', notas: '- corbata\n- saco', tipo: 'Verde' });
r.postitMalColor = fila({ accion: 'Crear post-it', titulo: 'x', tipo: 'morado' });
r.editColor = fila({ accion: 'Editar post-it', idOrigen: 'pold', tipo: 'rosa' });
r.editTexto = fila({ accion: 'Editar post-it', idOrigen: 'paudio', titulo: 'Texto nuevo' });
r.editNoExiste = fila({ accion: 'Editar post-it', idOrigen: 'pnada', titulo: 'x' });
r.ver = fila({ accion: 'Ver post-its', titulo: 'ver' });
// Hora: Notion puede mandar la hora en UTC (Z) o con -06:00; las dos deben quedar en hora de Chihuahua
r.crearHora = fila({ accion: 'Crear', titulo: 'Junta de Gecko', fecha: '2026-12-14T15:30:00.000Z', fin: '2026-12-14T17:00:00.000Z' });
r.crearRango = fila({ accion: 'Crear', titulo: 'Viaje', fecha: '2026-12-20', fin: '2026-12-22' });
r.hora = fila({ accion: 'Hora', idOrigen: 'PA1', fecha: '2026-12-13T19:00:00-06:00' });
r.horaSinHora = fila({ accion: 'Hora', idOrigen: 'PA1', fecha: '2026-12-13' });
r.moverConHora = fila({ accion: 'Mover', idOrigen: 'PA3', fecha: '2026-12-15T08:00:00-06:00', fin: '2026-12-15T08:45:00-06:00' });
r.moverSoloDia = fila({ accion: 'Mover', idOrigen: 'PA3', fecha: '2026-12-16' });
r.quitarHora = fila({ accion: 'Quitar hora', idOrigen: 'PA4' });
r.horaTrabajo = fila({ accion: 'Hora', idOrigen: 'TNabc', fecha: '2026-12-14T09:00:00-06:00' });
await correr();

const ok = k => { const x = res(r[k]); assert.equal(x.estado, 'Importada', `${k}: ${x.r}`); return x.r };
const err = (k, re) => { const x = res(r[k]); assert.equal(x.estado, 'Error', `${k} debía fallar: ${x.r}`); assert.match(x.r, re, k); return x.r };

ok('agregar1'); ok('agregar2');
let a1 = doc(`${ROOT}/actividades/A1`);
assert.equal(a1.tipo, 'tracker'); assert.equal(a1.etapas.length, 2); assert.equal(a1.etapas[1].fecha, '2026-12-15'); assert.equal(a1.estado, 'Pendiente');
ok('marcarNombre'); ok('marcarNum'); ok('marcarAcento');
err('ambiguo', /varios avances/); ok('moverAv'); ok('desmarcar'); err('noExiste', /No encontré el avance/);
const a2 = doc(`${ROOT}/actividades/A2`);
assert.deepEqual(a2.etapas.map(e => e.completada), [true, true, false, true]);
assert.equal(a2.etapas[2].completadaEn, ''); assert.equal(a2.etapas[1].fecha, '2027-01-05'); assert.equal(a2.estado, 'En curso');
assert.equal(a2.etapas[0].completadaEn, '2026-12-03', 'no toca avances que no se pidieron');
ok('trabajoAv'); const n = doc(`${ROOT}/actividades/Nabc`); assert.equal(n.etapas.length, 1); assert.equal(n.fuente, 'notion'); assert.equal(n.tipo, 'tracker');
err('trabajoRango', /Task Tracker de Notion/);
ok('rango'); a1 = doc(`${ROOT}/actividades/A1`); assert.equal(a1.inicio, '2026-12-13'); // después se movió con "Mover" (rango de 9 días)
assert.equal(a1.fin, '2026-12-21');
err('rangoMal', /antes del inicio/); err('elia', /Elia/); err('completarTrk', /Marcar avance/); ok('mover');
assert.match(ok('postit'), /verde/);
const nuevo = [...store.keys()].find(k => k.startsWith(`${ROOT}/postits/p`) && !/pold|paudio/.test(k));
assert.equal(doc(nuevo).texto, 'Para la boda\n- corbata\n- saco'); assert.equal(doc(nuevo).color, '#bbf7d0');
err('postitMalColor', /Color no válido/);
ok('editColor'); assert.equal(doc(`${ROOT}/postits/pold`).color, '#fbcfe8'); assert.equal(doc(`${ROOT}/postits/pold`).texto, 'Comprar PLA\n- negro');
ok('editTexto'); assert.equal(doc(`${ROOT}/postits/paudio`).texto, 'Texto nuevo'); assert.ok(doc(`${ROOT}/postits/paudio`).audio, 'no borra el audio');
err('editNoExiste', /No encontré ese post-it/);
const ver = ok('ver'); assert.match(ver, /3 post-its/); assert.match(ver, /pold · rosa · Comprar PLA \/ - negro/); assert.doesNotMatch(ver, /base64/);
assert.equal(doc(`${ROOT}/actividades/Eia`).etapas, undefined, 'no toca tareas de Elia');

const creada = t => [...store.keys()].map(doc).find(d => d && d.titulo === t);
assert.match(ok('crearHora'), /14 dic 09:30–11:00/);
assert.equal(creada('Junta de Gecko').hora, '09:30'); assert.equal(creada('Junta de Gecko').horaFin, '11:00'); assert.equal(creada('Junta de Gecko').fin, '2026-12-14');
ok('crearRango'); assert.equal(creada('Viaje').fin, '2026-12-22'); assert.equal(creada('Viaje').hora, '');
ok('hora'); a1 = doc(`${ROOT}/actividades/A1`); assert.equal(a1.hora, '19:00'); assert.equal(a1.inicio, '2026-12-13', 'mismo día: no se mueve');
err('horaSinHora', /Fecha con hora/);
ok('moverConHora'); ok('moverSoloDia'); const a3 = doc(`${ROOT}/actividades/A3`);
assert.equal(a3.inicio, '2026-12-16'); assert.equal(a3.hora, '08:00', 'mover solo el día conserva la hora'); assert.equal(a3.horaFin, '08:45');
ok('quitarHora'); assert.equal(doc(`${ROOT}/actividades/A4`).hora, '');
err('horaTrabajo', /Task Tracker de Notion/);

// ---- Trabajo: una tarea de Notion con hora (Fecha con hora en el Task Tracker) ----
paginaNotion = { id: 'abc', url: 'u', created_time: '2026-12-01T00:00:00Z', parent: { database_id: '68baf48f9c2943ff973d460a3615664b' }, properties: {
  Tarea: { type: 'title', title: [{ plain_text: 'Dar de alta Nivel Kasalis' }] }, STATUS: { type: 'status', status: { name: 'HOY' } },
  Fecha: { type: 'date', date: { start: '2026-12-14T21:00:00.000Z', end: '2026-12-14T22:30:00.000Z' } } } };
console.log('webhook', await (await W.fetch(new Request('https://w/notion', { method: 'POST', body: JSON.stringify({ type: 'page.properties_updated', entity: { type: 'page', id: 'abc' } }) }), env, { waitUntil() {} })).text());
const nk = doc(`${ROOT}/actividades/Nabc`);
assert.equal(nk.inicio, '2026-12-14'); assert.equal(nk.hora, '15:00'); assert.equal(nk.horaFin, '16:30'); assert.equal(nk.etapas.length, 1, 'conserva los avances');

// ---- Agenda combinada: los avances salen en Notas ----
const ag = await (await W.fetch(new Request('https://w/agenda-sync?force=1'), env, { waitUntil() {} })).json();
assert.equal(ag.ok, true, JSON.stringify(ag));
const notasDe = t => agendaCreadas.find(p => p['Título'].title[0].text.content === t)['Notas'].rich_text.map(x => x.text.content).join('');
const nPallet = notasDe('PALLET LOCK');
assert.match(nPallet, /^Torreta nueva\nAvances \(3\/4\):\n1\. ✓ Validar Mecanismo impreso · hecho 3 dic\n2\. ✓ Imprimir Nueva torreta/);
assert.match(nPallet, /3\. ○ Validar Plug In-Out · meta 9 dic/);
assert.equal(notasDe('Dar de alta Nivel Kasalis'), 'Avances (0/1):\n1. ○ Mandar correo · meta 15 dic');
const fJunta = agendaCreadas.find(p => p['Título'].title[0].text.content === 'Junta de Gecko')['Fecha'].date;
assert.deepEqual(fJunta, { start: '2026-12-14T09:30:00-06:00', end: '2026-12-14T11:00:00-06:00' });

for (const k of Object.keys(r)) console.log(k.padEnd(15), res(r[k]).estado.padEnd(9), res(r[k]).r.split('\n')[0]);
console.log('\nTodo bien ✓');
