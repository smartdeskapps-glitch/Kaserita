import { describe, it, expect, vi } from 'vitest';
// (Es una función normal con closures, sin hooks de React: se importa con otro nombre para
// que la regla de hooks del lint no la confunda con un hook llamado fuera de un componente.)
import armarCreditoCliente from './useCreditoCliente.js';

// Cliente de Supabase simulado: el insert falla con el error indicado y la búsqueda del
// cliente existente devuelve lo que se le pida.
const armar = ({ errorInsert, existente = null, errorBusqueda = null }) => {
  const sbClient = {
    from: () => ({
      insert: () => ({ select: () => ({ single: async () => ({ data: null, error: errorInsert }) }) }),
      select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => {
        if (errorBusqueda) throw errorBusqueda;
        return { data: existente, error: null };
      } }) }) }),
    }),
  };
  const llamadas = {
    notificar: vi.fn(), setClienteActual: vi.fn(), setDniCliente: vi.fn(),
    setModalNuevoCliente: vi.fn(), setFormCliente: vi.fn(),
  };
  const noop = () => {};
  const { handleGuardarNuevoCliente } = armarCreditoCliente({
    bodegaId: 'b1', desconocidoCacheRef: { current: null }, enLinea: true, esModoDemo: false,
    formCliente: { dni: '12345678', nombre: 'Ana Pérez', telefono: '', correo: '', limiteCredito: '300.00' },
    modalCobrarDeudas: false, notificar: llamadas.notificar, sbClient,
    setBoletasDeudor: noop, setBoletasDeudores: noop, setBusquedaDeudores: noop,
    setCargandoDeudores: noop, setClienteActual: llamadas.setClienteActual, setClienteEditando: noop,
    setClientesLista: noop, setDeudorSeleccionado: noop, setDniCliente: llamadas.setDniCliente,
    setFiltroDeudores: noop, setFormCliente: llamadas.setFormCliente, setModalCobrarDeudas: noop,
    setModalNuevoCliente: llamadas.setModalNuevoCliente, setOrdenDeudores: noop,
    setPagoRegistrado: noop, setPagosRecientes: noop,
  });
  return { handleGuardarNuevoCliente, llamadas };
};

const evento = { preventDefault: () => {} };

describe('crear cliente con un documento repetido (23505)', () => {
  it('avisa con claridad y selecciona al cliente que ya existía', async () => {
    const existente = { id: 'c1', dni: '12345678', nombre_completo: 'Ana P.' };
    const { handleGuardarNuevoCliente, llamadas } = armar({ errorInsert: { code: '23505', message: 'duplicate key value' }, existente });
    await handleGuardarNuevoCliente(evento);
    expect(llamadas.setClienteActual).toHaveBeenCalledWith(existente);
    expect(llamadas.setDniCliente).toHaveBeenCalledWith('12345678');
    expect(llamadas.setModalNuevoCliente).toHaveBeenCalledWith(false);
    const [texto, tipo] = llamadas.notificar.mock.calls[0];
    expect(tipo).toBe('info');
    expect(texto).toContain('Ana P.');
    expect(texto).not.toMatch(/conexi/i);
  });

  it('si no logra encontrarlo, dice que ya existe (sin hablar de conexión)', async () => {
    const { handleGuardarNuevoCliente, llamadas } = armar({ errorInsert: { code: '23505' }, existente: null });
    await handleGuardarNuevoCliente(evento);
    expect(llamadas.setClienteActual).not.toHaveBeenCalled();
    expect(llamadas.notificar).toHaveBeenCalledWith('Ya existe un cliente con ese documento.', 'error');
  });

  it('si la búsqueda falla, igual avisa que ya existe', async () => {
    const { handleGuardarNuevoCliente, llamadas } = armar({ errorInsert: { code: '23505' }, errorBusqueda: new Error('red') });
    await handleGuardarNuevoCliente(evento);
    expect(llamadas.notificar).toHaveBeenCalledWith('Ya existe un cliente con ese documento.', 'error');
  });

  it('otros errores siguen con el mensaje genérico de siempre', async () => {
    const { handleGuardarNuevoCliente, llamadas } = armar({ errorInsert: { code: '42501', message: 'permission denied for table clientes' } });
    await handleGuardarNuevoCliente(evento);
    expect(llamadas.setClienteActual).not.toHaveBeenCalled();
    const [texto, tipo] = llamadas.notificar.mock.calls[0];
    expect(tipo).toBe('error');
    expect(texto).toMatch(/No se pudo completar la acción/);
  });
});
