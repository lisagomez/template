#!/usr/bin/env node
/**
 * PRP-026, fase 4: el primer contacto con la cuenta sandbox de Meta, medido. Lo corre una persona del laboratorio, con el
 * workspace ficticio ya conectado (`anuncios-conecta`), y hace pocas llamadas: el nivel de desarrollo de la Marketing API
 * tiene un tope bajo (Gotchas del PRP).
 *
 * Mide lo que la documentación vigente no dice, y lo que el Meta simulado supone:
 *  - si lo concedido sigue siendo exactamente lo declarado y el token alcanza una sola cuenta, la declarada;
 *  - si Meta rechaza una llamada sin `appsecret_proof` («Require App Secret»), y con qué código;
 *  - si acepta el token en la cabecera, qué versión dice que sirvió y si `paging.next` lleva el token;
 *  - por cada consulta declarada, «aceptada» o el código con que la rechaza, cuántas filas y páginas, los nombres de los
 *    campos que devolvió y el uso de los límites.
 *
 * La evidencia no lleva un solo valor, ni el id de la cuenta, ni el token, ni una URL. La caducidad del token no la mide:
 * leerla pide `/debug_token` con el token de la app, fuera de la lista cerrada. La dice el panel de Meta al generarlo, y
 * se anota a mano con `--caducidad`.
 *
 *   GROWTH_NOVA_HOME=… node tools/growth-nova/evidencia/sandbox-meta.ts --inquilino sandbox-meta
 *     [--estudio <id>] [--caducidad "<lo que dice el panel>"] [--meta http://127.0.0.1:<puerto>] [--salida <archivo>]
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ambitoDe, hogarDe, type Hogar } from '../dist/index.js';
import { abreBase } from '../dist/pglite/index.js';
import { credencialesVigentes } from '../dist/laboratorio/meta-cli.js';
import { inquilinosDe } from '../dist/laboratorio/anuncios-cli.js';
import { HOST_META, insightsDeConjunto, PERMISOS, peticionesDe, TIPOS_TRAIBLES, VERSION_API, type Periodo, type PeticionDeMeta, type TipoTraible } from '../dist/meta/consultas.js';
import { baseMeta, cuentasAlcanzadas, ErrorDeMeta, PaginaFuera, permisosConcedidos, pide, trae, type Fetch, type UsoDeMeta } from '../dist/meta/cliente.js';
import { compara } from '../dist/meta/permisos.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));

export interface ConsultaMedida {
  readonly tipo: TipoTraible;
  readonly estado: 'aceptada' | 'rechazada' | 'no-medida';
  readonly motivo: string | null;
  readonly http: number | null;
  readonly codigo: number | null;
  readonly subcodigo: number | null;
  readonly filas: number | null;
  readonly paginas: number | null;
  /** Los nombres de los campos que devolvió Meta, sin un solo valor. */
  readonly campos: readonly string[];
  readonly versionServida: string | null;
  readonly uso: UsoDeMeta | null;
}

export interface EvidenciaDeSandbox {
  readonly fecha: string;
  readonly versionPedida: string;
  readonly host: 'graph.facebook.com' | 'simulado';
  readonly permisos: { readonly declarados: readonly string[]; readonly exactos: boolean; readonly sobran: number; readonly faltan: number; readonly versionServida: string | null };
  readonly cuentas: { readonly alcanzadas: number; readonly laDeclarada: boolean };
  readonly sinPrueba: { readonly rechazada: boolean; readonly http: number | null; readonly codigo: number | null; readonly subcodigo: number | null };
  readonly tokenEnCabecera: 'aceptado' | 'rechazado';
  readonly pagingNextLlevaToken: boolean | 'sin-pagina-siguiente';
  readonly caducidadDelToken: string;
  readonly consultas: readonly ConsultaMedida[];
  readonly llamadas: number;
  readonly queValida: string;
}

/** La última semana completa (lunes a domingo) antes de `ahora`, en UTC. */
function ultimaSemana(ahora: Date): Periodo {
  const d = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate()));
  const domingo = new Date(d.getTime() - (((d.getUTCDay() + 7) % 7) || 7) * 864e5);
  const lunes = new Date(domingo.getTime() - 6 * 864e5);
  return { desde: lunes.toISOString().slice(0, 10), hasta: domingo.toISOString().slice(0, 10) };
}

const camposDe = (paginas: readonly { data: readonly Record<string, unknown>[] }[]) => [...new Set(paginas.flatMap((p) => p.data.flatMap((f) => Object.keys(f))))].sort();

async function mideConsulta(f: Fetch, base: string, c: Parameters<typeof trae>[2], tipo: TipoTraible, cuenta: string, periodo: Periodo, estudio: string | null, cuenta_: { n: number }): Promise<ConsultaMedida> {
  const vacia = { http: null, codigo: null, subcodigo: null, filas: null, paginas: null, campos: [], versionServida: null, uso: null };
  if (tipo === 'prueba_ab' && !estudio) return { tipo, estado: 'no-medida', motivo: 'sin --estudio: la sandbox no trae un estudio A/B que leer', ...vacia };
  try {
    const peticiones: PeticionDeMeta[] = peticionesDe(tipo, { cuenta, periodo, estudio: estudio ?? undefined, dimension: 'title_asset' });
    const t = await trae(f, base, c, peticiones[0]!);
    cuenta_.n += t.llamadas;
    const todas = [t];
    if (tipo === 'prueba_ab') {
      const conjuntos = [...new Set(t.paginas.flatMap((p) => p.data).flatMap((x) => ((x.adsets as { data?: { id?: string }[] } | undefined)?.data ?? []).map((a) => a.id)).filter((x): x is string => typeof x === 'string'))];
      for (const conjunto of conjuntos.slice(0, 2)) { const u = await trae(f, base, c, insightsDeConjunto(conjunto, periodo)); cuenta_.n += u.llamadas; todas.push(u); }
    }
    const paginas = todas.flatMap((x) => x.paginas);
    return { tipo, estado: 'aceptada', motivo: null, http: 200, codigo: null, subcodigo: null, filas: paginas.reduce((n, p) => n + p.data.length, 0), paginas: paginas.length, campos: camposDe(paginas), versionServida: t.versionServida, uso: t.uso };
  } catch (e) {
    cuenta_.n += 1;
    if (e instanceof ErrorDeMeta) return { tipo, estado: 'rechazada', motivo: e.clase, ...vacia, http: e.estado, codigo: e.codigo, subcodigo: e.subcodigo };
    if (e instanceof PaginaFuera) return { tipo, estado: 'rechazada', motivo: 'pagina-fuera', ...vacia };
    throw e;
  }
}

