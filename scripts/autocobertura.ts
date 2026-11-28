#!/usr/bin/env node
/**
 * AutoCover propio: pide al trío pruebas unitarias para módulos sin cobertura (PRP-021).
 *
 *   npm run autocobertura -- src/features/auth/services/destino.ts            # con el modelo de la clase `pruebas`
 *   npm run autocobertura -- <modulo> --prueba <archivo>                        # sin modelo: juzga una prueba ya escrita
 *   npm run autocobertura -- <modulo> --aprueba "el laboratorio"                # y, si el Supervisor aprueba, la copia al repo
 *
 * Sin `--prueba` hace falta OPENROUTER_API_KEY: el modelo sale pineado de `routing-modelos.json` (C8)
 * y cada llamada se anota en el libro de gasto. La llave solo se confirma presente, nunca se imprime.
 * Sin `--aprueba` no escribe nada en el repo: deja el paquete en el laboratorio y dice su huella.
 * Copiar al repo no es publicar: la prueba entra por PR y la revisa una persona.
 */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { armaTrio, copiaAprobada, generadorFijo, generadorModelo, idDeTarea, type Generador } from '../tools/autocobertura/dist/index.js';
import { costeUsd, modeloPara } from '../src/lib/ai/routing.ts';

const raizRepo = resolve(import.meta.dirname, '..');
const INQUILINO = 'repo';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { prueba: { type: 'string' }, aprueba: { type: 'string' }, rondas: { type: 'string' }, intentos: { type: 'string' } },
});

function generador(): Generador {
  if (values.prueba) {
    if (positionals.length !== 1) throw new Error('--prueba va con un solo módulo');
    return generadorFijo({ [positionals[0] ?? '']: [readFileSync(resolve(values.prueba), 'utf8')] }, `fijo:${values.prueba}`);
  }
  const llave = process.env.OPENROUTER_API_KEY ?? '';
  // Sin llave se sigue: el departamento igual dice qué módulos se omiten y por qué; generar es lo que falla.
  if (!llave) return { nombre: 'sin-llave', async genera() { throw new Error('OPENROUTER_API_KEY ausente: pásala en el entorno o usa --prueba <archivo>'); } };
  console.log(`OPENROUTER_API_KEY presente (${llave.length} caracteres)`);
  const { modelo } = modeloPara('pruebas');
  return generadorModelo({ url: 'https://openrouter.ai/api/v1/chat/completions', llave, modelo, clase: 'pruebas', costea: (u) => costeUsd('pruebas', u) });
}

async function principal(): Promise<number> {
  if (!positionals.length) { console.error('uso: npm run autocobertura -- <modulo…> [--prueba archivo] [--aprueba persona]'); return 2; }
  const raiz = mkdtempSync(join(tmpdir(), 'autocobertura-lab-'));
  const trio = armaTrio({ repo: raizRepo, raiz, generador: generador(), ...(values.rondas ? { rondasMax: Number(values.rondas) } : {}) });
  const vista = await trio.orq.pide(INQUILINO, 'autocobertura', { modulos: positionals, ...(values.intentos ? { intentos_max: Number(values.intentos) } : {}) });
  if (vista.rechazo) { console.log(`rechazo: ${vista.rechazo}`); return 1; }
  await trio.orq.quietas();
  let rojos = 0;
  for (const ruta of positionals) {
    const fila = await trio.orq.lee(INQUILINO, idDeTarea(ruta));
    if (!fila) { console.log(`· ${ruta}: omitido`); continue; }
    console.log(`\n${ruta} → ${fila.estado} en ${fila.intentos} intento(s)`);
    for (const g of fila.veredicto?.gates ?? []) console.log(`  ${g.estado === 'paso' ? '✔' : '✖'} ${g.regla}: ${g.evidencia.split('\n')[0]}`);
    if (fila.estado !== 'aprobada' || !fila.huella) { rojos += 1; continue; }
    console.log(`  huella ${fila.huella}`);
    if (!values.aprueba) { console.log(`  paquete: ${join(trio.volumen, fila.resultado?.worktree ?? '')}`); continue; }
    await trio.orq.aprueba(INQUILINO, fila.task_id, fila.huella, values.aprueba);
    const copia = await copiaAprobada(trio, raizRepo, INQUILINO, fila.task_id);
    console.log(copia.ok ? `  aprobada por ${values.aprueba}: ${copia.destino}` : `  no se copió: ${copia.motivo}`);
  }
  const gasto = trio.libro.filas();
  console.log(`\ngasto: ${gasto.length} llamada(s), US$${gasto.reduce((s, f) => s + (f.costoUsd ?? 0), 0).toFixed(4)}${gasto.some((f) => f.costoUsd === null) ? ' (alguna sin dato de uso: el total no está completo)' : ''}`);
  return rojos ? 1 : 0;
}

principal().then((c) => { process.exitCode = c; }, (e: unknown) => { console.error(e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
