/**
 * Genera la EVIDENCIA del goal Growth NOVA: corre el laboratorio de punta a punta (con el Oráculo cableado por su
 * puerto), escribe los JSON en `docs/goals/growth-nova-evidencia/` y las páginas de las capturas (con la marca de cada
 * inquilino) en el directorio que se le pase. Nada sale de la máquina.
 *
 *   node tools/growth-nova/evidencia/genera.ts <dir-de-paginas>
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { corrida, cobertura, asignacion, doloresRecuperados, selloDeLaVerdad } from '../dist/laboratorio/index.js';
import { superficiesDelContrato, ratioDeAutomatizacion, type LectorDeReglas } from '../dist/index.js';
import { ejecutaCli, guardaCola } from '../dist/cli.js';
import { paginas } from './paginas.ts';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const DESTINO = join(REPO, 'docs/goals/growth-nova-evidencia');
const PAGINAS = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'growth-nova-paginas-'));
const escribe = (nombre: string, datos: unknown) => writeFileSync(join(DESTINO, nombre), `${JSON.stringify(datos, (_k, v) => (typeof v === 'bigint' ? String(v) : v), 2)}\n`);

/** El puerto del Oráculo: sus fuentes `.ts` por import dinámico, con su casa en un temporal (no ensucia el repo). */
async function lectorDelOraculo(): Promise<LectorDeReglas> {
  process.env.ORACULO_HOME = mkdtempSync(join(tmpdir(), 'growth-nova-oraculo-'));
  const R = join(REPO, 'tools/oraculo-empresarial/src');
  const { AlmacenSqliteLocal } = (await import(join(R, 'almacen/sqlite-local.ts'))) as { AlmacenSqliteLocal: new (o: object) => unknown };
  const { ingestarCarpetaEmpresa } = (await import(join(R, 'ingesta/ingestar-carpeta.ts'))) as { ingestarCarpetaEmpresa: (a: unknown, d: string) => unknown };
  const { consultarOraculo } = (await import(join(R, 'motores/oraculo.ts'))) as { consultarOraculo: (a: unknown, q: string) => { veredictoReglas: { reglasAplicables: { codigo: string; veredicto: string; citaTextual: string; origenArchivo: string }[] } } };
  return (politicas) => {
    const dir = mkdtempSync(join(tmpdir(), 'growth-nova-politicas-'));
    for (const p of politicas) writeFileSync(join(dir, p.nombre), p.texto);
    const almacen = new AlmacenSqliteLocal({ rutaDb: ':memory:', inquilino: 'agencia-lumbre' });
    ingestarCarpetaEmpresa(almacen, dir);
    return consultarOraculo(almacen, '¿Qué reglas y políticas de la casa aplican a cafeterías, crédito y muestras?').veredictoReglas.reglasAplicables
      .map((r) => ({ codigo: r.codigo, veredicto: r.veredicto, cita: r.citaTextual, origen: r.origenArchivo.split('/').at(-1) ?? r.origenArchivo }));
  };
}

mkdirSync(DESTINO, { recursive: true });
mkdirSync(PAGINAS, { recursive: true });
const lector = await lectorDelOraculo();
const t0 = Date.now();
const c = await corrida({ volumen: mkdtempSync(join(tmpdir(), 'growth-nova-vol-')), lectorDeReglas: lector });
const ms = Date.now() - t0;
const cob = cobertura(1000);
const asig = asignacion(200, 26);
const pyme = c.productos['agencia-lumbre']!;
const casa = c.productos['turno-25']!;

{
  // La firma de la Agent Card es de una llave efímera del proceso: se guarda que está firmada y con qué, no su valor.
  const t = c.tarjeta as { signatures?: { protected: string }[] };
  const firmas = (t.signatures ?? []).map((f) => ({ cabecera: JSON.parse(Buffer.from(f.protected, 'base64url').toString('utf8')) as unknown, firma: 'ES256 de una llave efímera: omitida' }));
  const s = superficiesDelContrato();
  escribe('contrato.json', { ...s, huella: `sha256:${s.huella}`, tarjeta: { ...t, signatures: firmas } });
}
escribe('entrevista.json', { pyme: c.turnos, casa: c.casa, tareaDecision: c.tareaDecision });
escribe('calibracion.json', { sello: selloDeLaVerdad(), cobertura: cob, asignacion: asig, dolores: doloresRecuperados(pyme.casos.casos.map((x) => x.impide)) });
escribe('estrategias.json', Object.fromEntries(Object.values(c.productos).map((p) => [p.e.inquilino, { marca: p.inquilino.marca.nombre, texto: p.estrategia.texto, hipotesis: p.estrategia.textoHipotesis, verificacion: p.estrategia.verificacion, permitidos: p.estrategia.permitidos.map((x) => ({ etiqueta: x.etiqueta, clase: x.clase, num: String(x.num), den: String(x.den) })), terminos: p.terminos, decision: p.decision, meta: p.meta, version: p.estrategia.version }])));
escribe('productos.json', Object.fromEntries(Object.values(c.productos).map((p) => [p.e.inquilino, { hechos: p.hechos, casos: p.casos.casos, dolores: p.casos.dolores, canales: p.canales, unidad: p.unidad, fallosFinanzas: p.fallosFinanzas, diagnostico: p.diagnostico, caso: p.caso.estado === 'derivado' ? { estado: 'derivado', supuestos: p.caso.supuestos, escenarios: p.caso.caso.escenarios } : p.caso }])));
escribe('eleccion.json', { registro: c.eleccion?.registro ?? null, opciones: c.eleccion?.presentacion.opciones ?? [], escenarios: c.eleccion?.presentacion.escenarios ?? [], recomendada: c.eleccion?.presentacion.recomendada ?? null, porque: c.eleccion?.presentacion.porque ?? null, falla: c.falla });
escribe('supervisor.json', { veredictos: c.veredictos, trampas: c.trampas });
escribe('operacion.json', { bitacora: c.ciclo.bitacora, ratio: c.ratio, ratioCasa: ratioDeAutomatizacion(c.cicloCasa.bitacora), decisiones: c.ciclo.decisiones.map((d) => ({ semana: d.semana, antes: d.antes.filas, despues: d.despues.filas, tipo: d.despues.tipo })) });

process.env.GROWTH_NOVA_HOME = mkdtempSync(join(tmpdir(), 'growth-nova-home-'));
for (const cola of Object.values(c.colas)) guardaCola(cola);
const publicar = c.colas['agencia-lumbre']!.pendientes[1]!.huella;
const cli = {
  ayuda: ejecutaCli(['--help']).salida,
  colaCasa: ejecutaCli(['cola', '--inquilino', 'turno-25']).salida,
  colaPyme: ejecutaCli(['cola', '--inquilino', 'agencia-lumbre']).salida,
  enSeco: ejecutaCli(['aprueba', publicar, '--inquilino', 'agencia-lumbre', '--accion', 'aprobar', '--persona', 'duena-sintetica'], () => '2026-11-29').salida,
  huellaAjena: ejecutaCli(['aprueba', c.hil.huellaAjena, '--inquilino', 'agencia-lumbre', '--accion', 'aprobar', '--persona', 'duena-sintetica'], () => '2026-11-29').salida,
};
escribe('hil.json', { hil: c.hil, colas: Object.fromEntries(Object.entries(c.colas).map(([k, v]) => [k, { pendientes: v.pendientes, decisiones: v.decisiones }])), cli });
paginas(PAGINAS, c, casa, pyme);
console.log(JSON.stringify({ ms, destino: DESTINO, paginas: PAGINAS, ratio: c.ratio.ratio, trampas: c.trampas.length }));
