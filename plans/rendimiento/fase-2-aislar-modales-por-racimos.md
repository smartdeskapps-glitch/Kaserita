# Fase 2 — Aislar el estado de los modales, un "racimo" por commit

- **Status**: TODO (no ejecutar sin pasar la puerta)
- **Commit base**: 1a96c78
- **Puerta**: (a) la Fase 0/1 no bastó y la medición señala un modal concreto, **o** (b) se decide hacerlo por
  **mantenibilidad** de `main.jsx` (no por velocidad). Decide cuál de las dos es **antes** de empezar y escríbelo en el commit.
- **Riesgo**: medio por racimo (se mueve dónde vive el estado; hay que cuidar el orden de los hooks y las funciones que otros
  módulos llaman).
- **Alcance**: un racimo por commit; se puede parar en cualquier momento sin dejar nada a medias.

## Problema

Hoy **todo el estado de todos los modales vive en `PosApp`**: ≈ 261 `useState` en `src/main.jsx` (líneas ≈ 106-1007). Cada
vez que alguien escribe una letra dentro de un modal (por ejemplo, un campo de "Mi link de pedidos"), cambia un estado de
`PosApp` y **se redibuja todo el POS**, aunque el catálogo y el carrito no tengan nada que ver.

`node scripts/analizar-estado.cjs "$PWD"` muestra que el estado ya está agrupado en **racimos de 3 archivos** (el modal, su
ventana contenedora y su hook `use*`), y que **79 de los 261** estados los usan como máximo 2 archivos aparte de `main.jsx`.
Esos son los candidatos más seguros. En cambio, **50 estados se comparten entre ≥ 4 archivos** (entre ellos `carrito`,
`productos`, `sesion`, `busqueda`, `turnoActivo`, `cajeroSeleccionado`, `combos`) y **deben quedarse en `PosApp`**.

### Los racimos mayores (datos del análisis)

| # | Racimo (modal + ventana + hook) | Estados | Miembros (línea de declaración en `main.jsx`) |
|---|---|---|---|
| 1 | `DeliveryModal.jsx` + `VentanasAdministracion.jsx` + `usePedidosDelivery.jsx` | 17 | `modalDelivery@413`, `slugDelivery@414`, `deliveryHabilitado@415`, `logoUrlDelivery@416`, `subiendoLogoDelivery@417`, `telefonoDeliveryEditar@418`, `direccionDelivery@419`, `puntoDelivery@420`, `horarioDelivery@429`, `guardandoDelivery@430`, `domicilioHabilitado@433`, `costoEnvioDelivery@434`, `pedidoMinimoDelivery@435`, `zonaRepartoDelivery@436`, `whatsappRepartidor@437`, `resumenAvisos@439`, `enviandoAviso@440` |
| 2 | `EntradaMercaderia.jsx` + `VentanasProductos.jsx` + `useEntradaMercaderia.js` | 12 | `modalEntradaMercaderia@796`, `compraCabecera@797`, `compraItems@798`, `compraItemTemp@799`, `nuevoProductoInlineCompra@802`, `guardandoProductoInlineCompra@803`, `busquedaCompra@807`, `filtroCompra@808`, `resaltadoCompra@809`, `idsNuevosCompra@810`, `guardandoEntrada@811`, `entradaRegistrada@812` |
| 3 | `DashboardVentas.jsx` + `VentanasReportes.jsx` + `useDashboard.js` | 10 | `modalDashboard@827`, `combosVendidos@837`, `diasAnioRango@839`, `cargandoDashboard@840`, `fechaInicioDash@841`, `fechaFinDash@842`, `clientesDeuda@843`, `proveedoresDeudaDash@844`, `diasAnioDash@849`, `mesCalendario@855` |
| 4 | `CombosModal.jsx` + `VentanasProductos.jsx` + `useCombos.js` | 9 | `cargandoCombos@298`, `modalCombos@299`, `formCombo@307`, `guardandoCombo@308`, `busquedaProductoCombo@309`, `filtroCombos@313`, `busquedaCombos@314`, `formComboOriginal@315`, `resaltadoProductoCombo@316` |
| 5 | `HistorialCierres.jsx` + `VentanasHistoriales.jsx` + `useCajaYCobro.js` | 8 | `modalHistorialCierres@470`, `cierresCaja@471`, `cargandoCierres@472`, `fechaInicioCierres@473`, `atajoCierres@474`, `soloConDiferenciaCierres@475`, `cierreDetalle@476`, `fechaFinCierres@477` |

(Hay más: `GestionCajeros`, `FiadosModal`, `HistorialInventario`… con 6 estados cada uno; el script los lista con `--detalle`.)

**Cuidado con el racimo 4 (Combos)**: `useCombos.js` **no es solo del modal**. Contiene también el filtrado del catálogo
(`productosFiltrados`, `limiteGrid`, `busquedaDiferida`, `cantidadEnCarritoPorProducto`…) que usa la pantalla principal.
Ese racimo se debe **dividir** (modal vs. catálogo) y no mover entero; déjalo para el final.

