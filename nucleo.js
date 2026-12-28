/* Órbita v4 · NÚCLEO: íconos, categorías, fechas, Firebase, estado, guardado, notas y post-its */
/* =========================================================
   ICONOS (trazo 24x24)
   ========================================================= */
const ICONS={
  habit:'<path d="M12 3a9 9 0 1 0 9 9"/><path d="M21 4 12 13l-3-3"/>',
  sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  note:'<path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8 12h8M8 16h5"/>',
  send:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  grip:'<circle cx="9" cy="6" r="1.3" fill="currentColor"/><circle cx="15" cy="6" r="1.3" fill="currentColor"/><circle cx="9" cy="12" r="1.3" fill="currentColor"/><circle cx="15" cy="12" r="1.3" fill="currentColor"/><circle cx="9" cy="18" r="1.3" fill="currentColor"/><circle cx="15" cy="18" r="1.3" fill="currentColor"/>',
  ext:'<path d="M14 4h6v6M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  wrap:'<path d="M3 6h18M3 12h14a3 3 0 0 1 0 6h-4"/><path d="m15 16-2 2 2 2M3 18h6"/>',
  /* UI */
  cal:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  route:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  task:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  left:'<path d="m15 18-6-6 6-6"/>', right:'<path d="m9 18 6-6-6-6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  back:'<path d="M19 12H5M12 19l-7-7 7-7"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  /* Elia / eventos */
  heart:'<path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3.2 5 6.5 5c2 0 3.5 1.2 4.5 2.6l1 1.4 1-1.4C14 6.2 15.5 5 17.5 5c3.3 0 5.2 3.4 3.7 6.4C19 15.6 12 20 12 20z"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8S10.5 3.5 8 4.2C6 4.8 6.6 8 12 8zM12 8s1.5-4.5 4-3.8C18 4.8 17.4 8 12 8z"/>',
  flower:'<path d="M12 21v-9"/><path d="M7 3.5l2.5 2.2L12 3l2.5 2.7L17 3.5V8a5 5 0 0 1-10 0z"/><path d="M12 17.5c-1.8-2.3-4.5-2.6-6-2 .2 2.4 3 4 6 4M12 17.5c1.8-2.3 4.5-2.6 6-2-.2 2.4-3 4-6 4"/>',
  party:'<path d="M4 20 8.5 7.5l8 8z"/><path d="M14 3.5v2M19.5 9h2M17 6.5l1.5-1.5M19.5 13.5l1.5.5M10.5 3l.6 1.4M7 12.5l4.5 4.5"/>',
  event:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="m12 11.5 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>',
  film:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 5v14M17 5v14M2 9.5h5M2 14.5h5M17 9.5h5M17 14.5h5"/>',
  ring:'<circle cx="12" cy="15" r="6"/><path d="m9 5 3 4 3-4-1.5-2h-3z"/>',
  /* Compras */
  cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.2a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6"/>',
  bag:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  bill:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
  tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  /* Emprendimiento */
  store:'<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 11.5V20h14v-8.5M10 20v-5h4v5"/>',
  coffee:'<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 2.5c-.6.8.6 1.7 0 2.5M12 2.5c-.6.8.6 1.7 0 2.5M3 22h15"/>',
  cup:'<path d="M6 8h12l-1.5 13h-9z"/><path d="M5 8h14M13 8l2-5.5h2.5M7 13h10"/>',
  nachos:'<path d="M3 12h18c0 5-4 9-9 9s-9-4-9-9z"/><path d="m5.5 12 2.5-6.5L11 12M10 12l3-7.5 3 7.5M15 12l2.2-5L19.5 12"/>',
  claw:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 15.5h14M12 2v4.5M9.5 10l2.5-3.5 2.5 3.5M9.5 10l.8 1.4M14.5 10l-.8 1.4M9.5 18.5h5"/><circle cx="12" cy="13" r="1.3"/>',
  rocket:'<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15 9 12a22 22 0 0 1 2-4A13 13 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.5-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.5 4-2c1.1-1.6 0-5 0-5"/>',
  chart:'<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
  /* Casa */
  home:'<path d="M3 11 12 3l9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  hammer:'<path d="m14 12-8.5 8.5a2.1 2.1 0 0 1-3-3L11 9"/><path d="M15 13 9 7l4-4 6 6h3a8 8 0 0 1-7 7z"/>',
  saw:'<path d="M3 15 15 3l3 3L6 18"/><path d="M5 13l1 1M7 11l1 1M9 9l1 1M11 7l1 1M13 5l1 1"/><path d="M15 3l6 6-3 3-3-3"/><path d="M6 18 3 21"/>',
  ruler:'<path d="M4 3h4v13h13v4H4z"/><path d="M8 7h2M8 11h2M12 16v2M16 16v2"/>',
  broom:'<path d="m19.5 3-7.2 7.2"/><path d="M12.3 10.2 9 8.8l-5.5 9 3.3 3.3 9-5.5-1.4-3.3z"/><path d="M6 15.5l2.5 2.5M8.3 12.7l3 3"/>',
  leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.2-6"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  bin:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  /* Carro */
  car:'<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><path d="M3 12h18"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M9.5 17h5"/>',
  wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  fuel:'<rect x="3" y="3" width="11" height="18" rx="2"/><path d="M3 10h11M14 8h3l2 2v8a1.5 1.5 0 0 1-3 0v-4h-2"/>',
  tire:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21"/>',
  /* Salud */
  health:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  cross:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  pill:'<path d="M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z"/><path d="m7 7 7 7"/>',
  tooth:'<path d="M12 5.5C10.5 4 9 3.5 7.5 3.5 5 3.5 3.5 5.5 3.5 8c0 2.5 1.2 4 1.8 6 .6 2 1 6.5 3 6.5 1.6 0 1.7-4.5 3.7-4.5s2.1 4.5 3.7 4.5c2 0 2.4-4.5 3-6.5.6-2 1.8-3.5 1.8-6 0-2.5-1.5-4.5-4-4.5-1.5 0-3 .5-4.5 2z"/>',
  beard:'<path d="M5 10V8a7 7 0 0 1 14 0v2"/><path d="M5 10c0 6.5 3 11 7 11s7-4.5 7-11c-1.5 1.5-3 2-4 2l-1-1h-4l-1 1c-1 0-2.5-.5-4-2z"/><path d="M9 8.5h.01M15 8.5h.01"/>',
  scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  dumbbell:'<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
  drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  food:'<path d="M4 3v7a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3M6 3v18"/><path d="M18 21V3c-2 0-3.5 2-3.5 6s1.5 5 3.5 5"/>',
  /* Trabajo */
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  doc:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  robot:'<path d="M3 21h9M7.5 21v-3"/><circle cx="7.5" cy="16" r="2"/><path d="m8.7 14.4 4.6-6.3"/><circle cx="14.3" cy="6.6" r="1.8"/><path d="m16 7.3 3 2.4M19 9.7l2-.7M19 9.7l.6 2"/>',
  cube:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  printer:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  laptop:'<rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  /* Urgente */
  alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  fire:'<path d="M12 22c4 0 7-2.8 7-7 0-4-3-6-4-9-1 2-2 3-3.5 3.5C11 7 11.5 4.5 10 2 7 5 5 9 5 15c0 4.2 3 7 7 7z"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  flag:'<path d="M5 22V4h12l-2 4 2 4H5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  dots:'<circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/>',
  pin:'<g transform="rotate(45 12 12)"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></g>',
  sidebar:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  excl:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
  /* General */
  checklist:'<path d="M10 6h11M10 12h11M10 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  phone:'<path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  plane:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  shirt:'<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c0 1.7-1.8 3-4 3S8 4.7 8 3z"/>',
  pin:'<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  camera:'<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
  game:'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M15.5 11h.01M18 13.5h.01"/>',
  paw:'<circle cx="6" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="10" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-1.5 3-4 3s-4-1-4-3z"/>',
  /* Formas */
  circle:'<circle cx="12" cy="12" r="8"/>',
  square:'<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/>',
  triangle:'<path d="M12 4 21 19.5H3z"/>',
  diamond:'<path d="m12 3 9 9-9 9-9-9z"/>',
  hexagon:'<path d="M12 2.5 20.5 7.3v9.4L12 21.5l-8.5-4.8V7.3z"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  xshape:'<path d="M6 6l12 12M18 6 6 18"/>',
  plusshape:'<path d="M12 4v16M4 12h16"/>',
  dot:'<circle cx="12" cy="12" r="3.5" fill="currentColor"/>'
};
const ic=(n,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24">${ICONS[n]||ICONS.circle}</svg>`;

/* Grupos para el selector de íconos */
const ICON_GROUPS=[
  ['Elia y eventos',['heart','gift','flower','ring','party','event','film']],
  ['Compras y dinero',['cart','bag','bill','card','tag']],
  ['Emprendimiento',['store','coffee','cup','nachos','claw','rocket','chart']],
  ['Casa y carpintería',['home','hammer','saw','ruler','broom','leaf','bulb','bin']],
  ['Carro',['car','wrench','fuel','tire']],
  ['Salud e higiene',['health','cross','pill','tooth','beard','scissors','dumbbell','drop','food']],
  ['Trabajo',['briefcase','doc','users','robot','cube','printer','code','laptop','chip']],
  ['Urgente',['alert','fire','bolt','flag','clock','excl']],
  ['General',['checklist','phone','plane','book','music','shirt','pin','user','mail','camera','game','paw','bell','sparkle']],
  ['Formas',['circle','square','triangle','diamond','hexagon','star','xshape','plusshape','dot']]
];

/* =========================================================
   CATEGORÍAS + DETECCIÓN AUTOMÁTICA
   ========================================================= */
const {CATS,CAT_ORDER,CAT_KW,ICON_KW}=window.CATDATA; // ver categorias.js
const norm=s=>' '+String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9!]+/g,' ')+' ';
const mk=kw=>kw[0]==='='?new RegExp(' '+kw.slice(1).replace(/ /g,' ')+' '):new RegExp(' '+kw);
const CAT_RX=Object.fromEntries(Object.entries(CAT_KW).map(([k,v])=>[k,v.map(mk)]));
const ICON_RX=ICON_KW.map(([i,v])=>[i,v.map(mk)]);
function detectCat(text){const t=norm(text);if(/!!/.test(text))return'urgente';for(const k of CAT_ORDER)if(CAT_RX[k].some(r=>r.test(t)))return k;return'general'}
function detectIcon(text){const t=norm(text);for(const[i,rs]of ICON_RX)if(rs.some(r=>r.test(t)))return i;return''}
const autoText=a=>(a.titulo||'')+' '+(a.notas||'');
/* Detectar categoría e ícono pasa cientos de expresiones por tarea: se calcula una vez por texto y se guarda */
const MEMC=new Map(),MEMI=new Map(),memo=(m,f)=>t=>{let v=m.get(t);if(v===undefined){v=f(t);if(m.size>4000)m.clear();m.set(t,v)}return v};
const catDe=memo(MEMC,detectCat),icoDe=memo(MEMI,detectIcon);
const catOf=a=>CATS[a.categoria]?a.categoria:catDe(autoText(a));
const iconOf=a=>(a.icono&&ICONS[a.icono])?a.icono:(icoDe(autoText(a))||CATS[catOf(a)].i);
/* En modo Todo: azul = Notion, naranja = tuyas, morado = Elia */
const ORIGIN={notion:'#3b82f6',elia:'#8b5cf6',mine:'#f97316'};
/* Rojo: tareas de Notion con status HOY / TF HOY (modo activable) y tareas personales con alarma */
const HOT='#ef4444',PRIO='#eab308';
const GREEN='#22c55e';
/* Pin: tareas propias guardan el campo; Notion y Elia usan este navegador (no tocan sus datos) */
let PINSET=new Set();try{PINSET=new Set(JSON.parse(localStorage.getItem('tracker-pins')||'[]'))}catch(e){}
const isPin=a=>a.pin==='1'||(srcOf(a)!=='mine'&&PINSET.has(a.id));
function setPinLocal(id,on){on?PINSET.add(id):PINSET.delete(id);try{localStorage.setItem('tracker-pins',JSON.stringify([...PINSET]))}catch(e){}}
/* Pausas de Notion y Elia: solo en este navegador (no tocan sus bases) */
let PAUSAS_LOCAL={};try{PAUSAS_LOCAL=JSON.parse(localStorage.getItem('tracker-pausas')||'{}')}catch(e){}
function setPausaLocal(id,v){if(v)PAUSAS_LOCAL[id]=v;else delete PAUSAS_LOCAL[id];try{localStorage.setItem('tracker-pausas',JSON.stringify(PAUSAS_LOCAL))}catch(e){}}
let COLMODE='rojo';try{const v=localStorage.getItem('tracker-colm');if(['rojo','normal','activas','verde'].includes(v))COLMODE=v}catch(e){}
/* Color por status de Notion: TF NOW / HOY en rojo, Priority en amarillo (solo si el modo está activo) */
const statusHue=(name,def)=>{const n=String(name||'').replace(/\s+/g,' ').trim();return/^(TF )?(NOW|HOY)$/i.test(n)?HOT:/^Priority$/i.test(n)?PRIO:def};
const notionHue=a=>{if(a.fuente!=='notion'||(COLMODE!=='rojo'&&COLMODE!=='verde'))return null;const n=String(a.notionStatus||'').replace(/\s+/g,' ').trim();return/^(TF )?(NOW|HOY)$/i.test(n)?HOT:/^Priority$/i.test(n)?PRIO:null};
const colorOf=a=>{
  if(COLMODE==='verde'&&status(a)==='Completada')return GREEN;
  if(COLMODE==='rojo'||COLMODE==='verde'){if(srcOf(a)!=='notion'&&a.alarma==='1')return HOT;const h=notionHue(a);if(h)return h}
  return S.nmode==='all'?(ORIGIN[a.fuente]||ORIGIN.mine):CATS[catOf(a)].c;
};
/* Clase de la barra según el modo: verde = completadas verdes sin tachar · activas = resaltadas, terminadas normales */
const barCls=a=>{const s=status(a);if(COLMODE==='verde'&&s==='Completada')return'cv';if(COLMODE==='activas')return s==='Completada'?'cn':'cp';return stCls(s)};

