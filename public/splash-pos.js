// Momento en que arrancó el splash -- el panel de marca del login toma
// este dato para "adelantar" su propia animación de fondo (ver
// kgSyncDelayRef más abajo en el componente) y que las manchas de color
// no den un salto de posición justo cuando el splash desaparece.
window.__kgSplashT0 = performance.now();

(function () {
  var el = document.getElementById('splash-kaserita');
  if (!el) return;
  // Pestaña en segundo plano: se pausan las animaciones del splash.
  document.addEventListener('visibilitychange', function () {
    el.classList.toggle('splash-pausado', document.hidden);
  });
  // Nombre de la bodega de la última sesión (copia local que guarda la app). Sin copia
  // (primera visita o sesión cerrada) la línea simplemente no aparece.
  try {
    var copia = JSON.parse(localStorage.getItem('kz_sesion_ultima') || 'null');
    var nombre = copia && copia.bodega && copia.bodega.nombre;
    var linea = document.getElementById('splash-bodega');
    if (linea && typeof nombre === 'string' && nombre.trim()) {
      linea.textContent = nombre.trim().slice(0, 40);
      linea.hidden = false;
    }
  } catch (e) { /* sin almacenamiento o dato dañado: se sigue sin nombre */ }
  // Si tarda más de 4 s el pie cambia de frase (una sola línea, sin avisos aparte).
  setTimeout(function () { el.classList.add('splash-lento'); }, 4000);
})();

// La app (src/main.jsx) llama a esta función cuando ya sabe qué pantalla
// mostrar. IMPORTANTE: si se quita, el splash no se retira nunca (main.jsx
// tiene un respaldo, pero esta es la vía normal).
window.ocultarSplashKaserita = function () {
  const el = document.getElementById('splash-kaserita');
  if (!el) return;
  // Se desvanece (con un leve acercamiento, ver .splash-oculto en pos.html) y
  // recién entonces se quita del DOM.
  el.classList.add('splash-oculto');
  setTimeout(() => el.remove(), 350);
};
// Salvavidas: si algo tarda demasiado en cargar, el splash no se queda
// pegado para siempre.
setTimeout(() => window.ocultarSplashKaserita(), 8000);
