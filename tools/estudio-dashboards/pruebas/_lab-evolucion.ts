/**
 * El laboratorio de la evolución para las pruebas (spec 022): golfo_norte con su catálogo, el set v3, los tableros del
 * laboratorio, la historia de 30 vueltas copiada a un temporal y el trío en un proceso. Lo comparten
 * `evolucion-trio.ts` (fase 2) y `evolucion-activa.ts` (fase 3). No trae pruebas.
 *
 * Los genes se firman en una COPIA con un firmante de prueba, para no depender de la firma del repo; `genesDelRepo`
 * usa los del repo tal cual (el laboratorio firmó `sustituye-metrica@1` el 2026-12-27).
 */
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validaCurp, validaNss, validaRfc } from '../../extractor-documental/dist/index.js'
import { anonimiza } from '../../soporte-sap/dist/index.js'
import { construyeCatalogo, type Pregunta } from '../dist/index.js'
import { cargaGenes, corrige, DOMINIO_ESTUDIO, estrategiaDeclarada, huellaGene, libroEnArchivos, type Capsula, type Gene, type Topes } from '../dist/evolucion/index.js'
import { detectorDePersonales } from '../dist/evolucion/trio/chequeos.js'
import { inquilinoDe } from '../dist/evolucion/trio/departamento.js'
import { armaTrioEvolucion } from '../dist/evolucion/trio/laboratorio.js'
import { RAIZ } from './_doble.ts'

export { RAIZ }
const crudoCat = JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'catalogo-golfo-norte.json'), 'utf8'))
export const cat = construyeCatalogo(crudoCat, crudoCat.dominios)
export const preguntas = (JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'set-referencia-v3.json'), 'utf8')) as { preguntas: Pregunta[] }).preguntas
export const tableros = ['growth', 'ejecutivo', 'vacio'].map((id) => ({ id, tablero: JSON.parse(readFileSync(join(RAIZ, 'laboratorio', 'tableros', `${id}.json`), 'utf8')) as unknown }))
export const detecta = detectorDePersonales((t) => anonimiza(t, { rfc: (x) => validaRfc(x), curp: validaCurp, nss: validaNss }))
export const CLIENTE = 'golfo_norte'
export const INQUILINO = inquilinoDe(CLIENTE)

/** Una copia de `genes/` con cada gene firmado por un firmante de prueba (no es la firma del laboratorio). */
export function genesFirmados(dir: string, cambia: (g: Gene) => Gene = (g) => g): Map<string, Gene> {
  cpSync(join(RAIZ, 'genes'), dir, { recursive: true })
  for (const g0 of cargaGenes(dir, DOMINIO_ESTUDIO).values()) {
    const g = cambia(g0)
    writeFileSync(join(dir, `${g.id}.v${g.version}.json`), JSON.stringify({ ...g, firma: { por: 'firmante-de-prueba', fecha: '2026-12-27', huella: huellaGene(g) } }, null, 2))
  }
  return cargaGenes(dir, DOMINIO_ESTUDIO)
}

export interface Lab { raiz: string; trio: ReturnType<typeof armaTrioEvolucion>; libro: ReturnType<typeof libroEnArchivos>; genes: Map<string, Gene> }

/** `estrategia`: la que declara el cliente, fija; `estrategiaDeCapa`: la lee de `estrategia.json` en su capa, como la app. */
export interface OpcionesLab { topeAdmin?: Partial<Topes>; sinDetector?: boolean; genesDelRepo?: boolean; cambiaGene?: (g: Gene) => Gene; estrategia?: unknown; estrategiaDeCapa?: boolean }

export function laboratorio(o: OpcionesLab = {}): Lab {
  const raiz = mkdtempSync(join(tmpdir(), 'evolucion-trio-'))
  cpSync(join(RAIZ, 'laboratorio', 'capa'), join(raiz, 'capa'), { recursive: true })
  const genes = o.genesDelRepo ? cargaGenes(join(RAIZ, 'genes'), DOMINIO_ESTUDIO) : genesFirmados(join(raiz, 'genes'), o.cambiaGene)
  const libroDe = (cliente: string) => libroEnArchivos({ raiz: join(raiz, 'capa'), region: 'local', cliente })
  const estrategiaDe = o.estrategiaDeCapa ? (cliente: string) => estrategiaDeclarada({ raiz: join(raiz, 'capa'), region: 'local', cliente })
    : 'estrategia' in o ? () => o.estrategia : undefined
  const trio = armaTrioEvolucion({
    raiz: join(raiz, 'trio'), genes, dominio: DOMINIO_ESTUDIO, clientes: [CLIENTE], libroDe, ...(estrategiaDe ? { estrategiaDe } : {}),
    referenciaDe: () => ({ cat, preguntas, tableros, alertas: [], topeAdmin: o.topeAdmin ?? null, ...(o.sinDetector ? {} : { detectaPersonales: detecta }) }),
  })
  return { raiz, trio, libro: libroDe(CLIENTE), genes }
}

/** La vuelta que la persona corrige: el agente entendió ventas brutas donde ella dijo «ventas». */
export const vuelta = {
  instruccion: 'Quiero ver las ventas de Golfo de este año, mes a mes.',
  contexto: { tablero: 'vacio', seleccion: null },
  salida: { tipo: 'crear', responde: true, entendi: { metricas: ['ventas_brutas'], dimensiones: ['metric_time__month'], filtros: [], periodo: { desde: '2026-01', hasta: '2026-09' }, comparar: null }, titulo: 'Ventas brutas de Golfo' },
  prompt: 'nucleo:prueba', fecha: '2026-12-27T10:00:00-06:00',
}

/** Propone y espera al Supervisor. */
export async function juzga(l: Lab, c: Capsula) {
  const s = await l.trio.propone(c)
  await l.trio.orq.quietas()
  const taskId = s.tareas[0]?.task_id
  const fila = taskId ? await l.trio.orq.lee(INQUILINO, taskId) : null
  return { s, fila, taskId }
}
export const corrigeVentas = (l: Lab, cambios: Record<string, unknown> = {}) =>
  corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01', ...cambios })
export const gate = (fila: Awaited<ReturnType<typeof juzga>>['fila'], regla: string) => fila?.veredicto?.gates.find((g) => g.regla === regla)
