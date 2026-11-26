/**
 * Las poblaciones de una corrida del padrón, contadas aparte: pasaron · rojos · inactivos · no seleccionados (el
 * selector no los eligió) · sellados (misma llave que una corrida verde) · en otro trabajo (los corre otro trabajo del
 * CI). Solo «pasaron» es verde: lo demás NUNCA se suma como pasado, y una corrida con algo saltado no es completa, así
 * que no escribe el sello del árbol que usa `predeploy`.
 */
export function cuentaPoblaciones({ resultados, noSeleccionados = [], sellados = [], enOtroTrabajo = [], inactivos = [] }) {
  const pasaron = resultados.filter((r) => r.estado === 'paso').map((r) => r.nombre);
  const rojos = resultados.filter((r) => r.estado !== 'paso').map((r) => r.nombre);
  return {
    pasaron, rojos, noSeleccionados, sellados, enOtroTrabajo, inactivos,
    verde: rojos.length === 0,
    completo: noSeleccionados.length === 0 && sellados.length === 0 && enOtroTrabajo.length === 0,
  };
}
