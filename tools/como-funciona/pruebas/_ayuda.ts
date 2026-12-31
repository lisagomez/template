/** Lo que comparten las suites: un repo de juguete en un temporal y artefactos que citan ese repo. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { PeticionAgente } from '../../trio/dist/agente/index.js';

const creadas: string[] = [];
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = (prefijo = 'como-funciona-') => { const d = mkdtempSync(join(tmpdir(), prefijo)); creadas.push(d); return d; };

export const escribe = (raiz: string, archivo: string, texto: string) => {
  mkdirSync(dirname(join(raiz, archivo)), { recursive: true });
  writeFileSync(join(raiz, archivo), texto);
};

export const CODIGO = [
  '/** El contador de visitas. */',
  'export function cuenta(visitas: number[]): number {',
  '  return visitas.reduce((n, v) => n + v, 0)',
  '}',
  '',
  'export const reinicia = (): number[] => []',
  '',
].join('\n');

export function repoDeJuguete(): string {
  const r = temporal('cf-repo-');
  escribe(r, 'src/contador.ts', CODIGO);
  escribe(r, '.env.local', 'NO_SE_LEE=1\n');
  return r;
}

export const CITA_BUENA = { archivo: 'src/contador.ts', linea: 2, literal: 'export function cuenta(' };
export const CITA_FALSA = { archivo: 'src/contador.ts', linea: 2, literal: 'export function resta(' };

export const hallazgos = (cita = CITA_BUENA) => ({
  angulo: 'el conteo',
  afirmaciones: [
    { seccion: 'flujo', texto: 'cuenta suma las visitas', etiqueta: 'medido', citas: [cita] },
    { seccion: 'no_obvio', texto: 'reinicia no guarda nada', etiqueta: 'inferido', citas: [] },
  ],
  archivos_leidos: ['src/contador.ts'],
  preguntas_abiertas: [],
});

export const explicacion = (cita = CITA_BUENA) => ({
  markdown: '## Resumen\n\nEl contador suma visitas.\n\n## Cómo funciona\n\nUna función las suma con reduce.\n',
  afirmaciones: [{ texto: 'cuenta suma con reduce', etiqueta: 'medido', citas: [cita, { archivo: 'src/contador.ts', linea: 3, literal: 'visitas.reduce((n, v)' }] }],
  preguntas_abiertas: [],
});

export const critica = (cita = CITA_BUENA) => ({
  sano: false,
  hallazgos: [{ gravedad: 'observacion', titulo: 'sin tipos de dominio', piezas: 'cuenta', hallazgo: 'las visitas son números sueltos', costo: 'poco hoy', evidencia: [cita] }],
});

/** Responde por el tipo de tarea, que se lee del esquema pedido. */
export function porTipo(p: PeticionAgente, salidas: { explorar?: unknown; explicar?: unknown; criticar?: unknown }): unknown {
  const props = Object.keys((p.esquema as { properties?: object }).properties ?? {});
  if (props.includes('angulo')) return salidas.explorar ?? hallazgos();
  if (props.includes('markdown')) return salidas.explicar ?? explicacion();
  return salidas.criticar ?? critica();
}

export const MODELOS: Record<string, string> = {
  'busqueda-y-exploracion': 'modelo-ligero',
  'diseno-de-arquitectura': 'modelo-razonamiento',
  'revision-de-codigo': 'modelo-capaz',
  'decision-de-gobernanza': 'modelo-razonamiento',
};
export const modelo = (clase: string) => { const m = MODELOS[clase]; if (!m) throw new Error(`clase sin modelo: ${clase}`); return m; };
export const TRABAJADOR = 'Lee /repo/.claude/skills/turno25-mode/trabajador.md antes que nada.';
