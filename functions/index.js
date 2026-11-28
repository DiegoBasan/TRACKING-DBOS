// =========================================================
// TRACKING-DBOS · Cloud Functions
//  - Cola de avisos (tracking-dbos/app/avisos): cada aviso tiene su hora exacta (sendAt).
//    Se llena cuando se guarda una tarea / rutina / dispositivo, y una vez al día.
//  - reloj: cada minuto manda solo los avisos cuya hora ya llegó y los borra.
//  - Notion: webhook al instante + sincronización completa diaria.
// =========================================================
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, FieldPath, Timestamp } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onRequest } from 'firebase-functions/v2/https';
import { setGlobalOptions, logger } from 'firebase-functions/v2';

initializeApp();
setGlobalOptions({ region: 'us-central1', memory: '256MiB', maxInstances: 3 });

const db = getFirestore();
const ROOT = db.collection('tracking-dbos').doc('app');
const ACTS = ROOT.collection('actividades');
const AV = ROOT.collection('avisos');
const TZ = 'America/Chihuahua';
const APP_URL = 'https://diegobasan.github.io/TRACKING-DBOS/';
const HORA_REC = 9 * 60;       // recordatorios de tareas: 9:00
const HORA_MANANA = 18 * 60;   // "entrega mañana": 18:00 del día anterior
const DB_ID = '68baf48f9c2943ff973d460a3615664b';
const STATUS_PROP = 'STATUS', STATUS_HOY = 'HOY', STATUS_DONE = 'Done';

// ---------- Fechas en la zona de Chihuahua ----------
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const partsOf = d => Object.fromEntries(fmt.formatToParts(d).map(p => [p.type, p.value]));
const dayOf = d => { const p = partsOf(d); return `${p.year}-${p.month}-${p.day}` };
const hoy = () => dayOf(new Date());
const addDays = (ds, n) => { const [y, m, d] = ds.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10) };
// "YYYY-MM-DD" + minutos del día (hora local) → Date
function at(ds, min) {
  const [y, m, d] = ds.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, min);
  const p = partsOf(new Date(guess));
  const asLocal = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (asLocal - guess));
}
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corto = s => { const [, m, d] = s.split('-').map(Number); return `${d} ${MES3[m - 1]}` };

// ---------- Tareas ----------
const etapas = a => a.etapas || [];
function estado(a) {
  const e = etapas(a);
  if (a.tipo === 'tracker' && e.length) { const d = e.filter(x => x.completada).length; if (d === e.length) return 'Completada'; if (d > 0) return 'En curso' }
  return a.estado || 'Pendiente';
}
const finOf = a => a.fin || a.inicio;
const cuenta = a => a && a.id && a.inicio && estado(a) !== 'Completada' && !(a.fuente === 'notion' && a.notionStatus && a.notionStatus !== STATUS_HOY);

// Avisos que le tocan a una tarea (solo los que aún no pasan)
function avisosDeTarea(id, a) {
  const out = {};
  if (!cuenta(a)) return out;
  const now = Date.now();
  const add = (k, ds, min, titulo, cuerpo) => { const t = at(ds, min); if (t.getTime() > now) out[`${id}__${k}__${ds}`] = { tipo: 'tarea', actId: id, sendAt: Timestamp.fromDate(t), titulo, cuerpo, tag: `${k}-${id}` } };
  const fin = finOf(a);
  if (a.inicio !== fin) add('ini', a.inicio, HORA_REC, 'Empieza hoy', a.titulo);
  add('fin', fin, HORA_REC, 'Entrega hoy', a.titulo);
  add('man', addDays(fin, -1), HORA_MANANA, 'Entrega mañana', `${a.titulo} · ${corto(fin)}`);
  for (const e of etapas(a)) if (!e.completada && e.fecha) add('et' + (e.id || ''), e.fecha, HORA_REC, `Avance para hoy · ${a.titulo}`, e.titulo || '');
  return out;
}
async function ponerAvisosTarea(id, a) {
  const quiero = avisosDeTarea(id, a);
  const hay = await AV.where('actId', '==', id).get();
  const b = db.batch(); let n = 0;
  hay.docs.forEach(d => { if (!quiero[d.id]) { b.delete(d.ref); n++ } });
  for (const [k, v] of Object.entries(quiero)) { b.set(AV.doc(k), v); n++ }
  if (n) await b.commit();
}

