/**
 * Lo que tienen que cumplir las credenciales de agente, en archivo y en la base (fase 8, decisión del laboratorio del
 * 2026-11-14): la da solo el laboratorio, para un negocio; la revoca el laboratorio o alguien del negocio con permiso de
 * aprobar; el negocio ve lo que hizo cada agente. Lo comparten `agentes.ts` (archivo) y `agentes-base.ts` (PGlite).
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ErrorAlmacen, MAXIMO_CREDENCIALES, type EntradaDeAgentes, type PuertoAlmacen } from '../dist/almacen/index.js';
import { A, ANA, B, BETO, CIRO, CUANDO, LAB } from './_acceso.ts';

const codigo = (c: string) => (e: unknown) => e instanceof ErrorAlmacen && e.codigo === c;
export const huellaDe = (n: number) => createHash('sha256').update(`secreto-de-prueba-${n}`).digest('hex');

export async function escenarioDeAgentes(como: (usuario: string) => PuertoAlmacen, entrada: () => EntradaDeAgentes): Promise<void> {
  // La da solo el laboratorio, siendo del negocio; el nombre se recorta y no se repite entre las vivas.
  await assert.rejects(como(ANA).agentes(A).emite('Hermes', huellaDe(1), ANA, CUANDO), codigo('sin-permiso'), 'alguien del cliente no da una credencial');
  await assert.rejects(como(CIRO).agentes(A).emite('Hermes', huellaDe(1), CIRO, CUANDO), codigo('sin-permiso'), 'nadie de otro negocio');
  const c = await como(LAB).agentes(A).emite('  Hermes  ', huellaDe(1), LAB, CUANDO);
  assert.deepEqual([c.nombre, c.creadaPor, c.revocada, c.revocadaPor], ['Hermes', LAB, null, null]);
  await assert.rejects(como(LAB).agentes(A).emite('Hermes', huellaDe(2), LAB, CUANDO), codigo('invalida'), 'dos vivas con el mismo nombre, no');
  await assert.rejects(como(LAB).agentes(A).emite('   ', huellaDe(2), LAB, CUANDO), codigo('invalida'), 'sin nombre, no');
  await assert.rejects(como(LAB).agentes(A).emite('Otro', 'no-es-una-huella', LAB, CUANDO), codigo('invalida'), 'solo una huella SHA-256');
  const deB = await como(LAB).agentes(B).emite('Hermes', huellaDe(3), LAB, CUANDO);

  // La galería la encuentra por la huella del secreto, con su negocio; nada por una huella que no existe.
  assert.deepEqual(await entrada().conectado(huellaDe(1)), { credencial: c.id, inquilino: A, nombre: 'Hermes', revocada: false });
  assert.equal(await entrada().conectado(huellaDe(9)), null);
  assert.equal(await entrada().conectado('x'), null);

  // Cada acción queda con su resultado, en la bitácora de su negocio; con una huella que no existe no se anota nada.
  await entrada().anota(huellaDe(1), { accion: 'ajusta', objeto: '/api/landings/x', resultado: 'hecha (200)', cuando: CUANDO });
  await entrada().anota(huellaDe(1), { accion: 'aprueba', objeto: '/api/landings/x/aprobacion', resultado: 'rechazada (403): lo hace una persona', cuando: CUANDO });
  await entrada().anota(huellaDe(3), { accion: 'lista', objeto: '/api/panel', resultado: 'hecha (200)', cuando: CUANDO });
  await assert.rejects(entrada().anota(huellaDe(9), { accion: 'lista', objeto: null, resultado: 'hecha (200)', cuando: CUANDO }), 'sin la huella no se escribe');
  const b = await como(BETO).agentes(A).bitacora();
  assert.deepEqual(b.map((x) => [x.accion, x.nombre, x.credencial, x.resultado]), [
    ['aprueba', 'Hermes', c.id, 'rechazada (403): lo hace una persona'], ['ajusta', 'Hermes', c.id, 'hecha (200)'],
  ], 'la ve cualquiera del negocio, lo último primero, y solo la de su negocio');

  // Revocar: no quien no tiene el permiso de aprobar; tampoco alguien de otro negocio; sí quien lo tiene, al instante.
  await assert.rejects(como(BETO).agentes(A).revoca(c.id, BETO, CUANDO), codigo('sin-permiso'), 'sin el permiso de aprobar no se revoca');
  await assert.rejects(como(CIRO).agentes(A).revoca(c.id, CIRO, CUANDO), codigo('no-existe'), 'para otro negocio no existe');
  await como(LAB).accesos(A).otorga(LAB, ANA, 'aprueba');
  const r = await como(ANA).agentes(A).revoca(c.id, ANA, CUANDO);
  assert.deepEqual([r.revocadaPor, r.revocada !== null], [ANA, true]);
  assert.equal((await entrada().conectado(huellaDe(1)))?.revocada, true, 'desde ese momento');
  const otraVez = await como(LAB).agentes(A).revoca(c.id, LAB, CUANDO);
  assert.equal(otraVez.revocadaPor, ANA, 'revocar otra vez no cambia la primera');
  assert.equal((await entrada().conectado(huellaDe(3)))?.revocada, false, 'la del otro negocio sigue viva');

  // Revocada, el nombre se puede volver a usar; a lo más diez vivas por negocio.
  const nueva = await como(LAB).agentes(A).emite('Hermes', huellaDe(4), LAB, CUANDO);
  for (let i = 1; i < MAXIMO_CREDENCIALES; i++) await como(LAB).agentes(A).emite(`Agente ${i}`, huellaDe(10 + i), LAB, CUANDO);
  await assert.rejects(como(LAB).agentes(A).emite('Una más', huellaDe(99), LAB, CUANDO), codigo('invalida'), `a lo más ${MAXIMO_CREDENCIALES} vivas`);
  const lista = await como(BETO).agentes(A).lista();
  assert.equal(lista.length, MAXIMO_CREDENCIALES + 1);
  assert.ok(lista.some((x) => x.id === nueva.id) && !lista.some((x) => x.id === deB.id), 'cada negocio ve las suyas');
  assert.ok(!JSON.stringify(lista).includes(huellaDe(1)), 'la lista no lleva la huella');
}
