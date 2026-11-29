/* PROEX: funciona como app y sin señal. Al cambiar archivos, subir VERSION (hacer-app.py --version). */
const VERSION = 'proex-v2';
const ARCHIVOS = ["./", "app.js", "apple-touch-icon.png", "como-app.js", "estilos.css", "icono-192.png", "icono-512.png", "icono-maskable-512.png", "icono.png", "index.html", "logo-chico.png", "logo.png", "manifest.webmanifest", "productos.json", "img/alas-sin-costillar.jpg", "img/alas.jpg", "img/asadura-de-res.jpg", "img/bofe.jpg", "img/bola-brazo.jpg", "img/bola-negra.jpg", "img/brazo-corriente.jpg", "img/brazo-especial.jpg", "img/cadera.jpg", "img/caderita.jpg", "img/callo.jpg", "img/carne-molida.jpg", "img/cerdo-especial.jpg", "img/cerdo-para-desmechar.jpg", "img/cerdo-por-mayor.jpg", "img/chata.jpg", "img/chorizos-de-cerdo.jpg", "img/chuleta-de-cerdo.jpg", "img/chunchulla.jpg", "img/coditos.jpg", "img/cogote-de-res.jpg", "img/contramuslo.jpg", "img/costilla-asado-de-tira.jpg", "img/costilla-de-cerdo.jpg", "img/costilla-de-pierna.jpg", "img/costilla-de-res.jpg", "img/costilla-san-luis.jpg", "img/empella.jpg", "img/espinazo-de-cerdo.jpg", "img/falda-de-res.jpg", "img/higado.jpg", "img/hueso-de-aguja.jpg", "img/lengua.jpg", "img/lomo-de-cerdo.jpg", "img/lomo-fino-de-res.jpg", "img/mano-de-res.jpg", "img/menudencia-de-pollo.jpg", "img/menudencia-de-res.jpg", "img/milanesa-especial.jpg", "img/milanesa.jpg", "img/molleja-de-pollo.jpg", "img/murillo.jpg", "img/pajarilla.jpg", "img/papada.jpg", "img/patas-de-pollo.jpg", "img/pecho.jpg", "img/pechuga-campesina.jpg", "img/pechuga-marinada.jpg", "img/pernil-campesino.jpg", "img/pernil-de-pollo.jpg", "img/pernil-marinado.jpg", "img/pezuna.jpg", "img/pierna-con-piel-y-hueso.jpg", "img/pollo-entero.jpg", "img/punta-de-anca.jpg", "img/sobrebarriga.jpg", "img/tabla-o-posta.jpg", "img/tocineta.jpg", "img/tocino.jpg"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(ARCHIVOS.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  const red = req.mode === 'navigate' || /\.(json|html)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (red) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html') || caches.match('./'))));
  } else {
    e.respondWith(caches.match(req).then(g => {
      const n = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; }).catch(() => g);
      return g || n;
    }));
  }
});
