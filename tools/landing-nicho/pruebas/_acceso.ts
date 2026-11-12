/**
 * Lo que tiene que cumplir quién-puede-qué en los dos almacenes, el de archivo del laboratorio y el de Supabase:
 * dos clientes sintéticos, una persona del laboratorio y una por rol (spec 016, RF-2 a RF-5 y RF-67; decisiones del
 * laboratorio del 2026-11-12). `como(x)` es el almacén visto por esa persona.
 *
 * Que lo de otro negocio no se lea lo garantiza cada uno a su manera: la base con su RLS (`acceso-base.ts`) y la galería,
 * que sobre el archivo responde 404 antes de leer (`revision.ts`, `acceso.ts`).
 */
import assert from 'node:assert/strict';
import { ErrorAlmacen, type PuertoAlmacen, type Revision } from '../dist/almacen/index.js';
import { especificacion } from './_ayuda.ts';

export const A = 'nogal-y-sal';
export const B = 'sonrisa-norte';
export const LAB = '20000000-0000-4000-8000-00000000000a';
/** De A, sin permisos al empezar. */
export const ANA = '20000000-0000-4000-8000-0000000000a1';
/** De A, y nunca le dan nada. */
export const BETO = '20000000-0000-4000-8000-0000000000b1';
/** De B. */
export const CIRO = '20000000-0000-4000-8000-0000000000c1';
export const CUANDO = '2026-11-12T10:00:00.000Z';

const codigo = (c: string) => (e: unknown) => e instanceof ErrorAlmacen && e.codigo === c;

export function revisionDe(version: number, huella: string, veredicto: Revision['veredicto'] = 'aprobado'): Revision {
  return { version, huella, reglasHuella: 'reglas@1', veredicto, gates: 28, pasados: veredicto === 'aprobado' ? 28 : 27, hallazgos: [], cuando: CUANDO };
}

export async function escenarioDeAcceso(como: (usuario: string) => PuertoAlmacen): Promise<void> {
  // RF-2 y RF-3: cada quien ve sus negocios; el de otro no existe para él.
  assert.deepEqual(await como(ANA).negociosDe(ANA), [A]);
  assert.deepEqual(await como(LAB).negociosDe(LAB), [A, B]);
  assert.equal((await como(CIRO).accesos(A).de(CIRO)).miembro, false);
  assert.deepEqual(await como(ANA).accesos(A).de(ANA), { usuario: ANA, miembro: true, laboratorio: false, permisos: [] });

  // Aprobar y publicar los da solo el laboratorio, y los puede dar a alguien del cliente.
  await como(LAB).accesos(A).otorga(LAB, ANA, 'aprueba');
  await como(LAB).accesos(A).otorga(LAB, ANA, 'publica');
  await como(LAB).accesos(A).otorga(LAB, ANA, 'publica');
  await assert.rejects(como(ANA).accesos(A).otorga(ANA, BETO, 'aprueba'), codigo('sin-permiso'), 'alguien del cliente no da aprobar');
  await assert.rejects(como(CIRO).accesos(A).otorga(CIRO, BETO, 'publica'), codigo('sin-permiso'), 'nadie de otro negocio da nada');
  await assert.rejects(como(LAB).accesos(A).otorga(LAB, CIRO, 'aprueba'), codigo('no-existe'), 'solo se da a un miembro');

  // Ver contactos: el laboratorio no se lo da a sí mismo; alguien del cliente que lo tiene, sí.
  await assert.rejects(como(LAB).accesos(A).otorga(LAB, LAB, 've_contactos'), codigo('sin-permiso'));
  await como(LAB).accesos(A).otorga(LAB, ANA, 've_contactos');
  await assert.rejects(como(BETO).accesos(A).otorga(BETO, LAB, 've_contactos'), codigo('sin-permiso'), 'sin tenerlo no lo da');
  await como(ANA).accesos(A).otorga(ANA, LAB, 've_contactos');
  assert.deepEqual((await como(LAB).accesos(A).de(LAB)).permisos, ['ve_contactos']);
  assert.deepEqual((await como(LAB).accesos(B).de(LAB)).permisos, [], 'el permiso es de un negocio');
  await assert.rejects(como(BETO).accesos(A).retira(BETO, LAB, 've_contactos'), codigo('sin-permiso'));
  await como(ANA).accesos(A).retira(ANA, LAB, 've_contactos');
  await como(ANA).accesos(A).retira(ANA, LAB, 've_contactos');
  assert.deepEqual((await como(LAB).accesos(A).de(LAB)).permisos, [], 'el cliente se lo quita');

  // Lo que ve un miembro: quién más es del negocio y la bitácora, la más nueva primero.
  const miembros = [...(await como(BETO).accesos(A).miembros())].sort((x, y) => x.usuario.localeCompare(y.usuario));
  assert.deepEqual(miembros.map((m) => [m.usuario, m.laboratorio, m.permisos]), [
    [LAB, true, []], [ANA, false, ['aprueba', 'publica', 've_contactos']], [BETO, false, []],
  ].sort((x, y) => String(x[0]).localeCompare(String(y[0]))));
  const bitacora = await como(BETO).accesos(A).bitacora();
  assert.deepEqual(bitacora.map((m) => [m.accion, m.permiso, m.usuario, m.por]), [
    ['retira', 've_contactos', LAB, ANA], ['otorga', 've_contactos', LAB, ANA], ['otorga', 've_contactos', ANA, LAB],
    ['otorga', 'publica', ANA, LAB], ['otorga', 'aprueba', ANA, LAB],
  ]);
}

/** RF-6 y RF-24: la revisión se guarda con su versión y su huella, y la lee igual un almacén nuevo (un reinicio). */
export async function escenarioDeRevision(como: (usuario: string) => PuertoAlmacen, reinicia: (usuario: string) => PuertoAlmacen): Promise<string> {
  const s = await especificacion(A, 'comedores-de-oficina', 'descubre');
  const l = await como(ANA).crea({ inquilino: A, titulo: 'Comedores de oficina', origen: 'trio:plano-1', especificacion: s, autor: ANA, cuando: CUANDO });
  const h1 = 'a'.repeat(64);
  await como(ANA).revisiones(A).guarda(l.id, revisionDe(1, 'b'.repeat(64), 'rechazado'));
  await como(ANA).revisiones(A).guarda(l.id, revisionDe(1, h1));
  await assert.rejects(como(ANA).revisiones(A).guarda(l.id, revisionDe(7, h1)), codigo('no-existe'), 'una versión que no existe');
  const leidas = await reinicia(BETO).revisiones(A).lee(l.id);
  assert.deepEqual(leidas.map((r) => [r.version, r.veredicto, r.huella]), [[1, 'rechazado', 'b'.repeat(64)], [1, 'aprobado', h1]], 'el historial entero, en orden');
  return l.id;
}
