// Service worker: caché de la app (offline) + notificaciones push de Firebase Cloud Messaging
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyDfWuyJFV2vV8yQAdngrorTMZWn9p0DIqI',
  authDomain: 'diagram-diapp.firebaseapp.com',
  projectId: 'diagram-diapp',
  storageBucket: 'diagram-diapp.firebasestorage.app',
  messagingSenderId: '917124489683',
  appId: '1:917124489683:web:503c4df1fcf0577fc68f26'
});
// Los mensajes con "notification" los muestra el SDK automáticamente (y abre fcmOptions.link al tocarlos).
const messaging = firebase.messaging();
messaging.onBackgroundMessage(p => {
  // Solo para mensajes de datos sin "notification"
  if (p.notification || !p.data || !p.data.title) return;
  return self.registration.showNotification(p.data.title, {
    body: p.data.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: p.data.tag, data: { link: p.data.link }
  });
});
self.addEventListener('notificationclick', e => {
  const link = e.notification.data && e.notification.data.link;
  if (!link && e.notification.data && e.notification.data.FCM_MSG) return; // lo maneja Firebase
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return clients.openWindow(link || './');
  }));
});

const CACHE = 'orbita-v5.0.0';
const V = '?v=5.0.0';
const SHELL = ['./', 'index.html', 'estilos.css' + V, 'categorias.js' + V, 'captura.js' + V, 'nucleo.js' + V, 'vistas.js' + V, 'gestos.js' + V, 'hojas.js' + V, 'rutinas.js' + V, 'propositos.js' + V, 'cumples.js' + V, 'elia.js' + V, 'escritorio.js' + V, 'arranque.js' + V, 'manifest.webmanifest', 'fuentes/geist.woff2', 'fuentes/geist-mono.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Archivos con versión (?v=), fuentes, íconos y el SDK de Firebase: directo de la memoria del equipo (no cambian).
   La página: de la red, pero si tarda más de 1.5 s se abre la guardada y se actualiza por detrás */
const guarda = (req, r) => { if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)) } return r };
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const sdk = url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (!sdk && url.origin !== location.origin) return; // Firestore y lo demás: directo a red
  const fijo = sdk || url.searchParams.has('v') || /\/(fuentes|icons)\//.test(url.pathname);
  if (fijo) {
    e.respondWith(caches.match(e.request).then(r => r || (sdk ? fetch(url.href, { mode: 'cors' }).then(x => guarda(e.request, x)).catch(() => fetch(e.request))
      : fetch(e.request).then(x => guarda(e.request, x)).catch(() => caches.match(e.request, { ignoreSearch: true })))));
    return;
  }
  const red = fetch(e.request).then(r => guarda(e.request, r));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(vieja => vieja
    ? Promise.race([red, new Promise(ok => setTimeout(() => ok(vieja), 1500))]).catch(() => vieja)
    : red.catch(() => caches.match('index.html'))));
  e.waitUntil(red.catch(() => {}));
});
