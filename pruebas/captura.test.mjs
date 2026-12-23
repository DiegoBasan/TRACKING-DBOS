// node pruebas/captura.test.mjs
import '../captura.js';
const HOY = '2026-12-23'; // miércoles
const casos = [
  ['Dentista mañana 5pm', 'Dentista', '2026-12-24', '2026-12-24', '17:00', ''],
  ['Empezar RFQ el miércoles', 'Empezar RFQ', '2026-12-23', '2026-12-23', '', ''],
  ['Junta con Javi el lunes a las 9', 'Junta con Javi', '2026-12-28', '2026-12-28', '09:00', ''],
  ['Cena con mis papás 28 de dic 8:30 pm', 'Cena con mis papás', '2026-12-28', '2026-12-28', '20:30', ''],
  ['Viaje a Creel del 5 al 8 de enero', 'Viaje a Creel', '2027-01-05', '2027-01-08', '', ''],
  ['Auditoría de lunes a miércoles', 'Auditoría', '2026-12-28', '2026-12-30', '', ''],
  ['Cine viernes de 7 a 9pm @elia', 'Cine', '2026-12-25', '2026-12-25', '19:00', '21:00', 'elia'],
  ['Curso de 10 a 2pm mañana', 'Curso', '2026-12-24', '2026-12-24', '10:00', '14:00'],
  ['Pagar tarjeta en 3 días', 'Pagar tarjeta', '2026-12-26', '2026-12-26', '', ''],
  ['Lavar el carro fin de semana', 'Lavar el carro', '2026-12-26', '2026-12-27', '', ''],
  ['Mandar SOW pasado mañana @trabajo !!', 'Mandar SOW', '2026-12-25', '2026-12-25', '', '', 'notion'],
  ['Comprar 5 tornillos M3', 'Comprar 5 tornillos M3', HOY, HOY, '', ''],
  ['Revisar ST4 y ST6', 'Revisar ST4 y ST6', HOY, HOY, '', ''],
  ['Comprar martillo', 'Comprar martillo', HOY, HOY, '', ''],
  ['Llamar al banco 12/01 10:30', 'Llamar al banco', '2027-01-12', '2027-01-12', '10:30', ''],
  ['Comida a la 1 hoy', 'Comida', HOY, HOY, '13:00', ''],
  ['Reporte próximo miércoles', 'Reporte', '2026-12-30', '2026-12-30', '', ''],
  ['Marcar a proveedor al mediodía', 'Marcar a proveedor', HOY, HOY, '12:00', ''],
  ['Cumple de Ana el 31 de febrero', 'Cumple de Ana el 31 de febrero', HOY, HOY, '', ''],
  ['Turno 6am a 6pm lunes', 'Turno', '2026-12-28', '2026-12-28', '06:00', '18:00'],
  ['Medir de 5 a 8 mm', 'Medir de 5 a 8 mm', HOY, HOY, '', ''],
  ['Poner 2 a 4 tornillos', 'Poner 2 a 4 tornillos', HOY, HOY, '', ''],
];
let mal = 0;
for (const [t, ti, i, f, h, hf, d = ''] of casos) {
  const r = parseRapido(t, HOY), a = [r.titulo, r.inicio, r.fin, r.hora, r.horaFin, r.dest], b = [ti, i, f, h, hf || '', d];
  if (a.join('|') !== b.join('|')) { mal++; console.log('✗', t, '\n   sale  ', a.join(' | '), '\n   espera', b.join(' | ')) }
}
console.log(`${casos.length - mal}/${casos.length} bien`); process.exit(mal ? 1 : 0);
