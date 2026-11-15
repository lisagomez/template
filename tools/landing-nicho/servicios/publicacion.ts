/**
 * Publicar desde la galería del laboratorio (PRP-014, fase 9, tras la revisión 2 del C3 y la AISIA de la publicación,
 * firmadas el 2026-11-10). Una persona pide publicar una versión aprobada en un dominio del negocio, con las promesas de
 * la página confirmadas; la galería revisa primero lo barato (dominio, bloqueos, ruta, promesas), vuelve a juzgar el
 * paquete exacto con el Supervisor real, exige la huella aprobada y solo entonces registra la publicación y arma la foto
 * del sitio de ese dominio (`src/publicacion/sitio.ts`), que sirve Caddy. Despublicar arma la foto sin esa página.
 *
 * Plano, fase 9 (RF-68, la regla del 2026-11-10 «se prueba primero en el laboratorio»): antes de publicar, una persona
 * del laboratorio abre la versión aprobada en su vista de laboratorio y deja constancia de que la probó
 * (`POST …/<landing>/prueba`). La constancia va atada a esa versión y a la huella aprobada, que la galería recalcula
 * del render que sirve la vista; sin ella, `revisaPublicacion` no deja publicar. Probar no pide el permiso de publicar.
 *
 * Al armar, cada página activa se renderiza otra vez y su huella tiene que ser la registrada: un paquete que cambió no
 * se sirve. Verificar un dominio de prueba lo marca una persona; uno real, el registro TXT de su DNS. Publicar en un
 * dominio real espera `LANDINGS_PUBLICACION_REAL=1` (ver `src/publicacion/reglas.ts`). Caddy pregunta en
 * `/caddy/permitido` antes de emitir un certificado.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { huellaDe } from '../../trio/dist/index.js';
import { escribePaquete, renderiza, type Archivos, type Especificacion, type Inquilino } from '../dist/index.js';
import { ErrorAlmacen, type PuertoAlmacen } from '../dist/almacen/index.js';
import {
  ErrorPublicacion, HOSTNAME, activaFoto, armaSitio, esDePrueba, nombreTxt, promesasDe, revisaPublicacion, valorTxt,
  type Candidata, type PuertoPublicacion,
} from '../dist/publicacion/index.js';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';
import type { Revisor } from './revision.ts';
import { recursosDe } from './recursos.ts';

const API = /^\/api\/publicacion\/([a-z0-9-]{1,64})(?:\/(dominios)(?:\/([a-z0-9.-]{1,253})\/(verifica))?|\/([0-9a-f-]{36})(?:\/(previa|prueba))?)?$/;
const esquemaPrueba = z.strictObject({ version: z.number().int().min(1) });
const ESTADO_PRUEBA: Record<string, number> = { 'sin-permiso': 403, 'no-existe': 404, invalida: 422 };
const esquemaPide = z.strictObject({ dominio: z.string().regex(HOSTNAME), version: z.number().int().min(1), promesas: z.array(z.string().min(1)).max(40), reemplaza: z.boolean().default(false) });
const esquemaDominioNuevo = z.strictObject({ hostname: z.string().trim().toLowerCase().regex(HOSTNAME) });
const ESTADO: Record<string, number> = { 'no-existe': 404, ocupado: 409, 'ruta-ocupada': 409, 'sin-verificar': 422, invalida: 422, rechazada: 422, 'gate-cerrado': 503, 'sin-permiso': 403, base: 502 };

export interface OpcionesPublicacion {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly repo: string;
  readonly puerto: PuertoPublicacion;
  /** Dónde viven las fotos de cada dominio: la carpeta que monta Caddy, solo para leer. */
  readonly sitios: string;
  /** Sin Supervisor no se publica: nada sale sin volver a juzgarse. */
  readonly revisor?: Revisor;
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** Para verificar un dominio real por su TXT. */
  readonly resuelveTxt?: (nombre: string) => Promise<string[][]>;
  /** La dirección de la vista de laboratorio de una landing aprobada (la sirve la galería, con su formulario). */
  readonly vistaDe?: (inquilino: string, landing: string) => string;
  readonly reloj?: () => Date;
}

