/**
 * Duraciones por gate y por suite de `tools/` a partir del log de un job de `gates.yml`.
 *
 * El runner marca cada gate con `▸ <nombre> $ <comando>` y `prueba-tools.mjs` cada suite con `▸ tools/<x> $ npm run
 * prueba`; cada línea del log de GitHub empieza con su marca de tiempo. La duración de un gate es lo que va de su marca
 * a la siguiente (o al resumen «pasaron:»); la de una suite, de su marca a la siguiente suite o al siguiente gate. La
 * preparación (checkout, Node, apt, `npm ci`) es lo que va de la primera línea al primer gate.
 */
const MARCA = /^(\d{4}-\d\d-\d\dT[\d:.]+Z) ▸ (\S+)/;
const FIN = /^(\d{4}-\d\d-\d\dT[\d:.]+Z) .*pasaron: \d+/;
const ts = (s) => Date.parse(s);
const r1 = (x) => Math.round(x * 10) / 10;

export function duracionesDelLog(texto) {
  const lineas = texto.replace(/^﻿/, '').split('\n');
  const inicio = ts(lineas[0].slice(0, 28).trim().split(' ')[0]);
  const marcas = [];
  let fin = null;
  let ultima = inicio;
  for (const cruda of lineas) {
    const l = cruda.replace(/\x1b\[[0-9;]*m/g, '');
    const t = l.match(/^(\d{4}-\d\d-\d\dT[\d:.]+Z)/);
    if (t) ultima = ts(t[1]);
    const m = l.match(MARCA);
    if (m) marcas.push({ t: ts(m[1]), nombre: m[2] });
    else if (fin === null && FIN.test(l)) fin = ts(l.match(FIN)[1]);
  }
  const gates = {};
  const suites = {};
  const soloGates = marcas.filter((m) => !m.nombre.startsWith('tools/'));
  soloGates.forEach((g, i) => { gates[g.nombre] = r1(((soloGates[i + 1]?.t ?? fin ?? ultima) - g.t) / 1000); });
  marcas.forEach((m, i) => {
    if (!m.nombre.startsWith('tools/')) return;
    const sig = marcas.slice(i + 1).find(() => true);
    suites[m.nombre.slice(6)] = r1(((sig?.t ?? fin ?? ultima) - m.t) / 1000);
  });
  return {
    total_s: r1((ultima - inicio) / 1000),
    preparacion_s: r1(((soloGates[0]?.t ?? inicio) - inicio) / 1000),
    cierre_s: r1((ultima - (fin ?? ultima)) / 1000),
    gates, suites,
  };
}