/* =========================================================
   FECHAS
   ========================================================= */
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const P=s=>{s=String(s);return new Date(+s.slice(0,4),(+s.slice(5,7)||1)-1,+s.slice(8,10)||1)};
const Y=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const DN=new Map(),diaN=s=>{let v=DN.get(s);if(v===undefined){v=Math.round(Date.UTC(+s.slice(0,4),(+s.slice(5,7)||1)-1,+s.slice(8,10)||1)/864e5);DN.set(s,v)}return v};
const dd=(a,b)=>diaN(String(b))-diaN(String(a));
const sh=s=>{if(!s)return '—';const d=P(s);return d.getDate()+' '+MES3[d.getMonth()]};
const shY=s=>{if(!s)return '';const d=P(s);return d.getDate()+' '+MES3[d.getMonth()]+' '+d.getFullYear()};
const TODAY=Y(new Date());
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rangeTxt=a=>sh(a.inicio)+(a.fin!==a.inicio?' – '+sh(a.fin):'');
/* Hora opcional por tarea ("HH:MM"): se muestra como 9:30–11:00 */
const hhmm=h=>h?String(+h.slice(0,2))+':'+h.slice(3,5):'';
const horaTxt=a=>a.hora?hhmm(a.hora)+(a.horaFin?'–'+hhmm(a.horaFin):''):'';

