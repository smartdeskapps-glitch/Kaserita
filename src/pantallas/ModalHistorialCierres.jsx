// Contenedor del Historial de cierres: se monta al abrirlo y se desmonta al cerrarlo. Su estado
// (rango, atajo, detalle) vive en useHistorialCierres, no en PosApp.
import React, { Suspense } from 'react';
import { HistorialCierres } from '../pos/perezosos.js';
import useHistorialCierres from '../pos/useHistorialCierres.js';
import { formatoSoles } from '../pos/utilidades.js';

export default function ModalHistorialCierres({
  abrirHistorialDelDia, bodegaId, cerrar, etiquetaDiaHistorial, notificar, sbClient
}) {
  const h = useHistorialCierres({ bodegaId, notificar, sbClient });
  return (
    <Suspense fallback={null}>
      <HistorialCierres
        abrirHistorialDelDia={abrirHistorialDelDia}
        atajoCierres={h.atajoCierres}
        cargandoCierres={h.cargandoCierres}
        cargarHistorialCierresPorRango={h.cargarHistorialCierresPorRango}
        cierreDetalle={h.cierreDetalle}
        cierresCaja={h.cierresCaja}
        elegirAtajoCierres={h.elegirAtajoCierres}
        etiquetaDiaHistorial={etiquetaDiaHistorial}
        fechaFinCierres={h.fechaFinCierres}
        fechaInicioCierres={h.fechaInicioCierres}
        formatoSoles={formatoSoles}
        modalHistorialCierres
        setCierreDetalle={h.setCierreDetalle}
        setFechaFinCierres={h.setFechaFinCierres}
        setFechaInicioCierres={h.setFechaInicioCierres}
        setModalHistorialCierres={(v) => { if (!v) cerrar(); }}
        setSoloConDiferenciaCierres={h.setSoloConDiferenciaCierres}
        soloConDiferenciaCierres={h.soloConDiferenciaCierres}
      />
    </Suspense>
  );
}
