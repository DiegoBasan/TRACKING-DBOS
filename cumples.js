/* =========================================================
   CUMPLEAÑOS — lista de amigos y familia con su fecha
   Firestore: tracking-dbos/app/cumples/{id}
   { id, nombre, fecha:'MM-DD', anio:'AAAA' (opcional), grupo, nota, creado }
   Se ve en: pestaña "Cumples" del panel del calendario, pastel en el día (Mes/Full),
   renglón en Semana / 3 días y aviso en el panel del día.
   Usa funciones globales de index.html (ic, $, ROOT, TS, openSheet, closeSheet, toast, esc, P, Y, dd, addD, TODAY, MES, MES3, DIAS, S, render)
   ========================================================= */
const CUM_COL = ROOT.collection('cumples');
let CUMS = [], CUM_READY = false;
const CUM_GRUPOS = ['Familia', 'ULSA', 'Prepa', 'Trabajo', 'Otros'];
const CUM_COLOR = '#ec4899';

Object.assign(ICONS, {
  cake: '<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 16c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0"/><path d="M12 12V8M12 5.5c-.8-.7-.8-1.7 0-2.5.8.8.8 1.8 0 2.5z"/>'
});
{ const g = ICON_GROUPS.find(g => g[1].includes('gift')); if (g && !g[1].includes('cake')) g[1].push('cake') }