/* =========================================================
   FIREBASE (diagram-diapp · colección tracking-dbos)
   ========================================================= */
firebase.initializeApp({
  apiKey:"AIzaSyDfWuyJFV2vV8yQAdngrorTMZWn9p0DIqI",
  authDomain:"diagram-diapp.firebaseapp.com",
  projectId:"diagram-diapp",
  storageBucket:"diagram-diapp.firebasestorage.app",
  messagingSenderId:"917124489683",
  appId:"1:917124489683:web:503c4df1fcf0577fc68f26"
});
const db=firebase.firestore();
try{db.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}
const ROOT=db.collection('tracking-dbos').doc('app');
const COL=ROOT.collection('actividades');
const DEV=ROOT.collection('dispositivos');
const TS=()=>firebase.firestore.FieldValue.serverTimestamp();
const FIELDS=['id','titulo','inicio','fin','estado','tipo','notas','categoria','icono','orden','fuente','notionUrl','notionStatus','notionId','alarma','pin','pausas','hora','horaFin'];

/* =========================================================
   ESTADO
   ========================================================= */
let ACTS=[],STAGES=[];
const LS={get:(k,d='')=>{try{const v=localStorage.getItem('tracker-'+k);return v==null?d:v}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem('tracker-'+k,v)}catch(e){}}};
/* view: hoy · cal (Plan) · list (Plan en lista) · rut y prop (Ritmo) · caj (Cajón)
   cmode: foco (3 días) · sem · mes · full */
const S={view:'hoy',month:new Date(P(TODAY).getFullYear(),P(TODAY).getMonth(),1),sel:TODAY,filter:'all',q:'',sside:LS.get('sside','tar'),cmode:LS.get('cmode','sem'),nmode:LS.get('nmode','hoy'),caj:LS.get('caj','pos'),ritmo:LS.get('ritmo','rut'),plan:LS.get('plan','cal')};
if(!['foco','sem','mes','full'].includes(S.cmode))S.cmode='sem';
if(matchMedia('(min-width:900px)').matches){const v=LS.get('view','hoy');if(['hoy','cal','list','rut','prop','caj'].includes(v))S.view=v}
S.jump=S.cmode==='full';
S.hide=new Set();try{S.hide=new Set(JSON.parse(localStorage.getItem('tracker-hide')||'[]'))}catch(e){}
const srcOf=a=>a.fuente==='notion'||a.fuente==='elia'?a.fuente:'mine';
let RAW=[],ELIA=[];
/* Modo normal: de Notion solo las de STATUS "HOY" · Modo Todo: todas */
const visible=a=>S.nmode==='all'||!(a.fuente==='notion'&&a.notionStatus&&a.notionStatus!=='HOY');
function applyFilter(){ACTS=RAW.filter(visible).concat(ELIA).filter(a=>!S.hide.has(srcOf(a)))}

function ingest(docs){
  RAW=docs.filter(a=>a&&a.id&&a.inicio).map(a=>{const o={};FIELDS.forEach(k=>o[k]=a[k]??'');o.tipo=o.tipo||'simple';o.estado=o.estado||'Pendiente';o.fin=o.fin||o.inicio;return o});
  applyFilter();
  const st=[];docs.forEach(a=>(a.etapas||[]).forEach((e,i)=>st.push({...e,actividadId:a.id,orden:i+1,completada:!!e.completada})));STAGES=st;
}
/* Avances agrupados por tarea; se rehace solo cuando STAGES cambia */
let ST_REF=null,ST_MAP=new Map();const SIN=[];
const stOf=id=>{if(ST_REF!==STAGES){ST_REF=STAGES;ST_MAP=new Map();STAGES.forEach(s=>{const l=ST_MAP.get(s.actividadId);l?l.push(s):ST_MAP.set(s.actividadId,[s])});ST_MAP.forEach(l=>l.sort((a,b)=>a.orden-b.orden))}return ST_MAP.get(id)||SIN};
const isTrk=a=>a.tipo==='tracker';
function prog(a){const st=stOf(a.id);const d=st.filter(s=>s.completada).length;return{st,d,n:st.length,pct:st.length?Math.round(d/st.length*100):(a.estado==='Completada'?100:0)}}
/* Mini barra de avances con puntos (calendario y ventana flotante) */
function mdots(a){const p=prog(a);if(!p.n)return'';
  return`<div class="mdot" style="--p:${p.pct}%">${p.st.map(s=>`<i class="${s.completada?'on':''}"></i>`).join('')}</div>`}
