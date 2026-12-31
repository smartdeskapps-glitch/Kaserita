// Contenedor de Entrada de Mercadería: se monta al abrirlo y se desmonta al cerrarlo. Su estado
// (cabecera, líneas, buscador) vive en useEntradaMercaderia, no en PosApp.
import React, { Suspense, useEffect } from 'react';
import { EntradaMercaderia } from '../pos/perezosos.js';
import useEntradaMercaderia from '../pos/useEntradaMercaderia.js';

export default function ModalEntradaMercaderia({
  bodegaId, buscarProductoPorCodigo, cajeroSeleccionado, cargarProductos, catalogoDemoInicial,
  catalogoDemoRef, categoriasDB, cerrar, cierreRef, esModoDemo, notificar, pedirConfirmacion,
  productos, proveedoresLista, refrescarProductosPorId, sbClient, setMetodoForzado, setModalEscaner,
  setModoEscaner, setProductos, setProveedoresLista, tarde
}) {
  const e = useEntradaMercaderia({
    bodegaId, cajeroSeleccionado, cargarProductos, catalogoDemoInicial, catalogoDemoRef,
    categoriasDB, cerrar, esModoDemo, notificar, pedirConfirmacion, productos,
    proveedoresLista, refrescarProductosPorId, sbClient, setProductos, setProveedoresLista
  });
  // Escape / botón Atrás del celular: PosApp llama a este cierre (con aviso si hay algo sin confirmar).
  const cierre = e.entradaRegistrada ? e.cerrarModalEntradaMercaderia : e.pedirCerrarEntrada;
  useEffect(() => {
    cierreRef.current = cierre;
    return () => { cierreRef.current = null; };
  });
  // El lector de códigos (useLectores) agrega productos a la entrada a través de `tarde`.
  useEffect(() => {
    tarde.elegirProductoEntrada = e.elegirProductoEntrada;
    return () => { delete tarde.elegirProductoEntrada; };
  });
  return (
    <Suspense fallback={null}>
      <EntradaMercaderia
        abrirProductoNuevoEntrada={e.abrirProductoNuevoEntrada}
        agregarItemEntradaMercaderia={e.agregarItemEntradaMercaderia}
        anularEntrada={e.anularEntrada}
        anulandoCompraId={e.anulandoCompraId}
        buscarProductoPorCodigo={buscarProductoPorCodigo}
        busquedaCompra={e.busquedaCompra}
        busquedaHistorial={e.busquedaHistorial}
        cambiarTipoEntrada={e.cambiarTipoEntrada}
        cambiarVistaEntrada={e.cambiarVistaEntrada}
        cancelarEdicionEntrada={e.cancelarEdicionEntrada}
        cargandoHistorial={e.cargandoHistorial}
        categoriasDB={categoriasDB}
        cerrarModalEntradaMercaderia={e.cerrarModalEntradaMercaderia}
        compraCabecera={e.compraCabecera}
        compraItemTemp={e.compraItemTemp}
        compraItems={e.compraItems}
        crearProductoInlineCompra={e.crearProductoInlineCompra}
        editandoCompra={e.editandoCompra}
        editarLineaEntrada={e.editarLineaEntrada}
        elegirProductoEntrada={e.elegirProductoEntrada}
        entradaRegistrada={e.entradaRegistrada}
        estadoHistorial={e.estadoHistorial}
        filtroCompra={e.filtroCompra}
        guardandoEntrada={e.guardandoEntrada}
        guardandoProductoInlineCompra={e.guardandoProductoInlineCompra}
        guardarEntradaMercaderia={e.guardarEntradaMercaderia}
        historialEntradas={e.historialEntradas}
        idsNuevosCompra={e.idsNuevosCompra}
        iniciarEdicionEntrada={e.iniciarEdicionEntrada}
        modalEntradaMercaderia
        nuevoProductoInlineCompra={e.nuevoProductoInlineCompra}
        pedirCerrarEntrada={e.pedirCerrarEntrada}
        productos={productos}
        proveedoresLista={proveedoresLista}
        quitarItemEntradaMercaderia={e.quitarItemEntradaMercaderia}
        resaltadoCompra={e.resaltadoCompra}
        setBusquedaCompra={e.setBusquedaCompra}
        setBusquedaHistorial={e.setBusquedaHistorial}
        setCompraCabecera={e.setCompraCabecera}
        setCompraItemTemp={e.setCompraItemTemp}
        setEntradaRegistrada={e.setEntradaRegistrada}
        setEstadoHistorial={e.setEstadoHistorial}
        setFiltroCompra={e.setFiltroCompra}
        setMetodoForzado={setMetodoForzado}
        setModalEscaner={setModalEscaner}
        setModoEscaner={setModoEscaner}
        setNuevoProductoInlineCompra={e.setNuevoProductoInlineCompra}
        setResaltadoCompra={e.setResaltadoCompra}
        vistaEntrada={e.vistaEntrada}
      />
    </Suspense>
  );
}
