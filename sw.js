/* FISGR: abre logo com os ficheiros guardados, mesmo sem rede, e vai buscar a versão nova por trás,
   para a vez seguinte. As previsões não passam por aqui: vêm sempre das APIs, e a última fica em
   localStorage (ver app.js). Um ficheiro novo da aplicação tem de entrar nesta lista. */
const CACHE = 'fisgr';
const FICHEIROS = ['./', 'app.js', 'nucleo.js', 'locais.js', 'peixes.js', 'manifest.webmanifest', 'icones/icone.svg', 'icones/icone-180.png', 'icones/icone-192.png',
  'tipos/sofia-sans.woff2', 'tipos/sofia-sans-italico.woff2', 'tipos/sofia-sans-semi-condensed.woff2', 'tipos/sofia-sans-extra-condensed.woff2'];

async function atualiza() { // tudo ou nada, para nunca misturar versões
  const novos = await Promise.all(FICHEIROS.map(async f => {
    const r = await fetch(f, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return [f, r];
  }));
  const c = await caches.open(CACHE);
  await Promise.all(novos.map(([f, r]) => c.put(f, r)));
}

self.addEventListener('install', e => e.waitUntil(atualiza().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'atualiza') e.waitUntil(atualiza().catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), raiz = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== raiz.origin || !u.pathname.startsWith(raiz.pathname)) return;
  const pagina = u.pathname === raiz.pathname || u.pathname === raiz.pathname + 'index.html';
  e.respondWith(caches.open(CACHE).then(c => c.match(pagina ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
