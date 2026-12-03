import React, { startTransition } from 'react';
import VentanaModulo from './VentanaModulo.jsx';
import { iniciales } from './lib/nombres.js';

// Modal separado de main.jsx: se carga al abrirlo (React.lazy). El estado y las acciones
// siguen en PosApp: aquí solo se dibuja lo que recibe por props.
export default function HistorialCierres({
  abrirHistorialDelDia,
  atajoCierres,
  cargandoCierres,
  cargarHistorialCierresPorRango,
  cierreDetalle,
  cierresCaja,
  elegirAtajoCierres,
  etiquetaDiaHistorial,
  fechaFinCierres,
  fechaInicioCierres,
  formatoSoles,
  modalHistorialCierres,
  setCierreDetalle,
  setFechaFinCierres,
  setFechaInicioCierres,
  setModalHistorialCierres,
  setSoloConDiferenciaCierres,
  soloConDiferenciaCierres,
}) {
  return (
    <>
              {/* Modal: Historial de Cierres de Caja */}
              {/* Modal: Historial de cierres de caja (turnos cerrados y si cuadraron) */}
              {modalHistorialCierres && (() => {
                const borde = 'border-[#e6e9f5]';
                const dinero = (v) => `S/ ${formatoSoles(Math.abs(Number(v) || 0))}`;
                const difDe = (t) => Number(t.diferencia) || 0;
                const total = cierresCaja.length;
                const cuadran = cierresCaja.filter((t) => difDe(t) === 0).length;
                const conDif = total - cuadran;
                const pctCuadran = total > 0 ? (cuadran / total) * 100 : 0;
                const acumulada = cierresCaja.reduce((a, t) => a + difDe(t), 0);
                const visibles = soloConDiferenciaCierres ? cierresCaja.filter((t) => difDe(t) !== 0) : cierresCaja;
                const grupos = [];
                visibles.forEach((t) => {
                  const etiqueta = etiquetaDiaHistorial(t.fecha_cierre);
                  const ultimo = grupos[grupos.length - 1];
                  if (ultimo && ultimo.etiqueta === etiqueta) ultimo.turnos.push(t);
                  else grupos.push({ etiqueta, turnos: [t] });
                });
                const elegido = cierreDetalle ? cierresCaja.find((t) => t.id === cierreDetalle) || null : null;
                const panel = elegido || visibles[0] || null;
                const hora = (f) => new Date(f).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit' });
                const mismoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
                const horaApertura = (t) => (mismoDia(t.fecha_apertura, t.fecha_cierre) ? hora(t.fecha_apertura) : `${new Date(t.fecha_apertura).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace(/\./g, '')}, ${hora(t.fecha_apertura)}`);
                const fechaHora = (f) => `${new Date(f).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace(/\./g, '')}, ${hora(f)}`;
                const esperadoDe = (t) => Number(t.monto_inicial || 0) + Number(t.ventas_sistema || 0);
                const duracion = (t) => {
                  const min = Math.max(0, Math.round((new Date(t.fecha_cierre) - new Date(t.fecha_apertura)) / 60000));
                  return min < 60 ? `${min} min` : `${Math.round(min / 60)} h`;
                };
                const ATAJOS = [['hoy', 'Hoy'], ['7dias', '7 días'], ['30dias', '30 días'], ['fechas', 'Fechas']];
                const rangoTexto = `${new Date(`${fechaInicioCierres}T00:00:00`).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace(/\./g, '')} – ${new Date(`${fechaFinCierres}T00:00:00`).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')}`;
                const celdaDif = (t) => {
                  const d = difDe(t);
                  if (d === 0) return <span className="inline-flex items-center text-[12.5px] font-semibold rounded-full px-3 py-[3px] text-[#0f7b4a] bg-[#eef8f2]">Cuadra</span>;
                  const leve = Math.abs(d) < 1;
                  return <span className={`inline-flex items-center text-[12.5px] font-semibold rounded-full px-3 py-[3px] tabular-nums ${leve ? 'text-[#a15c07] bg-[#fdf5e8]' : 'text-[#c0262d] bg-[#fdf1f1]'}`}>{d > 0 ? 'Sobran' : 'Faltan'} {dinero(d)}</span>;
                };
                const detalleCierre = (t) => {
                  const d = difDe(t);
                  const ok = d === 0;
                  const leve = Math.abs(d) < 1;
                  return (
                    <div className="flex flex-col gap-3.5">
                      <div className={`bg-white border ${borde} rounded-[18px] shadow-[0_18px_40px_-24px_rgba(20,10,50,0.35)]`}>
                        <div className="px-[22px] pt-[22px] pb-[18px]">
                          <div className={`w-[60px] h-[60px] rounded-full grid place-items-center text-[26px] text-white mb-3 ${ok ? 'bg-gradient-to-br from-[#2fa972] to-[#0f7b4a] shadow-[0_14px_26px_-10px_rgba(15,123,74,0.6)]' : leve ? 'bg-gradient-to-br from-[#f0b24a] to-[#d98a14] shadow-[0_14px_26px_-10px_rgba(217,138,20,0.6)]' : 'bg-gradient-to-br from-[#e0565c] to-[#c0262d] shadow-[0_14px_26px_-10px_rgba(192,38,45,0.6)]'}`}>
                            <i className={`fa-solid ${ok ? 'fa-check' : 'fa-circle-exclamation'}`}></i>
                          </div>
                          <p className="text-[13px] text-stone-500">{t.cajeros?.nombre || 'Cajero'} · {etiquetaDiaHistorial(t.fecha_cierre)}</p>
                          <p className="text-[30px] font-bold tracking-[-0.04em] leading-[1.1] mt-1.5 text-stone-900">{ok ? 'Cuadra' : d > 0 ? `Sobran ${dinero(d)}` : `Faltan ${dinero(d)}`}</p>
                          <p className={`text-[13px] mt-1.5 ${ok ? 'text-[#0f7b4a]' : leve ? 'text-[#a15c07]' : 'text-[#c0262d]'}`}>
                            {ok ? 'Lo contado es igual a lo esperado.' : d > 0 ? 'Había más efectivo del esperado.' : 'Había menos efectivo del esperado.'}
                          </p>
                          <div className="h-1.5 rounded-sm bg-[#e8ecf7] mt-4"><i className="block h-full rounded-sm bg-gradient-to-r from-[#9687f5] to-[#5b4bd6]"></i></div>
                          <div className="flex justify-between text-xs text-stone-500 mt-1.5"><span>{hora(t.fecha_apertura)}</span><span>{hora(t.fecha_cierre)} · {duracion(t)}</span></div>
                        </div>
                        <div className="relative mx-3.5 border-t-2 border-dashed border-[#e0e4f2]">
                          <span className={`absolute -top-[11px] -left-[25px] w-5 h-5 rounded-full bg-[#f7f8fc] border ${borde} [clip-path:inset(0_0_0_50%)]`}></span>
                          <span className={`absolute -top-[11px] -right-[25px] w-5 h-5 rounded-full bg-[#f7f8fc] border ${borde} [clip-path:inset(0_50%_0_0)]`}></span>
                        </div>
                        <div className="px-[22px] pt-[18px] pb-[22px] text-[13.5px]">
                          {[
                            ['Apertura', fechaHora(t.fecha_apertura)],
                            ['Cierre', fechaHora(t.fecha_cierre)],
                            ['Fondo inicial', `S/ ${formatoSoles(Number(t.monto_inicial || 0))}`],
                            ['Ventas en efectivo', `+ S/ ${formatoSoles(Number(t.ventas_sistema || 0))}`],
                            ['Esperado en caja', `S/ ${formatoSoles(esperadoDe(t))}`],
                          ].map(([r, v]) => (
                            <div key={r} className="flex justify-between gap-3 py-[11px] border-b border-[#f1f3fa]">
                              <span className="text-stone-500">{r}</span><span className="font-medium text-stone-900 tabular-nums">{v}</span>
                            </div>
                          ))}
                          <div className="flex justify-between items-baseline gap-3 pt-[13px] mt-0.5 border-t border-stone-900 font-semibold">
                            <span>Contado</span><span className="text-xl font-bold tracking-tight tabular-nums">S/ {formatoSoles(Number(t.monto_final_real || 0))}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-[12.5px] text-stone-500 bg-[#f1f2f5] rounded-[10px] px-3.5 py-3 leading-snug">Las ventas con Yape, Plin o tarjeta no cuentan en el efectivo de la caja. Se ven en el historial de ventas.</p>
                    </div>
                  );
                };

                return (
                  <VentanaModulo
                    icono="fa-cash-register"
                    titulo="Cierres de caja"
                    subtitulo={total > 0 ? `${total} turno${total === 1 ? '' : 's'} cerrado${total === 1 ? '' : 's'} · ${cuadran} cuadraron` : 'Turnos cerrados y si cuadró la caja'}
                    izquierda={elegido && (
                      <button type="button" aria-label="Volver a la lista" onClick={() => setCierreDetalle(null)} className="lg:hidden w-[38px] h-[38px] rounded-full bg-[#f3f5ff] text-[#6b6890] grid place-items-center shrink-0"><i className="fa-solid fa-chevron-left text-xs"></i></button>
                    )}
                    acciones={(
                      <div className={`${elegido ? 'hidden lg:inline-flex' : 'inline-flex'} bg-[#f3f5ff] rounded-full p-[3px] shrink-0`}>
                        <button type="button" onPointerEnter={() => import('./HistorialVentas.jsx')} onFocus={() => import('./HistorialVentas.jsx')} onClick={() => startTransition(() => { setModalHistorialCierres(false); abrirHistorialDelDia(); })} className="h-8 px-3.5 sm:px-4 rounded-full text-[12.5px] font-semibold text-[#78749c] hover:text-[#2d284b] transition">Ventas</button>
                        <button type="button" className="h-8 px-3.5 sm:px-4 rounded-full text-[12.5px] font-bold text-[#2d284b] bg-white shadow-[0_1px_3px_rgba(20,10,50,0.14)] whitespace-nowrap">Cierres<span className="hidden sm:inline"> de caja</span></button>
                      </div>
                    )}
                    onClose={() => { setModalHistorialCierres(false); setCierreDetalle(null); }}
                    ancho="max-w-xl lg:max-w-6xl"
                    alto="h-[94dvh] max-h-[94dvh] lg:h-[780px]"
                    desplazable={false}
                  >
                      {elegido && (
                        <div className="lg:hidden flex-1 min-h-0 overflow-y-auto hide-scrollbar p-4">{detalleCierre(elegido)}</div>
                      )}

                      <div className={`${elegido ? 'hidden lg:flex' : 'flex'} flex-1 min-h-0 flex-col`}>
                        {/* Franja de resumen de una fila (antes: tres tarjetas de ~130 px que repetían «cuadraron» en el aro, la barra y la leyenda). */}
                        <div className="px-4 sm:px-7 pt-4 lg:pt-5 shrink-0">
                          <div className={`grid grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.1fr] rounded-[18px] border ${borde} bg-white shadow-[0_1px_2px_rgba(20,10,50,0.04)]`}>
                            <div className="px-[18px] py-3 min-w-0">
                              <span className="block text-[11.5px] text-[#78749c]">Turnos cerrados</span>
                              <b className="block text-[22px] font-bold tracking-[-0.03em] leading-[1.1] tabular-nums">{total}</b>
                              <div className="flex h-[5px] rounded-[3px] overflow-hidden bg-[#e8ecf7] gap-0.5 mt-1.5">
                                {pctCuadran > 0 && <i className="block h-full bg-[#16a34a]" style={{ width: `${pctCuadran}%` }}></i>}
                                {pctCuadran < 100 && total > 0 && <i className="block h-full bg-[#e0565c]" style={{ width: `${100 - pctCuadran}%` }}></i>}
                              </div>
                            </div>
                            <div className={`px-[18px] py-3 min-w-0 border-l ${borde}`}>
                              <span className="block text-[11.5px] text-[#78749c]">Cuadraron</span>
                              <b className={`block text-[22px] font-bold tracking-[-0.03em] leading-[1.1] tabular-nums ${total > 0 && conDif === 0 ? 'text-[#0f7b4a]' : ''}`}>{cuadran} de {total}</b>
                              <span className="block text-[11px] text-[#78749c]">{total > 0 ? `${Math.round(pctCuadran)} %` : '—'}</span>
                            </div>
                            <div className={`px-[18px] py-3 min-w-0 border-t lg:border-t-0 lg:border-l ${borde}`}>
                              <span className="block text-[11.5px] text-[#78749c]">Con diferencia</span>
                              <b className={`block text-[22px] font-bold tracking-[-0.03em] leading-[1.1] tabular-nums ${conDif > 0 ? 'text-[#c0262d]' : ''}`}>{conDif}</b>
                              <span className="block text-[11px] text-[#78749c]">{conDif > 0 ? 'Revisa estos turnos' : 'Ninguno'}</span>
                            </div>
                            <div className={`px-[18px] py-3 min-w-0 border-t border-l lg:border-t-0 ${borde}`}>
                              <span className="block text-[11.5px] text-[#78749c]">Diferencia acumulada</span>
                              <b className={`block text-[22px] font-bold tracking-[-0.03em] leading-[1.1] tabular-nums ${acumulada < 0 ? 'text-[#c0262d]' : acumulada > 0 ? 'text-[#a15c07]' : ''}`}>{acumulada === 0 ? 'S/ 0.00' : `${acumulada > 0 ? '+' : '−'} ${dinero(acumulada)}`}</b>
                              <span className="block text-[11px] text-[#78749c]">{acumulada === 0 ? 'Sin diferencia' : acumulada > 0 ? 'Sobró en total' : 'Faltó en total'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="px-4 sm:px-7 py-3.5 shrink-0 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                          <div className="flex bg-[#e8ecf7] rounded-full p-[3px] max-w-full overflow-x-auto hide-scrollbar">
                            {ATAJOS.map(([id, texto]) => (
                              <button key={id} type="button" onClick={() => elegirAtajoCierres(id)} className={`h-8 px-[15px] rounded-full text-[13px] whitespace-nowrap transition ${atajoCierres === id ? 'bg-white text-stone-900 font-semibold shadow-[0_1px_3px_rgba(20,10,50,0.14)]' : 'text-stone-500 font-medium hover:text-stone-900'}`}>{texto}</button>
                            ))}
                          </div>
                          <span className="text-[13px] text-stone-500">{rangoTexto}</span>
                          <span className="flex-1 hidden lg:block"></span>
                          <button type="button" role="switch" aria-checked={soloConDiferenciaCierres} onClick={() => { setSoloConDiferenciaCierres((v) => !v); setCierreDetalle(null); }} className="inline-flex items-center gap-2.5 text-[13px] font-medium text-stone-700 rounded-full p-1 -m-1 transition-colors hover:bg-[#f6f8ff] focus-visible:outline-2 focus-visible:outline-[#5b4bd6]">
                            <span className={`kz-sw ${soloConDiferenciaCierres ? 'on' : ''}`}><i></i></span>Solo con diferencia
                          </button>
                          {atajoCierres === 'fechas' && (
                            <div className="flex flex-wrap items-center gap-2 w-full">
                              <input type="date" aria-label="Desde" value={fechaInicioCierres} onChange={(e) => setFechaInicioCierres(e.target.value)} className={`h-10 px-3.5 rounded-full border ${borde} bg-white text-[13px] text-stone-900`} />
                              <span className="text-xs text-stone-400">a</span>
                              <input type="date" aria-label="Hasta" value={fechaFinCierres} onChange={(e) => setFechaFinCierres(e.target.value)} className={`h-10 px-3.5 rounded-full border ${borde} bg-white text-[13px] text-stone-900`} />
                              <button onClick={() => cargarHistorialCierresPorRango(fechaInicioCierres, fechaFinCierres)} className="kz-pri h-10 px-5 text-[13px] font-semibold">Buscar</button>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-h-0 px-4 sm:px-7 pb-5 grid grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_330px] gap-4">
                          <div className="min-h-0 overflow-y-auto hide-scrollbar lg:bg-white lg:border lg:border-[#e6e9f5] lg:rounded-[18px]">
                            {cargandoCierres ? (
                              <div className="px-3 py-1" aria-busy="true" aria-label="Cargando cierres">
                                {[0, 1, 2, 3, 4, 5].map((i) => (
                                  <div key={i} className="flex items-center gap-3 py-3 border-b border-[#f1f3fa]">
                                    <i className="block w-[30px] h-[30px] rounded-full bg-[#eceffa] motion-safe:animate-pulse"></i>
                                    <span className="flex-1 min-w-0 space-y-1.5"><i className="block h-3 w-1/2 rounded bg-[#eceffa] motion-safe:animate-pulse"></i><i className="block h-2.5 w-1/3 rounded bg-[#eceffa] motion-safe:animate-pulse"></i></span>
                                    <i className="block h-3 w-16 rounded bg-[#eceffa] motion-safe:animate-pulse"></i>
                                    <i className="block h-5 w-20 rounded-full bg-[#eceffa] motion-safe:animate-pulse"></i>
                                  </div>
                                ))}
                              </div>
                            ) : visibles.length === 0 ? (
                              <div className="text-center py-10 px-4 text-[13px] text-[#5f5b86]">
                                {soloConDiferenciaCierres && total > 0 && <div className="w-11 h-11 rounded-full bg-[#dcf3e6] text-[#0f7b4a] grid place-items-center mx-auto mb-2.5"><i className="fa-solid fa-check"></i></div>}
                                <b className="block text-[15px] text-[#2d284b] mb-0.5">{soloConDiferenciaCierres && total > 0 ? 'Todos los turnos cuadraron' : 'No hay cierres de caja en este período'}</b>
                                {soloConDiferenciaCierres && total > 0 ? 'Ningún turno tiene diferencia en este rango.' : 'Prueba con otro rango.'}
                                {((soloConDiferenciaCierres && total > 0) || atajoCierres !== '30dias') && (
                                  <div><button type="button" onClick={() => (soloConDiferenciaCierres && total > 0 ? setSoloConDiferenciaCierres(false) : elegirAtajoCierres('30dias'))} className={`mt-3.5 h-10 px-[18px] rounded-full border ${borde} bg-white hover:bg-[#f6f8ff] text-[13px] font-semibold text-stone-700 transition-[transform,background-color] duration-150 active:scale-[0.97]`}>{soloConDiferenciaCierres && total > 0 ? 'Ver todos los turnos' : 'Ver 30 días'}</button></div>
                                )}
                              </div>
                            ) : (
                              <>
                                {/* Celular: una tarjeta por turno */}
                                <div className="lg:hidden">
                                  {grupos.map((g) => (
                                    <div key={g.etiqueta}>
                                      <p className="flex justify-between px-1.5 pt-3 pb-1.5 text-xs font-semibold text-stone-500"><span>{g.etiqueta}</span><span>{g.turnos.length} turno{g.turnos.length === 1 ? '' : 's'}</span></p>
                                      {g.turnos.map((t) => (
                                        <div key={t.id} role="button" tabIndex={0} onClick={() => setCierreDetalle(t.id)} onKeyDown={(e) => { if (e.key === 'Enter') setCierreDetalle(t.id); }} className={`grid grid-cols-[1fr_auto] items-center gap-2.5 px-3.5 py-3.5 mb-2 bg-white border ${borde} rounded-[14px] cursor-pointer active:bg-[#f7f9ff]`}>
                                          <div className="min-w-0">
                                            <p className="text-sm font-semibold text-stone-900 truncate">{t.cajeros?.nombre || 'Cajero'}</p>
                                            <p className="text-xs text-stone-500 mt-0.5">{horaApertura(t)} – {hora(t.fecha_cierre)}</p>
                                          </div>
                                          <div className="text-right">
                                            {celdaDif(t)}
                                            <p className="text-xs text-stone-500 mt-1.5 tabular-nums">Contado S/ {formatoSoles(Number(t.monto_final_real || 0))}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                </div>

                                {/* PC: tabla. Tres columnas que caben siempre; fondo y efectivo están en el detalle (antes «Contado» y «Diferencia» quedaban fuera del borde). */}
                                <table className="hidden lg:table w-full border-collapse">
                                  <thead>
                                    <tr className="text-left text-xs font-medium text-stone-500">
                                      <th className={`sticky top-0 z-[2] bg-white px-3 py-3.5 border-b ${borde} whitespace-nowrap font-medium`}>Turno</th>
                                      <th className={`sticky top-0 z-[2] bg-white px-3 py-3.5 border-b ${borde} whitespace-nowrap text-right font-medium`}>Contado</th>
                                      <th className={`sticky top-0 z-[2] bg-white px-3 py-3.5 border-b ${borde} whitespace-nowrap font-medium`}>Resultado</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {grupos.map((g) => (
                                      <React.Fragment key={g.etiqueta}>
                                        <tr className="bg-[#f9fafd] text-xs font-semibold text-stone-500">
                                          <td colSpan={2} className="px-3 py-2.5">{g.etiqueta}</td>
                                          <td className="px-3 py-2.5 whitespace-nowrap">{g.turnos.length} turno{g.turnos.length === 1 ? '' : 's'}</td>
                                        </tr>
                                        {g.turnos.map((t) => (
                                          <tr key={t.id} tabIndex={0} onClick={() => setCierreDetalle(t.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCierreDetalle(t.id); } }} className={`cursor-pointer text-[13.5px] text-stone-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#5b4bd6] ${panel && panel.id === t.id ? 'bg-[#eff2fd] shadow-[inset_3px_0_0_#5b4bd6]' : 'hover:bg-[#f6f8ff]'}`}>
                                            <td className="px-3 py-2.5 border-b border-[#f1f3fa] whitespace-nowrap">
                                              <span className="flex items-center gap-2.5">
                                                <span className="w-[30px] h-[30px] rounded-full bg-gradient-to-br from-[#9687f5] to-[#5b4bd6] text-white grid place-items-center text-[11px] font-bold shrink-0">{iniciales(t.cajeros?.nombre, 'C')}</span>
                                                <span className="min-w-0"><span className="block font-semibold text-stone-900 leading-tight max-w-[190px] truncate">{t.cajeros?.nombre || 'Cajero'}</span><span className="block text-[11.5px] text-[#78749c] mt-0.5">{horaApertura(t)} – {hora(t.fecha_cierre)} · {duracion(t)}</span></span>
                                              </span>
                                            </td>
                                            <td className="px-3 py-3 border-b border-[#f1f3fa] whitespace-nowrap text-right tabular-nums font-semibold text-stone-900">S/ {formatoSoles(Number(t.monto_final_real || 0))}</td>
                                            <td className="px-3 py-3 border-b border-[#f1f3fa] whitespace-nowrap">{celdaDif(t)}</td>
                                          </tr>
                                        ))}
                                      </React.Fragment>
                                    ))}
                                  </tbody>
                                </table>
                              </>
                            )}
                          </div>

                          <div className="hidden lg:block min-h-0 overflow-y-auto hide-scrollbar">
                            {panel ? <div key={panel.id} className="kz-ficha-entra">{detalleCierre(panel)}</div> : <p className="text-sm text-stone-500 text-center py-10">Elige un turno para ver su detalle.</p>}
                          </div>
                        </div>
                      </div>
                  </VentanaModulo>
                );
              })()}
    </>
  );
}
