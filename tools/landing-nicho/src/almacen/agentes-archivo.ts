/**
 * Las credenciales de agente en archivo (fase 8): el mismo contrato y las mismas reglas que
 * `supabase/migrations/20261114100000_lp_plano_agentes.sql`. Viven en `<raíz>/.agentes.json` (solo para el usuario de la
 * galería, `0600`), que se reescribe entero por renombrado. Quién es del laboratorio, quién es miembro y quién tiene
 * `aprueba` se lee de `.acceso.json`.
 *
 * Decisión del laboratorio del 2026-11-14: la da solo el laboratorio, para un solo negocio; la revoca el laboratorio o una
 * persona del negocio con permiso de aprobar; el negocio ve la bitácora de sus agentes. Se guarda la huella del secreto,
 * nunca el secreto.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import type { ArchivoDeAcceso, EstadoAcceso } from './acceso.js';
import {
  ACCION_DE_AGENTE, ErrorAlmacen, HUELLA_CREDENCIAL, MAXIMO_CREDENCIALES, SLUG, UUID, esquemaNuevaAccionDeAgente, nombreDeAgente,
  type AccionDeAgente, type Agentes, type CredencialDeAgente, type EntradaDeAgentes,
} from './puerto.js';

const esquemaCredencial = z.strictObject({
  id: z.string().regex(UUID), inquilino: z.string().regex(SLUG), nombre: z.string().min(1).max(60), huella: z.string().regex(HUELLA_CREDENCIAL),
  creadaPor: z.string().min(1), creada: z.string().min(1), revocadaPor: z.string().min(1).nullable(), revocada: z.string().min(1).nullable(),
});
const esquemaAnotada = z.strictObject({
  credencial: z.string().regex(UUID), inquilino: z.string().regex(SLUG), accion: z.string().regex(ACCION_DE_AGENTE), objeto: z.string().max(300).nullable(),
  resultado: z.string().min(1).max(300), cuando: z.string().min(1),
});
const esquemaEstado = z.strictObject({ credenciales: z.array(esquemaCredencial), bitacora: z.array(esquemaAnotada) });
type Estado = z.output<typeof esquemaEstado>;
type Guardada = Estado['credenciales'][number];

const esMiembro = (e: EstadoAcceso, inquilino: string, u: string) => e.miembros.some((m) => m.inquilino === inquilino && m.usuario === u);
const esLab = (e: EstadoAcceso, u: string) => e.laboratorio.includes(u);
const aprueba = (e: EstadoAcceso, inquilino: string, u: string) => e.permisos.some((p) => p.inquilino === inquilino && p.usuario === u && p.permiso === 'aprueba');

/** La da solo el laboratorio, siendo miembro del negocio. */
export const puedeEmitir = (e: EstadoAcceso, inquilino: string, por: string) => esMiembro(e, inquilino, por) && esLab(e, por);
/** La revoca el laboratorio o una persona del negocio con permiso de aprobar. */
export const puedeRevocar = (e: EstadoAcceso, inquilino: string, por: string) => esMiembro(e, inquilino, por) && (esLab(e, por) || aprueba(e, inquilino, por));

function archivoDeAgentes(raiz: string) {
  const archivo = join(raiz, '.agentes.json');
  const lee = (): Estado => (existsSync(archivo) ? esquemaEstado.parse(JSON.parse(readFileSync(archivo, 'utf8'))) : { credenciales: [], bitacora: [] });
  const cambia = (f: (e: Estado) => Estado) => {
    const nuevo = esquemaEstado.parse(f(lee()));
    mkdirSync(dirname(archivo), { recursive: true });
    const temporal = `${archivo}.${randomUUID()}`;
    writeFileSync(temporal, JSON.stringify(nuevo, null, 1), { mode: 0o600 });
    renameSync(temporal, archivo);
    return nuevo;
  };
  return { lee, cambia };
}

const publica = (c: Guardada): CredencialDeAgente => ({
  id: c.id, nombre: c.nombre, creadaPor: c.creadaPor, creada: c.creada, revocadaPor: c.revocadaPor, revocada: c.revocada,
});

