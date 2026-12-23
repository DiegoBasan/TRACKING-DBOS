/* =========================================================
   CAPTURA RÁPIDA — entiende lo que escribes, sin internet ni IA
   parseRapido("Dentista mañana 5pm @elia", "2026-12-23")
     → { titulo, inicio, fin, hora, horaFin, dest, alarma, marcas:[{tipo,txt}] }
   Función pura: se puede probar con node (pruebas/captura.test.mjs)
   ========================================================= */
(function (g) {
  const MESN = { ene: 1, enero: 1, feb: 2, febrero: 2, mar: 3, marzo: 3, abr: 4, abril: 4, may: 5, mayo: 5, jun: 6, junio: 6, jul: 7, julio: 7, ago: 8, agosto: 8, sep: 9, sept: 9, septiembre: 9, oct: 10, octubre: 10, nov: 11, noviembre: 11, dic: 12, diciembre: 12 };
  const DIAN = { domingo: 0, dom: 0, lunes: 1, lun: 1, martes: 2, miercoles: 3, mie: 3, jueves: 4, jue: 4, viernes: 5, vie: 5, sabado: 6, sab: 6 };
  const NUM = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
  const M = '(' + Object.keys(MESN).sort((a, b) => b.length - a.length).join('|') + ')\\.?';
  const D = '(domingo|lunes|martes|miercoles|jueves|viernes|sabado)';
  const N = '(\\d{1,2}|' + Object.keys(NUM).join('|') + ')';
  const p2 = n => String(n).padStart(2, '0');
  const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) };
  const toS = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const mas = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return toS(d) };
  /* Quita acentos sin cambiar el largo, para que las posiciones coincidan con el texto original */
  const plano = s => [...s].map(c => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return x.length === c.length ? x.toLowerCase() : c }).join('');
  const val = x => /^\d+$/.test(x) ? +x : NUM[x];

  function parseRapido(texto, hoy) {
    let orig = String(texto || ''), t = plano(orig);
    const r = { titulo: '', inicio: '', fin: '', hora: '', horaFin: '', dest: '', alarma: '', marcas: [] };
    /* Busca, anota y borra del texto lo que ya se entendió */
    const come = (re, fn, tipo) => {
      const m = new RegExp('(^|[\\s,;(])(?:' + re + ')(?=$|[\\s,;.)!?])', 'i').exec(t); if (!m) return false;
      const ok = fn(m.slice(2)); if (ok === false) return false;
      const i = m.index + m[1].length, f = m.index + m[0].length;
      r.marcas.push({ tipo, txt: orig.slice(i, f).trim() });
      orig = orig.slice(0, i) + ' ' + orig.slice(f); t = t.slice(0, i) + ' ' + t.slice(f); return true;
    };
    const setF = (a, b) => { r.inicio = a; r.fin = b && b >= a ? b : a };
    const prox = (dia, min = 0) => { const h = toD(hoy).getDay(); let k = (dia - h + 7) % 7; if (k < min) k += 7; return mas(hoy, k) };
    const fecha = (d, m, y) => {
      if (m < 1 || m > 12 || d < 1 || d > 31) return '';
      const y0 = toD(hoy).getFullYear(); let Y = y ? (y < 100 ? 2000 + y : y) : y0;
      if (d > new Date(Y, m, 0).getDate()) return '';
      let s = `${Y}-${p2(m)}-${p2(d)}`; if (!y && s < mas(hoy, -60)) s = `${Y + 1}-${p2(m)}-${p2(d)}`; return s;
    };

    /* Destino y alarma */
    come('[@#](elia)', () => { r.dest = 'elia' }, 'dest') || come('[@#](notion|trabajo|jabil)', () => { r.dest = 'notion' }, 'dest') || come('[@#](mia|mias|personal|yo)', () => { r.dest = 'mine' }, 'dest');
    if (/!!/.test(t)) { const i = t.indexOf('!!'); r.alarma = '1'; r.marcas.push({ tipo: 'alarma', txt: '!!' }); orig = orig.slice(0, i) + ' ' + orig.slice(i + 2); t = t.slice(0, i) + ' ' + t.slice(i + 2) }

    /* Fechas: de lo más específico a lo más general */
    const EL = '(?:el |este |para el |la |esta )?';
    const f =
      come(`(?:del |de )?(\\d{1,2}) (?:de )?${M} (?:al|a|-) (\\d{1,2}) (?:de )?${M}`, ([a, m1, b, m2]) => { const x = fecha(+a, MESN[m1]), y = fecha(+b, MESN[m2]); if (!x || !y) return false; setF(x, y) }, 'fecha') ||
      come(`(?:del |de )?(\\d{1,2}) ?(?:al|a|-) ?(\\d{1,2}) (?:de )?${M}`, ([a, b, m]) => { const x = fecha(+a, MESN[m]), y = fecha(+b, MESN[m]); if (!x || !y) return false; setF(x, y) }, 'fecha') ||
      come(`${EL}(\\d{1,2}) (?:de )?${M}(?: (?:de |del )?(\\d{4}))?`, ([d, m, y]) => { const x = fecha(+d, MESN[m], y ? +y : 0); if (!x) return false; setF(x) }, 'fecha') ||
      come(`${EL}(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?`, ([d, m, y]) => { const x = fecha(+d, +m, y ? +y : 0); if (!x) return false; setF(x) }, 'fecha') ||
      come(`(?:de |del )?${D} a ${D}`, ([a, b]) => { const x = prox(DIAN[a]); let k = (DIAN[b] - DIAN[a] + 7) % 7; setF(x, mas(x, k)) }, 'fecha') ||
      come('(?:para )?pasado manana', () => setF(mas(hoy, 2)), 'fecha') ||
      come('(?:para |el |este )?(?:fin de semana|finde)', () => { const s = prox(6); setF(s, mas(s, 1)) }, 'fecha') ||
      come('toda (?:la|esta) semana', () => { const h = toD(hoy).getDay(); setF(hoy, mas(hoy, h === 0 ? 6 : 6 - h)) }, 'fecha') ||
      come('(?:la |para la )?(?:proxima semana|semana que viene|semana que entra)', () => setF(prox(1, 1)), 'fecha') ||
      come(`(?:el |para el )?(?:proximo ${D}|${D} (?:que viene|que entra|proximo))`, ([a, b]) => setF(prox(DIAN[a || b], 1)), 'fecha') ||
      come(`(?:el |este |para el )?${D}`, ([d]) => setF(prox(DIAN[d])), 'fecha') ||
      come(`(?:en|dentro de) ${N} (dias?|semanas?|meses|mes)`, ([n, u]) => { n = val(n); if (u[0] === 'm') { const d = toD(hoy); d.setMonth(d.getMonth() + n); setF(toS(d)) } else setF(mas(hoy, n * (u[0] === 's' ? 7 : 1))) }, 'fecha') ||
      come('(?:para )?(?:hoy(?: en la noche| en la tarde)?|esta noche|esta tarde)', () => setF(hoy), 'fecha') ||
      come('(?:para )?manana(?: en la (?:manana|tarde|noche))?', () => setF(mas(hoy, 1)), 'fecha') ||
      come('(?:el |para el )?dia (\\d{1,2})', ([d]) => { const h = toD(hoy); let m = h.getMonth() + 1, y = h.getFullYear(); if (+d < h.getDate()) { m++; if (m > 12) { m = 1; y++ } } const x = fecha(+d, m, y); if (!x) return false; setF(x) }, 'fecha');

    /* Horas. Sin am/pm: de 1 a 6 se toma como tarde (nadie agenda el dentista a las 5 de la mañana) */
    const AP = '(?: ?(am|pm|a\\.m\\.?|p\\.m\\.?|de la manana|de la tarde|de la noche|hrs?|h))';
    const H24 = (h, mi, ap) => {
      h = +h; mi = +(mi || 0); if (h > 23 || mi > 59) return '';
      ap = ap || ''; const pm = /^p|tarde|noche/.test(ap), am = /^a|manana/.test(ap), mil = /^h/.test(ap);
      if (pm && h < 12) h += 12; else if (am && h === 12) h = 0; else if (!pm && !am && !mil && h >= 1 && h <= 6) h += 12;
      return p2(h) + ':' + p2(mi);
    };
    const rango = ([h1, m1, a1, h2, m2, a2]) => {
      if (!a1 && !a2 && !m1 && !m2 && +h1 > 23) return false;
      const b = H24(h2, m2, a2); let a = H24(h1, m1, a1 || (a2 && +h1 <= +h2 && +h1 !== 12 ? a2 : a2 && +h1 > +h2 ? 'am' : '')); if (!a || !b) return false;
      if (a > b && !a1) a = H24(h1, m1, 'am'); r.hora = a; r.horaFin = b > a ? b : '';
    };
    const HM = '(\\d{1,2})(?::(\\d{2}))?';
    come(`(?:de |desde las |de las )?${HM}${AP}? ?(?:a|-|hasta) ?(?:las )?${HM}${AP}`, rango, 'hora') ||
      come(`(?:de las|desde las|a las) ${HM}${AP}? (?:a|hasta) (?:las )?${HM}${AP}?`, rango, 'hora') ||
      come(`(\\d{1,2}):(\\d{2})()() ?(?:a|-) ?(\\d{1,2}):(\\d{2})`, ([h1, m1, , , h2, m2]) => rango([h1, m1, '', h2, m2, '']), 'hora') ||
      come(`(?:a las? )?${HM}${AP}`, ([h, m, ap]) => { const x = H24(h, m, ap); if (!x) return false; r.hora = x }, 'hora') ||
      come(`a las? ${HM}`, ([h, m]) => { const x = H24(h, m); if (!x) return false; r.hora = x }, 'hora') ||
      come('(\\d{1,2}):(\\d{2})', ([h, m]) => { const x = +h >= 7 ? H24(h, m, 'h') : H24(h, m); if (!x) return false; r.hora = x }, 'hora') ||
      come('(?:al? )?medio ?dia', () => { r.hora = '12:00' }, 'hora');

    r.titulo = orig.replace(/\s+/g, ' ').replace(/\s+([,;.])/g, '$1').replace(/^[\s,;.\-]+|[\s,;\-]+$/g, '').replace(/ (?:el|la|a|de|del|para|en)$/i, '').trim();
    if (r.titulo) r.titulo = r.titulo[0].toUpperCase() + r.titulo.slice(1);
    if (!r.inicio) { r.inicio = r.fin = hoy; r.sinFecha = true }
    return r;
  }
  g.parseRapido = parseRapido;
})(typeof window !== 'undefined' ? window : globalThis);
