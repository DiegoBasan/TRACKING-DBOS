/* =========================================================
   PROPÓSITOS — metas a corto y mediano plazo con hitos y avance
   Firestore: tracking-dbos/app/propositos/{id}
   { id, titulo, plazo:'corto'|'mediano', icono, color, meta:'AAAA-MM-DD', descripcion, notas, orden, activo,
     hitos:[{ id, titulo, fecha, hecho, hechoEn, pct }] }   pct (0–100) = hito con porcentaje (ej. un curso)
   Usa funciones globales de index.html (ic, $, ROOT, TS, openSheet, toast, esc, P, Y, dd, TODAY, MES3, etc.)
   ========================================================= */
const PROP_COL = ROOT.collection('propositos');
let PROPS = [], PROP_READY = false, PROP_OPEN = null;
const PLAZOS = [['corto', 'Corto plazo', 'Este año'], ['mediano', 'Mediano plazo', '1 a 2 años']];

Object.assign(ICONS, {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>'
});
['target', 'globe'].forEach(k => { if (!ICON_GROUPS[8][1].includes(k)) ICON_GROUPS[8][1].push(k) });

/* ---------- Propósitos iniciales (2027) — todo se puede editar desde la app ---------- */
const H = (titulo, extra) => ({ titulo, fecha: '', hecho: false, ...(extra || {}) });
const PROP_SEED = [
  { id: 'higiene', titulo: 'Higiene', plazo: 'corto', icono: 'tooth', color: '#38bdf8', meta: '2027-01-31',
    descripcion: 'Mejorar la rutina de cepillado antes de ir al dentista.',
    hitos: [H('Cepillarme 3 veces al día (rutina Dientes)'), H('Probar un método de blanqueamiento'), H('Cita con el dentista', { fecha: '2027-01-25' })] },
  { id: 'garra', titulo: 'Máquina de garra', plazo: 'corto', icono: 'claw', color: '#f472b6', meta: '2027-02-28',
    descripcion: 'Echarla a andar en febrero (no saturar enero).',
    hitos: [H('Revisar componentes', { fecha: '2027-02-05' }), H('Armarla', { fecha: '2027-02-12' }), H('Elegir temática de peluches', { fecha: '2027-02-15' }),
      H('Buscar proveedores de peluches', { fecha: '2027-02-19' }), H('Buscar lugares para ponerla', { fecha: '2027-02-26' })] },
  { id: 'salud', titulo: 'Salud: comida y ejercicio', plazo: 'corto', icono: 'dumbbell', color: '#f97316', meta: '2027-06-30',
    descripcion: 'Ganar masa con una rutina de comida fija (fácil de registrar) y ejercicio.',
    hitos: [H('Definir rutina de comida fija'), H('Decidir gym o mancuernas en casa (el gym se llena en ene–feb)'), H('Empezar rutina de ejercicio'), H('Registrar comida y avance cada semana')] },
  { id: 'carro', titulo: 'Mantenimiento del carro', plazo: 'corto', icono: 'car', color: '#94a3b8', meta: '',
    descripcion: 'Mantenimiento periódico en el calendario.',
    hitos: [H('Investigar cada cuánto toca cada servicio'), H('Poner los servicios periódicos en el tracker'), H('Primer servicio')] },
  { id: 'musica', titulo: 'Música', plazo: 'corto', icono: 'music', color: '#a78bfa', meta: '2027-12-31',
    descripcion: 'Retomar batería, guitarra y saxofón.',
    hitos: [H('Retomar batería'), H('Retomar guitarra'), H('Retomar saxofón')] },
  { id: 'elia', titulo: 'Elia: ser más detallista', plazo: 'corto', icono: 'heart', color: '#ef4444', meta: '',
    descripcion: 'Acordarme de lo que me cuenta sin pedirle que lo repita.',
    hitos: [H('Elegir un método para acordarme de lo que me cuenta'), H('Usarlo un mes seguido')] },
  { id: 'cursos', titulo: 'Cursos y certificaciones', plazo: 'mediano', icono: 'book', color: '#22c55e', meta: '2027-12-31',
    descripcion: 'Cursos con certificación oficial que pesen en el CV. Retomar PLC para competir por vacantes de automatización.',
    hitos: [H('Udemy · Robótica', { pct: 0 }), H('Udemy · PLC Siemens', { pct: 0 }), H('Udemy · Mecánica automotriz', { pct: 0 }),
      H('Retomar PLC con práctica'), H('Elegir una certificación oficial'), H('App tipo Duolingo de C#')] },
  { id: 'alemania', titulo: 'Alemania', plazo: 'mediano', icono: 'globe', color: '#eab308', meta: '2028-12-31',
    descripcion: 'Irme a Alemania en ~2 años con empresas que colocan latinoamericanos. Aprender con frases cotidianas reales e inmersión.',
    hitos: [H('Armar plan para aprender alemán', { fecha: '2027-01-08' }), H('Inmersión diaria (podcasts, Easy German, música)'), H('Poner el celular en alemán'),
      H('Probar la app de alemán de Elia'), H('Hacer mi propia app de alemán'), H('Cursos de alemán de la empresa'), H('Contacto con empresas'), H('Mudarme')] },
  { id: 'chilaquelias', titulo: 'Chilaquelias', plazo: 'mediano', icono: 'store', color: '#10b981', meta: '2027-12-31',
    descripcion: 'Carrito de chilaquiles con Elia.',
    hitos: [H('Definir horarios'), H('Definir lugar'), H('Insertos del carrito'), H('Curso de manejo de alimentos'), H('Permisos para vender comida')] },
];

