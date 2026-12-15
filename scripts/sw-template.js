/* Service worker de AprendeIA (generado en el build). Caché versionada: cada build crea una nueva. */
const CACHE = 'aprendeia-' + __CACHE_ID__;
// Núcleo: la app entera menos los cursos. Cada curso (curso → idioma → archivos) se guarda la primera vez que se abre.
const PRECACHE = __PRECACHE__;
const COURSES = __COURSES__;
// Los archivos llevan huella en el nombre: un «Vary: Origin» del servidor no debe impedir usarlos sin conexión.
const MATCH = { ignoreSearch: true, ignoreVary: true };
// Resumen del recordatorio que deja la app (src/lib/notify.js); no se borra al cambiar de versión.
const META = 'aprendeia-meta';
// Motor de ajedrez: lo guarda la app al descargarlo (src/chess/engine/load.js) y tampoco se borra al actualizar.
const ENGINE = 'aprendeia-motor';
// Animaciones de la mascota: se guardan al usarlas y duran lo que dure su versión, no la de la app.
const CLIPS_DIR = __CLIPS_DIR__;
const CLIPS = 'aprendeia-' + CLIPS_DIR.split('/').pop();

/** Cursos en uso: { ids, locale }. Lo escribe la app (src/lib/offline.js) y sobrevive a las actualizaciones. */
const readCourses = async () => (await (await caches.open(META)).match('cursos.json'))?.json();

/** Guarda los archivos que falten de estos cursos. Si alguno falla, los demás se quedan y se reintenta al volver a abrir la app. */
async function storeCourses({ ids, locale }) {
  const cache = await caches.open(CACHE);
  const files = new Set(ids.flatMap((id) => (locale ? (COURSES[id]?.[locale] ?? []) : Object.values(COURSES[id] ?? {}).flat())));
  await Promise.allSettled([...files].map(async (f) => (await cache.match(f, MATCH)) ?? cache.add(f)));
}

async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(PRECACHE);
  // Al actualizar, los cursos que ya se podían usar sin conexión siguen estando. Hasta la v1.6.0 se guardaban todos.
  const updating = (await caches.keys()).some((k) => k.startsWith('aprendeia-v') && k !== CACHE);
  const used = (await readCourses()) ?? (updating ? { ids: Object.keys(COURSES) } : null);
  if (used) await storeCourses(used);
}

// Los mensajes se atienden de uno en uno: dos seguidos no deben pisarse la lista.
let turn = Promise.resolve();
async function useCourses({ ids, locale }) {
  const before = (await readCourses())?.ids ?? [];
  const list = { ids: [...new Set([...before, ...ids])].filter((id) => id in COURSES), locale };
  await (await caches.open(META)).put('cursos.json', new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } }));
  await storeCourses(list);
}

self.addEventListener('install', (event) => {
  event.waitUntil(install());
  // No hacemos skipWaiting automático: la app muestra «Nueva versión disponible».
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'COURSES') {
    turn = turn.then(() => useCourses(event.data)).catch(() => {});
    event.waitUntil(turn);
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('aprendeia-') && ![CACHE, META, ENGINE, CLIPS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // version.json siempre de la red, para detectar versiones nuevas.
  if (req.url.endsWith('/version.json')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./', MATCH)));
    return;
  }
  event.respondWith(
    caches.match(req, MATCH).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((res) => {
            if (res.ok && !req.url.includes('/motor/')) {
              const copy = res.clone();
              caches.open(req.url.includes(CLIPS_DIR) ? CLIPS : CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(async (err) => {
            // Sin conexión: si falta una pose a ese tamaño, sirve la de 512 px, que siempre está guardada.
            const pose = /mascota\/(\w+)-\d+\.webp$/.exec(new URL(req.url).pathname);
            const alt = pose && (await caches.match(`mascota/${pose[1]}-512.webp`, MATCH));
            if (alt) return alt;
            throw err;
          }),
    ),
  );
});

// --- Recordatorio de racha (Periodic Background Sync, solo con la app instalada en navegadores compatibles) ---
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

async function maybeRemind() {
  const c = await caches.open(META);
  const res = await c.match('reminder.json');
  if (!res) return;
  const r = await res.json();
  const now = new Date();
  const today = dayKey(now);
  const [h, m] = String(r.time || '20:00')
    .split(':')
    .map(Number);
  const due = now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
  if (!r.enabled || !due || r.lastDay === today || r.notifiedDay === today) return;
  await self.registration.showNotification(r.title, {
    body: r.body,
    icon: 'iconos/lector-192.png',
    badge: 'iconos/lector-192.png',
    tag: 'streak',
    data: { url: './' },
  });
  await c.put('reminder.json', new Response(JSON.stringify({ ...r, notifiedDay: today }), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'aprendeia-streak') event.waitUntil(maybeRemind());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((w) => 'focus' in w);
      return open ? open.focus() : self.clients.openWindow(event.notification.data?.url || './');
    }),
  );
});