/* ---------- Fechas ---------- */
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/* Fecha (AAAA-MM-DD) en que cae el cumple en el año y; el 29 de feb cae el 28 en años no bisiestos */
function cumEnAnio(c, y) {
  const [m, d] = String(c.fecha || '').split('-').map(Number);
  if (!m || !d) return '';
  const dia = m === 2 && d === 29 && !leap(y) ? 28 : d;
  return `${y}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
/* Próxima vez que cumple, contando desde 'desde' (hoy incluido) */
function cumProx(c, desde = TODAY) {
  const y = P(desde).getFullYear(); const a = cumEnAnio(c, y);
  return a && a >= desde ? a : cumEnAnio(c, y + 1);
}
const cumEdad = (c, fecha) => c.anio ? P(fecha).getFullYear() - Number(c.anio) : null;
const cumsDelDia = ds => CUMS.filter(c => cumEnAnio(c, P(ds).getFullYear()) === ds).sort((a, b) => a.nombre.localeCompare(b.nombre));
function faltaTxt(k) { return k === 0 ? 'Hoy' : k === 1 ? 'Mañana' : k < 7 ? `En ${k} días` : k < 31 ? `En ${Math.round(k / 7) === 1 ? '1 semana' : Math.round(k / 7) + ' semanas'}` : '' }

/* ---------- Piezas para el calendario (las llama index.html) ---------- */
function cumpleMark(ds) {
  const L = cumsDelDia(ds); if (!L.length) return '';
  return `<span class="cmk" title="${esc('Cumpleaños: ' + L.map(c => c.nombre).join(', '))}">${ic('cake')}</span>`;
}
/* Renglones para Semana y 3 días */
function cumpleItems(ds) {
  return cumsDelDia(ds).map(c => { const e = cumEdad(c, ds);
    return `<div class="wki cumi" style="--c:${CUM_COLOR}" data-cumopen="${esc(c.id)}">${ic('cake')}<span class="tx">${esc(c.nombre)}</span>${e ? `<small>${e}</small>` : ''}</div>` }).join('');
}
/* Aviso arriba de la lista del panel del día */
function cumpleDayLine(ds) {
  const L = cumsDelDia(ds); if (!L.length) return '';
  return `<div class="cumday">${ic('cake')}<div>${L.map(c => { const e = cumEdad(c, ds);
    return `<button data-cumopen="${esc(c.id)}"><b>Cumpleaños de ${esc(c.nombre)}</b>${e ? ` <small>· cumple ${e}</small>` : ''}</button>` }).join('')}</div></div>`;
}

/* ---------- Pestaña "Cumples" del panel ---------- */
function cumplesCard() {
  const add = `<button class="nadd" id="cumAdd">${ic('plus')} Cumpleaños</button>`;
  if (!CUM_READY) return `<div class="card notes"><h2>${ic('cake')} Cumpleaños</h2><div class="empty">Cargando…</div></div>`;
  if (!CUMS.length) return `<div class="card notes"><h2>${ic('cake')} Cumpleaños</h2>
    <p class="sub">Agrega a tus amigos y familia. Salen con un pastel en el calendario y aquí ves quién sigue.</p>
    <div class="empty">Aún no hay cumpleaños</div><div class="nfoot"><span></span>${add}</div></div>`;
  const L = CUMS.map(c => { const f = cumProx(c); return { c, f, k: dd(TODAY, f) } }).sort((a, b) => a.k - b.k || a.c.nombre.localeCompare(b.c.nombre));
  const pronto = L.filter(x => x.k <= 30), resto = L.filter(x => x.k > 30);
  const row = ({ c, f, k }) => { const e = cumEdad(c, f), d = P(f), t = faltaTxt(k);
    return `<button class="cumrow ${k <= 7 ? 'soon' : ''}" data-cumopen="${esc(c.id)}">
      <div class="cumd"><b>${d.getDate()}</b><small>${MES3[d.getMonth()]}</small></div>
      <div class="t"><b>${esc(c.nombre)}</b><small>${[t, e ? `cumple ${e}` : '', c.grupo].filter(Boolean).map(esc).join(' · ')}</small></div></button>` };
  /* Barra de los próximos 12 meses: cuántos cumpleaños hay en cada mes */
  const m0 = P(TODAY).getMonth();
  const meses = Array.from({ length: 12 }, (_, i) => { const m = (m0 + i) % 12;
    return { m, n: CUMS.filter(c => Number(String(c.fecha).split('-')[0]) === m + 1).length } });
  const max = Math.max(1, ...meses.map(x => x.n));
  return `<div class="card notes" id="cumCard"><h2>${ic('cake')} Cumpleaños <small class="cumn">${CUMS.length}</small></h2>
    <div class="cumbars">${meses.map(x => `<div title="${MES[x.m]}: ${x.n}"><i style="height:${Math.round(x.n / max * 100)}%"></i><small>${MES3[x.m][0].toUpperCase()}</small></div>`).join('')}</div>
    ${pronto.length ? `<div class="cumsec">Próximos 30 días</div>${pronto.map(row).join('')}` : `<div class="empty">Nadie cumple en los próximos 30 días</div>`}
    ${resto.length ? `<div class="cumsec">Después</div>${resto.map(row).join('')}` : ''}
    <div class="nfoot"><span></span>${add}</div></div>`;
}
function bindCumples() {
  document.querySelectorAll('[data-cumopen]').forEach(b => b.onclick = e => { e.stopPropagation(); openCumForm(b.dataset.cumopen) });
  const a = $('cumAdd'); if (a) a.onclick = () => openCumForm(null);
}

/* ---------- Formulario ---------- */
function openCumForm(id) {
  const src = CUMS.find(c => c.id === id);
  const c = src ? { ...src } : { id: '', nombre: '', fecha: '', anio: '', grupo: 'Otros', nota: '' };
  const [m, d] = String(c.fecha || '').split('-').map(Number);
  const inp = 'width:100%;padding:10px;border-radius:12px;border:1px solid var(--soft2);background:var(--card);color:var(--ink);font:inherit';
  openSheet(`<div style="--c:${CUM_COLOR}">
    <div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>${src ? 'Editar cumpleaños' : 'Nuevo cumpleaños'}</h3><span style="width:40px"></span></div>
    <label class="f"><input id="cN" class="ttl-in" value="${esc(c.nombre)}" placeholder="Nombre"></label>
    <span class="flbl">Fecha</span>
    <div style="display:flex;gap:8px;margin-bottom:12px">
      <select id="cD" style="${inp};flex:1">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${d === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
      <select id="cM" style="${inp};flex:2">${MES.map((n, i) => `<option value="${i + 1}" ${m === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <input id="cA" inputmode="numeric" maxlength="4" placeholder="Año (opc.)" value="${esc(c.anio || '')}" style="${inp};flex:1.4">
    </div>
    <span class="flbl">Grupo</span>
    <div class="seg" style="margin-bottom:12px">${CUM_GRUPOS.map(g => `<button data-cg="${g}" class="${c.grupo === g ? 'on' : ''}">${g}</button>`).join('')}</div>
    <label class="f"><span>Nota (regalo, qué le gusta, etc.)</span><textarea id="cNo" rows="2">${esc(c.nota || '')}</textarea></label>
    <button class="big" data-save>${ic('check')} Guardar</button>
    ${src ? `<div class="acts"><button class="del" data-del>${ic('trash')} Eliminar</button></div>` : ''}</div>`);
  const s = $('sheet');
  s.querySelector('[data-close]').onclick = closeSheet;
  s.querySelectorAll('[data-cg]').forEach(b => b.onclick = () => { c.grupo = b.dataset.cg; s.querySelectorAll('[data-cg]').forEach(x => x.classList.toggle('on', x === b)) });
  const del = s.querySelector('[data-del]');
  if (del) del.onclick = () => {
    if (!del.classList.contains('arm')) { del.classList.add('arm'); del.innerHTML = ic('trash') + ' ¿Seguro? Toca otra vez'; return }
    closeSheet(); CUM_COL.doc(id).delete().then(() => toast('Cumpleaños eliminado'));
  };
  s.querySelector('[data-save]').onclick = () => {
    const nombre = $('cN').value.trim(); if (!nombre) { toast('Escribe el nombre'); return }
    const mm = +$('cM').value, dia = +$('cD').value;
    const maxD = new Date(2024, mm, 0).getDate(); if (dia > maxD) { toast(`${MES[mm - 1]} tiene ${maxD} días`); return }
    const anio = $('cA').value.trim(); if (anio && !/^(19|20)\d\d$/.test(anio)) { toast('Año no válido'); return }
    const out = { ...c, id: c.id || 'C' + Date.now().toString(36), nombre, fecha: `${String(mm).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
      anio, nota: $('cNo').value.trim(), actualizado: TS() };
    if (!src) out.creado = TS();
    closeSheet();
    CUM_COL.doc(out.id).set(out).then(() => toast('Cumpleaños guardado')).catch(e => toast('Error: ' + e.message));
  };
}

/* ---------- Datos en vivo ---------- */
CUM_COL.onSnapshot(q => {
  CUMS = q.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.nombre && c.fecha);
  CUM_READY = true; if (S.view === 'cal' && !(typeof LP !== 'undefined' && LP && LP.active)) render();
}, e => toast('Cumpleaños: ' + e.message));
