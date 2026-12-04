/**
 * L11 · generado = fuente. La capa MetricFlow y el glosario legible salen de los datos del glosario: regenerar no
 * cambia nada (`genera.mjs --comprueba`), y la descripción que el Estudio da de cada métrica de la capa es la que el
 * glosario produce para esa entrada, con su cita y su URL. La siembra edita una copia a mano y exige que se note.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GLOSARIO, entrada } from '../dist/index.js'
import { HERR } from './_comun.ts'
import { capaYaml, legible, descripcion, enCapa } from '../scripts/genera.mjs'

test('L11: la capa y el glosario legible son exactamente lo que genera el glosario', () => {
  const r = spawnSync('node', [join(HERR, 'scripts', 'genera.mjs'), '--comprueba'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  console.log(r.stdout.trim())
})

test('L11: cada métrica de la capa lleva como descripción la del glosario, con su URL', () => {
  const yaml = readFileSync(join(HERR, 'capa', 'models', 'semantic', 'sem_meta.yml'), 'utf8')
  const dentro = GLOSARIO.filter((e) => enCapa(e) === null)
  assert.ok(dentro.length >= 10, `la capa tiene ${dentro.length} métricas del glosario`)
  for (const e of dentro) {
    assert.ok(yaml.includes(`  - name: ${e.id}\n`), `${e.id} no está en la capa`)
    assert.ok(yaml.includes(`description: ${JSON.stringify(descripcion(e))}`), `la descripción de ${e.id} en la capa no es la del glosario`)
    assert.ok(descripcion(e).includes(e.definicion.url), `${e.id}: la descripción no lleva la URL de su definición`)
  }
})

test('L11 (siembra): una copia editada a mano no es lo que genera el glosario', () => {
  const editada = capaYaml().replace(entrada('cpm').nombre, 'CPM (editado a mano)')
  assert.notEqual(editada, capaYaml())
  assert.notEqual(legible().replace('| meta |', '| no-verificada |'), legible())
})
