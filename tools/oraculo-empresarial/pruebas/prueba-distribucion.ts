/**
 * La distribución para la empresa (1.5.0), armada y probada en cada `validate`: corre `npm run empaqueta:oraculo` con
 * `--salida` a un temporal. El empaquetador comprueba la lista cerrada de lo que sale y, con el zip descomprimido fuera
 * del repo, la versión, la demo, el diagnóstico, el MCP, `atender` con su `ss-triage` empaquetado, el respaldo y
 * `conectar`. Si un cambio en Soporte SAP, el grafo o el extractor rompe la distribución, cae aquí y no al entregarla.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { enPath } from '../src/diagnostico.ts';
import { raiz } from './_gog-falso.ts';

const repo = join(raiz, '..', '..');
const sinHerramientas = ['zip', 'unzip', 'npm'].filter((h) => !enPath(h));

test('la distribución se arma solo con lo de la lista y pasa su prueba fuera del repo', { skip: sinHerramientas.length ? `falta ${sinHerramientas.join(', ')}` : false }, () => {
  const salida = mkdtempSync(join(tmpdir(), 'oraculo-distribucion-'));
  try {
    const r = spawnSync(process.execPath, [join(repo, 'scripts', 'empaqueta-oraculo.mjs'), '--salida', salida], { cwd: repo, encoding: 'utf8', timeout: 600_000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /probada fuera del repo/);
    assert.doesNotMatch(r.stdout, /✗/);
    const version = (JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')) as { version: string }).version;
    const zip = join(salida, `oraculo-empresarial-${version}.zip`);
    assert.ok(existsSync(zip) && existsSync(`${zip}.sha256`), 'el zip y su huella');
  } finally { rmSync(salida, { recursive: true, force: true }); }
});
