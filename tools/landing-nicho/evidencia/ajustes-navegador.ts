/**
 * Los ajustes de diseño del editor, medidos con navegador real: cada página se genera, se le aplican los ajustes
 * más extremos que permite el catálogo (fondo inverso y sutil, titular xl, centrado, columnas) o los más compactos,
 * y el Supervisor completo la juzga con Chromium: contraste AA, desborde en móvil, CTA en la primera pantalla y
 * las reglas duras de la marca (el naranja de Turno 25). Imprime la tabla. Pide Chromium: no va en `prueba:tools`.
 *
 * Uso: node evidencia/ajustes-navegador.ts
 */
import { DISENOS, type Ajustes, type Bloque, type Diseno, type Especificacion, type Etapa } from '../dist/index.js';
import { AJUSTES_POR_TIPO, aplicaParche } from '../dist/editor/index.js';
import { escenaDe, especificacion, inquilinos, juzga } from '../pruebas/_ayuda.ts';
import { creaMedidor } from '../servicios/medidor.ts';

type Perfil = 'extremo' | 'compacto';
const CASOS: readonly (readonly [string, string | null, Etapa])[] = [
  ['turno-25', 'despachos-contables', 'descubre'], ['turno-25', null, 'descubre'], ['turno-25', 'despachos-contables', 'compara'],
  ['nogal-y-sal', 'comedores-de-oficina', 'compara'], ['faro-textil', 'restaurantes', 'descubre'],
];

/** Lo más extremo o lo más compacto que admite cada tipo; el fondo alterna inverso y sutil entre secciones. */
function ajustesDe(b: Bloque, i: number, perfil: Perfil): Ajustes {
  const cat = AJUSTES_POR_TIPO[b.tipo];
  const a: Record<string, unknown> = {};
  if (cat.fondo) a.fondo = perfil === 'extremo' ? (i % 2 ? 'inverso' : 'sutil') : 'base';
  if (cat.espacio) a.espacio = perfil === 'extremo' ? 'l' : 's';
  if (cat.alineacion) a.alineacion = perfil === 'extremo' ? 'centro' : 'izquierda';
  if (cat.titular) a.titular = perfil === 'extremo' ? 'xl' : 'm';
  if (cat.columnas) a.columnas = perfil === 'extremo' ? Math.max(...(cat.columnas as number[])) : 1;
  return a as Ajustes;
}

function ajusta(s: Especificacion, perfil: Perfil): Especificacion {
  const ctx = { inquilino: inquilinos.get(s.inquilino)!, autor: 'evidencia' };
  return s.bloques.reduce((acc, b, i) => {
    const r = aplicaParche(acc, ctx, { op: 'ajustes', bloque: i, ajustes: ajustesDe(b, i, perfil) });
    if (!r.ok) throw new Error(`${s.inquilino} bloque ${i}: ${r.motivo}`);
    return r.spec;
  }, s);
}

const medidor = creaMedidor();
console.log('| Página | Diseño | Ajustes | Veredicto | Hallazgos |');
console.log('|---|---|---|---|---|');
let rechazos = 0;
for (const [slug, nicho, etapa] of CASOS) {
  for (const d of DISENOS as readonly Diseno[]) {
    for (const perfil of ['extremo', 'compacto'] as const) {
      const s = ajusta(await especificacion(slug, nicho, etapa, {}, d), perfil);
      const v = await juzga(escenaDe(s), { medir: medidor.medir });
      if (v.veredicto !== 'aprobado') rechazos += 1;
      const h = v.hallazgos.map((x) => `${x.regla}: ${x.evidencia.slice(0, 90)}`).join('<br>') || '—';
      console.log(`| ${slug}/${nicho ?? 'madre'}/${etapa} | ${d} | ${perfil} | ${v.veredicto} | ${h} |`);
    }
  }
}
await medidor.cierra();
console.log(`\n${CASOS.length * DISENOS.length * 2 - rechazos} de ${CASOS.length * DISENOS.length * 2} páginas aprobadas con navegador real.`);
process.exit(rechazos ? 1 : 0);
