/* PROEX Cárnicos — catálogo tipo libro con carrito que envía el pedido por WhatsApp. */
(() => {
  'use strict';

  const CONFIG = {
    whatsapp: '573046356119',          // 304 635 6119
    telefonoVisible: '304 635 6119',
    porPagina: 6,
    clave: 'proex-pedido-v1',
    kalarca: 'https://agenciapublicitariakalarca-tech.github.io/',
  };

  const $ = (s, el = document) => el.querySelector(s);
  const libro = $('#libro');
  const escena = $('#escena');
  const dinero = n => '$' + Math.round(n).toLocaleString('es-CO');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let categorias = [];
  const productos = new Map();      // id → producto
  let paginas = [];                 // [{html, cat}]
  let hojas = [];                   // elementos .hoja
  let vueltas = 0;                  // hojas ya pasadas
  let simple = true;                // una página (celular) o dos (pantalla ancha)
  let carrito = {};                 // id → cantidad

  /* ---------------- cantidades ---------------- */
  const paso = p => (p.unidad === 'kg' ? 0.5 : 1);
  const inicial = p => 1;
  const corta = p => (p.unidad === 'kg' ? 'kg' : p.unidad === 'unidad' ? 'und' : 'paq');
  const verCant = (p, c) => (p.unidad === 'kg' ? String(c).replace('.', ',') + ' kg' : c + ' ' + corta(p));
  const unidadPrecio = p => (p.unidad === 'kg' ? '/kg' : p.unidad === 'unidad' ? '/und' : '/paq x5');

  function guardar() {
    try { localStorage.setItem(CONFIG.clave, JSON.stringify(carrito)); } catch (e) { /* sin almacenamiento */ }
  }
  function cargar() {
    try { carrito = JSON.parse(localStorage.getItem(CONFIG.clave)) || {}; } catch (e) { carrito = {}; }
    for (const id of Object.keys(carrito)) if (!productos.has(id) || !(carrito[id] > 0)) delete carrito[id];
  }

  function cambiar(id, delta) {
    const p = productos.get(id); if (!p) return;
    const antes = carrito[id] || 0;
    let c = antes === 0 && delta > 0 ? inicial(p) : +(antes + delta * paso(p)).toFixed(2);
    if (c <= 0) delete carrito[id]; else carrito[id] = c;
    if (antes === 0 && c > 0) avisar(p.nombre + ' agregado');
    guardar(); pintarProducto(id); pintarCarrito(antes === 0 && c > 0);
  }

  /* ---------------- páginas ---------------- */
  function trocear(lista, max) {
    const n = Math.ceil(lista.length / max), tam = Math.ceil(lista.length / n), out = [];
    for (let i = 0; i < lista.length; i += tam) out.push(lista.slice(i, i + tam));
    return out;
  }

  function controlHTML(p) {
    const c = carrito[p.id] || 0;
    if (!c) return `<button class="agregar" data-accion="mas" data-id="${p.id}">Agregar</button>`;
    return `<div class="paso"><button data-accion="menos" data-id="${p.id}" aria-label="Quitar">−</button>` +
      `<span>${verCant(p, c)}</span><button data-accion="mas" data-id="${p.id}" aria-label="Agregar más">+</button></div>`;
  }

  function tarjeta(p) {
    return `<article class="producto${carrito[p.id] ? ' en-pedido' : ''}" data-producto="${p.id}">
      <div class="foto" style="background-image:url('${p.foto}')" role="img" aria-label="${esc(p.nombre)}"></div>
      <div class="info">
        <h3 title="${esc(p.nombre)}">${esc(p.nombre)}</h3>
        <div class="fila"><span class="precio">${dinero(p.precio)} <small>${unidadPrecio(p)}</small></span>
        <span class="ctrl" data-ctrl="${p.id}">${controlHTML(p)}</span></div>
      </div>
    </article>`;
  }

  const pie = (txt) => `<div class="pagina-pie"><span>PROEX CÁRNICOS S.A.S.</span><span>${txt}</span></div>`;

  function armarPaginas() {
    paginas = [];
    paginas.push({ cat: 'portada', html: `<div class="pagina portada">
      <img src="logo.png" alt="PROEX Cárnicos">
      <div class="kicker">CATÁLOGO COMERCIAL</div>
      <h1>CARNES A TU PUERTA</h1>
      <p class="lema">Tu tienda virtual de carnes en Ibagué.<br>La calidad que llega a tu puerta.</p>
      <div class="cinta">PIDE FÁCIL. RECIBE EN CASA.<small>Pollo · Res · Cerdo · Parrilla y especiales</small></div>
      <p class="pista">Desliza o toca la <b>esquina</b> para pasar la hoja</p>
      <button class="doblez" data-accion="siguiente" aria-label="Pasar la hoja"></button>
    </div>` });

    paginas.push({ cat: 'portada', html: `<div class="pagina info-pag">
      <h2>¿Cómo <em>pedir</em>?</h2>
      <ol class="pasos">
        <li>Pasa las hojas y toca <b>&nbsp;Agregar&nbsp;</b> en lo que quieras.</li>
        <li>Abre <b>&nbsp;Mi pedido&nbsp;</b> y escribe tus datos.</li>
        <li>Envíalo por WhatsApp: confirmamos cantidades y valor.</li>
        <li>Coordinamos la entrega a tu puerta.</li>
      </ol>
      <div class="bloque"><b>Horario de atención</b><span>Lunes a sábado · 6:00 a. m. a 2:00 p. m.</span></div>
      <div class="bloque"><b>Domicilios en Ibagué</b><span>Norte · Centro · Sur · Oriente · Occidente. La ruta y la tarifa se coordinan según el pedido.</span></div>
      <div class="bloque"><b>Para el hogar y para negocios</b><span>Restaurantes, hamburgueserías, comidas rápidas, asaderos, hoteles, cafeterías y carnicerías.</span></div>
      ${pie('100% ONLINE')}
      <button class="doblez" data-accion="siguiente" aria-label="Pasar la hoja"></button>
    </div>` });

    for (const cat of categorias) {
      const trozos = trocear(cat.productos, CONFIG.porPagina);
      trozos.forEach((grupo, i) => {
        const cab = i === 0
          ? `<div class="cab-cat"><img src="logo-chico.png" alt=""><div><small>PORTAFOLIO DE PRODUCTOS</small><h2>${esc(cat.nombre)}</h2></div></div>`
          : `<div class="cab-cat sigue"><div><small>PORTAFOLIO DE PRODUCTOS</small><h2>${esc(cat.nombre)} · ${i + 1}/${trozos.length}</h2></div></div>`;
        paginas.push({ cat: cat.id, html: `<div class="pagina">${cab}
          <div class="rejilla">${grupo.map(tarjeta).join('')}</div>
          ${pie('Precios por ' + (cat.id === 'otros' ? 'kg salvo indicación' : 'kg'))}
          <button class="doblez" data-accion="siguiente" aria-label="Pasar la hoja"></button></div>` });
      });
    }

    paginas.push({ cat: 'final', html: `<div class="pagina info-pag">
      <h2>Abastecemos <em>tu negocio</em></h2>
      <p>En PROEX CÁRNICOS encuentras variedad de productos para el hogar y para negocios que buscan un proveedor confiable: compra fácil, atención cercana y entregas coordinadas en Ibagué.</p>
      <div class="bloque"><b>¿Compras por cantidad?</b><span>Escríbenos con lo que necesitas cada semana y te armamos el pedido para tu restaurante, asadero o negocio.</span></div>
      <div class="bloque"><b>Calidad y variedad</b><span>Pollo, res, cerdo, parrilla y especiales en un solo lugar.</span></div>
      <a class="btn-wa" href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('Hola PROEX, tengo un negocio y quiero cotizar un pedido por cantidad.')}" target="_blank" rel="noopener">${svgWa()} Cotizar para mi negocio</a>
      ${pie('PARA NEGOCIOS')}
    </div>` });

    paginas.push({ cat: 'final', html: `<div class="pagina contra">
      <img src="logo.png" alt="PROEX Cárnicos">
      <h2>¿Necesitas carne?<br>Pídela en PROEX.</h2>
      <p>Calidad, variedad y entrega coordinada.</p>
      <div class="tel">WhatsApp ${CONFIG.telefonoVisible}</div>
      <p>Lunes a sábado · 6:00 a. m. – 2:00 p. m.</p>
      <p>Domicilios en Ibagué · Norte · Centro · Sur · Oriente · Occidente</p>
      <a class="btn-wa" href="https://wa.me/${CONFIG.whatsapp}" target="_blank" rel="noopener">${svgWa()} Escribir por WhatsApp</a>
      <a class="firma" href="${CONFIG.kalarca}" target="_blank" rel="noopener">Página hecha por <b>kalarca</b></a>
    </div>` });
  }

  function svgWa() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.1.1-1.8-.1a16 16 0 0 1-1.7-.6 13 13 0 0 1-5-4.4 5.6 5.6 0 0 1-1.2-3 3.2 3.2 0 0 1 1-2.4 1 1 0 0 1 .8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6a8.8 8.8 0 0 0 1.6 2 8 8 0 0 0 2.4 1.5c.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3a2.4 2.4 0 0 1 0 1.2Z"/></svg>';
  }

  /* ---------------- libro ---------------- */
  function construirLibro(paginaInicial = 0) {
    libro.innerHTML = '';
    libro.classList.toggle('simple', simple);
    hojas = [];
    const porHoja = simple ? 1 : 2;
    for (let i = 0; i < paginas.length; i += porHoja) {
      const h = document.createElement('div');
      h.className = 'hoja';
      h.innerHTML = `<div class="cara frente">${paginas[i].html}</div>` +
        (simple ? '<div class="cara atras dorso"><img src="logo-chico.png" alt=""></div>' : `<div class="cara atras">${paginas[i + 1] ? paginas[i + 1].html : '<div class="pagina vacia"></div>'}</div>`);
      // en la cara de atrás la esquina sirve para volver
      h.querySelectorAll('.cara.atras .doblez').forEach(b => { b.dataset.accion = 'anterior'; b.setAttribute('aria-label', 'Hoja anterior'); });
      libro.appendChild(h); hojas.push(h);
    }
    vueltas = 0;
    const objetivo = Math.min(simple ? paginaInicial : Math.ceil(paginaInicial / 2), maxVueltas());
    for (let i = 0; i < objetivo; i++) hojas[i].classList.add('vuelta');
    vueltas = objetivo;
    ordenar(); actualizar();
  }

  const maxVueltas = () => (simple ? hojas.length - 1 : hojas.length);

  function ordenar() {
    const n = hojas.length;
    hojas.forEach((h, i) => {
      if (h.classList.contains('girando')) return;
      h.style.zIndex = i < vueltas ? i + 1 : 2 * n - i;
      // las hojas que no se ven no reciben toques
      const visible = simple ? i === vueltas : (i === vueltas || i === vueltas - 1);
      h.inert = !visible;
      // las lejanas ni se dibujan: el giro va más fluido en celular
      h.classList.toggle('lejos', i < vueltas - 2 || i > vueltas + 1);
    });
  }

  function girar(h) {
    h.classList.remove('lejos'); h.classList.add('girando'); h.style.zIndex = 9999;
    clearTimeout(h._t);
    h._t = setTimeout(() => { h.classList.remove('girando'); ordenar(); }, libro.classList.contains('rapido') ? 480 : simple ? 640 : 880);
  }

  function siguiente() {
    if (vueltas >= maxVueltas()) return false;
    const h = hojas[vueltas]; vueltas++;
    h.classList.add('vuelta'); girar(h); ordenar(); actualizar(); return true;
  }
  function anterior() {
    if (vueltas <= 0) return false;
    vueltas--; const h = hojas[vueltas];
    h.classList.remove('vuelta'); girar(h); ordenar(); actualizar(); return true;
  }

  function irA(pagina) {
    const objetivo = Math.min(simple ? pagina : Math.ceil(pagina / 2), maxVueltas());
    if (objetivo === vueltas) return;
    libro.classList.add('rapido');
    const paso = () => {
      const seguir = objetivo > vueltas ? siguiente() : anterior();
      if (seguir && vueltas !== objetivo) setTimeout(paso, 110);
      else setTimeout(() => libro.classList.remove('rapido'), 500);
    };
    paso();
  }

  function paginasVisibles() {
    if (simple) return [vueltas];
    return [2 * vueltas - 1, 2 * vueltas].filter(p => p >= 0 && p < paginas.length);
  }

  function actualizar() {
    const vis = paginasVisibles();
    $('#numPagina').textContent = vis.length === 2
      ? `Págs. ${vis[0] + 1}–${vis[1] + 1} de ${paginas.length}`
      : `Pág. ${vis[0] + 1} de ${paginas.length}`;
    $('#anterior').disabled = vueltas <= 0;
    $('#siguiente').disabled = vueltas >= maxVueltas();
    libro.classList.toggle('cerrado', !simple && vueltas === 0);
    libro.classList.toggle('al-final', !simple && vueltas === hojas.length);
    const cat = paginas[vis[vis.length - 1]].cat;
    document.querySelectorAll('#pestanas button').forEach(b => {
      const activa = b.dataset.cat === cat;
      if (activa && !b.classList.contains('activa')) {
        const nav = b.parentElement;
        nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
      }
      b.classList.toggle('activa', activa);
    });
  }

  function pestanas() {
    const nav = $('#pestanas');
    const items = [{ id: 'portada', nombre: 'Inicio' }, ...categorias.map(c => ({ id: c.id, nombre: c.id === 'res' ? 'Res' : c.nombre })), { id: 'final', nombre: 'Negocios' }];
    nav.innerHTML = items.map(c => `<button data-cat="${c.id}">${esc(c.nombre)}</button>`).join('');
    nav.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      irA(paginas.findIndex(p => p.cat === b.dataset.cat));
    });
  }

  /* ---------------- medidas ---------------- */
  function medir() {
    const W = escena.clientWidth - 12, H = escena.clientHeight - 12, r = 0.68;
    const nuevoSimple = W < 720 || W / H < 1.2;
    let pw = nuevoSimple ? Math.min(W, H * r) : Math.min(W / 2, H * r);
    pw = Math.max(240, Math.floor(pw));
    document.documentElement.style.setProperty('--pw', pw + 'px');
    document.documentElement.style.setProperty('--ph', Math.floor(pw / r) + 'px');
    if (nuevoSimple !== simple || !hojas.length) {
      const primera = hojas.length ? paginasVisibles()[0] : 0;
      simple = nuevoSimple; construirLibro(primera);
    }
  }

  /* ---------------- gestos ---------------- */
  let x0 = null, y0 = 0, movio = false;
  escena.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; movio = false; });
  escena.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 12) movio = true; });
  escena.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? siguiente : anterior)();
  });
  escena.addEventListener('pointercancel', () => { x0 = null; });

  libro.addEventListener('click', e => {
    const b = e.target.closest('[data-accion]'); if (!b) return;
    if (movio) { movio = false; return; }
    const a = b.dataset.accion;
    if (a === 'siguiente') siguiente();
    else if (a === 'anterior') anterior();
    else if (a === 'mas') cambiar(b.dataset.id, 1);
    else if (a === 'menos') cambiar(b.dataset.id, -1);
  });
  $('#siguiente').addEventListener('click', siguiente);
  $('#anterior').addEventListener('click', anterior);
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') siguiente();
    if (e.key === 'ArrowLeft') anterior();
    if (e.key === 'Escape') cerrarCarrito();
  });

  /* ---------------- carrito ---------------- */
  function pintarProducto(id) {
    const p = productos.get(id);
    document.querySelectorAll(`[data-ctrl="${id}"]`).forEach(el => { el.innerHTML = controlHTML(p); });
    document.querySelectorAll(`[data-producto="${id}"]`).forEach(el => el.classList.toggle('en-pedido', !!carrito[id]));
    // las páginas guardan su HTML para cuando el libro se reconstruye
    paginas.forEach(pg => {
      if (!pg.html.includes(`data-ctrl="${id}"`)) return;
      const t = document.createElement('div'); t.innerHTML = pg.html;
      t.querySelectorAll(`[data-ctrl="${id}"]`).forEach(el => { el.innerHTML = controlHTML(p); });
      t.querySelectorAll(`[data-producto="${id}"]`).forEach(el => el.classList.toggle('en-pedido', !!carrito[id]));
      pg.html = t.innerHTML;
    });
  }

  function total() {
    let t = 0;
    for (const [id, c] of Object.entries(carrito)) t += productos.get(id).precio * c;
    return t;
  }

  function pintarCarrito(salto) {
    const ids = Object.keys(carrito);
    const cont = $('#contador');
    cont.hidden = !ids.length; cont.textContent = ids.length;
    if (salto) { cont.classList.remove('salta'); void cont.offsetWidth; cont.classList.add('salta'); }
    $('#resumen').hidden = !ids.length || $('#carrito').classList.contains('abierto');
    document.body.classList.toggle('con-pedido', !!ids.length);
    $('#resumenTexto').textContent = `${ids.length} producto${ids.length === 1 ? '' : 's'} · ${dinero(total())}`;
    $('#vacio').hidden = !!ids.length;
    $('#totales').hidden = !ids.length;
    $('#datos').hidden = !ids.length;
    $('#subtotal').textContent = dinero(total());
    $('#lineas').innerHTML = ids.map(id => {
      const p = productos.get(id), c = carrito[id];
      return `<li><img src="${p.foto}" alt=""><div class="ln-info"><b>${esc(p.nombre)}</b><span>${dinero(p.precio)} ${unidadPrecio(p)}</span></div>
        <div class="ln-der"><span class="ln-total">${dinero(p.precio * c)}</span>
        <div class="paso"><button data-accion="menos" data-id="${id}" aria-label="Quitar">−</button><span>${verCant(p, c)}</span><button data-accion="mas" data-id="${id}" aria-label="Agregar más">+</button></div></div></li>`;
    }).join('');
  }

  $('#lineas').addEventListener('click', e => {
    const b = e.target.closest('[data-accion]'); if (!b) return;
    cambiar(b.dataset.id, b.dataset.accion === 'mas' ? 1 : -1);
  });

  function abrirCarrito() {
    $('#carrito').classList.add('abierto'); $('#carrito').setAttribute('aria-hidden', 'false');
    $('#velo').hidden = false; $('#resumen').hidden = true; avisoHorario();
  }
  function cerrarCarrito() {
    $('#carrito').classList.remove('abierto'); $('#carrito').setAttribute('aria-hidden', 'true');
    $('#velo').hidden = true; pintarCarrito();
  }
  $('#abrirCarrito').addEventListener('click', abrirCarrito);
  $('#resumen').addEventListener('click', abrirCarrito);
  $('#cerrarCarrito').addEventListener('click', cerrarCarrito);
  $('#velo').addEventListener('click', cerrarCarrito);

  function horaBogota() {
    const f = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', weekday: 'short', hour: 'numeric', hour12: false });
    const partes = Object.fromEntries(f.formatToParts(new Date()).map(p => [p.type, p.value]));
    return { dia: partes.weekday, hora: parseInt(partes.hour, 10) };
  }
  function avisoHorario() {
    const { dia, hora } = horaBogota();
    const fuera = /dom/i.test(dia) || hora < 6 || hora >= 14;
    const el = $('#horarioAviso');
    el.hidden = !fuera;
    if (fuera) el.textContent = 'Ahora estamos fuera de horario. Puedes enviar tu pedido igual: te respondemos desde las 6:00 a. m. (lunes a sábado).';
  }

  // datos del cliente recordados en este celular
  const form = $('#datos');
  try {
    const d = JSON.parse(localStorage.getItem(CONFIG.clave + '-datos')) || {};
    for (const [k, v] of Object.entries(d)) if (form.elements[k]) form.elements[k].value = v;
  } catch (e) { /* nada */ }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    try { localStorage.setItem(CONFIG.clave + '-datos', JSON.stringify(d)); } catch (err) { /* nada */ }
    const lineas = Object.entries(carrito).map(([id, c]) => {
      const p = productos.get(id);
      return `• ${verCant(p, c)} de ${p.nombre} — ${dinero(p.precio * c)}`;
    });
    const msg = [
      'Hola PROEX 👋, quiero hacer este pedido:', '',
      ...lineas, '',
      `Subtotal aproximado: ${dinero(total())} (sin domicilio)`, '',
      `Nombre: ${d.nombre}`,
      `Dirección: ${d.direccion}`,
      `Barrio: ${d.barrio}`,
      '', '(Pedido hecho desde el catálogo en línea)',
    ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
    avisar('Abriendo WhatsApp…');
    mostrarVaciar();
  });

  function mostrarVaciar() {
    if ($('#vaciar')) return;
    const b = document.createElement('button');
    b.id = 'vaciar'; b.type = 'button'; b.className = 'agregar';
    b.style.cssText = 'font-size:.85rem;padding:.6rem 1rem;margin-top:.4rem;align-self:center;background:#2a2a2a;color:#eee';
    b.textContent = 'Ya lo envié: vaciar el pedido';
    b.addEventListener('click', () => {
      const ids = Object.keys(carrito); carrito = {}; guardar();
      ids.forEach(pintarProducto); pintarCarrito(); b.remove(); cerrarCarrito();
    });
    form.appendChild(b);
  }

  let tAviso;
  function avisar(t, ms = 1600) {
    const a = $('#aviso'); a.textContent = t; a.classList.add('ver');
    clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), ms);
  }

  /* ---------------- como app (instalable y sin señal) ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const yaInstalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const btnInstalar = $('#instalar');
  let pedidoInstalar = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); pedidoInstalar = e; if (!yaInstalada) btnInstalar.hidden = false;
  });
  const esIPhone = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (esIPhone && !yaInstalada) btnInstalar.hidden = false;
  btnInstalar.addEventListener('click', async () => {
    if (pedidoInstalar) {
      pedidoInstalar.prompt();
      const r = await pedidoInstalar.userChoice; pedidoInstalar = null;
      if (r.outcome === 'accepted') btnInstalar.hidden = true;
    } else if (esIPhone) {
      avisar('Toca Compartir ⬆️ y luego «Agregar a inicio»', 4500);
    }
  });
  window.addEventListener('appinstalled', () => { btnInstalar.hidden = true; avisar('¡Listo! PROEX quedó en tu pantalla de inicio'); });

  /* ---------------- inicio ---------------- */
  fetch('productos.json').then(r => r.json()).then(data => {
    categorias = data;
    for (const c of categorias) for (const p of c.productos) productos.set(p.id, p);
    cargar(); armarPaginas(); pestanas(); medir(); pintarCarrito();
    let tm; window.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(medir, 150); });
    const m = location.hash.match(/^#(pollo|res|cerdo|otros)$/);
    if (m) setTimeout(() => irA(paginas.findIndex(p => p.cat === m[1])), 400);
  }).catch(() => {
    libro.innerHTML = '<p style="padding:2rem;text-align:center">No se pudo cargar el catálogo. Escríbenos por WhatsApp al ' + CONFIG.telefonoVisible + '.</p>';
  });
})();