function status(a){
  if(isTrk(a)){const{d,n}=prog(a);if(n){if(d===n)return'Completada';if(d>0)return'En curso';}}
  return a.estado;
}
const STATES=['Pendiente','En curso','Completada'];
const stCls=s=>s==='Completada'?'cd':s==='En curso'?'cp':'cn';
const late=a=>status(a)!=='Completada'&&a.fin&&a.fin<TODAY;
const lateList=()=>ACTS.filter(a=>a.fuente!=='elia'&&late(a));
function pill(a){
  const s=status(a);
  if(a.fuente==='elia'&&a.eKind==='evento')return`<span class="pill">${esc(a.eTipo)}</span>`;
  if(late(a)){const k=dd(a.fin,TODAY);return`<span class="pill late" title="Venció el ${sh(a.fin)}">Atrasada · ${k}d</span>`}
  return`<span class="pill ${s==='En curso'?'prog':s==='Completada'?'done':''}">${s}</span>`;
}
const code=a=>(a.fuente==='notion'?'NOTION-':a.fuente==='elia'?'ELIA-':'ACT-')+String(a.id).slice(-4).toUpperCase();
const ordKey=a=>a.orden===''||a.orden==null?1e6:Number(a.orden);
/* Orden manual (arrastrar en el panel del día) → luego por fecha */
const byOrder=(a,b)=>(status(a)==='Completada')-(status(b)==='Completada')||ordKey(a)-ordKey(b)||a.inicio.localeCompare(b.inicio)||dd(b.inicio,b.fin)-dd(a.inicio,a.fin)||a.titulo.localeCompare(b.titulo);
/* Hora: las que tienen hora van primero (de la más temprana a la más tarde); las de todo el día después, en su orden de siempre */
const byHora=(a,b)=>(a.hora?0:1)-(b.hora?0:1)||(a.hora||'').localeCompare(b.hora||'');
const byDia=(a,b)=>(status(a)==='Completada')-(status(b)==='Completada')||byHora(a,b)||byOrder(a,b);
const hrTag=a=>a.hora?`<small class="hr">${hhmm(a.hora)}</small>`:'';
/* Calendario mensual: las completadas se quedan en su lugar (tachadas), sin bajar al fondo de la celda */
const byOrderCal=(a,b)=>ordKey(a)-ordKey(b)||a.inicio.localeCompare(b.inicio)||dd(b.inicio,b.fin)-dd(a.inicio,a.fin)||a.titulo.localeCompare(b.titulo);
function autoEstado(st){const d=st.filter(s=>s.completada).length;return st.length&&d===st.length?'Completada':d>0?'En curso':'Pendiente'}

/* Guardar */
function saveAct(a,st,reopen,silent){
  const i=ACTS.findIndex(x=>x.id===a.id);if(i>=0)ACTS[i]=a;else ACTS.push(a);
  if(a.fuente!=='elia'){const r=RAW.findIndex(x=>x.id===a.id);if(r>=0)RAW[r]=a;else RAW.push(a)}
  STAGES=STAGES.filter(s=>s.actividadId!==a.id).concat(st.map((s,k)=>({...s,actividadId:a.id,orden:k+1})));
  render();if(reopen)openDetail(reopen);
  const doc={};FIELDS.forEach(k=>doc[k]=a[k]??'');
  doc.etapas=st.map((s,k)=>({id:s.id||a.id+'-'+(k+1)+'-'+Math.random().toString(36).slice(2,6),titulo:s.titulo,fecha:s.fecha||'',completada:!!s.completada,completadaEn:s.completadaEn||''}));
  doc.actualizado=TS();if(i<0)doc.creado=TS();
  if(!silent)toast('Guardado');
  agendaPing();
  return COL.doc(a.id).set(doc,{merge:true}).catch(e=>toast('Error al guardar: '+e.message));
}
/* Cambiar estado (también para actividades con avances) */
function setState(a,s,reopen){
  if(status(a)===s)return;
  const antes={...a},stAntes=stOf(a.id).map(x=>({...x}));
  let st=stOf(a.id).map(x=>({...x}));
  if(isTrk(a)&&st.length){
    if(s==='Completada')st.forEach(x=>{if(!x.completada){x.completada=true;x.completadaEn=TODAY}});
    else if(s==='Pendiente')st.forEach(x=>{x.completada=false;x.completadaEn=''});
    else{const d=st.filter(x=>x.completada).length;
      if(d===0){st[0].completada=true;st[0].completadaEn=TODAY}
      else if(d===st.length){const l=st[st.length-1];l.completada=false;l.completadaEn=''}}
    saveAct({...a,estado:autoEstado(st)},st,reopen,true);
  }else saveAct({...a,estado:s},st,reopen,true);
  toast(s==='Completada'?'Hecha':s,()=>saveAct(antes,stAntes,null,true));
}
function toggleStage(id,i){
  const a=ACTS.find(x=>x.id===id);if(!a)return;
  const st=stOf(id).map(x=>({...x}));const x=st[i];if(!x)return;
  x.completada=!x.completada;x.completadaEn=x.completada?TODAY:'';
  saveAct({...a,estado:autoEstado(st)},st,null,true);
}

/* =========================================================
   UI GENERAL
   ========================================================= */
const FN='https://tracking-dbos.diegoletobanuelos.workers.dev/';
const $=id=>document.getElementById(id);
const deskMQ=matchMedia('(min-width:900px)');const isDesk=()=>deskMQ.matches;
const fino=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
let SYNC='busy';
function setSync(st){SYNC=st;const e=$('sync');if(!e)return;e.className='sync '+st;e.title=st==='busy'?'Guardando':st==='on'?'En línea':'Sin conexión'}
/* Aviso breve; si recibe una función, muestra "Deshacer" */
let tt;function toast(m,undo){const t=$('toast');t.innerHTML='';t.append(Object.assign(document.createElement('span'),{textContent:m}));
  if(typeof undo==='function'){const b=Object.assign(document.createElement('button'),{textContent:'Deshacer'});b.onclick=()=>{t.classList.remove('show');undo()};t.append(b)}
  t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),undo?5200:Math.max(1900,m.length*50))}
/* Agenda → Notion: se pide al abrir, tras guardar algo (con pausa de 4 s) y cada 5 min mientras esté abierta */
let AG_T=null;const agendaPing=()=>{clearTimeout(AG_T);AG_T=setTimeout(()=>fetch(FN+'agenda-sync').catch(()=>{}),4000)};
setInterval(()=>fetch(FN+'agenda-sync').catch(()=>{}),5*60e3);
/* Datos de la última vez, para pintar al instante al abrir (luego Firestore los pone al día) */
const guardaAntes={};
function recuerda(k,v){clearTimeout(guardaAntes[k]);guardaAntes[k]=setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>LS.set('antes-'+k,JSON.stringify(v,(x,y)=>x==='actualizado'||x==='creado'&&typeof y==='object'?undefined:y))),1500)}
function antes(k){try{return JSON.parse(LS.get('antes-'+k,'null'))}catch(e){return null}}
/* Si la app se queda abierta y cambia el día, se recarga sola al volver a verla */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Y(new Date())!==TODAY&&!document.querySelector('.sheet.show'))location.reload()});

