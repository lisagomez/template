/**
 * Revisar y arreglar: busca las debilidades CWE de unas herramientas en la base, sin modelo y sin gastar, y arma la
 * entrada del departamento para arreglarlas. Una herramienta por parte; si son varias, el enjambre las hace a la vez y
 * la integración las junta. El Supervisor, en una revisión, vuelve a buscar en todo el alcance: la tarea pasa cuando
 * no queda ninguna, o escala si el Ejecutor dice que una es un falso positivo (eso lo decide una persona).
 */
import { git } from './arbol.js';
import { RE_CODIGO, RE_FUERA, RE_PRUEBA } from './banco.js';
import { buscaCwe, describeCwe, numeradas, type HallazgoCwe } from './cwe.js';

const CRITERIOS_MAX = 12;
const NOTAS_MAX = 5500;

/** Las debilidades de unas herramientas en un commit. */
export function escaneaBase(repo: string, base: string, herramientas: readonly string[]): HallazgoCwe[] {
  const rutas = git(repo, ['ls-tree', '-r', '--name-only', base, '--', ...herramientas.map((h) => `tools/${h}/`)]).split('\n').filter(Boolean);
  return rutas
    .filter((r) => RE_CODIGO.test(r) && !RE_PRUEBA.test(r) && !RE_FUERA.test(r))
    .sort()
    .flatMap((r) => {
      const texto = git(repo, ['show', `${base}:${r}`]);
      return buscaCwe(r, numeradas(texto), texto);
    });
}

const herramientaDe = (ruta: string) => /^tools\/([^/]+)\//.exec(ruta)?.[1] ?? '';

/** Un criterio por archivo: qué debilidades, en qué líneas, y su arreglo. */
function criterios(hs: readonly HallazgoCwe[]): string[] {
  const porArchivo = new Map<string, HallazgoCwe[]>();
  for (const h of hs) porArchivo.set(h.ruta, [...(porArchivo.get(h.ruta) ?? []), h]);
  const lista = [...porArchivo].map(([ruta, xs]) => {
    const cwes = [...new Set(xs.map((x) => x.cwe))].map((c) => {
      const lineas = xs.filter((x) => x.cwe === c && x.linea).map((x) => x.linea);
      return `${c}${lineas.length ? ` (línea ${lineas.join(', ')})` : ''}`;
    });
    return `${ruta} queda sin ${cwes.join(', ')}`.slice(0, 480);
  });
  if (lista.length <= CRITERIOS_MAX) return lista;
  return [...lista.slice(0, CRITERIOS_MAX - 1), `y ${lista.length - CRITERIOS_MAX + 1} archivo(s) más, en las notas, quedan sin sus debilidades`];
}

const notas = (hs: readonly HallazgoCwe[]) =>
  `Debilidades encontradas en la base, con su arreglo:\n\n${hs.map((h) => `- ${h.ruta}: ${describeCwe(h)}`).join('\n')}`.slice(0, NOTAS_MAX);

/** La entrada del departamento para arreglar lo encontrado; `null` si no hay nada que arreglar. */
export function entradaDeRevision(hs: readonly HallazgoCwe[], base: string, extra: Record<string, unknown> = {}): Record<string, unknown> | null {
  if (!hs.length) return null;
  const herramientas = [...new Set(hs.map((h) => herramientaDe(h.ruta)))].sort();
  const comun = {
    objetivo: `Arreglar las debilidades CWE de ${herramientas.map((h) => `tools/${h}`).join(', ')}`,
    herramientas, base, revision_cwe: true, clase: 'implementar-feature', ...extra,
  };
  if (herramientas.length === 1) return { ...comun, criterios_aceptacion: criterios(hs), notas: notas(hs) };
  return {
    ...comun,
    criterios_aceptacion: [`ninguna debilidad CWE detectable queda en ${herramientas.map((h) => `tools/${h}`).join(', ')}`],
    sub_tareas: herramientas.slice(0, 6).map((h) => {
      const de = hs.filter((x) => herramientaDe(x.ruta) === h);
      return { id: h.slice(0, 20), objetivo: `Arreglar las debilidades CWE de tools/${h}`, criterios_aceptacion: criterios(de), notas: notas(de), herramientas: [h] };
    }),
  };
}
