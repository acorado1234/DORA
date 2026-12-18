/**
 * SERVICE WORKER DE DORA (lo registra componentes/instalable/RegistrarServiceWorker.tsx).
 * Guarda SOLO lo que es igual para todas las personas: las piezas de /_next/static, la marca y la página /sin-internet.
 * NUNCA guarda páginas (pueden traer datos de la sesión), respuestas de Supabase, avisos ni fotos de Recuerdos.
 * Sin red, una página que se abre muestra /sin-internet en vez del error del navegador.
 * Te avisamos (s24-2): muestra el aviso que llega al teléfono y, al tocarlo, abre esa página de DORA.
 */
const CACHE = 'dora-v1';
const SIN_INTERNET = '/sin-internet';
const ESTATICO = ['/_next/static/', '/marca/'];
const ICONO_AVISO = '/marca/app/icono-192.png';
const LOGOS = ['/marca/isotipo-original.png', '/marca/dora-palabra-actual.svg'];

/** Solo piezas fijas del mismo sitio: lo de /_next/static, la marca y la imagen optimizada del logo. */
function esEstatico(url) {
  if (url.origin !== self.location.origin) return false;
  if (ESTATICO.some((prefijo) => url.pathname.startsWith(prefijo))) return true;
  return logoOptimizado(url) !== null;
}

/** Si es el logo pasado por /_next/image, el archivo original de marca/ que lo respalda sin red. */
function logoOptimizado(url) {
  const original = url.pathname === '/_next/image' ? url.searchParams.get('url') || '' : '';
  return original.startsWith('/marca/') ? original : null;
}

/** Las piezas que pide la página /sin-internet (CSS, JS y logo), sacadas de su propio HTML. */
function piezasDe(html) {
  const encontradas = html.match(/\/_next\/(?:static|image)[^"'\s),\\]+/g) || [];
  return [...new Set(encontradas.map((ruta) => ruta.replace(/&amp;/g, '&')))]
    .filter((ruta) => esEstatico(new URL(ruta, self.location.origin)));
}

async function guardarSinInternet() {
  const cache = await caches.open(CACHE);
  const respuesta = await fetch(SIN_INTERNET, { cache: 'reload', credentials: 'omit' });
  if (!respuesta.ok) return;
  const html = await respuesta.clone().text();
  await cache.put(SIN_INTERNET, respuesta);
  await Promise.all([...LOGOS, ...piezasDe(html)].map((ruta) => cache.add(ruta).catch(() => undefined)));
}

async function primeroGuardado(pedido) {
  const guardado = await caches.match(pedido);
  if (guardado) return guardado;
  try {
    const respuesta = await fetch(pedido);
    if (respuesta.ok) (await caches.open(CACHE)).put(pedido, respuesta.clone());
    return respuesta;
  } catch {
    const original = logoOptimizado(new URL(pedido.url));
    return (original && (await caches.match(original))) || Response.error();
  }
}

async function paginaOSinInternet(pedido) {
  try {
    return await fetch(pedido);
  } catch {
    return (await caches.match(SIN_INTERNET)) || Response.error();
  }
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(guardarSinInternet().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  if (pedido.mode === 'navigate') return evento.respondWith(paginaOSinInternet(pedido));
  if (esEstatico(new URL(pedido.url))) evento.respondWith(primeroGuardado(pedido));
});

/** El aviso que manda el servidor (src/datos/mandar-avisos.ts): solo texto y una ruta de DORA; si viene raro, uno genérico. */
function leerAviso(evento) {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = {};
  }
  const texto = typeof datos.texto === 'string' && datos.texto ? datos.texto : 'Tenés un aviso nuevo en DORA.';
  const url = typeof datos.url === 'string' && /^\/(?!\/)/.test(datos.url) ? datos.url : '/semana';
  return { texto, url };
}

/** Si DORA ya está abierta en esa página, la trae al frente; si no, la abre. */
async function abrirEnDora(url) {
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const misma = ventanas.find((ventana) => new URL(ventana.url).pathname === url);
  return misma ? misma.focus() : self.clients.openWindow(url);
}

self.addEventListener('push', (evento) => {
  const { texto, url } = leerAviso(evento);
  evento.waitUntil(self.registration.showNotification('DORA', { body: texto, icon: ICONO_AVISO, data: { url } }));
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  evento.waitUntil(abrirEnDora((evento.notification.data && evento.notification.data.url) || '/semana'));
});