/* =========================================================
   APARIENCIA: claro/oscuro + luz del astro
   ========================================================= */
let PIP_W=null; // ventana flotante (arranque.js)
let THEME=LS.get('theme','auto'),LUZ=LS.get('luz2','marino');
const LUCES=[['marino','Marino'],['auto','Según la hora'],['aurora','Aurora'],['alba','Alba'],['oceano','Océano'],['ambar','Ámbar'],['iris','Iris'],['luna','Luna']];
const luzHora=(h=new Date().getHours())=>h<5?'iris':h<10?'alba':h<16?'oceano':h<19?'ambar':h<22?'aurora':'iris';
const mq=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const dark=THEME==='dark'||(THEME==='auto'&&mq.matches),r=document.documentElement;
  r.dataset.theme=dark?'dark':'light';r.dataset.luz=LUZ==='auto'?luzHora():LUZ;
  r.dataset.estilo=LS.get('estilo','corp');r.dataset.dens=LS.get('dens','normal');r.dataset.fondo=LS.get('fondo','bruma');
  $('metaTheme').setAttribute('content',getComputedStyle(r).getPropertyValue(r.dataset.estilo==='corp'?'--card':'--bg').trim()||'#fff');
  if(PIP_W){PIP_W.document.documentElement.dataset.theme=r.dataset.theme;PIP_W.document.documentElement.dataset.luz=r.dataset.luz}
  if(typeof flotaTema==='function')flotaTema();
}
mq.addEventListener?.('change',applyTheme);setInterval(applyTheme,10*60e3);

/* =========================================================
   NOTAS RÁPIDAS + GEMINI
   ========================================================= */
let NOTES=[];
const NOTES_COL=ROOT.collection('notas');
const GEM_DEF='gemini-flash-latest';
let GEM={key:'',model:GEM_DEF};try{Object.assign(GEM,JSON.parse(localStorage.getItem('tracker-gemini')||'{}'))}catch(e){}
if(!GEM.model||/^gemini-(1|2)\./.test(GEM.model))GEM.model=GEM_DEF;
function notesList(){return NOTES.length?NOTES.map(n=>`<div class="nrow"><span class="nb"></span><span class="tx">${esc(n.texto)}</span><button data-ndel="${esc(n.id)}">${ic('x')}</button></div>`).join(''):'<div class="empty" style="padding:8px 0">Apunta aquí lo que se te ocurra</div>'}
function notesCard(){
  return`<div class="card notes" id="notesCard"><h2>Notas rápidas</h2><p class="sub">Suelta ideas aquí. Luego conviértelas todas en tareas de un jalón.</p>
    <div id="nlist">${notesList()}</div>
    <form class="nin" id="nform"><input id="nIn" placeholder="Nueva nota…" autocomplete="off" enterkeyhint="done"><button class="ok" type="submit">${ic('plus')}</button></form>
    <div class="nfoot"><small>Gemini saca fecha, categoría y pasos de cada una</small><button class="nadd" id="nAdd" ${NOTES.length?'':'disabled'}>${ic('sparkle')} Convertir</button></div></div>`;
}
/* Post-its: tarjetas de colores que se escriben y se mueven (se guardan en la nube) */
const POST_COL=ROOT.collection('postits'),POST_COLORS=['#fde68a','#bbf7d0','#bfdbfe','#fbcfe8','#fed7aa'];
let POSTS=[],POST_FOCUS=null;
const MIC_SVG='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
function postsHTML(){return POSTS.length?POSTS.map((p,i)=>{const rec=PREC&&PREC.id===p.id;return`<div class="post" data-pid="${esc(p.id)}" style="--pc:${p.color||POST_COLORS[0]};transform:rotate(${i%2?'.7':'-.6'}deg)"><textarea data-ptxt="${esc(p.id)}" placeholder="Escribe…">${esc(p.texto||'')}</textarea>${p.audio?`<div class="paud"><audio controls preload="none" src="${p.audio}"></audio>${p.transcripcion?`<small>${esc(p.transcripcion)}</small>`:''}</div>`:''}<div class="pbar">${ESCR?`<button data-pflo="${esc(p.id)}" title="Poner en el escritorio">${ic('ext')}</button>`:''}<button data-prec="${esc(p.id)}" class="pmic ${rec?'rec':''}" title="${rec?'Detener':'Nota de voz'}">${rec?'■':MIC_SVG}</button><button data-pcol="${esc(p.id)}" class="pcol" title="Cambiar color"></button><button data-pdel="${esc(p.id)}" title="Borrar">${ic('x')}</button></div></div>`}).join(''):'<div class="empty" style="padding:8px 0">Sin post-its</div>'}
/* Nota de voz: graba audio (se guarda en la tarjeta) y, si el navegador lo soporta, transcribe mientras grabas */
let PREC=null;
function toggleRec(id){
  if(PREC){PREC.mr.stop();return}
  navigator.mediaDevices?.getUserMedia({audio:true}).then(stream=>{
    const chunks=[],mr=new MediaRecorder(stream);let txt='';
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
    if(SR){rec=new SR();rec.lang='es-MX';rec.continuous=true;rec.interimResults=false;
      rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)txt+=e.results[i][0].transcript.trim()+' '};
      rec.onend=()=>{if(PREC&&PREC.mr.state!=='inactive')try{rec.start()}catch(_){}};
      try{rec.start()}catch(_){}}
    mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    mr.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop());PREC=null;
      if(rec){rec.onend=null;try{rec.stop()}catch(_){}}
      const fr=new FileReader();
      fr.onload=()=>{const audio=fr.result;
        if(audio.length>900000){toast('Nota muy larga, graba algo más corto');refreshPosts();return}
        POST_COL.doc(id).set({audio,transcripcion:txt.trim()},{merge:true}).catch(e=>toast('Error: '+e.message));
        refreshPosts()};
      fr.readAsDataURL(new Blob(chunks,{type:mr.mimeType||'audio/webm'}));
    };
    mr.start();PREC={mr,id};refreshPosts();
    setTimeout(()=>{if(PREC&&PREC.mr===mr&&mr.state==='recording')mr.stop()},60000);
  }).catch(()=>toast('Sin permiso de micrófono'));
}
function postitsCard(){return`<div class="card notes" id="postCard"><h2>Post-its</h2><div id="pgrid" class="pgrid">${postsHTML()}</div><div class="nfoot"><span></span><button class="nadd" id="pAdd">${ic('plus')} Post-it</button></div></div>`}
function refreshPosts(){if(typeof flotaSync==='function')flotaSync();const g=$('pgrid');if(!g)return;g.innerHTML=postsHTML();bindPosts();if(POST_FOCUS){const t=g.querySelector(`[data-ptxt="${POST_FOCUS}"]`);POST_FOCUS=null;t?.focus()}}
/* Acomodo automático (tipo mosaico): columnas que llenan todo el ancho y cada post-it va a la columna más corta,
   así no quedan huecos aunque tengan tamaños distintos. El orden se guarda en "orden"; los que aún no tienen
   orden conservan el que se veía antes (arriba→abajo, izquierda→derecha según px/py) */