// ---------- Rutinas ----------
const toMin = s => { if (!s) return null; const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) };
const fmtT = s => { const [h, m] = s.split(':'); return Number(h) + (m !== '00' ? ':' + m : '') };
const dowOf = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
function addInterval(ds, n, u) { const [y, m, d] = ds.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d)); if (u === 'meses') x.setUTCMonth(x.getUTCMonth() + n); else x.setUTCDate(x.getUTCDate() + n * (u === 'semanas' ? 7 : 1)); return x.toISOString().slice(0, 10) }
function slotsDe(r, HOY, LOG) {
  if (r.tipo === 'diaria') return r.ventanas && r.ventanas.length ? r.ventanas : [{}];
  if (r.tipo === 'semanal') { const v = (r.dias || {})[dowOf(HOY)]; return v ? (v.length ? v : [{}]) : [] }
  if (r.tipo === 'mensual') { const [y, m, d] = HOY.split('-').map(Number); const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return d === Math.min(Number(r.diaMes) || 1, last) ? [{}] : [] }
  if (r.tipo === 'intervalo') {
    let ld = ''; for (const ds in LOG) if (ds <= HOY && LOG[ds][r.id + '_0'] && ds > ld) ld = ds;
    const nd = ld ? addInterval(ld, Number(r.cada) || 1, r.unidad || 'dias') : (r.desde || HOY);
    return nd <= HOY ? [{}] : [];
  }
  return [];
}
async function ponerAvisosRutinas(soloId) {
  const HOY = hoy(), now = Date.now();
  const cfg = (await ROOT.get()).data() || {}, DE = !!cfg.rutinasDE;
  let ruts = (await ROOT.collection('rutinas').get()).docs.map(d => ({ id: d.id, ...d.data() }));
  if (soloId) ruts = ruts.filter(r => r.id === soloId);
  const LOG = {};
  if (ruts.some(r => r.tipo === 'intervalo')) {
    const desde = addDays(HOY, -400);
    (await ROOT.collection('rutinasLog').where(FieldPath.documentId(), '>=', desde).get()).docs.forEach(d => LOG[d.id] = d.data());
  }
  const viejos = await AV.where('dia', '==', HOY).get();
  const b = db.batch(); let n = 0;
  viejos.docs.forEach(d => { const x = d.data(); if (x.tipo === 'rutina' && (!soloId || x.rutId === soloId)) { b.delete(d.ref); n++ } });
  for (const r of ruts) {
    if (r.activa === false) continue;
    slotsDe(r, HOY, LOG).forEach((w, i) => {
      if (LOG[HOY] && LOG[HOY][r.id + '_' + i]) return;
      const a = toMin(w.ini), f = toMin(w.fin);
      const start = a != null ? a : f != null ? f - 180 : 9 * 60;
      const t = at(HOY, Math.max(0, start));
      if (t.getTime() <= now) return;
      const name = DE ? (r.nombreDe || r.nombre) : r.nombre;
      const when = w.ini && w.fin ? `${fmtT(w.ini)}–${fmtT(w.fin)}` : w.ini ? (DE ? 'ab ' : 'desde ') + fmtT(w.ini) : w.fin ? (DE ? 'bis ' : 'antes de las ') + fmtT(w.fin) : (DE ? 'heute' : 'hoy');
      b.set(AV.doc(`rut__${r.id}__${i}__${HOY}`), { tipo: 'rutina', rutId: r.id, slot: i, dia: HOY, sendAt: Timestamp.fromDate(t), titulo: name, cuerpo: (DE ? 'Routine · ' : 'Rutina · ') + when, tag: `rut-${r.id}-${i}` }); n++;
    });
  }
  if (n) await b.commit();
}