export interface PublicacionDeLaboratorio {
  /** Lo que pregunta Caddy: va antes del candado del panel y no devuelve datos. */
  pregunta(req: IncomingMessage, res: ServerResponse, ruta: string): Promise<boolean>;
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
}

interface Version { readonly landing: string; readonly version: number; readonly spec: Especificacion; readonly archivos: Archivos }

export function creaPublicacion(o: OpcionesPublicacion): PublicacionDeLaboratorio {
  const reloj = o.reloj ?? (() => new Date());
  const env = o.env ?? process.env;

  async function versionDe(inquilino: string, landing: string, numero: number): Promise<Version | null> {
    if (!(await o.almacen.lee(inquilino, landing))) return null;
    const v = (await o.almacen.versiones(inquilino).lee(landing)).find((x) => x.numero === numero);
    return v ? { landing, version: numero, spec: v.especificacion, archivos: renderiza(v.especificacion, await recursosDe(v.especificacion, o.repo, o.almacen)) } : null;
  }

  function huellaDelPaquete(a: Archivos): string {
    const dir = mkdtempSync(join(tmpdir(), 'publica-'));
    try {
      escribePaquete(dir, a);
      return huellaDe(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  /**
   * Arma la foto del dominio con sus páginas activas, cada una con la huella que se registró. Una que ya no la da (o
   * cuya versión ya no existe) no se sirve, y se avisa: las demás del dominio siguen.
   */
  async function reconstruye(hostname: string): Promise<string[]> {
    const paginas = [];
    const fuera: string[] = [];
    for (const p of await o.puerto.activas(hostname)) {
      const v = await versionDe(p.inquilino, p.landing, p.version);
      if (!v || huellaDelPaquete(v.archivos) !== p.huella) { fuera.push(p.ruta); continue; }
      paginas.push({ ruta: p.ruta, canonica: v.spec.url.canonica, archivos: v.archivos });
    }
    activaFoto(o.sitios, hostname, armaSitio(hostname, paginas));
    return fuera.map((r) => `La página de ${r} ya no da la huella publicada: no se sirve. Despublícala o publícala otra vez.`);
  }

  async function candidata(negocio: Inquilino, v: Version, dominio: string, promesas: readonly string[], reemplaza: boolean, revision: Candidata['revision'] | null): Promise<Candidata> {
    const aprobacion = (await o.almacen.aprobaciones(negocio.slug).lee(v.landing)).find((a) => a.version === v.version) ?? null;
    const prueba = (await o.almacen.pruebas(negocio.slug).lee(v.landing)).find((x) => x.version === v.version) ?? null;
    const d = await o.puerto.dominio(dominio);
    const activa = d ? (await o.puerto.activas(d.hostname)).find((p) => p.ruta === v.spec.url.ruta) ?? null : null;
    return {
      landing: v.landing, version: v.version, spec: v.spec, archivos: v.archivos, inquilino: negocio, dominio: d, aprobacion, prueba, activa, reemplaza, promesasConfirmadas: promesas,
      // Antes de juzgar: se supone el veredicto para revisar lo barato primero y no gastar un juicio en algo bloqueado.
      revision: revision ?? { veredicto: 'aprobado', huella: aprobacion?.huella ?? null, hallazgos: 0 },
    };
  }

  async function publica(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, landing: string, autor: string): Promise<void> {
    const p = esquemaPide.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Elige el dominio, la versión y confirma las promesas.' }); return; }
    if (!o.revisor) { responde(res, 503, { error: 'El Supervisor no está encendido: nada se publica sin juzgarse otra vez.' }); return; }
    const v = await versionDe(negocio.slug, landing, p.data.version);
    if (!v) { responde(res, 404, { error: 'Esa versión de la landing no existe.' }); return; }
    const previos = revisaPublicacion(await candidata(negocio, v, p.data.dominio, p.data.promesas, p.data.reemplaza, null), { env });
    if (previos.length) { responde(res, 422, { error: 'No se publicó.', motivos: previos }); return; }
    const r = await o.revisor.revisa(landing, v.version, v.spec);
    const motivos = revisaPublicacion(await candidata(negocio, v, p.data.dominio, p.data.promesas, p.data.reemplaza, { veredicto: r.veredicto, huella: r.huella, hallazgos: r.hallazgos.length }), { env });
    if (motivos.length) { responde(res, 422, { error: 'No se publicó.', motivos }); return; }
    const pub = await o.puerto.registra({
      inquilino: negocio.slug, dominio: p.data.dominio, ruta: v.spec.url.ruta, landing, version: v.version, huella: r.huella!,
      promesas: [...p.data.promesas].sort(), autor, cuando: reloj().toISOString(), reemplaza: p.data.reemplaza,
    });
    const avisos = await reconstruye(pub.dominio);
    responde(res, 201, { publicacion: pub, url: `https://${pub.dominio}${pub.ruta}`, avisos });
  }

  /**
   * RF-68: la persona del laboratorio deja constancia de que probó la versión que sirve la vista de laboratorio (la última
   * aprobada), con la huella aprobada, que aquí se vuelve a calcular del render: si ya no la da, no hay qué probar.
   */
  async function prueba(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, landing: string, quien: Quien): Promise<void> {
    const p = esquemaPrueba.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Di qué versión probaste.' }); return; }
    const ultima = (await o.almacen.aprobaciones(negocio.slug).lee(landing)).at(-1);
    if (!ultima) { responde(res, 404, { error: 'Esta landing no tiene una versión aprobada.' }); return; }
    if (p.data.version !== ultima.version) { responde(res, 409, { error: `La vista de laboratorio sirve la versión ${ultima.version}: prueba esa.`, actual: ultima.version }); return; }
    const v = await versionDe(negocio.slug, landing, ultima.version);
    if (!v || huellaDelPaquete(v.archivos) !== ultima.huella) { responde(res, 409, { error: 'El paquete ya no es el que se aprobó: revísala y apruébala otra vez antes de probarla.' }); return; }
    try {
      const hecha = await o.almacen.pruebas(negocio.slug).registra(landing, ultima.version, ultima.huella, quien.usuario, reloj().toISOString());
      responde(res, 201, { prueba: hecha });
    } catch (e) {
      if (!(e instanceof ErrorAlmacen)) throw e;
      responde(res, ESTADO_PRUEBA[e.codigo] ?? 422, { error: e.message });
    }
  }

  async function previa(res: ServerResponse, negocio: Inquilino, landing: string, quien: Quien): Promise<void> {
    const aprobadas = await o.almacen.aprobaciones(negocio.slug).lee(landing);
    const ultima = aprobadas.at(-1);
    const v = ultima ? await versionDe(negocio.slug, landing, ultima.version) : null;
    if (!v) { responde(res, 404, { error: 'Esta landing no tiene una versión aprobada.' }); return; }
    const dominios = await o.puerto.dominios(negocio.slug).lista();
    const promesas = promesasDe(v.archivos);
    const porDominio = await Promise.all(dominios.map(async (d) => ({
      dominio: d.hostname, verificado: d.verificado, prueba: esDePrueba(d.hostname),
      motivos: revisaPublicacion(await candidata(negocio, v, d.hostname, promesas, true, null), { env }),
    })));
    const hecha = (await o.almacen.pruebas(negocio.slug).lee(landing)).find((x) => x.version === v.version && x.huella === ultima!.huella) ?? null;
    const laboratorio = {
      probada: hecha ? { por: hecha.por, cuando: hecha.cuando } : null,
      vista: o.vistaDe ? o.vistaDe(negocio.slug, landing) : null,
      puedeProbar: !quien.agente && (await quien.acceso(negocio.slug)).laboratorio,
    };
    responde(res, 200, { version: v.version, ruta: v.spec.url.ruta, canonica: v.spec.url.canonica, promesas, dominios: porDominio, laboratorio });
  }

  async function dominios(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, host: string | undefined, autor: string): Promise<void> {
    if (!host && req.method === 'POST') {
      const p = esquemaDominioNuevo.safeParse(await leeJson(req));
      if (!p.success) { responde(res, 422, { error: 'Escribe un dominio como ejemplo.com, sin https ni rutas.' }); return; }
      responde(res, 201, await o.puerto.dominios(negocio.slug).registra(p.data.hostname, autor, reloj().toISOString()));
      return;
    }
    const d = host ? await o.puerto.dominio(host) : null;
    if (!d || d.inquilino !== negocio.slug) { responde(res, 404, { error: 'Ese dominio no es de este negocio.' }); return; }
    if (!esDePrueba(d.hostname)) {
      const txt = await (o.resuelveTxt ?? (async () => []))(nombreTxt(d.hostname)).catch(() => [] as string[][]);
      if (!txt.some((r) => r.join('') === valorTxt(d.token))) { responde(res, 422, { error: `Falta el registro TXT ${nombreTxt(d.hostname)} con ${valorTxt(d.token)}.` }); return; }
    }
    responde(res, 200, await o.puerto.verifica(d.hostname, reloj().toISOString()));
  }

  /** Ver lo publicado y la previa: cualquier miembro. Dar de alta un dominio, publicar y despublicar: el permiso (RF-5). */
  async function enruta(req: IncomingMessage, res: ServerResponse, m: RegExpExecArray, quien: Quien): Promise<void> {
    const negocio = o.negocios.get(m[1]!);
    if (!negocio) { responde(res, 404, { error: 'Ese negocio no existe.' }); return; }
    // Con dominio, la ruta exige `/verifica`: dar de alta y verificar son los dos POST de `dominios`.
    const [, , esDominios, host, , id, sub] = m;
    const cambia = req.method !== 'GET' && req.method !== 'HEAD';
    // RF-15: publicar, despublicar o dar de alta un dominio lo hace una persona. Un agente recibe 403.
    if (cambia && quien.agente) { responde(res, 403, { error: 'Publicar lo hace una persona.' }); return; }
    // RF-68: probar en el laboratorio es de una persona del laboratorio (lo decide el almacén), sin el permiso de publicar.
    if (id && sub === 'prueba') {
      if (req.method !== 'POST') { responde(res, 405, { error: 'Método no permitido.' }); return; }
      if (await exige(res, quien, negocio.slug, undefined, 'Ese negocio no existe.')) await prueba(req, res, negocio, id, quien);
      return;
    }
    if (!(await exige(res, quien, negocio.slug, cambia ? 'publica' : undefined, 'Ese negocio no existe.'))) return;
    const autor = quien.usuario;
    const esPrevia = sub === 'previa';
    if (esDominios && req.method === 'POST') { await dominios(req, res, negocio, host, autor); return; }
    if (id && esPrevia && req.method === 'GET') { await previa(res, negocio, id, quien); return; }
    if (id && !sub && req.method === 'POST') { await publica(req, res, negocio, id, autor); return; }
    if (id && req.method === 'DELETE') {
      const r = await o.puerto.retira(negocio.slug, id, autor, reloj().toISOString());
      const avisos = r ? await reconstruye(r.dominio) : [];
      responde(res, r ? 200 : 404, r ? { publicacion: r, avisos } : { error: 'Esa publicación no existe o ya está retirada.' });
      return;
    }
    if (!esDominios && !id && req.method === 'GET') {
      const pubs = await o.puerto.publicaciones(negocio.slug);
      const doms = (await o.puerto.dominios(negocio.slug).lista()).map((d) => ({ ...d, prueba: esDePrueba(d.hostname), txt: { nombre: nombreTxt(d.hostname), valor: valorTxt(d.token) } }));
      responde(res, 200, { negocio: negocio.nombre, dominios: doms, publicaciones: pubs.map((p) => ({ ...p, url: `https://${p.dominio}${p.ruta}` })) });
      return;
    }
    responde(res, 405, { error: 'Método no permitido.' });
  }

  return {
    async pregunta(req, res, ruta) {
      if (ruta !== '/caddy/permitido') return false;
      const d = new URL(req.url ?? '/', 'http://x').searchParams.get('domain') ?? '';
      res.statusCode = (await o.puerto.permitido(d)) ? 200 : 404;
      res.end();
      return true;
    },
    async atiende(req, res, ruta, quien) {
      const m = API.exec(ruta);
      if (!m) return false;
      try {
        await enruta(req, res, m, quien);
      } catch (e) {
        if (!(e instanceof ErrorPublicacion)) throw e;
        responde(res, ESTADO[e.codigo] ?? 422, { error: e.message, motivos: e.motivos });
      }
      return true;
    },
  };
}