const POST_GAP=10,POST_MINW=140;
const postCols=W=>{const cols=Math.max(1,Math.floor((W+POST_GAP)/(POST_MINW+POST_GAP)));return{cols,cw:(W-POST_GAP*(cols-1))/cols}};
function masonry(hs,W){const{cols,cw}=postCols(W),col=Array(cols).fill(0);
  const pos=hs.map(h=>{let c=0;for(let k=1;k<cols;k++)if(col[k]<col[c]-0.5)c=k;const p={x:c*(cw+POST_GAP),y:col[c]};col[c]+=h+POST_GAP;return p});
  return{cols,cw,pos,H:Math.max(0,...col.map(v=>v-POST_GAP))}}
let POST_ORDER=null;
function postOrder(){const W=$('pgrid')?.clientWidth||300,oc=Math.max(1,Math.floor((W+6)/166));
  const con=POSTS.filter(p=>Number.isFinite(p.orden)).sort((a,b)=>a.orden-b.orden);
  const sin=POSTS.filter(p=>!Number.isFinite(p.orden)).map((p,i)=>({p,x:p.px??(i%oc)*166,y:p.py??Math.floor(i/oc)*170}))
    .sort((a,b)=>Math.floor(a.y/85)-Math.floor(b.y/85)||a.x-b.x).map(o=>o.p);
  return[...con,...sin].map(p=>p.id)}
function layoutPosts(skip){const g=$('pgrid');if(!g)return;const W=g.clientWidth||300,{cw}=postCols(W);
  const ids=POST_ORDER||postOrder(),els=ids.map(id=>g.querySelector(`.post[data-pid="${CSS.escape(id)}"]`)).filter(Boolean);
  els.forEach(el=>{el.style.width=cw+'px';el.querySelectorAll('[data-ptxt]').forEach(fitPost)});
  const m=masonry(els.map(el=>el.offsetHeight),W);
  els.forEach((el,i)=>{if(el===skip)return;el.style.left=m.pos[i].x+'px';el.style.top=m.pos[i].y+'px'});
  g.style.height=Math.max(120,m.H+14)+'px'}