// ---------- Resumen diario (uno por dispositivo) ----------
async function ponerResumen(devId, dev) {
  const HOY = hoy(), ref = AV.doc(`res__${devId}__${HOY}`);
  if (!dev || !dev.token || dev.resumen === false) { await ref.delete(); return }
  const t = at(HOY, Number(dev.horaResumen ?? 8) * 60);
  if (t.getTime() <= Date.now()) return;
  await ref.set({ tipo: 'resumen', devId, dia: HOY, sendAt: Timestamp.fromDate(t), titulo: 'Tu día', cuerpo: '', tag: 'resumen' });
}
async function textoResumen() {
  const HOY = hoy();
  const abiertas = (await ACTS.get()).docs.map(d => d.data()).filter(cuenta);
  const activas = abiertas.filter(a => a.inicio <= HOY && finOf(a) >= HOY);
  const entregan = abiertas.filter(a => finOf(a) === HOY);
  const atrasadas = abiertas.filter(a => finOf(a) < HOY);
  const partes = [`${activas.length} activas`];
  if (entregan.length) partes.push(`${entregan.length} entregan hoy`);
  if (atrasadas.length) partes.push(`${atrasadas.length} atrasada${atrasadas.length > 1 ? 's' : ''}`);
  const lista = (entregan.length ? entregan : activas).slice(0, 3).map(a => a.titulo).join(', ');
  return partes.join(' · ') + (lista ? `\n${lista}` : '');
}

// ---------- Envío ----------
async function push(dev, titulo, cuerpo, tag) {
  try {
    await getMessaging().send({
      token: dev.token,
      notification: { title: titulo, body: cuerpo },
      webpush: { notification: { title: titulo, body: cuerpo, icon: APP_URL + 'icons/icon-192.png', badge: APP_URL + 'icons/icon-192.png', tag: tag || 'tracker' }, fcmOptions: { link: APP_URL } },
    });
    return true;
  } catch (e) {
    logger.warn(`push ${dev._id}: ${e.code || e.message}`);
    if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'].includes(e.code)) await ROOT.collection('dispositivos').doc(dev._id).delete();
    return false;
  }
}

// Cada minuto: manda lo que ya toca
export const reloj = onSchedule({ schedule: 'every 1 minutes', timeZone: TZ, retryCount: 0 }, async () => {
  const due = await AV.where('sendAt', '<=', Timestamp.now()).limit(40).get();
  if (due.empty) return;
  const devs = (await ROOT.collection('dispositivos').get()).docs.map(d => ({ _id: d.id, ...d.data() })).filter(d => d.token);
  let log = null, resumen = null;
  for (const d of due.docs) {
    const x = d.data();
    try {
      if (Date.now() - x.sendAt.toMillis() < 6 * 3600e3) {   // si algo se quedó atorado más de 6 h, ya no se manda
        if (x.tipo === 'rutina') {
          if (!log) log = (await ROOT.collection('rutinasLog').doc(x.dia).get()).data() || {};
          if (!log[`${x.rutId}_${x.slot}`]) for (const dev of devs.filter(v => v.rutinas !== false)) await push(dev, x.titulo, x.cuerpo, x.tag);
        } else if (x.tipo === 'resumen') {
          const dev = devs.find(v => v._id === x.devId);
          if (dev && dev.resumen !== false) { if (resumen == null) resumen = await textoResumen(); await push(dev, x.titulo, resumen, x.tag) }
        } else if (x.tipo === 'tarea') {
          for (const dev of devs.filter(v => v.recordatorios !== false)) await push(dev, x.titulo, x.cuerpo, x.tag);
        } else {
          for (const dev of devs) await push(dev, x.titulo || 'Recordatorio', x.cuerpo || '', x.tag || d.id);
        }
      }
    } catch (e) { logger.error(d.id, e) }
    await d.ref.delete();
  }
  logger.info(`Enviados ${due.size} avisos`);
});

// Una vez al día (00:05): rutinas del día, resúmenes y repaso de todas las tareas
export const diario = onSchedule({ schedule: '5 0 * * *', timeZone: TZ }, async () => {
  await ponerAvisosRutinas();
  const devs = await ROOT.collection('dispositivos').get();
  for (const d of devs.docs) await ponerResumen(d.id, d.data());
  const acts = await ACTS.get();
  for (const d of acts.docs) { const a = d.data(); if (cuenta(a)) await ponerAvisosTarea(d.id, a) }
  logger.info(`Diario listo · ${acts.size} tareas revisadas`);
});

