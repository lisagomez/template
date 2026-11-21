/** La ceguera (RF-25 a RF-28) y la revelación (RF-29 a RF-32), con clips reales. */
import assert from 'node:assert/strict';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  CORRESPONDENCIA, CorrespondenciaAlterada, Incompleta, PLANTILLA, cargaReglaSellada, codigosDelPaquete, empaqueta, leeSello, mide, revela, verificaCeguera,
  type ClipParaCiego,
} from '../dist/index.js';
import { clipDePrueba, temporal } from './_ayuda.ts';

const MOTORES = ['wan-2.2', 'ltx-2.5', 'referencia'];

async function clips(dir: string): Promise<ClipParaCiego[]> {
  const salida: ClipParaCiego[] = [];
  for (const escena of ['e01', 'e02']) {
    for (const [n, motor] of MOTORES.entries()) {
      const task_id = `t-${escena}${n}abcdef0123`;
      const archivo = join(dir, `${task_id}.mp4`);
      await clipDePrueba(archivo, { audio: motor !== 'wan-2.2', comentario: `task_id=${task_id};motor=${motor}` });
      salida.push({ task_id, toma: { escena, formato: 'h', motor }, archivo });
    }
  }
  return salida;
}

const llena = (paquete: string, dejarHueco = false) => {
  const [cab, ...filas] = readFileSync(join(paquete, PLANTILLA), 'utf8').trim().split('\n');
  const llenas = filas.map((f, i) => {
    const c = f.split(',');
    const nota = String((i % 5) + 1);
    return [c[0], c[1], c[2], c[3], nota, nota, nota, dejarHueco && i === 2 ? '' : nota, i % 2 ? 'sí' : 'no', ''].join(',');
  });
  writeFileSync(join(paquete, PLANTILLA), `${[cab, ...llenas].join('\n')}\n`);
};

test('siembra ceguera: sin audio, sin metadatos que delaten, códigos que no derivan del motor ni del task_id', async () => {
  const dir = temporal();
  const c = await clips(dir);
  assert.equal((await mide(c[1]!.archivo)).audio, true, 'el original de LTX trae audio');
  assert.ok(readFileSync(c[0]!.archivo).includes(Buffer.from(c[0]!.task_id)), 'el original lleva el task_id en sus metadatos');
  const p = await empaqueta(c, join(dir, 'paquete'), join(dir, 'sellado'));
  assert.equal(p.clips, 6);
  assert.deepEqual(await verificaCeguera(join(dir, 'paquete'), [...c.map((x) => x.task_id), ...MOTORES]), []);
  const codigos = codigosDelPaquete(join(dir, 'paquete'));
  assert.equal(new Set(codigos).size, 6);
  for (const k of codigos) assert.match(k, /^[A-HJKMNP-Z2-9]{6}$/);
  const otra = await empaqueta(c, join(dir, 'paquete-2'), join(dir, 'sellado-2'));
  assert.notDeepEqual(codigosDelPaquete(join(dir, 'paquete-2')), codigos, 'otra corrida, otros códigos: no salen de nada fijo');
  assert.notEqual(otra.huellaCorrespondencia, p.huellaCorrespondencia);
  assert.equal(statSync(join(dir, 'sellado', CORRESPONDENCIA)).mode & 0o777, 0o600, 'la correspondencia, solo para su dueño');
  assert.ok(!readFileSync(join(dir, 'paquete', PLANTILLA), 'utf8').includes('wan'), 'la plantilla no nombra motores');
});

test('siembra ceguera: un task_id dentro del paquete y un clip con audio se cazan', async () => {
  const dir = temporal();
  const c = await clips(dir);
  await empaqueta(c, join(dir, 'paquete'), join(dir, 'sellado'));
  writeFileSync(join(dir, 'paquete', 'e01-h', 'nota.txt'), `revisar ${c[0]!.task_id}`);
  await clipDePrueba(join(dir, 'paquete', 'e02-h', 'ZZZZZZ.mp4'), { audio: true });
  const h = await verificaCeguera(join(dir, 'paquete'), [...c.map((x) => x.task_id), ...MOTORES]);
  assert.ok(h.some((x) => x.includes(c[0]!.task_id)), h.join('\n'));
  assert.ok(h.some((x) => /todavía lleva audio/.test(x)), h.join('\n'));
});

test('siembra revelación: si falta una calificación no se revela nada, y se dice cuál falta', async () => {
  const dir = temporal();
  const c = await clips(dir);
  const p = await empaqueta(c, join(dir, 'paquete'), join(dir, 'sellado'));
  llena(join(dir, 'paquete'), true);
  const regla = await cargaReglaSellada(leeSello().huella);
  await assert.rejects(revela(join(dir, 'paquete'), join(dir, 'sellado'), p.huellaCorrespondencia, regla), (e: Error) => e instanceof Incompleta && e.faltan.length === 1 && /calidad/.test(e.faltan[0]!));
});

test('siembra revelación: una correspondencia que cambió después de sellarse no se usa', async () => {
  const dir = temporal();
  const c = await clips(dir);
  const p = await empaqueta(c, join(dir, 'paquete'), join(dir, 'sellado'));
  llena(join(dir, 'paquete'));
  const ruta = join(dir, 'sellado', CORRESPONDENCIA);
  writeFileSync(ruta, readFileSync(ruta, 'utf8').replace('wan-2.2', 'ltx-2.5'));
  await assert.rejects(revela(join(dir, 'paquete'), join(dir, 'sellado'), p.huellaCorrespondencia, await cargaReglaSellada(leeSello().huella)), CorrespondenciaAlterada);
});

test('RF-32: con todo calificado se revela, y cada motor tiene el promedio de sus clips', async () => {
  const dir = temporal();
  const c = await clips(dir);
  const p = await empaqueta(c, join(dir, 'paquete'), join(dir, 'sellado'));
  llena(join(dir, 'paquete'));
  const r = await revela(join(dir, 'paquete'), join(dir, 'sellado'), p.huellaCorrespondencia, await cargaReglaSellada(leeSello().huella));
  assert.deepEqual([...r.porMotor.keys()], ['ltx-2.5', 'referencia', 'wan-2.2']);
  const total = [...r.porMotor.values()].reduce((n, x) => n + x.clips, 0);
  assert.equal(total, 6);
  for (const x of r.porMotor.values()) assert.ok(x.calificacion !== null && x.calificacion >= 1 && x.calificacion <= 5);
});
