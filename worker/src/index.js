// =========================================================
// TRACKING-DBOS · Cloudflare Worker (plan gratis)
//  · Cada minuto: recalcula avisos de lo que cambió y manda los que ya tocan.
//  · Diario (00:05 Chihuahua): rutinas del día, resumen y repaso de tareas.
//  · Diario (03:30): repaso de Notion de las últimas 26 h (respaldo del webhook).
//  · POST /notion        → webhook de Notion (cambios al instante)
//  · POST /notion-ahora  → botón ↻ de la app
// Habla con Firestore y FCM por su API web con la cuenta de servicio (secreto).
// =========================================================
const PROJECT = 'diagram-diapp';
const DOCS = `projects/${PROJECT}/databases/(default)/documents`;
const FS = `https://firestore.googleapis.com/v1/${DOCS}`;
const ROOT = 'tracking-dbos/app';
const TZ = 'America/Chihuahua';
const APP_URL = 'https://diegobasan.github.io/TRACKING-DBOS/';
const HORA_REC = 9 * 60, HORA_MANANA = 18 * 60;
const DB_ID = '68baf48f9c2943ff973d460a3615664b';
const STATUS_PROP = 'STATUS', STATUS_HOY = 'HOY', STATUS_DONE = 'Done';

// ---------- Fechas (hora de Chihuahua) ----------
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const partsOf = d => Object.fromEntries(fmt.formatToParts(d).map(p => [p.type, p.value]));
const dayOf = d => { const p = partsOf(d); return `${p.year}-${p.month}-${p.day}` };
const hoy = () => dayOf(new Date());
const addDays = (ds, n) => { const [y, m, d] = ds.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10) };
function at(ds, min) { const [y, m, d] = ds.split('-').map(Number); const g = Date.UTC(y, m - 1, d, 0, min); const p = partsOf(new Date(g)); return new Date(g - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - g)) }
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corto = s => { const [, m, d] = s.split('-').map(Number); return `${d} ${MES3[m - 1]}` };

