/**
 * Spec 021, TAR-18: el paquete semántico de Jira (`laboratorio/paquete-jira`), leído como archivos. Que construye y
 * da las cifras del núcleo lo prueba el recorrido de la fase 7 con dbt y MetricFlow; aquí, lo que no puede cambiar
 * sin que se vea:
 *   - ninguna dimensión, entidad, medida ni columna es una persona (RF-12, RF-13, RF-23);
 *   - cada métrica de Jira declara su nivel (`grano`), y ese nivel existe como dimensión: el Estudio no la consulta
 *     sin agrupar por él ni la suma en el cliente (D-3);
 *   - cada una dice de cuándo son sus datos (`frescura`, 48 h: RF-30, RF-33).
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { defRelease } from '../dist/laboratorio/releases.js'

const PAQUETE = join(dirname(fileURLToPath(import.meta.url)), '..', 'laboratorio', 'paquete-jira')
const archivos = readdirSync(PAQUETE, { recursive: true, withFileTypes: true }).filter((a) => a.isFile()).map((a) => join(a.parentPath, a.name))
const sinComentarios = (t: string) => t.replace(/\{#[\s\S]*?#\}/g, '').replace(/--.*$/gm, '').replace(/^\s*#.*$/gm, '')
const yml = readFileSync(join(PAQUETE, 'models', 'semantic', 'sem_jira.yml'), 'utf8')

/** Los modelos semánticos con su entidad primaria y sus dimensiones, y las métricas con su `meta`, leídos del YAML. */
function lee(): { dimensiones: Set<string>; metricas: { nombre: string; meta: string }[] } {
  const [modelos = '', metricas = ''] = yml.split(/^metrics:$/m)
  const dimensiones = new Set<string>()
  for (const bloque of modelos.split(/^ {2}- name: /m).slice(1)) {
    const primaria = /\{name: (\w+), type: primary/.exec(bloque)?.[1]
    const foraneas = [...bloque.matchAll(/\{name: (\w+), type: foreign/g)].map((m) => m[1]!)
    for (const d of bloque.matchAll(/^ {6}- \{name: (\w+), type: (?:categorical|time)/gm)) if (primaria) dimensiones.add(`${primaria}__${d[1]}`)
    // Una foránea alcanza las dimensiones del modelo donde esa entidad es primaria (proyecto → proyecto_nombre).
    for (const f of foraneas) dimensiones.add(`${f}__*`)
  }
  for (const d of [...dimensiones].filter((x) => x.endsWith('__*'))) {
    dimensiones.delete(d)
    for (const x of [...dimensiones].filter((y) => y.startsWith(d.slice(0, -1)))) dimensiones.add(x)
  }
  return { dimensiones, metricas: [...metricas.matchAll(/^ {2}- name: (\w+)[\s\S]*?^ {4}meta: (\{.*\})$/gm)].map((m) => ({ nombre: m[1]!, meta: m[2]! })) }
}

test('TAR-18: ninguna dimensión, entidad, medida ni columna del paquete de Jira es una persona', () => {
  assert.ok(archivos.length >= 10, `el paquete tiene ${archivos.length} archivos`)
  for (const a of archivos) {
    const t = sinComentarios(readFileSync(a, 'utf8'))
    assert.doesNotMatch(t, /person|asignad|assignee|reporter|autor|author|usuario|account|email|display|creador|creator/i, `${a.slice(PAQUETE.length)} nombra a una persona`)
  }
  const macro = sinComentarios(readFileSync(join(PAQUETE, 'macros', 'jira_fuente.sql'), 'utf8'))
  assert.ok(!/personas/.test(macro), 'el paquete ni siquiera lee cuántas personas tenía cada grupo')
  const rutas = [...macro.matchAll(/read_json\('([^']*)'/g)].map((m) => m[1])
  assert.deepEqual(rutas, ['{{ env_var("GN_JIRA") }}/*.json'], 'revisor: la macro lee solo la carpeta de Jira de SU tenant, sin subir ni bajar de ella')
})

test('TAR-18: cada métrica de Jira declara su nivel, que existe como dimensión, y de cuándo son sus datos', () => {
  const { dimensiones, metricas } = lee()
  assert.ok(metricas.length >= 15, `${metricas.length} métricas`)
  assert.ok(dimensiones.has('proyecto__proyecto_nombre') && dimensiones.has('sprint__sprint_nombre'))
  assert.match(metricas.find((m) => m.nombre === 'jira_actualizada')?.meta ?? '', /fuente: "Jira"/, 'la fecha tampoco se guarda en caché')
  for (const m of metricas) {
    if (m.nombre === 'jira_actualizada') continue
    const grano = /grano: \[([^\]]*)\]/.exec(m.meta)?.[1]?.split(',').map((x) => x.trim().replace(/"/g, '')) ?? []
    assert.ok(grano.length > 0, `${m.nombre} no declara su nivel`)
    for (const g of grano) assert.ok(dimensiones.has(g), `${m.nombre}: el nivel ${g} no es una dimensión del paquete`)
    assert.match(m.meta, /frescura: "jira_actualizada", desactualizado_h: 48/, `${m.nombre} no dice de cuándo son sus datos`)
    assert.match(m.meta, /fuente: "Jira"/)
    assert.match(m.meta, /alertas: false/, `${m.nombre} admite alertas de rendimiento, que la spec deja fuera`)
  }
  const etiqueta = metricas.filter((m) => m.nombre.includes('etiqueta'))
  assert.ok(etiqueta.length >= 3 && etiqueta.every((m) => /grano: \["proyecto__proyecto_nombre", "\w+__etiqueta"\]/.test(m.meta)), 'una etiqueta es de un proyecto: su nivel lleva los dos')
})

test('TAR-18: el release 2.1.0 trae la plataforma 0.6.0 y el paquete 1.3.0 con los archivos de Jira, que solo añaden', () => {
  const d = defRelease('2.1.0')
  assert.deepEqual([d.semantica.version, d.semantica.archivos], ['1.3.0', 'paquete-jira'])
  assert.equal(d.semantica.explicaciones, undefined, 'ninguna dorada cambia: no hay nada que explicar')
  const base = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'estudio-dashboards', 'laboratorio', 'golfo_norte')
  for (const a of archivos) {
    const rel = a.slice(PAQUETE.length + 1)
    assert.throws(() => readFileSync(join(base, rel)), /ENOENT/, `${rel} pisaría un archivo del paquete base`)
  }
})
