// Medición del POS en un teléfono real, sin cables ni ordenador (Fase 0, Paso A del plan de rendimiento,
// plans/rendimiento/). Se usa como marcador (bookmarklet): ver scripts/medir-telefono.bookmarklet.txt y
// plans/rendimiento/medir-en-telefono.md.
//
// Qué hace: mide, por cada paso que elijas, el tiempo del MANEJADOR de cada toque o tecla (JavaScript +
// render síncrono de React: un oyente en captura antes de React y otro en burbuja después), y el
// "peor evento hasta pintar" (API Event Timing, si el navegador la tiene). Muestra los resultados en una
// cajita sobre el POS y los copia como tabla. NO envía nada a ningún sitio ni modifica datos.
//
// Reglas para que funcione como marcador (una sola línea):
//  - sin comentarios con //, sin el carácter %, sin #, y todo en ASCII.
(function () {
  if (window.__kzMedir) { window.__kzMedir.mostrar(); return; }
  var PASOS = [
    ['1 Buscador', 'Escribe leche en el buscador, letra por letra (5 letras). Borralo y repite 2 veces.'],
    ['2 Tocar productos', 'Toca 8 productos distintos. Si se abre una ventana de cantidad (por kilo), cierrala con Cancelar.'],
    ['3 Carrito grande', 'Llena el carrito (unas 25 lineas) y luego toca 8 productos mas.'],
    ['4 Menu Mas', 'Abre y cierra el menu Mas 5 veces.'],
    ['5 Cobro', 'Toca Cobrar y luego Exacto; vuelve con Volver al carrito. Repite 3 veces. NO toques Cobrar e imprimir boleta.'],
    ['6 Ventana con formulario', 'Menu Mas, Entrada de Mercaderia. Escribe 10 letras en Proveedor, borralas y cierra sin guardar.']
  ];
  var datos = {}, pintado = {}, actual = -1, minimizado = false, st = {};
  var tarjetasAlInstalar = document.querySelectorAll('.kc-pos').length;
  function etq() { return actual < 0 ? '' : PASOS[actual][0]; }
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  function fmt(n) { return (Math.round(n * 10) / 10).toString(); }

  function dentro(e) { return st.caja && st.caja.contains(e.target); }
  ['click', 'input', 'keydown'].forEach(function (t) {
    window.addEventListener(t, function (e) { e.__kz0 = performance.now(); }, true);
    window.addEventListener(t, function (e) {
      if (e.__kz0 === undefined || actual < 0 || dentro(e)) return;
      var k = etq();
      (datos[k] = datos[k] || { accion: [], tecla: [] })[t === 'keydown' ? 'tecla' : 'accion'].push(performance.now() - e.__kz0);
      pintar();
    }, false);
  });
  try {
    new PerformanceObserver(function (l) {
      var k = etq(); if (!k) return;
      l.getEntries().forEach(function (e) { if (e.target && st.caja && st.caja.contains(e.target)) return; pintado[k] = Math.max(pintado[k] || 0, e.duration); });
      pintar();
    }).observe({ type: 'event', durationThreshold: 16 });
  } catch (err) {}

  function filaPaso(i) {
    var k = PASOS[i][0], d = datos[k];
    if (!d || !d.accion.length) return [k, 0, '-', '-', pintado[k] ? Math.round(pintado[k]) : '-'];
    return [k, d.accion.length, fmt(mediana(d.accion)), fmt(Math.max.apply(null, d.accion)), pintado[k] ? Math.round(pintado[k]) : '-'];
  }
  function texto() {
    var l = ['Dispositivo: ' + navigator.userAgent, 'Nucleos CPU: ' + (navigator.hardwareConcurrency || '?') + ' | RAM: ' + (navigator.deviceMemory || '?') + ' GB | pantalla: ' + screen.width + 'x' + screen.height,
      'Tarjetas de producto dibujadas al instalar el marcador: ' + tarjetasAlInstalar + ' (el POS dibuja de 60 en 60)',
      '', '| Paso | n | Mediana del manejador (ms) | Max del manejador (ms) | Peor evento hasta pintar (ms) |', '|---|---|---|---|---|'];
    for (var i = 0; i < PASOS.length; i++) l.push('| ' + filaPaso(i).join(' | ') + ' |');
    return l.join('\n');
  }

  function crear(tag, css, txt) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (txt) e.textContent = txt; return e; }
  function boton(txt, fn, css) {
    var b = crear('button', 'font:inherit;padding:5px 8px;margin:2px;border:0;border-radius:8px;background:rgb(70,70,110);color:rgb(255,255,255);' + (css || ''), txt);
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  var CAJA = 'position:fixed;z-index:2147483647;font:12px/1.35 system-ui,sans-serif;color:rgb(255,255,255);background:rgba(20,20,34,0.94);border-radius:12px;padding:8px;box-shadow:0 4px 18px rgba(0,0,0,0.45);';
  st.caja = crear('div', CAJA);
  document.body.appendChild(st.caja);

  function pintar() {
    var c = st.caja; while (c.firstChild) c.removeChild(c.firstChild);
    if (minimizado) {
      c.style.cssText = CAJA + 'left:6px;bottom:90px;padding:6px 10px;border-radius:20px;';
      var f = actual < 0 ? null : filaPaso(actual);
      c.appendChild(boton(actual < 0 ? 'Medir POS (toca)' : 'Paso ' + (actual + 1) + ': n=' + f[1] + ' med ' + f[2] + ' ms (toca)', function () { minimizado = false; pintar(); }, 'background:transparent;'));
      return;
    }
    c.style.cssText = CAJA + 'left:6px;right:6px;top:6px;max-height:60vh;overflow:auto;';
    var cab = crear('div', 'display:flex;justify-content:space-between;align-items:center;');
    cab.appendChild(crear('b', '', 'Medir POS - elige un paso'));
    var der = crear('span');
    der.appendChild(boton('Cerrar', function () { st.caja.remove(); delete window.__kzMedir; }));
    cab.appendChild(der); c.appendChild(cab);
    var fila = crear('div', 'margin-top:4px;');
    PASOS.forEach(function (p, i) { fila.appendChild(boton(p[0], function () { actual = i; pintar(); }, i === actual ? 'background:rgb(60,140,90);' : '')); });
    c.appendChild(fila);
    if (actual >= 0) {
      c.appendChild(crear('div', 'margin:6px 2px;padding:6px;border-radius:8px;background:rgba(255,255,255,0.1);', PASOS[actual][1]));
      var fl = filaPaso(actual);
      c.appendChild(crear('div', 'margin:2px;', 'Ahora: n=' + fl[1] + ' | mediana ' + fl[2] + ' ms | max ' + fl[3] + ' ms | peor hasta pintar ' + fl[4] + ' ms'));
      c.appendChild(boton('Listo: voy a medir (minimiza)', function () { minimizado = true; pintar(); }, 'background:rgb(60,140,90);margin-top:6px;'));
    }
    var pie = crear('div', 'margin-top:8px;');
    pie.appendChild(boton('Copiar resultados', function () {
      var t = texto();
      var fin = function () { avisar('Copiado'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fin, function () { ver(t); }); else ver(t);
    }));
    pie.appendChild(boton('Ver texto', function () { ver(texto()); }));
    pie.appendChild(boton('Reiniciar todo', function () { datos = {}; pintado = {}; pintar(); }, 'background:rgb(140,60,60);'));
    c.appendChild(pie);
    st.msg = crear('div', 'margin:4px 2px;opacity:0.85;'); c.appendChild(st.msg);
  }
  function avisar(t) { if (st.msg) st.msg.textContent = t; }
  function ver(t) {
    var ta = crear('textarea', 'width:88vw;height:30vh;margin-top:6px;font:11px monospace;', t);
    st.caja.appendChild(ta); ta.focus(); ta.select();
    avisar('Manten pulsado el texto y elige Copiar.');
  }
  window.__kzMedir = { mostrar: function () { minimizado = false; if (!st.caja.parentNode) document.body.appendChild(st.caja); pintar(); }, texto: texto, elegir: function (i) { actual = i; pintar(); } };
  pintar();
})();
