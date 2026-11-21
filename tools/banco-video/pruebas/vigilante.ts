/**
 * El vigilante del pod (RF-23), el Python que corre dentro del pod, probado con un `runpodctl` falso.
 * Decide solo con la actividad del pod: no le pregunta a esta máquina ni al orquestador.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { temporal } from './_ayuda.ts';

const VIGILANTE = fileURLToPath(new URL('../pod/vigilante.py', import.meta.url));
const INICIO = Date.parse('2026-11-21T12:00:00Z') / 1000;
const iso = (s: number) => new Date(s * 1000).toISOString();

/** Una vuelta del vigilante a la hora `t`, con su directorio y un runpodctl que anota lo que le piden. */
function vuelta(dir: string, t: number, actividad: object | null, extra: Record<string, string> = {}) {
  const bin = join(dir, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'runpodctl'), `#!/bin/sh\necho "$@" >> "${join(dir, 'llamadas.txt')}"\n`);
  chmodSync(join(bin, 'runpodctl'), 0o755);
  if (actividad) writeFileSync(join(dir, 'banco', 'actividad.json'), JSON.stringify(actividad));
  const salida = execFileSync('python3', ['-I', VIGILANTE, '--una-vez'], {
    env: { NODE_ENV: 'test', PATH: `${bin}:/usr/bin:/bin`, BANCO_DIR: join(dir, 'banco'), RUNPOD_POD_ID: 'pod-prueba', VIGILANTE_AHORA: String(t), ...extra }, encoding: 'utf8',
  });
  return { latido: JSON.parse(salida) as { apagar: boolean; motivo: string; accion?: string }, llamadas: existsSync(join(dir, 'llamadas.txt')) ? readFileSync(join(dir, 'llamadas.txt'), 'utf8') : '' };
}

const nuevo = () => { const d = temporal('vigilante-'); mkdirSync(join(d, 'banco')); return d; };

test('RF-23: sin clip en curso, a los 9 minutos no apaga y a los 11 sí, con el runpodctl del pod', () => {
  const d = nuevo();
  vuelta(d, INICIO, { en_curso: false, ultima: iso(INICIO) });
  assert.equal(vuelta(d, INICIO + 9 * 60, null).latido.apagar, false);
  const r = vuelta(d, INICIO + 11 * 60, null);
  assert.equal(r.latido.apagar, true);
  assert.equal(r.llamadas.trim(), 'pod stop pod-prueba', 'APAGA (no termina): el volumen con clips sin traer se conserva');
  assert.match(r.latido.accion ?? '', /apagado/);
});

test('un clip en curso no se interrumpe, pero uno colgado más de 45 minutos sí', () => {
  const d = nuevo();
  vuelta(d, INICIO, { en_curso: true, ultima: iso(INICIO) });
  assert.equal(vuelta(d, INICIO + 20 * 60, null).latido.apagar, false);
  assert.equal(vuelta(d, INICIO + 46 * 60, null).latido.apagar, true);
});

test('sin actividad legible cuenta desde su arranque; y la vida máxima apaga pase lo que pase', () => {
  const d = nuevo();
  assert.equal(vuelta(d, INICIO, null).latido.apagar, false);
  assert.equal(vuelta(d, INICIO + 11 * 60, null).latido.apagar, true);
  const e = nuevo();
  vuelta(e, INICIO, { en_curso: true, ultima: iso(INICIO) });
  assert.equal(vuelta(e, INICIO + 9 * 3600, { en_curso: true, ultima: iso(INICIO + 9 * 3600 - 60) }).latido.apagar, true, 'tope duro de 8 h');
});

test('cada vuelta deja su latido, y si no puede apagar lo dice en vez de callar', () => {
  const d = nuevo();
  vuelta(d, INICIO, { en_curso: false, ultima: iso(INICIO) });
  const sin = execFileSync('python3', ['-I', VIGILANTE, '--una-vez'], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin', BANCO_DIR: join(d, 'banco'), RUNPOD_POD_ID: 'p', VIGILANTE_AHORA: String(INICIO + 3600) }, encoding: 'utf8' });
  assert.match(JSON.parse(sin).accion, /NO SE PUDO APAGAR/);
  assert.equal((JSON.parse(readFileSync(join(d, 'banco', 'latido.json'), 'utf8')) as { cuando: string }).cuando, iso(INICIO + 3600).replace('.000Z', 'Z'));
});
