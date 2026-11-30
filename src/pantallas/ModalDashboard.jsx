// Contenedor del Dashboard de Ventas: se monta al abrirlo y se desmonta al cerrarlo. Su estado
// (rango, resúmenes, calendario) vive en useDashboardModal, no en PosApp.
import React, { Suspense } from 'react';
import { DashboardVentas } from '../pos/perezosos.js';
import useDashboardModal from '../pos/useDashboardModal.js';

export default function ModalDashboard({
  bodegaId, cerrar, clientesLista, combos, esModoDemo, notificar, productos, sbClient, ventasDemoRef,
  formatoSoles, montoResumen, montoCorto, FiltroFechasRapido, VariacionPct
}) {
  const d = useDashboardModal({ bodegaId, clientesLista, combos, esModoDemo, notificar, sbClient, ventasDemoRef });
  return (
    <Suspense fallback={null}>
      <DashboardVentas
        cargandoDashboard={d.cargandoDashboard}
        cargarDashboard={d.cargarDashboard}
        clientesDeuda={d.clientesDeuda}
        combosVendidos={d.combosVendidos}
        dashStats={d.dashStats}
        diaCalendarioSel={d.diaCalendarioSel}
        diasAnioDash={d.diasAnioDash}
        diasAnioRango={d.diasAnioRango}
        exportarDashboardExcel={d.exportarDashboardExcel}
        fechaFinDash={d.fechaFinDash}
        fechaInicioDash={d.fechaInicioDash}
        horaResaltada={d.horaResaltada}
        mesResaltado={d.mesResaltado}
        mesCalendario={d.mesCalendario}
        pestanaDiaCal={d.pestanaDiaCal}
        productos={productos}
        proveedoresDeudaDash={d.proveedoresDeudaDash}
        setDiaCalendarioSel={d.setDiaCalendarioSel}
        setFechaFinDash={d.setFechaFinDash}
        setFechaInicioDash={d.setFechaInicioDash}
        setHoraResaltada={d.setHoraResaltada}
        setMesCalendario={d.setMesCalendario}
        setMesResaltado={d.setMesResaltado}
        setModalDashboard={(v) => { if (!v) cerrar(); }}
        setPestanaDiaCal={d.setPestanaDiaCal}
        formatoSoles={formatoSoles}
        montoResumen={montoResumen}
        montoCorto={montoCorto}
        FiltroFechasRapido={FiltroFechasRapido}
        VariacionPct={VariacionPct}
      />
    </Suspense>
  );
}
