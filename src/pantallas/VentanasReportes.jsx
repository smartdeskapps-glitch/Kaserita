// Ventanas de reportes: Dashboard, Historial de ventas y Cierre de caja.
// Extraído de src/main.jsx: mismo JSX; recibe por props lo que usa del POS.
import React, { Suspense } from 'react';
import ModalDashboard from './ModalDashboard.jsx';
import { HistorialVentas, CierreCaja } from '../pos/perezosos.js';
import { formatoSoles, montoResumen, montoCorto, etiquetaCuandoTurno } from '../pos/utilidades.js';
import { FiltroFechasRapido, VariacionPct, ContadorEfectivo, DesgloseMediosPago } from '../pos/componentes.jsx';

export default function VentanasReportes({
  abrirHistorialCierres, anularVentaHoy, arqueoEsperado, atajoHistorial, bodegaId, busquedaBoletaHistorial,
  cajeroSeleccionado, cambiarConteo, cargandoHistorial, cargarHistorialPorRango, clientesLista, combos,
  confirmarCierreConArqueo, conteoAbierto, conteoEfectivo, elegirAtajoHistorial, enviarBoletaWhatsApp,
  esAdmin, esModoDemo, etiquetaDiaHistorial, exportarVentasExcel, fechaFinHistorial, fechaInicioHistorial,
  limiteHistorial, menuVentaHistorial, modalCierreCaja, modalDashboard, modalHistorial, montoConteoEfectivo,
  nombreClienteHistorial, notificar, productos, resumenCierre, sbClient, setBusquedaBoletaHistorial,
  setConteoAbierto, setConteoEfectivo, setFechaFinHistorial, setFechaInicioHistorial, setLimiteHistorial,
  setMenuVentaHistorial, setModalCierreCaja, setModalDashboard, setModalHistorial, setMontoConteoEfectivo,
  setReciboReimpresion, setResumenCierre, setVentaDetalleHistorial, turnoActivo, ventaDetalleHistorial,
  ventasDelDia, ventasDemoRef, vuelto
}) {
  return (
    <>
      {modalDashboard && (
        <ModalDashboard
          {...{ bodegaId, clientesLista, combos, esModoDemo, notificar, productos, sbClient, ventasDemoRef }}
          cerrar={() => setModalDashboard(false)}
          {...{ formatoSoles, montoResumen, montoCorto, FiltroFechasRapido, VariacionPct }}
        />
      )}

      {modalHistorial && (
        <Suspense fallback={null}>
          <HistorialVentas
            abrirHistorialCierres={abrirHistorialCierres}
            anularVentaHoy={anularVentaHoy}
            atajoHistorial={atajoHistorial}
            busquedaBoletaHistorial={busquedaBoletaHistorial}
            cargandoHistorial={cargandoHistorial}
            cargarHistorialPorRango={cargarHistorialPorRango}
            elegirAtajoHistorial={elegirAtajoHistorial}
            enviarBoletaWhatsApp={enviarBoletaWhatsApp}
            esAdmin={esAdmin}
            etiquetaDiaHistorial={etiquetaDiaHistorial}
            exportarVentasExcel={exportarVentasExcel}
            fechaFinHistorial={fechaFinHistorial}
            fechaInicioHistorial={fechaInicioHistorial}
            formatoSoles={formatoSoles}
            limiteHistorial={limiteHistorial}
            menuVentaHistorial={menuVentaHistorial}
            modalHistorial={modalHistorial}
            nombreClienteHistorial={nombreClienteHistorial}
            productos={productos}
            setBusquedaBoletaHistorial={setBusquedaBoletaHistorial}
            setFechaFinHistorial={setFechaFinHistorial}
            setFechaInicioHistorial={setFechaInicioHistorial}
            setLimiteHistorial={setLimiteHistorial}
            setMenuVentaHistorial={setMenuVentaHistorial}
            setModalHistorial={setModalHistorial}
            setReciboReimpresion={setReciboReimpresion}
            setVentaDetalleHistorial={setVentaDetalleHistorial}
            ventaDetalleHistorial={ventaDetalleHistorial}
            ventasDelDia={ventasDelDia}
          />
        </Suspense>
      )}

      {(modalCierreCaja || resumenCierre) && (
        <Suspense fallback={null}>
          <CierreCaja
            abrirHistorialCierres={abrirHistorialCierres}
            arqueoEsperado={arqueoEsperado}
            cajeroSeleccionado={cajeroSeleccionado}
            cambiarConteo={cambiarConteo}
            confirmarCierreConArqueo={confirmarCierreConArqueo}
            conteoAbierto={conteoAbierto}
            conteoEfectivo={conteoEfectivo}
            modalCierreCaja={modalCierreCaja}
            montoConteoEfectivo={montoConteoEfectivo}
            resumenCierre={resumenCierre}
            setConteoAbierto={setConteoAbierto}
            setConteoEfectivo={setConteoEfectivo}
            setModalCierreCaja={setModalCierreCaja}
            setMontoConteoEfectivo={setMontoConteoEfectivo}
            setResumenCierre={setResumenCierre}
            turnoActivo={turnoActivo}
            ContadorEfectivo={ContadorEfectivo}
            DesgloseMediosPago={DesgloseMediosPago}
            etiquetaCuandoTurno={etiquetaCuandoTurno}
            vuelto={vuelto}
          />
        </Suspense>
      )}
    </>
  );
}
