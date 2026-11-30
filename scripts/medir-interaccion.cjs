// Mide cuánto tarda el POS en responder a interacciones frecuentes (Fase 0 del plan de rendimiento,
// plans/rendimiento/). Abre la app compilada en "Bodega Demo" (sin tocar Supabase), puede frenar la CPU
// para imitar un teléfono modesto y reporta, por interacción, el tiempo del MANEJADOR del evento
// (JavaScript + render síncrono de React), que es lo que un refactor de main.jsx podría cambiar.
//
//   npm run build && node scripts/medir-interaccion.cjs [dist] [--cpu=6] [--rep=12]
//
// - Mide con un oyente en fase de captura (antes de React) y otro en burbuja (después de que React
//   ya procesó y renderizó el evento): la diferencia es el tiempo del manejador. No incluye
//   estilo, layout ni pintado: eso depende del navegador y no de cómo está escrito main.jsx.
// - Los eventos son reales (entrada simulada por el protocolo del navegador, isTrusted).
// - Requiere Playwright con Chromium (ver plans/rendimiento/fase-0-medir-y-red-de-seguridad.md).
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const root = args.find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'dist');
const opt = (n, def) => { const a = args.find(x => x.startsWith('--' + n + '=')); return a ? Number(a.split('=')[1]) : def; };
const CPU = opt('cpu', 1), REP = opt('rep', 12);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };

const srv = http.createServer((q, r) => {
  let u = q.url.split('?')[0]; if (u === '/pos') u = '/pos.html';
  const f = path.join(root, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(4220, async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 850 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/supabase\.co|googleapis|gstatic|cdnjs|pixabay/, r => r.abort());
  await p.addInitScript(() => {
    const DEMO = 'a0000000-0000-0000-0000-000000000001';
    localStorage.setItem('sb-hzmrsbeamtbloudmxjrp-auth-token', JSON.stringify({ access_token: 'x', token_type: 'bearer', refresh_token: 'r', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', aud: 'authenticated', role: 'authenticated' } }));
    localStorage.setItem('kz_sesion_ultima', JSON.stringify({ usuario: { id: 'us1', auth_id: 'u1', bodega_id: DEMO, nombre: 'Dueño Demo', rol: 'dueno', activo: true }, bodega: { id: DEMO, nombre: 'Bodega Demo', activa: true, slug: 'bodega-demo', delivery_permitido: true } }));
    // Oyente en captura (antes de React) y en burbuja (después): la diferencia es el tiempo del manejador.
    window.__m = { etiqueta: '', datos: {} };
    ['click', 'input', 'keydown'].forEach(t => {
      window.addEventListener(t, e => { e.__t0 = performance.now(); }, true);
      window.addEventListener(t, e => {
        if (e.__t0 === undefined) return;
        const k = window.__m.etiqueta + ' | ' + t;
        (window.__m.datos[k] = window.__m.datos[k] || []).push(performance.now() - e.__t0);
      }, false);
    });
  });
  const cdp = await ctx.newCDPSession(p);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await p.goto('http://localhost:4220/pos');
  await p.waitForSelector('input[placeholder*="scanea"]', { timeout: 90000 });
  await p.waitForTimeout(1500);

  const etiqueta = n => p.evaluate(x => { window.__m.etiqueta = x; }, n);
  const BUSCADOR = 'input[placeholder*="scanea"]';
  const tarjetas = p.locator('.kp, .kc.kc-pos');
  const nTarjetas = await tarjetas.count();
  const fallos = [];
  const bloque = async (nombre, fn) => { try { await fn(); } catch (e) { fallos.push(nombre + ': ' + e.message.split('\n')[0]); } };

  // 1) Buscador: teclas reales, una a una.
  await bloque('buscador', async () => {
    await etiqueta('1 buscador (escribir una tecla)');
    for (let i = 0; i < Math.max(2, REP / 6); i++) { await p.click(BUSCADOR); await p.keyboard.type('leche', { delay: 80 }); await p.fill(BUSCADOR, ''); }
  });
  // Tocar una tarjeta. Los productos "por kilo" abren un modal de cantidad (se cierra con "Cancelar";
  // Escape no sirve) y es un caso distinto: su clic se mide con etiqueta propia para no mezclarlo con
  // los toques normales, y el clic de "Cancelar" no se cuenta.
  const ETQ_KILO = '2b tocar producto POR KILO (abre el modal de cantidad)';
  const tocar = async (i, etq) => {
    const esKilo = /\(kg\)/i.test(await tarjetas.nth(i).innerText());
    if (esKilo) await etiqueta(ETQ_KILO);
    await tarjetas.nth(i).click(); await p.waitForTimeout(40);
    const cancelar = p.getByRole('button', { name: 'Cancelar', exact: true });
    if (await cancelar.count() && await cancelar.first().isVisible()) { await etiqueta('(cerrar modal)'); await cancelar.first().click(); await p.waitForTimeout(40); }
    if (esKilo) await etiqueta(etq);
  };
  // 2) Tocar un producto con el carrito casi vacío.
  await bloque('tocar producto', async () => {
    const etq2 = '2 tocar producto (carrito casi vacio)';
    await etiqueta(etq2);
    for (let i = 0; i < Math.min(REP, nTarjetas); i++) await tocar(i, etq2);
  });
  // 3) Carrito grande: añadir el resto de productos y volver a medir.
  await bloque('carrito grande', async () => {
    await etiqueta('(armar carrito grande)');
    for (let i = Math.min(REP, nTarjetas); i < nTarjetas; i++) await tocar(i, '(armar carrito grande)');
    const lineas = await p.evaluate(() => (document.body.innerText.match(/(\d+) ítems?/) || [])[1]);
    const etq3 = '3 tocar producto (carrito de ' + lineas + ' lineas)';
    await etiqueta(etq3);
    for (let i = 0; i < REP; i++) await tocar(i % nTarjetas, etq3);
  });
  // 4) Escribir dentro de modales con formularios, con el carrito grande ya cargado (el estado de cada modal vive en PosApp). Va ANTES de abrir turno: el panel de cobro y la pestana de cajeros dejan tapados los botones.
  const abrirOpcion = async (texto) => {
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(250); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(250);
    await p.locator('button[aria-label="Menú"]').first().click(); await p.waitForTimeout(300);
    const inp = p.locator('input[placeholder="Buscar una opción..."]').first(); await inp.fill(texto); await p.waitForTimeout(150); await inp.press('Enter'); await p.waitForTimeout(1000);
  };
  // [etiqueta, opción del menú, texto con el que empieza el placeholder del campo donde se escribe]
  for (const [n, op, ph] of [
    ['6 escribir en "Entrada de mercaderia" (proveedor)', 'Entrada de Mercadería', 'Ej: Distribuidora'],
    ['7 escribir en "Registrar productos" (nombre)', 'Registrar Productos', 'Ej: Leche Gloria'],
    ['8 escribir en "Combos" (buscar combo)', 'Combos', 'Buscar combo'],
  ]) {
    await bloque(n, async () => {
      await abrirOpcion(op);
      const campo = p.locator('input[placeholder^="' + ph + '"]:visible').first();
      await etiqueta('(abrir campo)'); await campo.click();
      await etiqueta(n); await p.keyboard.type('abcdefghij', { delay: 80 });
      // Se deja el campo vacío: con texto sin guardar, Escape pide confirmación y el modal sigue abierto.
      await etiqueta('(limpiar campo)'); await campo.fill(''); await p.waitForTimeout(200);
    });
  }
  // 5) Abrir turno (necesario para cobrar y para el resto de pantallas).
  await bloque('abrir turno', async () => {
    await etiqueta('(abrir turno)');
    await p.getByRole('button', { name: /Abrir Turno/ }).first().click(); await p.waitForTimeout(600);
    await p.getByText('Agregar a alguien que no está en la lista').click(); await p.waitForTimeout(400);
    const ins = p.locator('input:visible'); await ins.nth(0).fill('Cajera Prueba'); await ins.nth(1).fill('12345678');
    await p.getByRole('button', { name: 'Agregar', exact: true }).click(); await p.waitForTimeout(600);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.getByRole('button', { name: /Abrir Turno/ }).first().click(); await p.waitForTimeout(600);
    await p.getByRole('button', { name: /Cajera Prueba/ }).first().click();
    await p.getByRole('button', { name: 'Abrir turno', exact: true }).last().click(); await p.waitForTimeout(1000);
  });
  // 6) Menú «Más» y cobro.
  await bloque('menu', async () => {
    await etiqueta('4 abrir menu Mas');
    for (let i = 0; i < REP / 2; i++) { await p.locator('button[aria-label="Menú"]').first().click(); await p.waitForTimeout(350); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  });
  await bloque('cobro', async () => {
    await etiqueta('5 abrir cobro y tocar "Exacto"');
    await p.getByRole('button', { name: 'Cobrar', exact: true }).click(); await p.waitForTimeout(500);
    await p.getByRole('button', { name: 'Exacto', exact: true }).click(); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  });

  const datos = await p.evaluate(() => window.__m.datos);
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const p95 = a => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };
  console.log('\n# Medición del manejador (JS + render de React) — CPU ' + CPU + '× — ' + nTarjetas + ' productos de demostración\n');
  console.log('| Interacción (evento) | n | Mediana (ms) | P95 (ms) | Máx (ms) |\n|---|---|---|---|---|');
  for (const k of Object.keys(datos).filter(k => !k.startsWith('(')).sort()) {
    const a = datos[k]; if (a.length < 2) continue;
    console.log('| ' + k + ' | ' + a.length + ' | ' + med(a).toFixed(1) + ' | ' + p95(a).toFixed(1) + ' | ' + Math.max(...a).toFixed(1) + ' |');
  }
  if (fallos.length) console.log('\nBloques que no se pudieron medir:\n- ' + fallos.join('\n- '));
  if (errs.length) console.log('\nErrores de JavaScript durante la medición:\n- ' + errs.slice(0, 5).join('\n- '));
  await b.close(); srv.close(); process.exit(0);
});
