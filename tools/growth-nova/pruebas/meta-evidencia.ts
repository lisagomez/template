/**
 * PRP-026, fase 4: la medición de la sandbox (`evidencia/sandbox-meta.ts`), corrida contra el Meta simulado. Lo que
 * escribe no lleva un valor, el id de la cuenta, el token ni una URL; sí los nombres de los campos (contraprueba: la
 * búsqueda de fugas no es ciega). Y mide lo que tiene que medir: permisos, cuenta, el rechazo sin `appsecret_proof`, la
 * cabecera, `paging.next` y cada consulta declarada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mideSandbox } from '../evidencia/sandbox-meta.ts';
import { CUENTA_SIMULADA } from '../dist/laboratorio/meta-simulado.js';
import { CAMPOS_SEMANA_DE_ANUNCIO } from '../dist/cerebro/semanas.js';
import { CAMPANAS_CLINICA, clinicaPlantada } from '../dist/sinteticos/index.js';
import { conSimulado, fetchLocal, mundoMeta, SANDBOX, SECRETO_CANARIO, TOKEN_CANARIO } from './_meta.ts';

const AHORA = new Date('2026-10-20T12:00:00.000Z'); // la última semana completa es la del 12 al 18 de octubre: la clínica sintética

test('la evidencia de la sandbox, contra el simulado: mide lo que debe y no lleva valores, ids, token ni URL', async () => {
  await conSimulado({}, async (s) => {
    const m = mundoMeta();
    try {
      m.guardaAmbos();
      const r = await m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, '--aplicar', '--confirmada-por', 'duena');
      assert.equal(r.codigo, 0, r.salida);
      const antes = s.llamadas.length;
      const e = await mideSandbox({ h: m.h, inquilino: SANDBOX.espacio, fetch: fetchLocal, meta: s.url, estudio: '6000000000000000001', caducidad: 'sin caducidad (panel)', ahora: AHORA });
      assert.deepEqual([e.host, e.versionPedida, e.permisos.exactos, e.cuentas.alcanzadas, e.cuentas.laDeclarada, e.tokenEnCabecera, e.pagingNextLlevaToken], ['simulado', 'v27.0', true, 1, true, 'aceptado', true]);
      assert.deepEqual(e.sinPrueba, { rechazada: true, http: 400, codigo: 100, subcodigo: null });
      assert.deepEqual(e.consultas.map((c) => [c.tipo, c.estado]), [['semanas', 'aceptada'], ['clinica', 'aceptada'], ['conciliacion', 'aceptada'], ['componentes', 'aceptada'], ['prueba_ab', 'aceptada']]);
      const semanas = e.consultas.find((c) => c.tipo === 'semanas')!;
      assert.ok(semanas.filas! > 0, 'la semana de la clínica trae filas');
      assert.ok(semanas.campos.every((c) => (CAMPOS_SEMANA_DE_ANUNCIO as readonly string[]).includes(c)) && semanas.campos.includes('spend'), 'solo nombres de campos, y los declarados');
      assert.equal(e.llamadas, s.llamadas.length - antes, 'cuenta sus llamadas: las que vio el simulado');
      const texto = JSON.stringify(e);
      const valores = clinicaPlantada({ semilla: 7, semanas: 6 }).semanal.data.filter((f) => f.date_start === '2026-10-12').flatMap((f) => [String(f.spend), String(f.impressions)]);
      for (const fuga of [TOKEN_CANARIO, SECRETO_CANARIO, CUENTA_SIMULADA.slice(4), 'http://', '/v27.0/', 'appsecret_proof', ...CAMPANAS_CLINICA.map((c) => c.nombre), ...valores]) {
        assert.ok(!texto.includes(fuga), `la evidencia lleva ${fuga}`);
      }
      assert.ok(texto.includes('"spend"'), 'contraprueba: los nombres de los campos sí están');
      const sinEstudio = await mideSandbox({ h: m.h, inquilino: SANDBOX.espacio, fetch: fetchLocal, meta: s.url, ahora: AHORA });
      assert.equal(sinEstudio.consultas.find((c) => c.tipo === 'prueba_ab')?.estado, 'no-medida');
      assert.match(sinEstudio.caducidadDelToken, /no anotada/);
    } finally { m.limpia(); }
  });
});

test('la evidencia anota lo que Meta rechaza, con su código, sin detenerse (un límite en los Insights)', async () => {
  await conSimulado({}, async (s) => {
    const m = mundoMeta();
    try {
      m.guardaAmbos();
      await m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, '--aplicar', '--confirmada-por', 'duena');
      s.cambia(['limite']);
      const e = await mideSandbox({ h: m.h, inquilino: SANDBOX.espacio, fetch: fetchLocal, meta: s.url, ahora: AHORA });
      const semanas = e.consultas.find((c) => c.tipo === 'semanas')!;
      assert.deepEqual([semanas.estado, semanas.motivo, semanas.codigo], ['rechazada', 'limite', 80000]);
      assert.equal(e.permisos.exactos, true, 'lo demás se midió igual');
      // Y la evidencia tampoco manda el token a otro host que el de la conexión (revisor fresco, hallazgo 1).
      await conSimulado({}, async (otro) => {
        await assert.rejects(mideSandbox({ h: m.h, inquilino: SANDBOX.espacio, fetch: fetchLocal, meta: otro.url, ahora: AHORA }), /se conectó contra/);
        assert.equal(otro.llamadas.length, 0);
      });
    } finally { m.limpia(); }
  });
});
