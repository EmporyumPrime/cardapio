/* Emporyum Prime · cardápio: abre rápido nas próximas visitas e funciona com a internet ruim da mesa.
   V muda sozinho a cada montagem (tools/montar.py); não editar à mão. */
var V = '6f13c1b47c';
var CACHE = 'ep-cardapio-' + V;
var CASA = ['./', 'img/logo.webp?v=6f13c1b47c', 'fonts/cormorant-600.woff2?v=6f13c1b47c', 'fonts/cormorant-500i.woff2?v=6f13c1b47c', 'fonts/manrope-500.woff2?v=6f13c1b47c', 'fonts/manrope-700.woff2?v=6f13c1b47c', 'img/favicon.png?v=6f13c1b47c', 'img/principais.webp?v=6f13c1b47c', 'img/espetinhos.webp?v=6f13c1b47c', 'img/adicionais.webp?v=6f13c1b47c'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CASA.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('ep-cardapio-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// página: tenta a internet (para pegar preço novo); se demorar 3 s ou cair, abre a cópia guardada
function pagina(req) {
  return new Promise(function (resolve) {
    var feito = false;
    var t = setTimeout(function () { caches.match('./').then(function (r) { if (r && !feito) { feito = true; resolve(r); } }); }, 3000);
    fetch(req).then(function (r) {
      clearTimeout(t);
      if (r && r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put('./', copia); }); }
      if (!feito) { feito = true; resolve(r); }
    }).catch(function () {
      clearTimeout(t);
      caches.match('./').then(function (r) { if (!feito) { feito = true; resolve(r || Response.error()); } });
    });
  });
}

// fotos, fontes e ícones: da cópia guardada primeiro (o nome muda com ?v= quando o arquivo muda)
function arquivo(req) {
  return caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (r) {
      if (r && r.ok && r.status === 200) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); }
      return r;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(pagina(req)); return; }
  if (/\/(img|fonts)\//.test(url.pathname) || /manifest/.test(url.pathname)) e.respondWith(arquivo(req));
});
