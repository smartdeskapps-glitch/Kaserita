// Sección del POS extraída de src/main.jsx (hook): mismo código, mismo orden de
// hooks. Recibe lo que usa del resto del POS y devuelve lo que el resto usa.
// (El Dashboard de Ventas vive aparte: ./useDashboardModal.js.)
import { mensajeError, exportarExcel } from './utilidades.js';

export default function useDashboard({
  busqueda, cargarProductos, catalogoDemoRef, clienteActual, esModoDemo, fechaFinHistorial,
  fechaInicioHistorial, notificar, pedirConfirmacion, pedirTexto, sbClient,
  setClienteActual, setClientesLista, setVentasDelDia, ventasDelDia, ventasDemoRef
}) {
  const exportarVentasExcel = () => {
    const filas = ventasDelDia.map((v) => ({
      Boleta: v.nro_boleta,
      Fecha: new Date(v.fecha_hora).toLocaleString('es-PE'),
      Cliente: v.clientes?.nombre_completo || 'Desconocido',
      'Medio de pago': v.medio_pago,
      Total: Number(v.total_venta),
      Utilidad: Number(v.utilidad_total || 0),
      Estado: v.anulada ? 'Anulada' : 'Válida'
    }));
    exportarExcel(`Ventas_${fechaInicioHistorial}_a_${fechaFinHistorial}.xlsx`, filas, 'Ventas');
  };

  const anularVentaHoy = async (venta) => {
    if (venta.anulada) return;
    const ok = await pedirConfirmacion({
      titulo: 'Anular boleta',
      mensaje: `¿Estás seguro de ANULAR la boleta ${venta.nro_boleta} por S/ ${Number(venta.total_venta).toFixed(2)}? Esta acción no se puede deshacer.`,
      textoBoton: 'Sí, anular',
      peligroso: true
    });
    if (!ok) return;

    const motivoIngresado = await pedirTexto({
      titulo: 'Motivo de la anulación',
      mensaje: 'Opcional.',
      placeholder: 'Ej: Cliente se arrepintió',
      textoBoton: 'Anular boleta'
    });
    const motivo = (motivoIngresado || '').trim() || 'Sin motivo especificado';

    try {
      if (esModoDemo) {
        // Todo en memoria, igual que el resto del Modo Demo: nada de esto
        // debe tocar Supabase de verdad.
        if (venta.medio_pago === 'CREDITO' && venta.cliente_id) {
          setClientesLista((prev) => prev.map((c) => (c.id === venta.cliente_id
            ? { ...c, saldo_actual: Math.max(0, (Number(c.saldo_actual) || 0) - Number(venta.total_venta)) }
            : c)));
          if (clienteActual?.id === venta.cliente_id) {
            setClienteActual((prev) => (prev ? { ...prev, saldo_actual: Math.max(0, (Number(prev.saldo_actual) || 0) - Number(venta.total_venta)) } : prev));
          }
        }
        if (catalogoDemoRef.current) {
          const repuestoPorId = new Map((venta.ventas_detalle || [])
            .filter((d) => d.producto_id)
            .map((d) => [d.producto_id, Number(d.unidades_stock ?? d.cantidad)]));
          catalogoDemoRef.current = catalogoDemoRef.current.map((p) => (repuestoPorId.has(p.id)
            ? { ...p, stock_actual: (Number(p.stock_actual) || 0) + repuestoPorId.get(p.id) }
            : p));
        }
        ventasDemoRef.current = ventasDemoRef.current.map((v) => (v.id === venta.id ? { ...v, anulada: true, motivo_anulacion: motivo } : v));
      } else if (sbClient) {
        // Camino nuevo: boleta + deuda + stock en UNA transacción
        // (anular_venta, ver anular_venta_atomica.sql). Si la función aún no
        // existe en Supabase, sigue el camino de siempre (paso a paso).
        const { data: anulada, error: errAnulada } = await sbClient.rpc('anular_venta', {
          p_venta_id: String(venta.id),
          p_motivo: motivo
        });
        const faltaAnular = !!errAnulada && (errAnulada.code === 'PGRST202' || /could not find the function/i.test(errAnulada.message || ''));
        if (errAnulada && !faltaAnular) throw errAnulada;
        if (!errAnulada && anulada?.ya_anulada) {
          notificar(`La boleta ${venta.nro_boleta} ya estaba anulada.`, 'info');
        }
        if (faltaAnular) {
        // Si la venta era a crédito, revertir la deuda del cliente antes de anular
        // (ajuste atómico: no se pisa con otra venta/pago simultáneo al mismo cliente).
        if (venta.medio_pago === 'CREDITO' && venta.cliente_id) {
          const { error: errSaldo } = await sbClient.rpc('ajustar_saldo_cliente', {
            p_cliente_id: venta.cliente_id,
            p_delta: -Number(venta.total_venta)
          });
          if (errSaldo) throw new Error('No se pudo revertir la deuda del cliente.');
        }

        // Soft-delete: se marca como anulada en vez de borrarla, para conservar el historial
        const { error: errAnular } = await sbClient
          .from('ventas')
          .update({ anulada: true, motivo_anulacion: motivo })
          .eq('id', venta.id);
        if (errAnular) throw errAnular;

        // Reponer el stock de los productos de esta venta (ajuste atómico).
        // Usa unidades_stock (lo que de verdad se descontó, en unidades
        // base) en vez de "cantidad" -- si la línea era un pack, cantidad
        // son packs, no unidades. Si es una venta vieja sin esa columna
        // (previa a esta función), cae de vuelta a cantidad.
        await Promise.all((venta.ventas_detalle || [])
          .filter((d) => d.producto_id)
          .map((d) => sbClient.rpc('ajustar_stock', { p_producto_id: d.producto_id, p_delta: Number(d.unidades_stock ?? d.cantidad) }))
        );
        }
      }
      setVentasDelDia(prev => prev.map(v => v.id === venta.id ? { ...v, anulada: true, motivo_anulacion: motivo } : v));
      cargarProductos(busqueda); // refresca el stock repuesto en el catálogo
      notificar(`Boleta ${venta.nro_boleta} anulada correctamente.`, 'info');
    } catch (err) {
      notificar(mensajeError(err, 'Error al anular'), 'error');
    }
  };

  return { anularVentaHoy, exportarVentasExcel };
}
