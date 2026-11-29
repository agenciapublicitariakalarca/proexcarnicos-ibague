/* como-app.js — hace que una página funcione como aplicación (Kalarca).
   Uso: <script src="como-app.js" data-nombre="PROEX" data-color="#e3161d" defer></script>
   - Registra sw.js (abre sin señal).
   - Botón «📲 Instalar app»: usa el que tenga id="instalar" o crea uno flotante abajo a la izquierda.
   - Si el navegador no deja instalar directo (Telegram, Instagram, Facebook, iPhone), explica los pasos. */
(() => {
  'use strict';
  const yo = document.currentScript;
  const nombre = (yo && yo.dataset.nombre) || document.title.split('·')[0].trim();
  const color = (yo && yo.dataset.color) || '#e3161d';
  const sw = (yo && yo.dataset.sw) || 'sw.js';

  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register(sw).catch(() => {}));
  }
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (instalada()) return;

  const ua = navigator.userAgent;
  const iphone = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /android/i.test(ua);
  const dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB|Telegram|TikTok|musical_ly|Line\//i.test(ua) || /; wv\)/.test(ua);
  let pedido = null;

  const css = document.createElement('style');
  css.textContent = `
  .ca-boton{position:fixed;left:12px;bottom:max(14px,env(safe-area-inset-bottom));z-index:9000;border:0;border-radius:999px;
    padding:.5rem .8rem;font:800 .78rem system-ui,sans-serif;opacity:.95;color:#fff;background:${color};box-shadow:0 6px 20px rgba(0,0,0,.45);cursor:pointer}
  .ca-velo{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center}
  .ca-caja{width:min(460px,100%);background:#141414;color:#f4f1ec;border-radius:18px 18px 0 0;padding:1.3rem 1.3rem max(1.3rem,env(safe-area-inset-bottom));
    font:400 .95rem/1.5 system-ui,sans-serif;box-shadow:0 -10px 40px rgba(0,0,0,.5)}
  .ca-caja h3{margin:0 0 .6rem;font-size:1.15rem}
  .ca-caja ol{margin:.2rem 0 1rem;padding-left:1.3rem}.ca-caja li{margin:.45rem 0}
  .ca-caja b{color:#fff}.ca-caja .ca-ic{display:inline-block;background:#2a2a2a;border-radius:6px;padding:0 .35rem;font-weight:800}
  .ca-caja button{width:100%;border:0;border-radius:12px;padding:.8rem;font:800 1rem system-ui,sans-serif;background:${color};color:#fff;cursor:pointer}
  .ca-copiar{background:#2a2a2a!important;margin-bottom:.5rem}`;
  document.head.appendChild(css);

  let boton = document.getElementById('instalar');
  if (!boton) {
    boton = document.createElement('button');
    boton.className = 'ca-boton'; boton.type = 'button';
    boton.textContent = '📲 Instalar';
    document.body.appendChild(boton);
  }
  boton.hidden = false;

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; });
  addEventListener('appinstalled', () => { boton.hidden = true; cerrar(); });

  let velo = null;
  function cerrar() { if (velo) { velo.remove(); velo = null; } }
  function guia() {
    let pasos;
    if (iphone) {
      pasos = (dentroDeApp
        ? `<li>Toca <span class="ca-ic">⋯</span> o <span class="ca-ic">🧭</span> y elige <b>Abrir en Safari</b> (o copia el enlace y pégalo en Safari).</li>` : '') +
        `<li>En Safari toca <b>Compartir</b> <span class="ca-ic">⬆️</span> (abajo).</li>
         <li>Baja y toca <b>Agregar a inicio</b> → <b>Agregar</b>.</li>`;
    } else {
      pasos = `<li>Si la abriste desde <b>Telegram, WhatsApp, Instagram o Facebook</b>: toca <span class="ca-ic">⋮</span> arriba a la derecha → <b>Abrir en Chrome</b>.</li>
         <li>En Chrome toca <span class="ca-ic">⋮</span> → <b>Instalar aplicación</b> o <b>Agregar a la pantalla principal</b>.</li>
         <li>Confirma con <b>Instalar</b>. Queda con su ícono, como cualquier app.</li>`;
    }
    velo = document.createElement('div'); velo.className = 'ca-velo';
    velo.innerHTML = `<div class="ca-caja" role="dialog" aria-label="Instalar ${nombre}">
      <h3>📲 Instala ${nombre} en tu celular</h3><ol>${pasos}</ol>
      <button class="ca-copiar" type="button">Copiar enlace</button>
      <button class="ca-ok" type="button">Entendido</button></div>`;
    velo.addEventListener('click', e => { if (e.target === velo) cerrar(); });
    velo.querySelector('.ca-ok').onclick = cerrar;
    velo.querySelector('.ca-copiar').onclick = async ev => {
      try { await navigator.clipboard.writeText(location.href); ev.target.textContent = '✔ Enlace copiado'; }
      catch (e) { ev.target.textContent = location.href; }
    };
    document.body.appendChild(velo);
  }

  boton.addEventListener('click', async () => {
    if (pedido) {
      try {
        await pedido.prompt();
        const r = await pedido.userChoice; pedido = null;
        if (r.outcome === 'accepted') boton.hidden = true;
      } catch (e) { guia(); }
    } else guia();
  });
})();
