/**
 * El contrato del paquete, por el camino de un consumidor DENTRO del monorepo: cada entrada de `exports` se importa por
 * el NOMBRE del paquete (`@tu-scope/plataforma/<subpath>`), que Node resuelve con el mapa de `exports`. Importar
 * `../dist/<módulo>.js` directo no habría visto que `./superficies` apuntaba a un archivo que no existía (0.4.4).
 * No prueba el tarball ni la carga fuera del monorepo: `./contratos` y `./superficies` leen el `dist` de sus hermanas
 * por ruta relativa (README, «Instalación»).
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAQUETE = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')) as { name: string; exports: Record<string, { types: string; import: string }> }

for (const [subpath, destino] of Object.entries(PAQUETE.exports)) {
  const nombre = subpath === '.' ? PAQUETE.name : `${PAQUETE.name}/${subpath.slice(2)}`
  test(`«${nombre}» carga por su nombre y trae sus tipos`, async () => {
    assert.ok(existsSync(join(RAIZ, destino.types)), `falta ${destino.types}`)
    const modulo = (await import(nombre)) as Record<string, unknown>
    assert.ok(Object.keys(modulo).length > 0, `${nombre} no exporta nada`)
  })
}

test('`./obs` da el trazador, el colector y el error visible, y nada que levante un servidor por su cuenta', async () => {
  const o = (await import(`${PAQUETE.name}/obs`)) as Record<string, unknown>
  assert.deepEqual(Object.keys(o).sort(), ['AREAS', 'SCHEMA_URL', 'SEMCONV', 'arbol', 'clasificaError', 'errorVisible', 'forma', 'huellaError', 'leeSpans', 'leeTraceparent', 'permitido', 'servidorColector', 'sinObs', 'trazador'])
  const v = (o.errorVisible as (a: string, n: number, origen: string, m: string, t: string) => { texto: string })('datos', 4, 'consumidor', 'falla', 'a'.repeat(32))
  assert.match(v.texto, /^t25-dat-004 · traza a{32}$/)
})

test('`./superficies` da los cuatro servidores y sus metadatos, y nada interno', async () => {
  const s = (await import(`${PAQUETE.name}/superficies`)) as Record<string, unknown>
  assert.deepEqual(Object.keys(s).sort(), ['metadatosIdp', 'metadatosRecurso', 'servidorA2A', 'servidorIdp', 'servidorMcpRemoto', 'servidorWeb', 'tarjeta'])
  for (const v of Object.values(s)) assert.equal(typeof v, 'function')
})