## Objetivo

Que el estado privado de un modal viva **dentro del componente del modal**, que solo existe mientras está abierto. Así
escribir en él no redibuja el POS, y `main.jsx` se acorta.

## Procedimiento por racimo (un commit cada uno)

Ejemplo con el racimo 3 (Dashboard), el más acotado de los grandes; el resto se hace igual.

1. **Inventario**: `node scripts/analizar-estado.cjs "$PWD" --detalle` y localiza el racimo. Para cada estado, anota qué
   archivos lo usan. Si alguno lo usa **otro módulo** (por ejemplo, un `modalX` que abre el menú), ese se queda en
   `PosApp`; en el racimo 3 se queda `modalDashboard` (lo abre el menú «Más»).
2. **Crear el contenedor**: un componente nuevo (`src/pantallas/ModalDashboard.jsx`) que:
   - recibe solo lo compartido (por ejemplo `sbClient`, `bodegaId`, `esAdmin`, `notificar`, `cerrar`);
   - **llama dentro** al hook `useDashboard` (hoy se llama en `main.jsx:1553`);
   - renderiza `DashboardVentas` con lo que devuelve el hook.
3. **Mover los `useState` del racimo** de `main.jsx` al interior de `useDashboard` (el hook los declara él mismo) y quitarlos
   de la lista de argumentos y de las props.
4. **Cambiar cómo se llama desde fuera**: lo que hoy es `abrirDashboard()` (carga datos y abre) pasa a ser "poner
   `modalDashboard` en `true`"; el contenedor carga los datos al montarse con un `useEffect`.
5. En `main.jsx` quedan solo `const [modalDashboard, setModalDashboard] = useState(false)` y
   `{modalDashboard && <ModalDashboard … />}`; se elimina el resto de la plomería.
6. **Orden de hooks**: los comentarios de los `use*` dicen "mismo código, mismo orden de hooks". Un hook que antes se llamaba
   siempre en `PosApp` y ahora se llama dentro de un componente condicional **cambia cuándo se ejecutan sus efectos**
   (por ejemplo, listeners o intervalos que corrían siempre). Revisa los `useEffect` del hook: si alguno debe seguir activo
   con el modal cerrado, **ese trozo se queda** en `PosApp` (o en otro hook) y no se mueve.
7. Pasar toda la **verificación**.

## Qué se gana (y qué no)

- **Se gana**: escribir en un modal ya no redibuja el POS; `main.jsx` pierde ≈ 1 línea por estado más la plomería
  (hooks, argumentos, props) — del orden de 40–60 líneas por racimo mediano.
- **No se gana** un POS notablemente más rápido en uso normal: la medición de hoy muestra 3 ms por interacción. La mejora
  de velocidad solo se notaría en los modales con formularios largos (Entrada de mercadería con muchos ítems, Delivery).

## Salida si, aun así, hace falta más

Si tras la Fase 1 y 2 el **carrito** (20 archivos lo usan) sigue siendo el cuello de botella, la única vía restante es sacar
`carrito` a un almacén externo con `useSyncExternalStore` y selectores. **Es la parte más delicada del POS (cobro, stock,
fiados)**: no se hace sin una medición que la exija y sin ampliar antes la red de seguridad con pruebas de venta.

## Boundaries

- Do NOT mover estados compartidos (`carrito`, `productos`, `sesion`, `busqueda`, `turnoActivo`, `cajeroSeleccionado`, …).
- Do NOT cambiar lógica, textos ni estilos: es un movimiento de código; el HTML dibujado debe salir **IGUAL**.
- Do NOT tocar más de un racimo por commit, ni mezclarlo con otras mejoras.
- Do NOT mover el racimo 4 (Combos) entero: contiene el filtrado del catálogo.
- If `comparar-render.cjs` marca **DISTINTO** o `humo-pos.cjs` marca **FALLA**, **revertir el commit** y no continuar con el
  siguiente racimo hasta entender la causa.

## Verificación (después de cada racimo)

- **Mecánico**: `npm run lint` (0 errores; un nombre sin definir aquí es el fallo más probable), `npm test`,
  `npm run build`, `node scripts/humo-pos.cjs` (sin "FALLA") y
  `node scripts/comparar-render.cjs /tmp/dist-antes dist` (**todo IGUAL**; actualiza `/tmp/dist-antes` tras cada racimo aceptado).
- **A mano**: abrir y cerrar el modal varias veces, que cargue sus datos al abrir, que guarde, y que el resto del POS
  siga funcionando mientras está abierto; la lista de comprobación de la Fase 0 (Paso D.4).
- **Hecho cuando**: `grep -c "useState(" src/main.jsx` baja en el número de estados movidos, el modal funciona igual y la
  medición de "teclear dentro del modal" (Fase 0, Bloque 4) mejora o queda igual.