// Al guardar una tarea: recalcula sus avisos y, si es de Notion y la completaste, la marca Done allá
export const alGuardarTarea = onDocumentWritten({ document: 'tracking-dbos/app/actividades/{id}' }, async ev => {
  const id = ev.params.id, a = ev.data?.after?.exists ? ev.data.after.data() : null;
  await ponerAvisosTarea(id, a);
  if (a && a.fuente === 'notion' && a.notionId && estado(a) === 'Completada' && !a.notionDone && process.env.NOTION_TOKEN) {
    try {
      await notion('pages/' + a.notionId, 'PATCH', { properties: { [STATUS_PROP]: { status: { name: STATUS_DONE } } } });
      await ev.data.after.ref.set({ notionDone: true, notionStatus: STATUS_DONE }, { merge: true });
    } catch (e) { logger.warn('No se pudo marcar Done en Notion', e.message) }
  }
});
export const alGuardarRutina = onDocumentWritten({ document: 'tracking-dbos/app/rutinas/{id}' }, ev => ponerAvisosRutinas(ev.params.id));
export const alGuardarDispositivo = onDocumentWritten({ document: 'tracking-dbos/app/dispositivos/{id}' }, ev => ponerResumen(ev.params.id, ev.data?.after?.exists ? ev.data.after.data() : null));
// Cambió el modo alemán → rehacer textos de rutinas
export const alGuardarConfig = onDocumentWritten({ document: 'tracking-dbos/app' }, ev => {
  const b = ev.data?.before?.data() || {}, a = ev.data?.after?.data() || {};
  if (!!b.rutinasDE !== !!a.rutinasDE) return ponerAvisosRutinas();
});