// ---------- Google: token de la cuenta de servicio ----------
let TOK = null, TOK_EXP = 0;
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(new TextEncoder().encode(s));
async function token(env) {
  if (TOK && Date.now() < TOK_EXP) return TOK;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64uStr(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${unsigned}.${b64u(sig)}` });
  const j = await r.json(); if (!j.access_token) throw new Error('token: ' + JSON.stringify(j));
  TOK = j.access_token; TOK_EXP = Date.now() + 50 * 60e3; return TOK;
}

// ---------- Firestore REST ----------
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'object') return { mapValue: { fields: encF(v) } };
  return { stringValue: String(v) };
}
const encF = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
function dec(v) {
  if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return new Date(v.timestampValue); if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  if ('mapValue' in v) return decF(v.mapValue.fields || {});
  return null;
}
const decF = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const idOf = name => name.split('/').pop();
const nameOf = path => `${DOCS}/${path}`;

class DB {
  constructor(env) { this.env = env }
  async req(url, body, method) {
    const r = await fetch(url, { method: method || (body ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + await token(this.env), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 404 && !body) return null;
    const j = await r.json(); if (!r.ok) throw new Error(`Firestore ${r.status}: ${JSON.stringify(j).slice(0, 300)}`); return j;
  }
  async get(path) { const j = await this.req(`${FS}/${path}`); return j ? { id: idOf(j.name), ...decF(j.fields) } : null }
  // q: {col, where:[[campo, op, valor]], fields:[...], limit, parent}
  async query({ col, where = [], fields, limit, parent = ROOT }) {
    const ops = { '==': 'EQUAL', '>=': 'GREATER_THAN_OR_EQUAL', '<=': 'LESS_THAN_OR_EQUAL', '<': 'LESS_THAN', '>': 'GREATER_THAN', in: 'IN' };
    const f = where.map(([p, op, v]) => ({ fieldFilter: { field: { fieldPath: p }, op: ops[op], value: op === 'in' ? { arrayValue: { values: v.map(enc) } } : v && v.ref ? { referenceValue: nameOf(`${parent}/${col}/${v.ref}`) } : enc(v) } }));
    const sq = { from: [{ collectionId: col }] };
    if (f.length === 1) sq.where = f[0]; else if (f.length) sq.where = { compositeFilter: { op: 'AND', filters: f } };
    if (fields) sq.select = { fields: fields.map(x => ({ fieldPath: x })) };
    if (limit) sq.limit = limit;
    const j = await this.req(`${FS}/${parent}:runQuery`, { structuredQuery: sq });
    return j.filter(x => x.document).map(x => ({ id: idOf(x.document.name), ...decF(x.document.fields) }));
  }
  async batchGet(paths, fields) {
    if (!paths.length) return {};
    const j = await this.req(`${FS}:batchGet`, { documents: paths.map(nameOf), ...(fields ? { mask: { fieldPaths: fields } } : {}) });
    const out = {}; for (const x of j) if (x.found) out[idOf(x.found.name)] = decF(x.found.fields); return out;
  }
  // writes: [{set: path, data, merge, stamp}] | [{del: path}]
  async commit(writes) {
    for (let i = 0; i < writes.length; i += 400) {
      const ws = writes.slice(i, i + 400).map(w => {
        if (w.del) return { delete: nameOf(w.del) };
        const o = { update: { name: nameOf(w.set), fields: encF(w.data) } };
        if (w.merge) o.updateMask = { fieldPaths: Object.keys(w.data).filter(k => w.data[k] !== undefined).map(k => /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : '`' + k + '`') };
        if (w.stamp) o.updateTransforms = [{ fieldPath: 'actualizado', setToServerValue: 'REQUEST_TIME' }];
        return o;
      });
      if (ws.length) await this.req(`${FS}:commit`, { writes: ws });
    }
  }
}

// ---------- Tareas ----------
const ACT_FIELDS = ['id', 'titulo', 'inicio', 'fin', 'estado', 'tipo', 'etapas', 'fuente', 'notionStatus', 'notionId', 'notionDone', 'creado', 'avisadoNueva'];
const etapas = a => a.etapas || [];
function estado(a) { const e = etapas(a); if (a.tipo === 'tracker' && e.length) { const d = e.filter(x => x.completada).length; if (d === e.length) return 'Completada'; if (d > 0) return 'En curso' } return a.estado || 'Pendiente' }
const finOf = a => a.fin || a.inicio;
const cuenta = a => a && a.inicio && estado(a) !== 'Completada' && !(a.fuente === 'notion' && a.notionStatus && a.notionStatus !== STATUS_HOY);
function avisosDeTarea(id, a) {
  const out = {}; if (!cuenta(a)) return out;
  const now = Date.now();
  const add = (k, ds, min, titulo, cuerpo) => { if (!ds) return; const t = at(ds, min); if (t.getTime() > now) out[`${id}__${k}__${ds}`] = { tipo: 'tarea', actId: id, sendAt: t, titulo: titulo || '', cuerpo: cuerpo || '', tag: `${k}-${id}` } };
  const fin = finOf(a);
  if (a.inicio !== fin) add('ini', a.inicio, HORA_REC, 'Empieza hoy', a.titulo);
  add('fin', fin, HORA_REC, 'Entrega hoy', a.titulo);
  add('man', addDays(fin, -1), HORA_MANANA, 'Entrega mañana', `${a.titulo} · ${corto(fin)}`);
  for (const e of etapas(a)) if (!e.completada && e.fecha) add('et' + String(e.id || '').replace(/[^\w-]/g, ''), e.fecha, HORA_REC, `Avance para hoy · ${a.titulo}`, e.titulo);
  return out;
}
// Recalcula los avisos de varias tareas en un solo commit
async function avisosTareas(db, tareas) {
  if (!tareas.length) return 0;
  const writes = [];
  for (let i = 0; i < tareas.length; i += 30) {
    const grupo = tareas.slice(i, i + 30);
    const hay = await db.query({ col: 'avisos', where: [['actId', 'in', grupo.map(t => t.id)]], fields: ['actId'] });
    for (const t of grupo) {
      const quiero = avisosDeTarea(t.id, t);
      hay.filter(h => h.actId === t.id && !quiero[h.id]).forEach(h => writes.push({ del: `${ROOT}/avisos/${h.id}` }));
      for (const [k, v] of Object.entries(quiero)) writes.push({ set: `${ROOT}/avisos/${k}`, data: v });
    }
  }
  await db.commit(writes); return writes.length;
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
  if (r.tipo === 'intervalo') { let ld = ''; for (const ds in LOG) if (ds <= HOY && LOG[ds][r.id + '_0'] && ds > ld) ld = ds; const nd = ld ? addInterval(ld, Number(r.cada) || 1, r.unidad || 'dias') : (r.desde || HOY); return nd <= HOY ? [{}] : [] }
  return [];
}
async function avisosRutinas(db) {
  const HOY = hoy(), now = Date.now();
  const [cfg, ruts, viejos] = await Promise.all([db.get(ROOT), db.query({ col: 'rutinas' }), db.query({ col: 'avisos', where: [['dia', '==', HOY]], fields: ['tipo'] })]);
  const DE = !!(cfg && cfg.rutinasDE);
  const LOG = {};
  const logs = await db.query({ col: 'rutinasLog', where: [['__name__', '>=', { ref: addDays(HOY, ruts.some(r => r.tipo === 'intervalo') ? -400 : 0) }]] }).catch(() => []);
  logs.forEach(l => { const { id, ...x } = l; LOG[id] = x });
  const writes = viejos.filter(v => v.tipo === 'rutina').map(v => ({ del: `${ROOT}/avisos/${v.id}` }));
  for (const r of ruts) {
    if (r.activa === false) continue;
    slotsDe(r, HOY, LOG).forEach((w, i) => {
      if (LOG[HOY] && LOG[HOY][r.id + '_' + i]) return;
      const a = toMin(w.ini), f = toMin(w.fin);
      const t = at(HOY, Math.max(0, a != null ? a : f != null ? f - 180 : 9 * 60));
      if (t.getTime() <= now) return;
      const name = DE ? (r.nombreDe || r.nombre) : r.nombre;
      const when = w.ini && w.fin ? `${fmtT(w.ini)}–${fmtT(w.fin)}` : w.ini ? (DE ? 'ab ' : 'desde ') + fmtT(w.ini) : w.fin ? (DE ? 'bis ' : 'antes de las ') + fmtT(w.fin) : (DE ? 'heute' : 'hoy');
      writes.push({ set: `${ROOT}/avisos/rut__${r.id}__${i}__${HOY}`, data: { tipo: 'rutina', rutId: r.id, slot: i, dia: HOY, sendAt: t, titulo: name || '', cuerpo: (DE ? 'Routine · ' : 'Rutina · ') + when, tag: `rut-${r.id}-${i}` } });
    });
  }
  await db.commit(writes);
}

// ---------- Resumen ----------
function avisoResumen(devId, dev) {
  const HOY = hoy(), path = `${ROOT}/avisos/res__${devId}__${HOY}`;
  if (!dev || !dev.token || dev.resumen === false) return { del: path };
  const t = at(HOY, Number(dev.horaResumen ?? 8) * 60);
  if (t.getTime() <= Date.now()) return null;
  return { set: path, data: { tipo: 'resumen', devId, dia: HOY, sendAt: t, titulo: 'Tu día', cuerpo: '', tag: 'resumen' } };
}
async function textoResumen(db) {
  const HOY = hoy();
  const [p, c] = await Promise.all(['Pendiente', 'En curso'].map(e => db.query({ col: 'actividades', where: [['estado', '==', e]], fields: ACT_FIELDS })));
  const ab = p.concat(c).filter(cuenta);
  const activas = ab.filter(a => a.inicio <= HOY && finOf(a) >= HOY), entregan = ab.filter(a => finOf(a) === HOY), atrasadas = ab.filter(a => finOf(a) < HOY);
  const partes = [`${activas.length} activas`];
  if (entregan.length) partes.push(`${entregan.length} entregan hoy`);
  if (atrasadas.length) partes.push(`${atrasadas.length} atrasada${atrasadas.length > 1 ? 's' : ''}`);
  const lista = (entregan.length ? entregan : activas).slice(0, 3).map(a => a.titulo).join(', ');
  return partes.join(' · ') + (lista ? `\n${lista}` : '');
}

// ---------- Envío (FCM HTTP v1) ----------
async function push(env, db, dev, title, body, tag) {
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + await token(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { token: dev.token, notification: { title, body }, webpush: { notification: { title, body, icon: APP_URL + 'icons/icon-192.png', badge: APP_URL + 'icons/icon-192.png', tag: tag || 'tracker' }, fcm_options: { link: APP_URL } } } }),
  });
  if (r.ok) return true;
  const t = await r.text();
  console.warn('push', dev.id, r.status, t.slice(0, 200));
  if (r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(t)) await db.commit([{ del: `${ROOT}/dispositivos/${dev.id}` }]);
  return false;
}

// Aviso de tarea nueva a todos los dispositivos (Notion, atajos, Nuestros Planes y la app)
async function avisarNueva(env, titulo, origen, fecha) {
  try {
    const db = new DB(env), devs = (await db.query({ col: 'dispositivos' })).filter(d => d.token);
    const body = (titulo || '(sin título)').slice(0, 120) + (/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? ' · ' + corto(fecha) : '');
    await Promise.all(devs.map(d => push(env, db, d, 'Nueva tarea · ' + origen, body, 'nueva-' + Date.now())));
  } catch (e) { console.warn('avisarNueva', e.message) }
}

// ---------- Cada minuto ----------
async function cadaMinuto(env, ventanaMin = 3) {
  const db = new DB(env);
  const desde = new Date(Date.now() - ventanaMin * 60e3);
  const [acts, ruts, devsCambio, due] = await Promise.all([
    db.query({ col: 'actividades', where: [['actualizado', '>=', desde]], fields: ACT_FIELDS }),
    db.query({ col: 'rutinas', where: [['actualizado', '>=', desde]], fields: ['nombre'] }),
    db.query({ col: 'dispositivos', where: [['actualizado', '>=', desde]] }),
    db.query({ col: 'avisos', where: [['sendAt', '<=', new Date()]], limit: 20 }),
  ]);
  /* Tareas nuevas hechas en la app: van en la misma consulta de actualizadas (sin lecturas extra) */
  for (const a of acts) {
    if (!a.creado || a.avisadoNueva || a.fuente === 'notion' || a.fuente === 'elia' || a.fuente === 'atajo') continue;
    await avisarNueva(env, a.titulo, 'Tracker', a.inicio);
    await db.commit([{ set: `${ROOT}/actividades/${a.id}`, data: { avisadoNueva: true }, merge: true }]);
  }
  // 1) Recalcular lo que cambió
  if (acts.length) {
    await avisosTareas(db, acts);
    for (const a of acts) if (a.fuente === 'notion' && a.notionId && estado(a) === 'Completada' && !a.notionDone) {
      try { await notion(env, 'pages/' + a.notionId, 'PATCH', { properties: { [STATUS_PROP]: { status: { name: STATUS_DONE } } } }); await db.commit([{ set: `${ROOT}/actividades/${a.id}`, data: { notionDone: true, notionStatus: STATUS_DONE }, merge: true }]) }
      catch (e) { console.warn('Done en Notion', e.message) }
    }
  }
  if (ruts.length) await avisosRutinas(db);
  if (devsCambio.length) await db.commit(devsCambio.map(d => avisoResumen(d.id, d)).filter(Boolean));
  // 2) Mandar lo que ya toca
  if (!due.length) return;
  const devs = (await db.query({ col: 'dispositivos' })).filter(d => d.token);
  const actIds = [...new Set(due.filter(x => x.tipo === 'tarea').map(x => x.actId))];
  const actsNow = await db.batchGet(actIds.map(i => `${ROOT}/actividades/${i}`), ACT_FIELDS);
  let log = null, resumen = null; const borrar = [];
  for (const x of due) {
    borrar.push({ del: `${ROOT}/avisos/${x.id}` });
    if (Date.now() - x.sendAt.getTime() > 6 * 3600e3) continue;   // atorado hace mucho: no se manda
    try {
      if (x.tipo === 'rutina') {
        if (!log) log = (await db.get(`${ROOT}/rutinasLog/${x.dia}`)) || {};
        if (log[`${x.rutId}_${x.slot}`]) continue;
        for (const d of devs.filter(v => v.rutinas !== false)) await push(env, db, d, x.titulo, x.cuerpo, x.tag);
      } else if (x.tipo === 'resumen') {
        const d = devs.find(v => v.id === x.devId); if (!d || d.resumen === false) continue;
        if (resumen == null) resumen = await textoResumen(db);
        await push(env, db, d, x.titulo, resumen, x.tag);
      } else if (x.tipo === 'tarea') {
        if (!cuenta(actsNow[x.actId])) continue;   // ya la completaste o la borraste
        for (const d of devs.filter(v => v.recordatorios !== false)) await push(env, db, d, x.titulo, x.cuerpo, x.tag);
      } else {
        for (const d of devs) await push(env, db, d, x.titulo || 'Recordatorio', x.cuerpo || '', x.tag || x.id);
      }
    } catch (e) { console.error('aviso', x.id, e.message) }
  }
  await db.commit(borrar);
  console.log(`Enviados ${due.length} avisos`);
}

// ---------- Diario ----------
// Ronda de Notion: manda UNA tarea pendiente de Notion por aviso; el índice rota con cada franja de 2 horas
async function notionRonda(env, franja) {
  const db = new DB(env);
  const acts = await db.query({ col: 'actividades', where: [['fin', '>=', hoy()]], fields: ACT_FIELDS });
  const pend = acts.filter(a => a.fuente === 'notion' && a.inicio <= hoy() && estado(a) !== 'Completada').sort((x, y) => (x.titulo || '').localeCompare(y.titulo || ''));
  if (!pend.length) return;
  const a = pend[franja % pend.length];
  const devs = await db.query({ col: 'dispositivos' });
  for (const d of devs) if (d.token) await push(env, db, d, 'Notion · pendiente', a.titulo || 'Tarea', 'ronda-' + Date.now());
}

async function diario(env) {
  const db = new DB(env);
  await avisosRutinas(db);
  const devs = await db.query({ col: 'dispositivos' });
  await db.commit(devs.map(d => avisoResumen(d.id, d)).filter(Boolean));
  const acts = await db.query({ col: 'actividades', where: [['fin', '>=', addDays(hoy(), -1)]], fields: ACT_FIELDS });
  const n = await avisosTareas(db, acts.filter(cuenta));
  console.log(`Diario · ${acts.length} tareas · ${n} cambios`);
}

// ---------- Notion ----------
async function notion(env, path, method = 'GET', body) {
  const r = await fetch('https://api.notion.com/v1/' + path, { method, headers: { Authorization: `Bearer ${env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json(); if (!r.ok) { const e = new Error(`Notion ${r.status}: ${j.message || ''}`); e.status = r.status; throw e } return j;
}
const plain = rt => (rt || []).map(t => t.plain_text).join('').trim();
let GRUPOS = null, GRUPOS_AT = 0, OPCIONES = [];
async function grupos(env) {
  if (GRUPOS && Date.now() - GRUPOS_AT < 3600e3) return GRUPOS;
  const info = await notion(env, 'databases/' + DB_ID);
  const st = info.properties[STATUS_PROP]?.status || { options: [], groups: [] }, g = {};
  for (const gr of st.groups || []) for (const oid of gr.option_ids || []) { const o = st.options.find(x => x.id === oid); if (o) g[o.name] = gr.name.toLowerCase() }
  OPCIONES = (st.options || []).map(o => ({ name: o.name, color: o.color, grupo: g[o.name] || '' }));
  GRUPOS = g; GRUPOS_AT = Date.now(); return g;
}
const cmpKeys = ['titulo', 'inicio', 'fin', 'notas', 'estado', 'notionStatus', 'notionUrl', 'notionDone', 'categoria'];
const nid = pgId => 'N' + pgId.replace(/-/g, '');
function mapPagina(pg, prev, G) {
  const HOY = hoy(), isComplete = s => (G[s] || '').includes('complete'), isProgress = s => s === 'Started' || (G[s] || '').includes('progress');
  const pr = pg.properties || {};
  const titulo = plain(Object.values(pr).find(x => x.type === 'title')?.title) || '(sin título)';
  const fecha = Object.values(pr).find(x => x.type === 'date')?.date;
  const desc = Object.values(pr).find(x => x.type === 'rich_text');
  const status = pr[STATUS_PROP]?.status?.name || '';
  let ini = fecha?.start?.slice(0, 10) || '', fin = (fecha?.end || fecha?.start || '').slice(0, 10);
  if (!ini) { ini = status === STATUS_HOY ? HOY : dayOf(new Date(pg.created_time)); fin = ini }
  if (!fin || fin < ini) fin = ini;
  let est;
  if (prev && prev.notionStatus === status && prev.estado) est = prev.estado;
  else if (isComplete(status)) est = 'Completada';
  else if (status === STATUS_HOY) est = prev?.estado && prev.estado !== 'Completada' ? prev.estado : 'Pendiente';
  else est = isProgress(status) ? 'En curso' : 'Pendiente';
  const data = { id: nid(pg.id), titulo, inicio: ini, fin, notas: plain(desc?.rich_text), categoria: 'trabajo', estado: est, fuente: 'notion', notionId: pg.id, notionUrl: pg.url, notionStatus: status, notionDone: isComplete(status) ? true : !!(prev?.notionDone && est === 'Completada') };
  if (prev && cmpKeys.every(k => JSON.stringify(prev[k] ?? '') === JSON.stringify(data[k] ?? ''))) return null;
  if (!prev) { data.tipo = 'simple'; data.etapas = [] }
  return { set: `${ROOT}/actividades/${data.id}`, data, merge: true, stamp: true };
}
const esDeLaBase = pg => (pg.parent?.database_id || '').replace(/-/g, '') === DB_ID;
// Trae de Notion lo editado desde `since` y guarda solo lo que cambió
async function notionDesde(env, since) {
  const db = new DB(env), G = await grupos(env);
  let pages = [], cursor;
  do { const r = await notion(env, `databases/${DB_ID}/query`, 'POST', { page_size: 100, start_cursor: cursor, filter: { timestamp: 'last_edited_time', last_edited_time: { on_or_after: since } } }); pages = pages.concat(r.results); cursor = r.has_more ? r.next_cursor : undefined } while (cursor && pages.length < 400);
  const prev = await db.batchGet(pages.map(p => `${ROOT}/actividades/${nid(p.id)}`), cmpKeys);
  const writes = [], borrar = [];
  for (const pg of pages) { if (pg.archived || pg.in_trash) { borrar.push({ del: `${ROOT}/actividades/${nid(pg.id)}` }); continue } const w = mapPagina(pg, prev[nid(pg.id)], G); if (w) writes.push(w) }
  await db.commit(writes.concat(borrar));
  return { revisadas: pages.length, cambiadas: writes.length + borrar.length };
}
async function webhook(env, body) {
  const db = new DB(env);
  if (body.verification_token) {
    if (env.KV) await env.KV.put('notion-vt', body.verification_token, { expirationTtl: 86400 });
    try { await db.commit([{ set: `${ROOT}/config/notionWebhook`, data: { verification_token: body.verification_token, at: new Date().toISOString() } }]) } catch (e) { console.warn('vt en Firestore', e.message) }
    return;
  }
  const ent = body.entity || {}; if (ent.type !== 'page' || !ent.id) return;
  const path = `${ROOT}/actividades/${nid(ent.id)}`;
  if (body.type === 'page.deleted') { await db.commit([{ del: path }]); return }
  let pg; try { pg = await notion(env, 'pages/' + ent.id) } catch (e) { if (e.status === 404) await db.commit([{ del: path }]); return }
  if (!esDeLaBase(pg)) return;   // otra página de Notion: se ignora
  if (pg.archived || pg.in_trash) { await db.commit([{ del: path }]); return }
  const prev = await db.get(path);
  const w = mapPagina(pg, prev, await grupos(env));
  if (w) await db.commit([w]);
  if (body.type === 'page.created' && !prev && w) await avisarNueva(env, w.data.titulo, 'Notion', w.data.inicio);
}

// ---------- Atajos de iPhone: agregar sin abrir la app ----------
const ELIA_KEY = 'AIzaSyC2j-keohRRLs8dnQk6hQXGT9eItJXmzik', ELIA_PROJECT = 'personal-75acf';
// Clave principal (Diego) o perfil solo-Elia (para compartir el atajo)
async function cfgDe(env, clave) {
  const main = JSON.parse((await env.KV.get('atajos')) || '{}');
  if (clave && main.clave === clave) return main;
  if (!clave) return null;
  const p = await env.KV.get('perfil:' + clave); if (!p) return null;
  const c = JSON.parse(p); c.clave = clave; c.soloElia = true;
  c._save = () => env.KV.put('perfil:' + clave, JSON.stringify({ elia: c.elia }));
  return c;
}
async function perfilElia(env, b) {
  if (!b.eliaRefresh || !b.eliaCid || !b.eliaUid) return { ok: false, error: 'Faltan datos' };
  const cfg = { elia: { refresh: b.eliaRefresh, uid: b.eliaUid, cid: b.eliaCid } };
  await eliaSesion(env, cfg);   // valida que la cuenta sí entra
  const clave = [...crypto.getRandomValues(new Uint8Array(9))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
  await env.KV.put('perfil:' + clave, JSON.stringify(cfg));
  return { ok: true, clave };
}
async function atajosRegistrar(env, b) {
  let cfg = JSON.parse((await env.KV.get('atajos')) || '{}');
  if (cfg.clave && b.clave !== cfg.clave) return { ok: false, error: 'Ya hay una clave; manda la actual para cambiar datos' };
  if (!cfg.clave) cfg.clave = [...crypto.getRandomValues(new Uint8Array(9))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
  if (b.eliaRefresh && b.eliaCid) cfg.elia = { refresh: b.eliaRefresh, uid: b.eliaUid, cid: b.eliaCid };
  await env.KV.put('atajos', JSON.stringify(cfg));
  return { ok: true, clave: cfg.clave, elia: !!cfg.elia };
}
const DIAS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function fechaDe(f) {
  const HOY = hoy(); if (!f) return HOY;
  const t = String(f).trim().toLowerCase();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  if (t === 'hoy') return HOY; if (t === 'mañana' || t === 'manana') return addDays(HOY, 1); if (t.startsWith('pasado')) return addDays(HOY, 2);
  const di = DIAS_ES.findIndex(d => t.includes(d) || t.includes(d.normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
  if (di >= 0) { const cur = dowOf(HOY); return addDays(HOY, ((di - cur + 7) % 7) || 7) }
  const d = new Date(f); return isNaN(d) ? HOY : dayOf(d);
}
const MIS_CATS = [['Auto', ''], ['Personal', 'personal'], ['Casa', 'casa'], ['Compras', 'compras'], ['Cotidiano', 'cotidiano'], ['Salud', 'salud'], ['Carro', 'carro'], ['Emprendimiento', 'emprende'], ['Urgente', 'urgente'], ['Trabajo', 'trabajo'], ['Elia', 'elia']];
const E_TYPES = [['Plan', 'plan'], ['Cita', 'cita'], ['Viaje', 'viaje'], ['Cumpleaños', 'cumple'], ['Aniversario', 'aniversario'], ['Pendiente', 'pendiente'], ['Otro', 'otro']];
const E_CATS = [['Comida', 'comida'], ['Salida', 'salida'], ['Aventura', 'aventura'], ['Viaje', 'viaje'], ['En casa', 'casa'], ['Cultura', 'cultura'], ['Deporte', 'deporte'], ['Detalle', 'detalle'], ['Otro', 'otro']];
const norm = x => String(x || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pick = (list, v) => (list.find(([l, k]) => norm(l) === norm(v) || norm(k) === norm(v)) || [])[1];
async function eliaSesion(env, cfg) {
  if (!cfg.elia) throw new Error('Falta conectar Elia: en la app, Ajustes → Atajos de iPhone → Actualizar conexión');
  const t = await (await fetch(`https://securetoken.googleapis.com/v1/token?key=${ELIA_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(cfg.elia.refresh)}` })).json();
  if (!t.id_token) throw new Error('No pude entrar a Nuestros Planes; vuelve a conectar en la app');
  if (t.refresh_token && t.refresh_token !== cfg.elia.refresh) { cfg.elia.refresh = t.refresh_token; if (cfg._save) await cfg._save(); else if (cfg.clave) await env.KV.put('atajos', JSON.stringify(cfg)) }
  const base = `https://firestore.googleapis.com/v1/projects/${ELIA_PROJECT}/databases/(default)/documents/planes/${cfg.elia.cid}`;
  const H = { Authorization: 'Bearer ' + t.id_token, 'Content-Type': 'application/json' };
  return { base, H, uid: cfg.elia.uid, async pareja() { const r = await fetch(base, { headers: H }); const j = await r.json(); return decF(j.fields || {}) }, async crear(col, doc) { const r = await fetch(`${base}/${col}`, { method: 'POST', headers: H, body: JSON.stringify({ fields: encF(doc) }) }); if (!r.ok) throw new Error('Nuestros Planes no lo aceptó (' + r.status + ')') } };
}
const propios = p => (Array.isArray(p.tipos) ? p.tipos : []).filter(t => t && t.k && t.l).map(t => [String(t.l), t.k]);
async function opciones(env, u) {
  const cfg = await cfgDe(env, u.searchParams.get('k'));
  if (!cfg) return json(['Clave incorrecta'], 403);
  let para = norm(u.searchParams.get('para')); if (cfg.soloElia && !para.startsWith('idea')) para = 'elia';
  try {
    if (para.startsWith('trab') || para.startsWith('notion')) { await grupos(env); return json(OPCIONES.filter(o => o.grupo.includes('to-do') || o.grupo.includes('progress')).map(o => o.name)) }
    if (para.startsWith('elia')) { const s = await eliaSesion(env, cfg); return json(E_TYPES.concat(propios(await s.pareja())).map(x => x[0])) }
    if (para.startsWith('idea-q') || para === 'quien') { const s = await eliaSesion(env, cfg); const n = (await s.pareja()).names || {}; return json(Object.values(n).concat('Los dos')) }
    if (para.startsWith('idea')) { const s = await eliaSesion(env, cfg); return json(E_CATS.concat(propios(await s.pareja())).map(x => x[0])) }
    return json(MIS_CATS.map(x => x[0]));
  } catch (e) { return json([e.message], 500) }
}
async function idea(env, u, req) {
  const txt = (m, s = 200) => new Response(m, { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CORS } });
  let b = {}; try { b = req.method === 'POST' ? await req.json() : {} } catch (e) { }
  const q = k => b[k] ?? u.searchParams.get(k);
  const cfg = await cfgDe(env, q('k'));
  if (!cfg) return txt('Clave incorrecta', 403);
  const titulo = String(q('titulo') || q('texto') || '').trim(); if (!titulo) return txt('Falta la idea', 400);
  try {
    const s = await eliaSesion(env, cfg), p = await s.pareja();
    const cat = pick(E_CATS.concat(propios(p)), q('tipo')) || 'otro';
    const names = p.names || {}, quien = norm(q('quien'));
    const by = Object.keys(names).find(uid => norm(names[uid]) === quien) || s.uid;
    const now = Date.now();
    await s.crear('ideas', { title: titulo, by, icon: '', emoji: '', cat, note: String(q('nota') || ''), activities: [], costs: [], budget: 0, place: String(q('lugar') || ''), link: '', related: [], likes: {}, done: false, owner: s.uid, createdAt: now, updatedAt: now });
    await avisarNueva(env, titulo, 'Elia · idea', '');
    return txt(`✓ Idea guardada · ${names[by] || ''}`);
  } catch (e) { return txt(e.message, 500) }
}
async function agregar(env, u, req) {
  const txt = (m, s = 200) => new Response(m, { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...CORS } });
  let b = {}; try { b = req.method === 'POST' ? await req.json() : {} } catch (e) { }
  const q = k => b[k] ?? u.searchParams.get(k);
  const cfg = await cfgDe(env, q('k'));
  if (!cfg) return txt('Clave incorrecta', 403);
  const texto = String(q('texto') || '').trim(); if (!texto) return txt('Falta el texto', 400);
  const para = cfg.soloElia ? 'elia' : String(q('para') || 'personal').toLowerCase(), fecha = fechaDe(q('fecha'));
  try { return txt(await crearItem(env, cfg, { para, texto, fecha, tipo: q('tipo') })) } catch (e) { return txt(e.message, 500) }
}
// Núcleo compartido: atajos (/agregar) y cola "Entrada". Devuelve el texto de confirmación o lanza error.
async function crearItem(env, cfg, { para, texto, fecha, tipo: tipoIn }) {
  const q = k => (k === 'tipo' ? tipoIn : undefined);
  const txt = m => m;
  if (para.startsWith('trab') || para.startsWith('notion')) {
    await grupos(env); const st = (OPCIONES.find(o => norm(o.name) === norm(q('tipo'))) || {}).name || STATUS_HOY;
    const pg = await notion(env, 'pages', 'POST', { parent: { database_id: DB_ID }, properties: { Tarea: { title: [{ text: { content: texto.slice(0, 1900) } }] }, [STATUS_PROP]: { status: { name: st } }, Fecha: { date: { start: fecha } } } });
    const w = mapPagina(pg, null, await grupos(env)); if (w) await new DB(env).commit([w]);
    await avisarNueva(env, texto, 'Notion', fecha);
    return txt(`✓ Notion · ${st} · ${corto(fecha)}`);
  }
  if (para.startsWith('elia') || para.startsWith('plan')) {
    {
      const S = await eliaSesion(env, cfg), now = Date.now();
      const tipo = pick(E_TYPES.concat(propios(await S.pareja())), q('tipo')) || 'plan';
      if (tipo === 'pendiente') {
        await S.crear('pendientes', { t: texto, para: 'ambos', due: fecha, note: '', done: false, doneAt: null, doneBy: null, createdBy: S.uid, createdAt: now, updatedAt: now });
        await avisarNueva(env, texto, 'Elia · pendiente', fecha);
        return txt(`✓ Pendiente de Elia · ${corto(fecha)}`);
      }
      await S.crear('eventos', { title: texto, type: tipo, date: fecha, endDate: null, allDay: true, time: '', endTime: '', repeat: 'no', planId: null, place: '', note: '', remind: ['7d', '1d', '0d', '1h'], createdBy: S.uid, createdAt: now, updatedAt: now });
      await avisarNueva(env, texto, 'Elia', fecha);
      return txt(`✓ Elia · ${corto(fecha)}`);
    }
  }
  const id = 'A' + Date.now().toString(36).toUpperCase();
  await new DB(env).commit([{ set: `${ROOT}/actividades/${id}`, data: { id, titulo: texto, inicio: fecha, fin: fecha, estado: 'Pendiente', tipo: 'simple', notas: '', categoria: pick(MIS_CATS, q('tipo')) || '', icono: '', orden: '', fuente: 'atajo', etapas: [] }, stamp: true }]);
  await avisarNueva(env, texto, 'Personal', fecha);
  return txt(`✓ Personal · ${corto(fecha)}`);
}

// ---------- Agenda combinada → Notion (para que Claude la lea) ----------
// Copia personal + trabajo (Notion) + Elia (solo título y horario) a la base "Agenda combinada".
// Usa "ID origen" para agregar, actualizar y archivar (nunca borra; si ya no existe en la fuente, se archiva).
const AGENDA_DB = '433ec8e8bd53811fba8bf5421664714d';
async function agendaFuentes(env) {
  const hoyS = hoy(), desde = addDays(hoyS, -7), hasta = addDays(hoyS, 60), items = [];
  const db = new DB(env);
  const acts = await db.query({ col: 'actividades', where: [['fin', '>=', desde]] });
  for (const a of acts) {
    if (!a.inicio || a.inicio > hasta || a.fuente === 'elia') continue;
    const trab = a.fuente === 'notion';
    items.push({ key: (trab ? 'T' : 'P') + a.id, origen: trab ? 'Trabajo' : 'Personal', titulo: a.titulo || '(sin título)', inicio: a.inicio, fin: a.fin || a.inicio, hecho: estado(a) === 'Completada', notas: a.notas || '' });
  }
  const main = JSON.parse((await env.KV.get('atajos')) || '{}');
  if (main.elia) {
    const s = await eliaSesion(env, main);
    const j = await (await fetch(`${s.base}/eventos?pageSize=300`, { headers: s.H })).json();
    for (const d of j.documents || []) {
      const e = decF(d.fields || {}), f = e.date;
      if (!f || f < desde || f > hasta) continue;
      items.push({ key: 'E' + idOf(d.name), origen: 'Elia', titulo: e.title || '(sin título)', inicio: f, fin: e.endDate || f, hora: e.allDay ? '' : (e.time || ''), horaFin: e.allDay ? '' : (e.endTime || ''), hecho: false, notas: '' });
    }
  }
  return items;
}
const agendaProps = it => ({
  'Título': { title: [{ text: { content: String(it.titulo).slice(0, 1900) } }] },
  'Fecha': { date: { start: it.hora ? `${it.inicio}T${it.hora}:00-06:00` : it.inicio, ...(it.fin && it.fin !== it.inicio ? { end: it.hora ? `${it.fin}T${it.horaFin || it.hora}:00-06:00` : it.fin } : {}) } },
  'Origen': { select: { name: it.origen } },
  'Estado': { select: { name: it.hecho ? 'Hecho' : 'Pendiente' } },
  'ID origen': { rich_text: [{ text: { content: it.key } }] },
  'Notas': { rich_text: it.notas ? [{ text: { content: String(it.notas).slice(0, 1900) } }] : [] },
});
const txtRT = rt => (rt || []).map(t => t.plain_text ?? t.text?.content ?? '').join('').trim();
const fechaCorta = s => String(s || '').slice(0, 16);
const agendaCambio = (pr, p) => txtRT(pr['Título']?.title) !== txtRT(p['Título'].title) || fechaCorta(pr['Fecha']?.date?.start) !== fechaCorta(p['Fecha'].date.start) || fechaCorta(pr['Fecha']?.date?.end) !== fechaCorta(p['Fecha'].date.end) || (pr['Origen']?.select?.name || '') !== p['Origen'].select.name || (pr['Estado']?.select?.name || '') !== p['Estado'].select.name || txtRT(pr['Notas']?.rich_text) !== txtRT(p['Notas'].rich_text);
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function agendaSync(env) {
  const fuentes = await agendaFuentes(env);
  let pages = [], cursor;
  do { const r = await notion(env, `databases/${AGENDA_DB}/query`, 'POST', { page_size: 100, start_cursor: cursor }); pages = pages.concat(r.results); cursor = r.has_more ? r.next_cursor : undefined } while (cursor);
  const enNotion = new Map();
  for (const pg of pages) { if (pg.archived) continue; const k = plain(pg.properties?.['ID origen']?.rich_text); if (k) enNotion.set(k, pg) }
  /* Cloudflare permite ~50 llamadas externas por ejecución: máximo 40 escrituras; lo demás sigue en la próxima corrida */
  const res = { creados: 0, actualizados: 0, archivados: 0 }, porOrigen = { Personal: 0, Trabajo: 0, Elia: 0 };
  let budget = 40, pendientes = 0;
  for (const f of fuentes) {
    porOrigen[f.origen]++;
    const pg = enNotion.get(f.key), props = agendaProps(f);
    if (pg && !agendaCambio(pg.properties, props)) { enNotion.delete(f.key); continue }
    if (budget <= 0) { pendientes++; continue }
    budget--;
    if (!pg) { await notion(env, 'pages', 'POST', { parent: { database_id: AGENDA_DB }, properties: props }); res.creados++ }
    else { await notion(env, 'pages/' + pg.id, 'PATCH', { properties: props }); res.actualizados++ }
    enNotion.delete(f.key); await pausa(350);
  }
  /* Archivar solo cuando ya se copiaron todas (si no, podría archivar algo que aún no se volvió a escribir) */
  if (!pendientes) for (const pg of enNotion.values()) { if (budget <= 0) { pendientes++; continue } budget--; await notion(env, 'pages/' + pg.id, 'PATCH', { archived: true }); res.archivados++; await pausa(350) }
  else pendientes += enNotion.size;
  return { ...res, porOrigen, total: fuentes.length, pendientes, completo: pendientes === 0 };
}

// ---------- Cola "Entrada" (Notion → tracker) ----------
// Claude (u otra persona) agrega filas a la base "Entrada" con Estado = Nueva; aquí se importan al destino
// (Personal → Firestore, Trabajo → Task Tracker de Notion, Elia → Nuestros Planes) y la fila queda Importada o Error.
// Las de Elia las crea Claude como "Por aprobar": Diego las pasa a "Nueva" para autorizarlas.
const ENTRADA_DB = '433ec8e8bd53812788b6e4e5d517e73a';
// Acciones sobre tareas PERSONALES ya existentes (el "ID origen" sale de Agenda combinada: P + id). Solo Mover, Completar, Reabrir y Renombrar.
const difDias = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
async function accionItem(env, accion, idOrigen, fecha, titulo) {
  const k = String(idOrigen || '').trim();
  if (!k) throw new Error('Falta "ID origen" (cópialo de Agenda combinada)');
  if (k[0] === 'T') throw new Error('Es tarea de Trabajo: edítala directo en el Task Tracker de Notion');
  if (k[0] === 'E') throw new Error('Es de Elia: solo se puede crear, no cambiar desde aquí');
  if (k[0] !== 'P') throw new Error('ID origen no válido');
  const id = k.slice(1), db = new DB(env), path = `${ROOT}/actividades/${id}`, a = await db.get(path);
  if (!a) throw new Error('No encontré esa tarea en el tracker');
  if (a.fuente === 'notion' || a.fuente === 'elia') throw new Error('Esa tarea viene de Notion o de Elia, no es personal');
  let data, msg;
  if (accion === 'Mover') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '')) throw new Error('Mover necesita una Fecha (día)');
    const dur = a.inicio && a.fin ? Math.max(0, difDias(a.inicio, a.fin)) : 0;
    data = { inicio: fecha, fin: addDays(fecha, dur) }; msg = `✓ Movida a ${corto(fecha)}${dur ? ' (' + (dur + 1) + ' días)' : ''}`;
  } else if (accion === 'Completar') {
    if (a.tipo === 'tracker' && etapas(a).length) throw new Error('Tiene avances (etapas): complétala en la app');
    data = { estado: 'Completada' }; msg = '✓ Completada';
  } else if (accion === 'Reabrir') {
    if (a.tipo === 'tracker' && etapas(a).length) throw new Error('Tiene avances (etapas): reábrela en la app');
    data = { estado: 'Pendiente' }; msg = '✓ Reabierta';
  } else if (accion === 'Renombrar') {
    if (!titulo) throw new Error('Falta el título nuevo'); data = { titulo: titulo.slice(0, 500) }; msg = '✓ Renombrada';
  } else throw new Error('Acción desconocida: ' + accion);
  await db.commit([{ set: path, data, merge: true, stamp: true }]);
  return msg + ' · ' + (a.titulo || '').slice(0, 60);
}
async function entradaSync(env, max = 3) {
  const r = await notion(env, `databases/${ENTRADA_DB}/query`, 'POST', { page_size: max, filter: { property: 'Estado', select: { equals: 'Nueva' } } });
  if (!r.results.length) return { importadas: 0, errores: 0 };
  const cfg = JSON.parse((await env.KV.get('atajos')) || '{}');
  const out = { importadas: 0, errores: 0 };
  for (const pg of r.results) {
    const P = pg.properties, texto = plain(P['Título']?.title), para = (P['Para']?.select?.name || 'Personal').toLowerCase();
    let estado = 'Importada', resultado;
    try {
      const accion = P['Acción']?.select?.name || 'Crear';
      if (accion !== 'Crear') { resultado = await accionItem(env, accion, plain(P['ID origen']?.rich_text), (P['Fecha']?.date?.start || '').slice(0, 10), accion === 'Renombrar' ? texto : ''); out.importadas++ }
      else {
      if (!texto) throw new Error('Fila sin título');
      resultado = await crearItem(env, cfg, { para, texto, fecha: fechaDe((P['Fecha']?.date?.start || '').slice(0, 10)), tipo: plain(P['Tipo']?.rich_text) });
      out.importadas++; }
    } catch (e) { estado = 'Error'; resultado = String(e.message || e).slice(0, 500); out.errores++ }
    await notion(env, 'pages/' + pg.id, 'PATCH', { properties: { Estado: { select: { name: estado } }, Resultado: { rich_text: [{ text: { content: resultado } }] } } });
  }
  return out;
}

// ---------- Entradas ----------
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (u.pathname === '/notion' && req.method === 'POST') { await webhook(env, await req.json().catch(() => ({}))); return new Response('ok') }
      if (u.pathname === '/notion-ahora') return json({ ok: true, ...(await notionDesde(env, new Date(Date.now() - 2 * 864e5).toISOString())) });
      if (u.pathname === '/pendientes-semana') {   // pendientes de esta semana (lunes a domingo, hora de Chihuahua), protegido con clave secreta PENDIENTES_KEY
        if (!env.PENDIENTES_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.PENDIENTES_KEY) return json({ error: 'no autorizado' }, 401);
        const hoyS = hoy(), dow = new Date(hoyS + 'T12:00:00Z').getUTCDay(), lun = addDays(hoyS, dow === 0 ? -6 : 1 - dow), dom = addDays(lun, 6);
        const db = new DB(env);
        const acts = await db.query({ col: 'actividades', where: [['fin', '>=', lun], ['inicio', '<=', dom]] });
        const pend = acts.filter(a => a.estado !== 'Completada').sort((x, y) => (x.inicio || '').localeCompare(y.inicio || '')).map(a => ({ titulo: a.titulo || '', inicio: a.inicio || '', fin: a.fin || '', estado: a.estado || '' }));
        return json({ desde: lun, hasta: dom, total: pend.length, pendientes: pend });
      }
      if (u.pathname === '/agenda-sync') {   // se llama al abrir la app, cada 5 min y tras cambios; con pausa de 60 s para no saturar Notion
        const ult = Number((env.KV && await env.KV.get('agenda-at')) || 0);
        if (Date.now() - ult < 60e3 && !u.searchParams.get('force')) return json({ ok: true, omitido: true });
        if (env.KV) await env.KV.put('agenda-at', String(Date.now()));
        const r = await agendaSync(env);
        if (env.KV) await env.KV.put('agenda-ultima', JSON.stringify({ ...r, en: new Date().toISOString() }));
        return json({ ok: true, ...r });
      }
      if (u.pathname === '/widget') {   // datos para los widgets de Scriptable, con caché de 10 min (1 lectura por tarea cada 10 min, sin importar cuántos widgets)
        const key = new Request('https://cache.tracking-dbos/widget-v1');
        const hit = await caches.default.match(key);
        if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'application/json', 'X-Cache': 'HIT', ...CORS } });
        const db = new DB(env);
        const j = await db.req(`${FS}/${ROOT}:runQuery`, { structuredQuery: { from: [{ collectionId: 'actividades' }], where: { fieldFilter: { field: { fieldPath: 'fin' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: addDays(hoy(), -45) } } } } });
        const body = JSON.stringify({ documents: j.filter(x => x.document).map(x => x.document) });
        ctx.waitUntil(caches.default.put(key, new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=600' } })));
        return new Response(body, { headers: { 'Content-Type': 'application/json', 'X-Cache': 'MISS', ...CORS } });
      }
      if (u.pathname === '/notion-verificacion') { const t = env.KV ? await env.KV.get('notion-vt') : null; return new Response(t || 'aún no llega', { headers: CORS }) }
      if (u.pathname === '/notion-estados') { await grupos(env); return json({ ok: true, opciones: OPCIONES }) }
      if (u.pathname === '/notion-crear' && req.method === 'POST') {   // nueva tarea en el Task Tracker de Notion
        const b = await req.json(); if (!b.titulo) return json({ ok: false, error: 'Falta título' }, 400);
        const props = { Tarea: { title: [{ text: { content: String(b.titulo).slice(0, 1900) } }] }, [STATUS_PROP]: { status: { name: b.status || STATUS_HOY } } };
        if (b.inicio) props.Fecha = { date: { start: b.inicio, ...(b.fin && b.fin !== b.inicio ? { end: b.fin } : {}) } };
        if (b.notas) props['Descripción'] = { rich_text: [{ text: { content: String(b.notas).slice(0, 1900) } }] };
        const pg = await notion(env, 'pages', 'POST', { parent: { database_id: DB_ID }, properties: props });
        const w = mapPagina(pg, null, await grupos(env)); if (w) await new DB(env).commit([w]);
        return json({ ok: true, id: nid(pg.id), url: pg.url });
      }
      if (u.pathname === '/notion-estado' && req.method === 'POST') {   // cambiar el STATUS de una tarea de Notion
        const b = await req.json(); if (!b.notionId || !b.status) return json({ ok: false, error: 'Faltan datos' }, 400);
        const pg = await notion(env, 'pages/' + b.notionId, 'PATCH', { properties: { [STATUS_PROP]: { status: { name: b.status } } } });
        const db = new DB(env), path = `${ROOT}/actividades/${nid(pg.id)}`, G = await grupos(env);
        const prev = await db.get(path); if (prev && !G[b.status]?.includes('complete') && prev.estado === 'Completada') prev.estado = 'Pendiente';
        const w = mapPagina(pg, prev ? { ...prev, notionStatus: '' } : null, G); if (w) await db.commit([w]);
        return json({ ok: true });
      }
      if (u.pathname === '/notion-fecha' && req.method === 'POST') {   // mover o extender las fechas de una tarea de Notion
        const b = await req.json(); if (!b.notionId || !b.inicio) return json({ ok: false, error: 'Faltan datos' }, 400);
        const fin = b.fin && b.fin > b.inicio ? b.fin : b.inicio;
        const pg = await notion(env, 'pages/' + b.notionId, 'PATCH', { properties: { Fecha: { date: { start: b.inicio, ...(fin !== b.inicio ? { end: fin } : {}) } } } });
        const db = new DB(env), path = `${ROOT}/actividades/${nid(pg.id)}`, G = await grupos(env);
        const prev = await db.get(path);
        const w = mapPagina(pg, prev ? { ...prev, notionStatus: '' } : null, G); if (w) await db.commit([w]);
        return json({ ok: true, inicio: b.inicio, fin });
      }
      if (u.pathname === '/atajos-perfil' && req.method === 'POST') { try { return json(await perfilElia(env, await req.json())) } catch (e) { return json({ ok: false, error: e.message }) } }
      if (u.pathname === '/atajos-registrar' && req.method === 'POST') return json(await atajosRegistrar(env, await req.json().catch(() => ({}))));
      if (u.pathname === '/entrada-ahora') {
        const out = { ok: true, ...(await entradaSync(env)) };
        if (u.searchParams.get('debug')) { const r = await notion(env, `databases/${ENTRADA_DB}/query`, 'POST', { page_size: 5 }); out.filas = r.results.map(x => ({ estado: x.properties?.Estado?.select?.name || null, titulo: plain(x.properties?.['Título']?.title) })) }
        return json(out);
      }
      if (u.pathname === '/agregar') return await agregar(env, u, req);
      if (u.pathname === '/opciones') return await opciones(env, u);
      if (u.pathname === '/idea') return await idea(env, u, req);
      if (u.pathname === '/estado') { const db = new DB(env); const av = await db.query({ col: 'avisos', fields: ['tipo', 'sendAt', 'titulo'] }); return json({ ok: true, avisos: av.length, proximos: av.sort((a, b) => a.sendAt - b.sendAt).slice(0, 8).map(a => ({ tipo: a.tipo, titulo: a.titulo, cuando: a.sendAt })) }) }
      return new Response('TRACKING-DBOS worker ✓');
    } catch (e) { console.error(e); return json({ ok: false, error: e.message }, 500) }
  },
  async scheduled(ev, env, ctx) {
    /* Agenda → Notion cada 30 min (minuto 0 y 30), con los mismos secretos del worker */
    if (ev.cron === '* * * * *' && new Date().getUTCMinutes() % 30 === 0) ctx.waitUntil(agendaSync(env).then(r => console.log('Agenda', JSON.stringify(r))).catch(e => console.error('Agenda', e.message)));
    /* Cola "Entrada": cada 5 min (minuto 2, 7, 12…) para no coincidir con la sincronización de la agenda */
    if (ev.cron === '* * * * *' && new Date().getUTCMinutes() % 5 === 2) ctx.waitUntil(entradaSync(env).then(r => { if (r.importadas || r.errores) console.log('Entrada', JSON.stringify(r)) }).catch(e => console.error('Entrada', e.message)));
    if (ev.cron === '10 8 * * *') return diario(env);
    if (ev.cron === '30 9 * * *') { const r = await notionDesde(env, new Date(Date.now() - 26 * 3600e3).toISOString()); console.log('Notion diario', JSON.stringify(r)); return }
    /* Ronda de Notion: lunes a jueves, cada 2 horas de 6 am a 6 pm (hora de Chihuahua), una tarea por aviso */
    { const ch = new Date(Date.now() - 6 * 3600e3), hh = ch.getUTCHours(), dw = ch.getUTCDay();
      if (ch.getUTCMinutes() === 0 && dw >= 1 && dw <= 4 && hh >= 6 && hh <= 18 && (hh - 6) % 2 === 0) return notionRonda(env, (hh - 6) / 2); }
    /* De 11 pm a 5 am (hora de Chihuahua, UTC-6) solo se revisa una vez por hora, para gastar pocas lecturas */
    const hora = (new Date().getUTCHours() + 18) % 24, noche = hora >= 23 || hora < 5;
    if (noche && new Date().getUTCMinutes() !== 0) return;
    return cadaMinuto(env, noche ? 60 : 3);
  },
};
