// Historiales: cierres de caja y tomas de inventario.
// Extraído de src/main.jsx: mismo JSX; recibe por props lo que usa del POS.
import React, { Suspense } from 'react';
import ModalHistorialCierres from './ModalHistorialCierres.jsx';
import { HistorialInventario } from '../pos/perezosos.js';
import { FiltroFechasRapido, PestanasModal } from '../pos/componentes.jsx';

export default function VentanasHistoriales({
  abrirHistorialDelDia, abrirTomaInventario, bodegaId, cargandoHistorialInventario,
  cargarHistorialInventarioPorRango, etiquetaDiaHistorial, fechaFinHistInventario, fechaInicioHistInventario,
  historialInventarioAgrupado, historialInventarioBusqueda, historialInventarioSoloDif, listaCajeros,
  modalHistorialCierres, modalHistorialInventario, notificar, sbClient, setFechaFinHistInventario,
  setFechaInicioHistInventario, setHistorialInventarioBusqueda, setHistorialInventarioSoloDif,
  setModalHistorialCierres, setModalHistorialInventario
}) {
  return (
    <>
      {/* La frontera de carga queda siempre montada: así, al pasar de Ventas a Cierres (en una transición) la ventana
          actual sigue a la vista hasta que la otra esté lista, en vez de dejar un instante la pantalla de venta. */}
      <Suspense fallback={null}>
        {modalHistorialCierres && (
          <ModalHistorialCierres
            {...{ abrirHistorialDelDia, bodegaId, etiquetaDiaHistorial, notificar, sbClient }}
            cerrar={() => setModalHistorialCierres(false)}
          />
        )}
      </Suspense>

      {/* Modal: Historial de Toma de Inventario -- comparar, producto por
          producto, si un día cuadró contra el sistema y otro no. */}
      {modalHistorialInventario && (
        <Suspense fallback={null}>
          <HistorialInventario
            FiltroFechasRapido={FiltroFechasRapido}
            PestanasModal={PestanasModal}
            abrirTomaInventario={abrirTomaInventario}
            cargandoHistorialInventario={cargandoHistorialInventario}
            cargarHistorialInventarioPorRango={cargarHistorialInventarioPorRango}
            fechaFinHistInventario={fechaFinHistInventario}
            fechaInicioHistInventario={fechaInicioHistInventario}
            historialInventarioAgrupado={historialInventarioAgrupado}
            historialInventarioBusqueda={historialInventarioBusqueda}
            historialInventarioSoloDif={historialInventarioSoloDif}
            listaCajeros={listaCajeros}
            modalHistorialInventario={modalHistorialInventario}
            setFechaFinHistInventario={setFechaFinHistInventario}
            setFechaInicioHistInventario={setFechaInicioHistInventario}
            setHistorialInventarioBusqueda={setHistorialInventarioBusqueda}
            setHistorialInventarioSoloDif={setHistorialInventarioSoloDif}
            setModalHistorialInventario={setModalHistorialInventario}
          />
        </Suspense>
      )}
    </>
  );
}