// ---------- Notion ----------
async function notion(path, method = 'GET', body) {
  const r = await fetch('https://api.notion.com/v1/' + path, { method, headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (!r.ok) { const e = new Error(`Notion ${r.status}: ${j.message || ''}`); e.status = r.status; throw e }
  return j;
}
const plain = rt => (rt || []).map(t => t.plain_text).join('').trim();
let GRUPOS = null, GRUPOS_AT = 0;
async function grupos() {
  if (GRUPOS && Date.now() - GRUPOS_AT < 3600e3) return GRUPOS;
  const info = await notion('databases/' + DB_ID);
  const st = info.properties[STATUS_PROP]?.status || { options: [], groups: [] }, g = {};
  for (const gr of st.groups || []) for (const oid of gr.option_ids || []) { const o = st.options.find(x => x.id === oid); if (o) g[o.name] = gr.name.toLowerCase() }
  GRUPOS = g; GRUPOS_AT = Date.now(); return g;
}
const cmpKeys = ['titulo', 'inicio', 'fin', 'notas', 'estado', 'notionStatus', 'notionUrl', 'notionDone', 'categoria'];
async function guardarPagina(pg, prev, G) {
  const HOY = hoy();
  const isComplete = s => (G[s] || '').includes('complete');
  const isProgress = s => s === 'Started' || (G[s] || '').includes('progress');
  const pr = pg.properties || {};
  const titulo = plain(Object.values(pr).find(x => x.type === 'title')?.title) || '(sin título)';
  const fecha = Object.values(pr).find(x => x.type === 'date')?.date;
  const desc = Object.values(pr).find(x => x.type === 'rich_text');
  const status = pr[STATUS_PROP]?.status?.name || '';
  let ini = fecha?.start?.slice(0, 10) || '', fin = (fecha?.end || fecha?.start || '').slice(0, 10);
  if (!ini) { ini = status === STATUS_HOY ? HOY : dayOf(new Date(pg.created_time)); fin = ini }
  if (!fin || fin < ini) fin = ini;
  const id = 'N' + pg.id.replace(/-/g, '');
  let est;
  if (prev && prev.notionStatus === status && prev.estado) est = prev.estado;
  else if (isComplete(status)) est = 'Completada';
  else if (status === STATUS_HOY) est = prev?.estado && prev.estado !== 'Completada' ? prev.estado : 'Pendiente';
  else est = isProgress(status) ? 'En curso' : 'Pendiente';
  const data = { id, titulo, inicio: ini, fin, notas: plain(desc?.rich_text), categoria: 'trabajo', estado: est, fuente: 'notion', notionId: pg.id, notionUrl: pg.url, notionStatus: status, notionDone: isComplete(status) ? true : !!(prev?.notionDone && est === 'Completada') };
  if (prev && cmpKeys.every(k => JSON.stringify(prev[k] ?? '') === JSON.stringify(data[k] ?? ''))) return false;
  if (!prev) { data.tipo = 'simple'; data.etapas = [] }
  data.actualizado = FieldValue.serverTimestamp();
  await ACTS.doc(id).set(data, { merge: true });
  return true;
}
const esDeLaBase = pg => (pg.parent?.database_id || '').replace(/-/g, '') === DB_ID;

// Webhook de Notion: llega en cuanto cambia una tarea
export const notionWebhook = onRequest({ cors: false }, async (req, res) => {
  const body = req.body || {};
  if (body.verification_token) {   // paso de verificación al crear la suscripción en Notion
    await ROOT.collection('config').doc('notionWebhook').set({ verification_token: body.verification_token, at: new Date().toISOString() });
    logger.info('Token de verificación de Notion recibido');
    res.status(200).send('ok'); return;
  }
  try {
    const ent = body.entity || {};
    if (ent.type !== 'page' || !ent.id) return;   // (el finally responde 200)
    const id = 'N' + ent.id.replace(/-/g, '');
    if (body.type === 'page.deleted') { await ACTS.doc(id).delete(); return }
    let pg;
    try { pg = await notion('pages/' + ent.id) } catch (e) { if (e.status === 404) await ACTS.doc(id).delete(); return }
    if (!esDeLaBase(pg)) return;   // no es del Task Tracker: se ignora (y se trae de Notion, no del aviso)
    if (pg.archived || pg.in_trash) { await ACTS.doc(id).delete(); return }
    const prev = (await ACTS.doc(id).get()).data();
    await guardarPagina(pg, prev, await grupos());
  } catch (e) { logger.error('webhook', e) }
  finally { if (!res.headersSent) res.status(200).send('ok') }
});

// Sincronización completa diaria (respaldo por si se perdió algún aviso de Notion)
export const notionDiario = onSchedule({ schedule: '30 3 * * *', timeZone: TZ, timeoutSeconds: 300 }, async () => {
  if (!process.env.NOTION_TOKEN) return;
  const G = await grupos();
  let pages = [], cursor;
  do { const r = await notion(`databases/${DB_ID}/query`, 'POST', { page_size: 100, start_cursor: cursor }); pages = pages.concat(r.results); cursor = r.has_more ? r.next_cursor : undefined } while (cursor);
  const prev = {}; (await ACTS.where('fuente', '==', 'notion').get()).docs.forEach(d => prev[d.id] = d.data());
  const keep = new Set(); let w = 0, rm = 0;
  for (const pg of pages) { keep.add('N' + pg.id.replace(/-/g, '')); if (await guardarPagina(pg, prev['N' + pg.id.replace(/-/g, '')], G)) w++ }
  for (const id in prev) if (!keep.has(id)) { await ACTS.doc(id).delete(); rm++ }
  await ROOT.set({ notionFullAt: hoy(), notionSyncAt: new Date().toISOString() }, { merge: true });
  logger.info(`Notion completa · ${pages.length} · ${w} escritas · ${rm} quitadas`);
});

// Botón ↻ de la app: trae lo editado en Notion en los últimos 2 días (sin token de GitHub)
export const notionAhora = onRequest({ cors: true }, async (req, res) => {
  try {
    const G = await grupos(), since = new Date(Date.now() - 2 * 864e5).toISOString();
    let pages = [], cursor;
    do { const r = await notion(`databases/${DB_ID}/query`, 'POST', { page_size: 100, start_cursor: cursor, filter: { timestamp: 'last_edited_time', last_edited_time: { on_or_after: since } } }); pages = pages.concat(r.results); cursor = r.has_more ? r.next_cursor : undefined } while (cursor);
    let w = 0;
    for (const pg of pages) { const id = 'N' + pg.id.replace(/-/g, ''); if (await guardarPagina(pg, (await ACTS.doc(id).get()).data(), G)) w++ }
    res.json({ ok: true, revisadas: pages.length, cambiadas: w });
  } catch (e) { res.status(500).json({ ok: false, error: e.message }) }
});