/* ---------- Cálculos ---------- */
const hVal = h => h.hecho ? 100 : Math.max(0, Math.min(100, Number(h.pct) || 0));
const isPct = h => h.pct != null && h.pct !== '';
function propPct(p) {
  const hs = p.hitos || [];
  if (!hs.length) return Math.max(0, Math.min(100, Number(p.avance) || 0));
  return Math.round(hs.reduce((s, h) => s + hVal(h), 0) / hs.length);
}
const shM = ds => { if (!ds) return ''; const d = P(ds); return d.getDate() + ' ' + MES3[d.getMonth()] + (d.getFullYear() !== P(TODAY).getFullYear() ? ' ' + d.getFullYear() : '') };
function metaTxt(p) {
  if (!p.meta) return '';
  const k = dd(TODAY, p.meta);
  if (propPct(p) >= 100) return 'Meta ' + shM(p.meta);
  if (k < 0) return 'Meta vencida ' + shM(p.meta);
  if (k <= 60) return `Meta ${shM(p.meta)} · faltan ${k} día${k === 1 ? '' : 's'}`;
  const m = Math.round(k / 30.4);
  return `Meta ${shM(p.meta)} · ${m < 24 ? m + ' meses' : (m / 12).toFixed(m % 12 ? 1 : 0) + ' años'}`;
}
const nextHito = p => (p.hitos || []).find(h => !h.hecho);