export function agentesArchivo(raiz: string, acceso: ArchivoDeAcceso, inquilino: string): Agentes {
  if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
  const a = archivoDeAgentes(raiz);
  const delNegocio = (e: Estado) => e.credenciales.filter((c) => c.inquilino === inquilino);
  return {
    async lista() { return delNegocio(a.lee()).sort((x, y) => y.creada.localeCompare(x.creada) || x.id.localeCompare(y.id)).map(publica); },
    async emite(nombre, huella, por, cuando) {
      if (!puedeEmitir(acceso.lee(), inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'la credencial de un agente la da el laboratorio');
      const n = nombreDeAgente.safeParse(nombre);
      if (!n.success) throw new ErrorAlmacen('invalida', n.error.issues[0]?.message ?? 'nombre inválido');
      if (!HUELLA_CREDENCIAL.test(huella)) throw new ErrorAlmacen('invalida', 'la huella del secreto no tiene la forma esperada');
      const e = a.lee();
      const vivas = delNegocio(e).filter((c) => c.revocada === null);
      if (vivas.length >= MAXIMO_CREDENCIALES) throw new ErrorAlmacen('invalida', `el negocio ya tiene ${MAXIMO_CREDENCIALES} credenciales vivas: revoca una antes`);
      if (vivas.some((c) => c.nombre === n.data)) throw new ErrorAlmacen('invalida', 'ya hay una credencial viva con ese nombre en este negocio');
      if (e.credenciales.some((c) => c.huella === huella)) throw new ErrorAlmacen('invalida', 'esa huella ya existe');
      const nueva: Guardada = { id: randomUUID(), inquilino, nombre: n.data, huella, creadaPor: por, creada: cuando, revocadaPor: null, revocada: null };
      a.cambia((x) => ({ ...x, credenciales: [...x.credenciales, nueva] }));
      return publica(nueva);
    },
    async revoca(credencial, por, cuando) {
      const e = acceso.lee();
      // Para quien no es del negocio, no existe (RF-3), como en la base.
      const c = esMiembro(e, inquilino, por) ? delNegocio(a.lee()).find((x) => x.id === credencial) : undefined;
      if (!c) throw new ErrorAlmacen('no-existe', 'esa credencial no existe');
      if (!puedeRevocar(e, inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'la revoca el laboratorio o una persona del negocio con permiso de aprobar');
      if (c.revocada !== null) return publica(c);
      const revocada = { ...c, revocadaPor: por, revocada: cuando };
      a.cambia((x) => ({ ...x, credenciales: x.credenciales.map((y) => (y.id === c.id ? revocada : y)) }));
      return publica(revocada);
    },
    async bitacora(): Promise<AccionDeAgente[]> {
      const e = a.lee();
      const nombre = new Map(e.credenciales.map((c) => [c.id, c.nombre]));
      return e.bitacora.filter((b) => b.inquilino === inquilino).reverse()
        .map((b) => ({ credencial: b.credencial, nombre: nombre.get(b.credencial) ?? '¿?', accion: b.accion, objeto: b.objeto, resultado: b.resultado, cuando: b.cuando }));
    },
  };
}

/** Lo que usa la galería: la credencial por su huella y la constancia de cada acción. */
export function entradaArchivo(raiz: string): EntradaDeAgentes {
  const a = archivoDeAgentes(raiz);
  const porHuella = (huella: string) => (HUELLA_CREDENCIAL.test(huella) ? a.lee().credenciales.find((c) => c.huella === huella) ?? null : null);
  return {
    async conectado(huella) {
      const c = porHuella(huella);
      return c ? { credencial: c.id, inquilino: c.inquilino, nombre: c.nombre, revocada: c.revocada !== null } : null;
    },
    async anota(huella, accion) {
      const c = porHuella(huella);
      if (!c) throw new ErrorAlmacen('no-existe', 'esa credencial no existe');
      const x = esquemaNuevaAccionDeAgente.parse(accion);
      a.cambia((e) => ({ ...e, bitacora: [...e.bitacora, { credencial: c.id, inquilino: c.inquilino, ...x }] }));
    },
  };
}
