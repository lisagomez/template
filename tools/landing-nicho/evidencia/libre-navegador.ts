/**
 * La sección libre, medida con navegador real: a cada página se le agrega una sección libre con todos los elementos
 * del catálogo (titular muy grande, texto suave, tres columnas, lista, promesa de la lista, imagen, botón principal y
 * espacio), compuesta con el editor, en fondo claro y en fondo oscuro centrado. El Supervisor completo la juzga con
 * Chromium: contraste AA, desborde en móvil, CTA en la primera pantalla y las reglas duras de la marca. Pide Chromium:
 * no va en `prueba:tools`.
 *
 * Uso: node evidencia/libre-navegador.ts
 */
import { DISENOS, type Diseno, type Especificacion, type Etapa } from '../dist/index.js';
import { aplicaParche, type AccionLibre } from '../dist/editor/index.js';
import { escenaDe, especificacion, inquilinos, juzga } from '../pruebas/_ayuda.ts';
import { creaMedidor } from '../servicios/medidor.ts';

type Fondo = 'claro' | 'oscuro';
const CASOS: readonly (readonly [string, string | null, Etapa])[] = [
  ['turno-25', 'despachos-contables', 'descubre'], ['turno-25', null, 'descubre'], ['turno-25', 'despachos-contables', 'compara'],
  ['nogal-y-sal', 'comedores-de-oficina', 'compara'], ['faro-textil', 'restaurantes', 'descubre'],
];

/** Compone con el editor, parche por parche: si uno se rechaza, la evidencia se detiene y dice cuál. */
function compone(inicial: Especificacion, fondo: Fondo): Especificacion {
  const ctx = { inquilino: inquilinos.get(inicial.inquilino)!, autor: 'evidencia' };
  let s = inicial;
  const p = (parche: unknown) => {
    const r = aplicaParche(s, ctx, parche);
    if (!r.ok) throw new Error(`${s.inquilino}: ${JSON.stringify(parche).slice(0, 120)} → ${r.motivo}`);
    s = r.spec;
  };
  p({ op: 'agrega-bloque', tipo: 'libre', posicion: 1 });
  const i = s.bloques.findIndex((b) => b.tipo === 'libre');
  const l = (accion: AccionLibre) => { p({ op: 'libre', bloque: i, accion }); };
  const t = (ruta: string, texto: string) => { p({ op: 'texto', ruta: `bloques.${i}.${ruta}`, texto }); };
  t('filas.0.columnas.0.elementos.0.texto', 'Cómo trabajamos contigo');
  t('filas.0.columnas.0.elementos.1.texto', 'Revisamos cada detalle contigo, con calma.');
  l({ que: 'estilo', fila: 0, columna: 0, elemento: 0, tamano: 'xl' });
  l({ que: 'estilo', fila: 0, columna: 0, elemento: 1, tamano: 'l', tono: 'suave' });
  l({ que: 'columnas', fila: 0, columnas: 3 });
  t('filas.0.columnas.1.elementos.0.texto', 'Primero escuchamos qué necesitas.');
  t('filas.0.columnas.2.elementos.0.texto', 'Después decides con calma.');
  for (const tipo of ['lista', 'promesa'] as const) l({ que: 'agrega-elemento', fila: 0, columna: 1, tipo });
  t('filas.0.columnas.1.elementos.1.items.0', 'Una conversación sin compromiso');
  for (const tipo of ['figura', 'boton'] as const) l({ que: 'agrega-elemento', fila: 0, columna: 2, tipo });
  l({ que: 'agrega-fila', posicion: 1, columnas: 1 });
  t('filas.1.columnas.0.elementos.0.texto', 'Cuando quieras, hablamos.');
  l({ que: 'agrega-elemento', fila: 1, columna: 0, tipo: 'espacio' });
  p({ op: 'ajustes', bloque: i, ajustes: fondo === 'oscuro' ? { fondo: 'inverso', alineacion: 'centro', espacio: 'l' } : { fondo: 'base' } });
  return s;
}

const medidor = creaMedidor();
console.log('| Página | Diseño | Fondo | Veredicto | Hallazgos |');
console.log('|---|---|---|---|---|');
let rechazos = 0;
for (const [slug, nicho, etapa] of CASOS) {
  for (const d of DISENOS as readonly Diseno[]) {
    for (const fondo of ['claro', 'oscuro'] as const) {
      const s = compone(await especificacion(slug, nicho, etapa, {}, d), fondo);
      const v = await juzga(escenaDe(s), { medir: medidor.medir });
      if (v.veredicto !== 'aprobado') rechazos += 1;
      const h = v.hallazgos.map((x) => `${x.regla}: ${x.evidencia.slice(0, 90)}`).join('<br>') || '—';
      console.log(`| ${slug}/${nicho ?? 'madre'}/${etapa} | ${d} | ${fondo} | ${v.veredicto} | ${h} |`);
    }
  }
}
await medidor.cierra();
const total = CASOS.length * DISENOS.length * 2;
console.log(`\n${total - rechazos} de ${total} páginas con sección libre aprobadas con navegador real.`);
process.exit(rechazos ? 1 : 0);
