// Hook del modal Historial de cierres de caja: es dueño de su estado (rango, atajo, filtro, detalle).
// Solo existe mientras el modal está abierto (ver src/pantallas/ModalHistorialCierres.jsx).
// Mismo código que estaba en src/pos/useCajaYCobro.js.
import { useEffect, useState } from 'react';
import { mensajeError } from './utilidades.js';
import { fechaHoyISO, fechaISOLocal } from '../PanelAdminCompartido.jsx';

const rangoInicial = () => {
  const hace30dias = new Date();
  hace30dias.setDate(hace30dias.getDate() - 29);
  return { desde: fechaISOLocal(hace30dias), hasta: fechaHoyISO() };
};

export default function useHistorialCierres({ bodegaId, notificar, sbClient }) {
  const [rango] = useState(rangoInicial);
  const [cierresCaja, setCierresCaja] = useState([]);
  const [cargandoCierres, setCargandoCierres] = useState(true);
  const [fechaInicioCierres, setFechaInicioCierres] = useState(rango.desde);
  const [atajoCierres, setAtajoCierres] = useState('30dias'); // hoy | 7dias | 30dias | fechas
  const [soloConDiferenciaCierres, setSoloConDiferenciaCierres] = useState(false);
  const [cierreDetalle, setCierreDetalle] = useState(null); // turno cuyo detalle se ve
  const [fechaFinCierres, setFechaFinCierres] = useState(rango.hasta);

  // Historial de turnos ya cerrados (arqueos pasados).
  const cargarHistorialCierresPorRango = async (desde, hasta) => {
    if (!sbClient || !bodegaId) { setCargandoCierres(false); return; }
    setCargandoCierres(true);
    try {
      const inicio = new Date(`${desde}T00:00:00`);
      const fin = new Date(`${hasta}T23:59:59.999`);
      const { data, error } = await sbClient
        .from('turnos_caja')
        .select('*, cajeros(nombre)')
        .eq('bodega_id', bodegaId)
        .not('fecha_cierre', 'is', null)
        .gte('fecha_cierre', inicio.toISOString())
        .lte('fecha_cierre', fin.toISOString())
        .order('fecha_cierre', { ascending: false })
        .limit(200);
      if (error) throw error;
      setCierresCaja(data || []);
    } catch (err) {
      notificar(mensajeError(err, 'No se pudo cargar el historial de cierres'), 'error');
    } finally {
      setCargandoCierres(false);
    }
  };

  // Al abrir (el componente se monta): últimos 30 días.
  useEffect(() => { cargarHistorialCierresPorRango(fechaInicioCierres, fechaFinCierres); }, []);

  // Atajos de fecha del historial de cierres: Hoy, 7 días, 30 días o fechas a elección.
  const elegirAtajoCierres = (id) => {
    setAtajoCierres(id);
    setCierreDetalle(null);
    if (id === 'fechas') return;
    const hoy = new Date();
    const hasta = fechaISOLocal(hoy);
    const atras = new Date(hoy);
    atras.setDate(atras.getDate() - (id === 'hoy' ? 0 : id === '7dias' ? 6 : 29));
    const desde = fechaISOLocal(atras);
    setFechaInicioCierres(desde);
    setFechaFinCierres(hasta);
    cargarHistorialCierresPorRango(desde, hasta);
  };

  return {
    atajoCierres, cargandoCierres, cargarHistorialCierresPorRango, cierreDetalle, cierresCaja,
    elegirAtajoCierres, fechaFinCierres, fechaInicioCierres, setCierreDetalle, setFechaFinCierres,
    setFechaInicioCierres, setSoloConDiferenciaCierres, soloConDiferenciaCierres
  };
}