/* ---------- Vista ---------- */
function propositosView() {
  if (!PROP_READY) return `<div class="card empty">Cargando…</div>`;
  const act = PROPS.filter(p => p.activo !== false);
  const all = act.length ? Math.round(act.reduce((s, p) => s + propPct(p), 0) / act.length) : 0;
  const hT = act.reduce((s, p) => s + (p.hitos || []).length, 0), hD = act.reduce((s, p) => s + (p.hitos || []).filter(h => h.hecho).length, 0);
  const archived = PROPS.filter(p => p.activo === false);
  return `<div class="propwrap">
  <div class="card psum"><div class="rring big" style="--p:${all}"><span>${all}%</span></div>
    <div class="t"><b>Avance general</b><small>${act.length} propósito${act.length === 1 ? '' : 's'} · ${hD} de ${hT} hitos</small></div></div>
  ${PLAZOS.map(([k, n, sub]) => { const L = act.filter(p => (p.plazo || 'corto') === k); return `<div class="sect">${n} <small>${sub}</small></div>
    ${L.length ? L.map(cardP).join('') : `<div class="card empty" style="padding:14px">Sin propósitos aquí. Toca + para agregar.</div>`}` }).join('')}
  ${archived.length ? `<div class="sect">Pausados <small>${archived.length}</small></div>${archived.map(cardP).join('')}` : ''}
  </div>`;
}
function cardP(p) {
  const pct = propPct(p), nx = nextHito(p), hs = p.hitos || [], open = PROP_OPEN === p.id;
  const sub = [metaTxt(p), hs.length ? `${hs.filter(h => h.hecho).length}/${hs.length} hitos` : ''].filter(Boolean).join(' · ');
  return `<div class="card pcard ${p.activo === false ? 'dim' : ''} ${pct >= 100 ? 'done' : ''}" style="--c:${p.color || '#38bdf8'}">
    <button class="phead" data-popen="${esc(p.id)}"><div class="ico rico">${ic(p.icono || 'target')}</div>
      <div class="t"><b>${esc(p.titulo)}</b><small>${esc(sub)}</small></div><span class="ppct">${pct}%</span></button>
    <div class="pbar"><i style="width:${pct}%"></i></div>
    ${!open && nx ? `<div class="pnext">Siguiente: <b>${esc(nx.titulo)}</b>${nx.fecha ? ` · ${esc(shM(nx.fecha))}` : ''}</div>` : ''}
    ${open ? `<div class="pbody">
      ${p.descripcion ? `<p class="pdesc">${esc(p.descripcion)}</p>` : ''}
      <div class="plist">${hs.map((h, i) => hitoRow(p, h, i)).join('') || '<div class="lbl">Sin hitos todavía.</div>'}</div>
      <div class="padd"><input data-pnew="${esc(p.id)}" placeholder="Agregar hito…" enterkeyhint="done"><button class="rnd" data-pnewb="${esc(p.id)}">${ic('plus')}</button></div>
      ${p.notas ? `<div class="pnotes">${esc(p.notas).replace(/\n/g, '<br>')}</div>` : ''}
      <button class="pedit" data-pedit="${esc(p.id)}">${ic('edit')} Editar propósito</button>
    </div>` : ''}
  </div>`;
}
function hitoRow(p, h, i) {
  const late = !h.hecho && h.fecha && h.fecha < TODAY;
  return `<div class="hrow ${h.hecho ? 'on' : ''}">
    <button class="hck" data-hck="${esc(p.id)}" data-i="${i}" aria-label="Marcar hito">${ic('check')}</button>
    <div class="t"><span>${esc(h.titulo)}</span>${h.hecho && h.hechoEn ? `<small>✓ ${esc(shM(h.hechoEn))}</small>` : h.fecha ? `<small class="${late ? 'late' : ''}">${late ? 'Atrasado · ' : ''}${esc(shM(h.fecha))}</small>` : ''}
    ${isPct(h) ? `<div class="hpct"><input type="range" min="0" max="100" step="5" value="${hVal(h)}" data-hpct="${esc(p.id)}" data-i="${i}" ${h.hecho ? 'disabled' : ''}><b>${hVal(h)}%</b></div>` : ''}</div>
  </div>`;
}

/* ---------- Guardar ---------- */
function saveProp(p, msg) {
  const out = { ...p, actualizado: TS() };
  const i = PROPS.findIndex(x => x.id === p.id); if (i >= 0) PROPS[i] = p;
  return PROP_COL.doc(p.id).set(out).then(() => msg && toast(msg)).catch(e => toast('Error: ' + e.message));
}
const getP = id => { const p = PROPS.find(x => x.id === id); return p ? JSON.parse(JSON.stringify(p)) : null };

/* ---------- Eventos ---------- */
function bindPropositos() {
  const v = $('view'); if (!v.querySelector('.propwrap')) return;
  v.querySelectorAll('[data-popen]').forEach(b => b.onclick = () => { PROP_OPEN = PROP_OPEN === b.dataset.popen ? null : b.dataset.popen; render() });
  v.querySelectorAll('[data-pedit]').forEach(b => b.onclick = () => openPropForm(b.dataset.pedit));
  v.querySelectorAll('[data-hck]').forEach(b => b.onclick = () => {
    const p = getP(b.dataset.hck), h = p.hitos[+b.dataset.i];
    h.hecho = !h.hecho; h.hechoEn = h.hecho ? TODAY : ''; if (isPct(h)) h.pct = h.hecho ? 100 : Math.min(Number(h.pct) || 0, 95); navigator.vibrate?.(h.hecho ? 12 : 6);
    saveProp(p, h.hecho && propPct(p) >= 100 ? '¡Propósito completado!' : ''); render();
  });
  v.querySelectorAll('[data-hpct]').forEach(r => {
    r.oninput = () => { r.nextElementSibling.textContent = r.value + '%' };
    r.onchange = () => { const p = getP(r.dataset.hpct), h = p.hitos[+r.dataset.i]; h.pct = +r.value; if (h.pct >= 100) { h.hecho = true; h.hechoEn = TODAY } saveProp(p); render() };
  });
  const add = id => { const inp = v.querySelector(`[data-pnew="${CSS.escape(id)}"]`), t = inp.value.trim(); if (!t) return; const p = getP(id); p.hitos = [...(p.hitos || []), { id: 'h' + Date.now().toString(36), titulo: t, fecha: '', hecho: false }]; saveProp(p, 'Hito agregado'); render() };
  v.querySelectorAll('[data-pnew]').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') add(i.dataset.pnew) });
  v.querySelectorAll('[data-pnewb]').forEach(b => b.onclick = () => add(b.dataset.pnewb));
}