window.addEventListener('resize',()=>layoutPosts());
/* Si un post-it cambia de alto (texto, audio) o cambia el ancho del panel, se reacomoda solo */
const POST_RO=window.ResizeObserver?new ResizeObserver(()=>{if(!document.querySelector('.pgrid .post.drag'))layoutPosts()}):null;
/* Mantener presionado (~400 ms) y arrastrar para cambiar el lugar del post-it; los demás se recorren solos */
function dragPost(el){
  el.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button,audio'))return;
    if(e.target.tagName==='TEXTAREA'&&document.activeElement===e.target)return;
    const g=$('pgrid'),sx=e.clientX,sy=e.clientY,ox=el.offsetLeft,oy=el.offsetTop;let on=false,timer;
    const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;
      if(!on){if(Math.hypot(dx,dy)>8)done();return}
      ev.preventDefault();
      el.style.left=Math.min(Math.max(0,ox+dx),g.clientWidth-el.offsetWidth)+'px';
      el.style.top=Math.max(0,oy+dy)+'px';
      /* Lugar nuevo: el post-it cuyo centro queda más cerca del centro del que arrastras */
      const cx=el.offsetLeft+el.offsetWidth/2,cy=el.offsetTop+el.offsetHeight/2,id=el.dataset.pid;
      let best=null,bd=1e9;
      g.querySelectorAll('.post[data-pid]').forEach(o=>{if(o===el)return;const d=Math.hypot(o.offsetLeft+o.offsetWidth/2-cx,o.offsetTop+o.offsetHeight/2-cy);if(d<bd){bd=d;best=o}});
      if(best&&bd<Math.max(80,best.offsetHeight*.6)){const ord=POST_ORDER.filter(x=>x!==id),bi=ord.indexOf(best.dataset.pid),cur=POST_ORDER.indexOf(id),ti=POST_ORDER.indexOf(best.dataset.pid);
        ord.splice(cur<ti?bi+1:bi,0,id);if(ord.join()!==POST_ORDER.join()){POST_ORDER=ord;layoutPosts(el)}}
      if(el.offsetTop+el.offsetHeight+14>g.offsetHeight)g.style.height=(el.offsetTop+el.offsetHeight+14)+'px';};
    const tm=ev=>{if(on)ev.preventDefault()};
    const up=()=>done(true);
    function done(drop){clearTimeout(timer);
      window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('touchmove',tm);
      if(!on)return;on=false;el.classList.remove('drag');
      if(drop){/* Se guarda solo el orden; px/py viejos se quedan como estaban */
        const ord=POST_ORDER||postOrder(),batch=db.batch();let n=0;
        ord.forEach((id,i)=>{const p=POSTS.find(q=>q.id===id);if(p&&p.orden!==i){p.orden=i;batch.set(POST_COL.doc(id),{orden:i},{merge:true});n++}});
        if(n)batch.commit().catch(err=>toast('Error: '+err.message))}
      POST_ORDER=null;layoutPosts()}
    timer=setTimeout(()=>{on=true;POST_ORDER=postOrder();el.classList.add('drag');document.activeElement?.blur?.();navigator.vibrate?.(15)},400);
    window.addEventListener('pointermove',mv,{passive:false});
    window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    window.addEventListener('touchmove',tm,{passive:false});
  };
}
/* El post-it crece con el texto */
const fitPost=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function savePost(t){const v=t.value;const p=POSTS.find(x=>x.id===t.dataset.ptxt);if(p&&p.texto!==v){p.texto=v;POST_COL.doc(t.dataset.ptxt).set({texto:v},{merge:true}).catch(e=>toast('Error: '+e.message))}}
function bindPosts(){
  document.querySelectorAll('[data-ptxt]').forEach(t=>{
    fitPost(t);
    t.oninput=()=>{fitPost(t);layoutPosts()};
    t.onblur=()=>savePost(t);
    /* Lista: "- " al inicio de línea; Enter continúa la lista, y Enter en un "- " vacío la termina */
    t.onkeydown=e=>{if(listaEnter(e,t)){fitPost(t);savePost(t)}};
  });
  bindPosts2();
}
/* Continúa las listas con guion. Devuelve true si cambió el texto */
function listaEnter(e,t){
      if(e.key!=='Enter'||e.shiftKey)return;
      const v=t.value,pos=t.selectionStart,ls=v.lastIndexOf('\n',pos-1)+1,m=v.slice(ls,pos).match(/^(\s*)- (.*)$/);
      if(!m)return;
      e.preventDefault();
      let np;
      if(m[2].trim()===''){t.value=v.slice(0,ls)+v.slice(pos);np=ls}
      else{const ins='\n'+m[1]+'- ';t.value=v.slice(0,pos)+ins+v.slice(pos);np=pos+ins.length}
      t.setSelectionRange(np,np);return true;
}
function bindPosts2(){
  document.querySelectorAll('.post[data-pid]').forEach(dragPost);
  const pg=$('pgrid');if(pg){pg.classList.add('noanim');layoutPosts();void pg.offsetHeight;requestAnimationFrame(()=>pg.classList.remove('noanim'));
    if(POST_RO){POST_RO.disconnect();POST_RO.observe(pg);pg.querySelectorAll('.post[data-pid]').forEach(el=>POST_RO.observe(el))}}
  document.querySelectorAll('[data-pdel]').forEach(b=>b.onclick=()=>POST_COL.doc(b.dataset.pdel).delete());
  document.querySelectorAll('[data-pflo]').forEach(b=>b.onclick=()=>flotaPost(b.dataset.pflo));
  document.querySelectorAll('[data-prec]').forEach(b=>b.onclick=()=>toggleRec(b.dataset.prec));
  document.querySelectorAll('[data-pcol]').forEach(b=>b.onclick=()=>{const p=POSTS.find(x=>x.id===b.dataset.pcol);const c=POST_COLORS[(POST_COLORS.indexOf(p?.color||POST_COLORS[0])+1)%POST_COLORS.length];POST_COL.doc(b.dataset.pcol).set({color:c},{merge:true})});
  const pa=$('pAdd');if(pa)pa.onclick=()=>{const id='p'+Date.now().toString(36);POST_FOCUS=id;POSTS.push({id,texto:'',color:POST_COLORS[0]});refreshPosts();POST_COL.doc(id).set({texto:'',color:POST_COLORS[0],creado:Date.now()}).catch(e=>toast('Error: '+e.message))};
}
function refreshNotes(){const l=$('nlist');if(!l)return;l.innerHTML=notesList();const b=$('nAdd');if(b&&!b.dataset.busy)b.disabled=!NOTES.length;bindNotesList()}
function bindNotesList(){document.querySelectorAll('[data-ndel]').forEach(b=>b.onclick=()=>NOTES_COL.doc(b.dataset.ndel).delete())}
function bindNotes(){
  const f=$('nform');if(!f)return;
  f.onsubmit=e=>{e.preventDefault();const i=$('nIn'),t=i.value.trim();if(!t)return;
    const id='n'+Date.now().toString(36);NOTES.push({id,texto:t});refreshNotes();i.value='';
    NOTES_COL.doc(id).set({texto:t,creado:Date.now()}).catch(er=>toast('Error: '+er.message))};
  bindNotesList();
  $('nAdd').onclick=notesToTasks;
}
const ALL_ICONS=ICON_GROUPS.flatMap(g=>g[1]);
async function geminiParse(notes){
  if(!GEM.key)throw new Error('Falta tu clave de Gemini (⚙︎ Ajustes)');
  const d=P(TODAY);
  const catDesc={urgente:'urgente, importante o explícitamente para hoy',elia:'cosas con Elia (su novia): citas, regalos para ella, planes juntos',emprende:'emprendimientos: Chilakelias, Café Frío, maquinita de peluches, coffee shop',
    trabajo:'trabajo en Jabil / John Deere: RFQ, planos, juntas, MOC, A3, estaciones, proveedores',carro:'el carro: servicio, frenos, gasolina, llantas, verificación',salud:'salud e higiene: doctor, dentista, gym, barba, corte',
    casa:'casa, carpintería, orden, limpieza, muebles',compras:'compras, gastos, pagos (luz, agua, tarjeta), regalos',cotidiano:'pendientes cotidianos: lavar, llamar, trámites',personal:'proyectos personales, aprender, hobbies, viajes',general:'si no encaja en ninguna'};
  const prompt=`Eres el asistente de un tracker de tareas personal en español (México). Hoy es ${DIAS[d.getDay()]} ${TODAY} (zona America/Chihuahua). La semana empieza en domingo.
Convierte cada nota en una o más tareas. Reglas:
- Fechas en formato YYYY-MM-DD. "el miércoles" = el próximo miércoles (hoy si hoy es miércoles). "mañana", "pasado mañana", "la próxima semana" (lunes siguiente), "fin de semana" (sábado-domingo), "este mes", fechas como "5 dic", etc. Sin fecha → hoy.
- Si dice una duración o rango ("toda la semana", "de lunes a viernes", "3 días") usa inicio y fin; si no, inicio = fin.
- Título corto, claro, con mayúscula inicial y SIN las palabras de fecha (ej. "Empezar RFQ el miércoles" → "Empezar RFQ").
- Si una nota tiene varias tareas distintas separadas por comas o "y", sepáralas.
- Si la tarea tiene pasos claros (ej. "organizar fiesta: comprar, invitar, decorar"), usa tipo "tracker" con etapas (fechas repartidas dentro del rango); si no, tipo "simple" con etapas vacías.
- Estado "Pendiente" salvo que la nota diga que ya empezó (En curso) o ya está hecha (Completada).
- Categorías: ${Object.entries(catDesc).map(([k,v])=>k+' = '+v).join('; ')}.
- Ícono: elige el más representativo de la lista permitida.
- notas: detalles extra útiles de la nota (cantidades, lugar, persona); vacío si no hay.
- nota: copia exacta de la nota original de donde salió.
Notas:
${notes.map((n,i)=>(i+1)+'. '+n).join('\n')}`;
  const T={type:'STRING'};
  const schema={type:'OBJECT',properties:{tareas:{type:'ARRAY',items:{type:'OBJECT',properties:{
    nota:T,titulo:T,inicio:{type:'STRING',description:'YYYY-MM-DD'},fin:{type:'STRING',description:'YYYY-MM-DD'},
    estado:{type:'STRING',enum:STATES},tipo:{type:'STRING',enum:['simple','tracker']},
    categoria:{type:'STRING',enum:Object.keys(CATS)},icono:{type:'STRING',enum:ALL_ICONS},notas:T,
    etapas:{type:'ARRAY',items:{type:'OBJECT',properties:{titulo:T,fecha:{type:'STRING',description:'YYYY-MM-DD'}},required:['titulo','fecha']}}},
    required:['nota','titulo','inicio','fin','estado','tipo','categoria','icono','notas','etapas']}}},required:['tareas']};
  const call=model=>fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(GEM.key)}`,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:.2,responseMimeType:'application/json',responseSchema:schema}})}).then(async r=>({r,j:await r.json()}));
  // Reintentos: si está saturado (503/429) espera y reintenta, luego prueba otros modelos;
  // si el modelo ya no existe (404), usa el que recomiende Google y lo guarda.
  const busy=(r,j)=>r.status===503||r.status===429||/high demand|overloaded|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(j.error?.message||j.error?.status||'');
  const chain=[GEM.model||GEM_DEF,...['gemini-flash-latest','gemini-flash-lite-latest'].filter(m=>m!==(GEM.model||GEM_DEF))];
  const btn=$('nAdd');let r,j;
  for(let k=0;k<chain.length;k++){
    const model=chain[k];
    for(let t=0;t<2;t++){
      ({r,j}=await call(model));
      if(r.ok||!busy(r,j))break;
      if(btn)btn.innerHTML='<span class="spin"></span> Reintentando…';
      await new Promise(res=>setTimeout(res,1500*(t+1)));
    }
    if(r.ok)break;
    if(!busy(r,j)){
      const all=[...(j.error?.message||'').matchAll(/models\/(gemini-[\w.\-]*[\w])/g)].map(m=>m[1]);
      const sug=all.filter(m=>m!==model).pop();
      if(sug&&!chain.includes(sug)){chain.splice(k+1,0,sug);GEM.model=sug;try{localStorage.setItem('tracker-gemini',JSON.stringify(GEM))}catch(e){}}
    }
    if(btn&&k<chain.length-1)btn.innerHTML='<span class="spin"></span> Probando otro modelo…';
  }
  if(!r.ok)throw new Error(busy(r,j)?'Google está saturado ahora mismo, intenta en un par de minutos (tus notas siguen guardadas)':(j.error?.message||('Gemini '+r.status)));
  const txt=j.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'{}';
  const out=JSON.parse(txt).tareas||[];
  const okDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
  return out.map(t=>{const ini=okDate(t.inicio)?t.inicio:TODAY;let fin=okDate(t.fin)?t.fin:ini;if(fin<ini)fin=ini;
    return{...t,inicio:ini,fin,categoria:CATS[t.categoria]?t.categoria:'',icono:ICONS[t.icono]?t.icono:'',estado:STATES.includes(t.estado)?t.estado:'Pendiente',
      tipo:t.tipo==='tracker'&&t.etapas?.length?'tracker':'simple',etapas:(t.etapas||[]).filter(e=>e.titulo).map(e=>({titulo:e.titulo,fecha:okDate(e.fecha)?e.fecha:fin,completada:false}))}});
}
async function notesToTasks(){
  if(!NOTES.length)return;
  if(!GEM.key){toast('Primero pega tu clave de Gemini');openSettings();return}
  const b=$('nAdd');b.dataset.busy='1';b.disabled=true;b.innerHTML='<span class="spin"></span> Pensando…';
  try{
    const used=[...NOTES];
    const res=await geminiParse(used.map(n=>n.texto));
    if(!res.length){toast('Gemini no encontró tareas');return}
    previewTasks(res,used);
  }catch(e){toast('Gemini: '+(e.message||e))}
  finally{b.dataset.busy='';b.disabled=!NOTES.length;b.innerHTML=ic('sparkle')+' Convertir'}
}
function previewTasks(list,used){
  const sel=list.map(()=>true);
  const rangeOf=t=>t.inicio===t.fin?shY(t.inicio):sh(t.inicio)+' – '+shY(t.fin);
  const paint=()=>{openSheet(`<div class="shead"><button class="rnd" data-close>${ic('x')}</button><h3>Revisar tareas</h3><span style="width:40px"></span></div>
    <p class="note" style="margin:0 4px 8px">Gemini entendió esto. Toca para quitar o poner, y luego agrega.</p>
    <div class="card" style="padding:4px 12px">${list.map((t,i)=>{const a={...t,titulo:t.titulo};const c=CATS[catOf(a)];
      return`<div class="prev ${sel[i]?'on':''}" data-pi="${i}" style="--c:${c.c}"><div class="ico cn">${ic(iconOf(a))}</div>
      <div class="t"><b>${esc(t.titulo)}</b><small>${rangeOf(t)} · ${c.n}${t.tipo==='tracker'?` · ${t.etapas.length} avances`:''}${t.estado!=='Pendiente'?' · '+t.estado:''}</small>${t.notas?`<i>${esc(t.notas)}</i>`:''}<i>“${esc(t.nota)}”</i></div>
      <span class="ck">${ic('check')}</span></div>`}).join('')}</div>
    <button class="big" data-addall>${ic('plus')} Agregar ${sel.filter(Boolean).length} al calendario</button>`);
    const s=$('sheet');s.querySelector('[data-close]').onclick=closeSheet;
    s.querySelectorAll('[data-pi]').forEach(e=>e.onclick=()=>{sel[+e.dataset.pi]=!sel[+e.dataset.pi];paint()});
    s.querySelector('[data-addall]').onclick=async()=>{
      const pick=list.filter((_,i)=>sel[i]);if(!pick.length){closeSheet();return}
      const batch=db.batch();
      pick.forEach((t,i)=>{const id='A'+(Date.now()+i).toString(36).toUpperCase();
        const doc={id,titulo:t.titulo,inicio:t.inicio,fin:t.fin,estado:t.tipo==='tracker'?'Pendiente':t.estado,tipo:t.tipo,notas:t.notas||'',categoria:t.categoria,icono:t.icono,orden:'',fuente:'gemini',notionUrl:'',
          etapas:t.etapas.map((e,k)=>({id:id+'-'+(k+1),titulo:e.titulo,fecha:e.fecha,completada:false,completadaEn:''})),actualizado:TS()};
        batch.set(COL.doc(id),doc)});
      const notesUsed=new Set(pick.map(t=>t.nota));
      used.forEach(n=>{if(notesUsed.has(n.texto)||pick.length===list.length)batch.delete(NOTES_COL.doc(n.id))});
      closeSheet();
      try{await batch.commit();toast(pick.length+' tarea'+(pick.length>1?'s':'')+' agregada'+(pick.length>1?'s':''))}catch(e){toast('Error: '+e.message)}
    };
  };
  paint();
}

