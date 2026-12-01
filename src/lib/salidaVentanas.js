// Salida animada de las ventanas (modales) sin tocar cada una.
// Todas las ventanas llevan la clase `kz-velo` en su capa de fondo (entrada: ver src/index.css) y React las
// desmonta de golpe al cerrar. Aquí se mira el DOM: cuando una capa `.kz-velo` desaparece, se deja una copia
// inerte (sin clics, sin ids, fuera del lector de pantalla) que hace la animación de salida y se quita sola.
// Además cada ventana que aparece recibe role="dialog" y, al cerrarse, el foco vuelve a quien la abrió.

const CAPA = '.kz-velo';
const MARGEN_MS = 450; // por si `animationend` no llega (pestaña oculta, sin animación)

const abiertas = new WeakMap(); // capa -> elemento que tenía el foco al abrirse
// Último elemento con foco fuera de una ventana. Se guarda aparte porque, cuando el observador se entera de que
// apareció una ventana, React ya le dio el foco a su campo (autoFocus) y `document.activeElement` ya no sirve.
let focoFuera = null;

function alAparecer(capa) {
  if (capa.hasAttribute('data-sale')) return;
  abiertas.set(capa, focoFuera);
  if (!capa.hasAttribute('role')) capa.setAttribute('role', 'dialog');
  if (!capa.hasAttribute('aria-modal')) capa.setAttribute('aria-modal', 'true');
  if (!capa.hasAttribute('aria-label') && !capa.hasAttribute('aria-labelledby')) {
    const titulo = capa.querySelector('h1, h2, h3, h4');
    const texto = titulo && titulo.textContent && titulo.textContent.trim();
    if (texto) capa.setAttribute('aria-label', texto);
  }
}

function alDesaparecer(capa, padre) {
  if (capa.hasAttribute('data-sale')) return;
  const copia = capa.cloneNode(true);
  copia.setAttribute('data-sale', '');
  copia.setAttribute('inert', '');
  copia.setAttribute('aria-hidden', 'true');
  copia.removeAttribute('id');
  copia.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  padre.appendChild(copia);

  let quitada = false;
  const quitar = () => {
    if (quitada) return;
    quitada = true;
    copia.remove();
  };
  copia.addEventListener('animationend', (e) => { if (e.target === copia) quitar(); });
  setTimeout(quitar, MARGEN_MS);

  // El foco vuelve al botón que abrió la ventana, si el navegador lo dejó en el aire.
  const antes = abiertas.get(capa);
  if (antes && antes.isConnected && (!document.activeElement || document.activeElement === document.body)) {
    antes.focus({ preventScroll: true });
  }
}

export function activarSalidaVentanas() {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return () => {};
  const observador = new MutationObserver((registros) => {
    for (const r of registros) {
      for (const n of r.addedNodes) {
        if (n.nodeType === 1 && n.matches(CAPA)) alAparecer(n);
      }
      for (const n of r.removedNodes) {
        if (n.nodeType === 1 && n.matches(CAPA) && r.target.isConnected) alDesaparecer(n, r.target);
      }
    }
  });
  const alEnfocar = (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && !t.closest(CAPA)) focoFuera = t;
  };
  document.addEventListener('focusin', alEnfocar, true);
  observador.observe(document.body, { childList: true, subtree: true });
  return () => { observador.disconnect(); document.removeEventListener('focusin', alEnfocar, true); };
}