/* ---------- Formulario ---------- */
function openPropForm(id) {
  const src = getP(id);
  const p = src || { id: '', titulo: '', plazo: 'corto', icono: 'target', color: PALETTE[0], meta: '', descripcion: '', notas: '', hitos: [], activo: true };
  p.hitos = p.hitos || [];
  let showIcons = false;
  const paint = () => {
    openSheet(`<div style="--c:${p.color}">
    <div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>${id ? 'Editar propósito' : 'Nuevo propósito'}</h3><span style="width:40px"></span></div>
    <label class="f"><input id="pT" class="ttl-in" value="${esc(p.titulo)}" placeholder="Ej. Aprender alemán"></label>
    <span class="flbl">Plazo</span>
    <div class="seg">${PLAZOS.map(([k, n]) => `<button data-pl="${k}" class="${p.plazo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <label class="f"><span>Fecha meta (opcional)</span><input type="date" id="pM" value="${esc(p.meta || '')}"></label>
    <label class="f"><span>Descripción</span><textarea id="pD" rows="2" placeholder="Para qué y cómo">${esc(p.descripcion || '')}</textarea></label>
    <span class="flbl">Hitos (marca “%” para avance por porcentaje, ej. un curso)</span>
    <div class="card" style="padding:10px 12px;margin-bottom:12px">
      ${p.hitos.map((h, i) => `<div class="wrow hed"><input data-hi="${i}:titulo" value="${esc(h.titulo)}" placeholder="Hito"><input type="date" data-hi="${i}:fecha" value="${esc(h.fecha || '')}" style="flex:none;width:132px">
        <button class="pctb ${isPct(h) ? 'on' : ''}" data-hp="${i}" title="Avance por porcentaje">%</button>
        <button class="rm" data-hu="${i}" ${i ? '' : 'disabled'} title="Subir">${ic('left')}</button><button class="rm" data-hr="${i}">${ic('x')}</button></div>`).join('')}
      <button class="addst" data-ha>${ic('plus')} Agregar hito</button>
      ${p.hitos.length ? '' : `<div class="wrow"><span>Avance manual</span><input type="range" id="pA" min="0" max="100" step="5" value="${Number(p.avance) || 0}"><b id="pAv">${Number(p.avance) || 0}%</b></div>`}
    </div>
    <label class="f"><span>Notas / seguimiento</span><textarea id="pN" rows="3" placeholder="Cómo voy, qué aprendí, qué falta">${esc(p.notas || '')}</textarea></label>
    <span class="flbl">Color</span>
    <div class="cats">${PALETTE.map(c => `<button class="chip ${p.color === c ? 'on' : ''}" data-col="${c}" style="--c:${c};padding:9px 12px"><i class="dt"></i></button>`).join('')}</div>
    <div class="ipick"><button class="iph" data-ipt><div class="ico cn">${ic(p.icono)}</div><div class="t">Ícono<small>Toca para cambiar</small></div>${ic(showIcons ? 'down' : 'right')}</button>
      ${showIcons ? `<div class="igrid">${ICON_GROUPS.map(([g, list]) => `<div class="igrp">${g}</div><div class="igl">${list.map(k => `<button data-ico="${k}" class="${p.icono === k ? 'on' : ''}">${ic(k)}</button>`).join('')}</div>`).join('')}</div>` : ''}</div>
    ${id ? `<div class="tg card" style="padding:10px 14px;margin:12px 0 0"><div>Activo<small>Apágalo para pausarlo sin borrarlo</small></div><label class="sw"><input type="checkbox" id="pOn" ${p.activo !== false ? 'checked' : ''}><i></i></label></div>` : ''}
    <button class="big" data-save>${ic('check')} Guardar</button>
    ${id ? `<div class="acts"><button class="del" data-del>${ic('trash')} Eliminar propósito</button></div>` : ''}</div>`);
    const s = $('sheet');
    const grab = () => {
      p.titulo = $('pT').value; p.meta = $('pM').value; p.descripcion = $('pD').value; p.notas = $('pN').value;
      const on = $('pOn'); if (on) p.activo = on.checked;
      const a = $('pA'); if (a) p.avance = +a.value;
      s.querySelectorAll('[data-hi]').forEach(e => { const [i, k] = e.dataset.hi.split(':'); p.hitos[+i][k] = e.value });
    };
    const re = () => { grab(); const y = s.scrollTop; paint(); $('sheet').scrollTop = y };
    s.querySelector('[data-close]').onclick = closeSheet;
    s.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { grab(); p.plazo = b.dataset.pl; re() });
    s.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { grab(); p.color = b.dataset.col; re() });
    s.querySelector('[data-ipt]').onclick = () => { grab(); showIcons = !showIcons; re() };
    s.querySelectorAll('[data-ico]').forEach(b => b.onclick = () => { grab(); p.icono = b.dataset.ico; re() });
    s.querySelector('[data-ha]').onclick = () => { grab(); p.hitos.push({ id: 'h' + Date.now().toString(36), titulo: '', fecha: '', hecho: false }); re(); const l = s.querySelectorAll('[data-hi$=":titulo"]'); l[l.length - 1]?.focus() };
    s.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { grab(); p.hitos.splice(+b.dataset.hr, 1); re() });
    s.querySelectorAll('[data-hu]').forEach(b => b.onclick = () => { grab(); const i = +b.dataset.hu; if (i) [p.hitos[i - 1], p.hitos[i]] = [p.hitos[i], p.hitos[i - 1]]; re() });
    s.querySelectorAll('[data-hp]').forEach(b => b.onclick = () => { grab(); const h = p.hitos[+b.dataset.hp]; if (isPct(h)) delete h.pct; else h.pct = 0; re() });
    const a = $('pA'); if (a) a.oninput = () => { $('pAv').textContent = a.value + '%' };
    const del = s.querySelector('[data-del]');
    if (del) del.onclick = () => {
      if (!del.classList.contains('arm')) { del.classList.add('arm'); del.innerHTML = ic('trash') + ' ¿Seguro? Toca otra vez'; return }
      closeSheet(); PROP_COL.doc(id).delete().then(() => toast('Propósito eliminado'));
    };
    s.querySelector('[data-save]').onclick = () => {
      grab(); if (!p.titulo.trim()) { toast('Ponle un nombre'); return }
      const out = { ...p, id: p.id || 'G' + Date.now().toString(36), titulo: p.titulo.trim(),
        hitos: p.hitos.filter(h => (h.titulo || '').trim()).map((h, i) => ({ ...h, id: h.id || 'h' + i + Date.now().toString(36), titulo: h.titulo.trim() })) };
      if (out.orden == null) out.orden = PROPS.length + 1;
      if (!src) PROP_OPEN = out.id;
      closeSheet(); saveProp(out, 'Propósito guardado'); render();
    };
  };
  paint();
}

/* ---------- Datos en vivo ---------- */
function seedPropositos() {
  const b = db.batch();
  PROP_SEED.forEach((p, i) => b.set(PROP_COL.doc(p.id), { ...p, hitos: p.hitos.map((h, k) => ({ ...h, id: p.id + '-' + k })), activo: true, notas: '', orden: i + 1, creado: TODAY }));
  b.set(ROOT, { propositosSeeded: true }, { merge: true });
  return b.commit();
}
PROP_COL.onSnapshot(q => {
  PROPS = q.docs.map(d => d.data()).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  if (!PROPS.length && !q.metadata.fromCache) ROOT.get().then(d => { if (!(d.exists && d.data().propositosSeeded)) seedPropositos() });
  PROP_READY = true; if (S.view === 'prop' && !(LP && LP.active)) render();
}, e => toast('Propósitos: ' + e.message));
if (S.view === 'prop') render();