/** La medición. `fetch` se inyecta: las pruebas la corren contra el simulado, con uno que no sale de 127.0.0.1. */
export async function mideSandbox(o: { readonly h: Hogar; readonly inquilino: string; readonly fetch: Fetch; readonly meta?: string; readonly estudio?: string | null; readonly caducidad?: string | null; readonly ahora?: Date }): Promise<EvidenciaDeSandbox> {
  const base = baseMeta(o.meta ?? HOST_META);
  const b = await abreBase(o.h.base);
  try {
    const a = ambitoDe(inquilinosDe(o.h).de(o.inquilino));
    const cv = await credencialesVigentes(o.h, a, b, base);
    if ('codigo' in cv) throw new Error(cv.salida);
    const n = { n: 0 };
    const p = await permisosConcedidos(o.fetch, base, cv.credenciales);
    const c = await cuentasAlcanzadas(o.fetch, base, cv.credenciales);
    n.n += 2;
    const x = compara(cv.conexion.permisos, p.permisos, cv.conexion.cuenta, c.cuentas);
    const sinPrueba: Fetch = (u, i) => { const v = new URL(u); v.searchParams.delete('appsecret_proof'); return o.fetch(v, i); };
    let rechazo: EvidenciaDeSandbox['sinPrueba'] = { rechazada: false, http: 200, codigo: null, subcodigo: null };
    try { await permisosConcedidos(sinPrueba, base, cv.credenciales); } catch (e) {
      if (e instanceof ErrorDeMeta) rechazo = { rechazada: true, http: e.estado, codigo: e.codigo, subcodigo: e.subcodigo };
      else throw e;
    }
    n.n += 1;
    // Una página de /me/permissions con `limit=1`: si trae `paging.next`, se mira si lleva el token. La URL no se guarda.
    const r = await pide(o.fetch, base, cv.credenciales, 'GET', PERMISOS.ruta, { limit: '1' });
    n.n += 1;
    const cuerpo = (await r.json().catch(() => null)) as { paging?: { next?: string } } | null;
    const next = cuerpo?.paging?.next;
    const periodo = ultimaSemana(o.ahora ?? new Date());
    const consultas: ConsultaMedida[] = [];
    for (const tipo of TIPOS_TRAIBLES) consultas.push(await mideConsulta(o.fetch, base, cv.credenciales, tipo, cv.conexion.cuenta, periodo, o.estudio ?? null, n));
    return {
      fecha: (o.ahora ?? new Date()).toISOString(),
      versionPedida: VERSION_API,
      host: base === HOST_META ? 'graph.facebook.com' : 'simulado',
      permisos: { declarados: cv.conexion.permisos, exactos: x.exactos, sobran: x.sobranPermisos, faltan: x.faltanPermisos, versionServida: p.versionServida },
      cuentas: { alcanzadas: x.cuentas, laDeclarada: x.laDeclarada },
      sinPrueba: rechazo,
      tokenEnCabecera: r.status === 200 ? 'aceptado' : 'rechazado',
      pagingNextLlevaToken: next ? next.includes('access_token=') : 'sin-pagina-siguiente',
      caducidadDelToken: o.caducidad ?? 'no anotada: la dice el panel de Meta al generar el token (--caducidad)',
      consultas,
      llamadas: n.n,
      queValida: 'La sandbox no entrega anuncios ni gasta: valida la forma de las consultas, los permisos, la versión, los errores y los límites. No valida volumen ni cifras, ni que lo traído coincida con el export del Administrador de anuncios.',
    };
  } finally {
    await b.cierra();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? (process.argv[i + 1] ?? null) : null; };
  const h = hogarDe(process.env.GROWTH_NOVA_HOME, REPO);
  const e = await mideSandbox({ h, inquilino: arg('inquilino') ?? 'sandbox-meta', fetch: (u, i) => fetch(u, i), meta: arg('meta') ?? undefined, estudio: arg('estudio'), caducidad: arg('caducidad') });
  const salida = arg('salida') ?? fileURLToPath(new URL('./sandbox-meta.json', import.meta.url));
  writeFileSync(salida, `${JSON.stringify(e, null, 2)}\n`);
  const aceptadas = e.consultas.filter((x) => x.estado === 'aceptada').length;
  console.log(`Evidencia escrita: ${salida}\n  permisos ${e.permisos.exactos ? 'exactos' : 'NO exactos'} · cuentas ${e.cuentas.alcanzadas} · sin appsecret_proof: ${e.sinPrueba.rechazada ? 'rechazada' : 'ACEPTADA'} · consultas aceptadas ${aceptadas}/${e.consultas.length} · ${e.llamadas} llamadas`);
}
