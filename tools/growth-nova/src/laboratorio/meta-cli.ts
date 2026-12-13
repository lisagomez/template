/**
 * Los comandos de la conexión con Meta en el CLI del laboratorio (PRP-026). Los despacha `anuncios-cli.ts`.
 *
 *   anuncios-conecta    --inquilino <ws> --cuenta act_<id> --persona <id> [--permisos ads_read]
 *                       [--meta http://127.0.0.1:<puerto>] [--aplicar --confirmada-por <id>]
 *   anuncios-desconecta --inquilino <ws> --persona <id> [--motivo peticion|token-invalido|revocada]
 *                       [--aplicar --confirmada-por <id>]
 *   anuncios-trae       --inquilino <ws> --tipo semanas|clinica|conciliacion|componentes|prueba_ab --desde <AAAA-MM-DD>
 *                       --hasta <AAAA-MM-DD> [--dimension <d>] [--estudio <id>] [--meta http://127.0.0.1:<puerto>]
 *                       y las opciones de `anuncios-carga` para ese tipo (sin --insights): --accion, --registro…
 *                       (fase 3: `traeDeMeta` arma los bytes y el origen; la carga es la de `anuncios-carga`)
 *
 * Solo un workspace ficticio: con un cliente real sigue D-2 (el cliente baja su export). La revisión de la AISIA está
 * firmada (anexo A), y abrirlo es un cambio de este código, no una bandera, después de DM-1, DM-4 y DM-5. Los dos van en seco salvo `--aplicar
 * --confirmada-por`. El token y el secreto de la app se leen solo de sus archivos (`meta/secretos.ts`): un argumento
 * que los traiga se rechaza, y nada aquí lee una variable de entorno. En pantalla: presencia y largo, conteos, el id de
 * la conexión y la versión; nunca el token, el id de la cuenta ni un nombre.
 */
import { randomBytes } from 'node:crypto';
import { huellaTexto } from '../comun/huella.js';
import type { Hogar } from '../anuncios/hogar.js';
import type { Ambito } from '../marca/inquilinos.js';
import type { BaseAbierta, Conexion } from '../pglite/index.js';
import { MOTIVOS_DE_DESCONEXION, type MotivoDeDesconexion } from '../pglite/conexiones.js';
import { huella } from '../comun/huella.js';
import { DimensionInexistente } from '../../../glosario-meta/dist/index.js';
import { LoteRechazado } from '../anuncios/lotes.js';
import { SPANS_ANUNCIOS, TIPO_SPAN, type ObsAcotado } from '../anuncios/trazas.js';
import type { OrigenMeta } from '../pglite/almacen.js';
import { ConsultaInvalida, HOST_META, huellaDeConsulta, insightsDeConjunto, peticionesDe, TIPOS_TRAIBLES, VERSION_API, type Periodo, type PeticionDeMeta, type TipoTraible } from '../meta/consultas.js';
import { baseMeta, cuentasAlcanzadas, ErrorDeMeta, FueraDeMeta, PaginaFuera, permisosConcedidos, trae, usoDe, versionDe, type ClaseDeError, type CredencialesMeta, type Fetch, type Traido } from '../meta/cliente.js';
import { compara, permisosDeclarados, PERMISOS_DECLARABLES, textoDeComparacion } from '../meta/permisos.js';
import { borraToken, comoGuardar, leeSecreto, presencia, rutasDeSecretos, SecretoAusente, SecretoInseguro, textoDePresencia, type RutasDeSecretos } from '../meta/secretos.js';
import { ID_DE_PERSONA, todas } from './cerebro-cli.js';

interface Resultado { readonly codigo: number; readonly salida: string }
/** La red de los comandos de Meta: el `fetch` (inyectado en las pruebas, que nunca salen de 127.0.0.1). */
export interface RedDeMeta { readonly fetch: Fetch }

export const SOLO_FICTICIOS_META = 'la conexión con Meta es solo para un workspace ficticio del registro del repo (PRP-026): con un cliente real sigue D-2, el cliente baja su export. Su revisión está firmada (anexo A de la AISIA de datos reales), y abrirla espera lo que piden DM-1, DM-4 y DM-5 y un cambio de código';
const CUENTA = /^act_\d+$/;
/** Lo que sigue tras un error de Meta, cuando el CLI sabe más que el cliente. */
const QUE_SIGUE: Partial<Record<ClaseDeError, string>> = {
  token: ' Se cierra con anuncios-desconecta --motivo token-invalido y se conecta con un token nuevo.',
  demasiado: ' Pide un periodo más corto con --desde y --hasta: un lote cubre un solo periodo, y unir tramos en un lote todavía no se puede.',
};
/** Un argumento que intente traer un secreto: no hay ninguno que lo acepte. */
const SECRETO_EN_ARGUMENTO = /^--(token|access[-_]?token|secreto|secret|app[-_]?secret|clave)\b/i;

const opcion = (args: readonly string[], nombre: string): string | null => todas(args, nombre)[0] ?? null;
const esMotivo = (x: string): x is MotivoDeDesconexion => (MOTIVOS_DE_DESCONEXION as readonly string[]).includes(x);

function sinSecretosEnArgumentos(args: readonly string[]): Resultado | null {
  if (!args.some((x) => SECRETO_EN_ARGUMENTO.test(x))) return null;
  return { codigo: 2, salida: 'el token y el secreto de la app no se pasan por argumento ni por variable de entorno: viven en archivos 600 de GROWTH_NOVA_HOME/secretos/ (anuncios-conecta en seco dice dónde)' };
}

/** La base de Meta: la real, o el simulado en 127.0.0.1. Cualquier otra se rechaza sin abrir conexión. */
function baseDe(args: readonly string[]): string | Resultado {
  try {
    return baseMeta(opcion(args, 'meta') ?? HOST_META);
  } catch (e) {
    return { codigo: 2, salida: e instanceof FueraDeMeta ? e.message : '--meta no es una dirección válida' };
  }
}

/** Las credenciales de los archivos, o por qué no (sin citar su contenido). */
function credenciales(r: RutasDeSecretos): CredencialesMeta | Resultado {
  try {
    return { token: leeSecreto(r, 'token'), secretoApp: leeSecreto(r, 'app') };
  } catch (e) {
    if (e instanceof SecretoAusente) return { codigo: 1, salida: `${e.message}. Se guarda ${comoGuardar(r, e.message.includes('token') ? 'token' : 'app')}` };
    if (e instanceof SecretoInseguro) return { codigo: 1, salida: e.message };
    throw e;
  }
}

interface PedidoDeConexion { readonly cuenta: string; readonly persona: string; readonly permisos: readonly string[]; readonly base: string }

function leeConexion(args: readonly string[]): PedidoDeConexion | Resultado {
  const cuenta = opcion(args, 'cuenta'), persona = opcion(args, 'persona'), permisos = permisosDeclarados(opcion(args, 'permisos'));
  if (!cuenta || !CUENTA.test(cuenta)) return { codigo: 2, salida: '--cuenta va como act_<número>: la cuenta sandbox de Meta' };
  if (!persona || !ID_DE_PERSONA.test(persona)) return { codigo: 2, salida: '--persona es un id (letras, números, punto o guion), no un nombre' };
  if (!permisos) return { codigo: 2, salida: `--permisos solo admite ${PERMISOS_DECLARABLES.join(', ')}: la conexión es de solo lectura` };
  const base = baseDe(args);
  if (typeof base !== 'string') return base;
  return { cuenta, persona, permisos, base };
}

/** Lo que Meta dice del token, o por qué no conecta. */
async function compruebaContraMeta(red: RedDeMeta, p: PedidoDeConexion, c: CredencialesMeta): Promise<{ texto: string } | Resultado> {
  try {
    const concedidos = await permisosConcedidos(red.fetch, p.base, c);
    const alcanzadas = await cuentasAlcanzadas(red.fetch, p.base, c);
    const servidas = [concedidos.versionServida, alcanzadas.versionServida].filter((v): v is string => v != null && v !== VERSION_API);
    if (servidas.length) return { codigo: 1, salida: `no conecta (version-servida-distinta): se pidió ${VERSION_API} y Meta respondió con otra. Se revisa el glosario antes de cambiar la versión.` };
    const x = compara(p.permisos, concedidos.permisos, p.cuenta, alcanzadas.cuentas);
    if (!x.ok) return { codigo: 1, salida: `no conecta: ${textoDeComparacion(x)}. El token tiene que tener exactamente los permisos declarados y alcanzar solo la cuenta declarada (un usuario del sistema con acceso solo a la sandbox).` };
    return { texto: textoDeComparacion(x) };
  } catch (e) {
    if (e instanceof ErrorDeMeta || e instanceof PaginaFuera) return { codigo: 1, salida: `no conecta: ${e.message}` };
    throw e;
  }
}

/**
 * `anuncios-conecta`: en seco dice qué comprobaría; con `--aplicar --confirmada-por` lo comprueba contra Meta y anota la
 * conexión con la huella del token. Un workspace con una conexión vigente no conecta otra.
 */
export async function conecta(h: Hogar, a: Ambito, real: boolean, args: readonly string[], ahora: Date, base: BaseAbierta, red: RedDeMeta): Promise<Resultado> {
  if (real) return { codigo: 1, salida: SOLO_FICTICIOS_META };
  const prohibido = sinSecretosEnArgumentos(args);
  if (prohibido) return prohibido;
  const p = leeConexion(args);
  if ('codigo' in p) return p;
  const vigente = await base.conexiones.vigente(a);
  if (vigente) return { codigo: 1, salida: `${a.espacio} ya tiene una conexión vigente (${vigente.conexion}): se desconecta primero con anuncios-desconecta` };
  const r = rutasDeSecretos(h.secretos, a);
  const confirma = opcion(args, 'confirmada-por');
  if (!args.includes('--aplicar') || !confirma) {
    const token = presencia(r, 'token'), app = presencia(r, 'app');
    return { codigo: 0, salida: [
      `EN SECO: ${p.persona} conectaría ${a.espacio} a Meta, solo lectura.`,
      `  workspace     ficticio`,
      `  token         ${textoDePresencia(token)}`,
      `  secreto app   ${textoDePresencia(app)}`,
      `  versión       ${VERSION_API}`,
      `  permisos      declarados: ${p.permisos.join(', ')}`,
      `  al aplicar    se comprueba contra Meta que lo concedido sea exactamente lo declarado y que el token alcance una sola cuenta, la de --cuenta`,
      ...(!token.presente ? [`El token se guarda ${comoGuardar(r, 'token')}`] : []),
      ...(!app.presente ? [`El secreto de la app se guarda ${comoGuardar(r, 'app')}`] : []),
      'Para aplicarla: --aplicar --confirmada-por <persona>.',
    ].join('\n') };
  }
  if (!ID_DE_PERSONA.test(confirma)) return { codigo: 2, salida: '--confirmada-por es un id (letras, números, punto o guion), no un nombre' };
  const c = credenciales(r);
  if ('codigo' in c) return c;
  const comprobado = await compruebaContraMeta(red, p, c);
  if ('codigo' in comprobado) return comprobado;
  const conexion = `C-${randomBytes(6).toString('hex')}`;
  await base.conexiones.anota(a, { conexion, cuenta: p.cuenta, permisos: p.permisos, huellaToken: huellaTexto(c.token), versionApi: VERSION_API, conectadaEn: ahora, conectadaPor: p.persona, confirmadaPor: confirma, host: p.base });
  return { codigo: 0, salida: [
    `Conectado ${a.espacio}: ${conexion} · ${comprobado.texto} · versión ${VERSION_API}.`,
    'La base guarda la huella del token, no el token. Borrar su archivo detiene el siguiente anuncios-trae.',
  ].join('\n') };
}

/**
 * `anuncios-desconecta`: borra el archivo del token y deja la constancia en la conexión (cuándo, quién, por qué, si el
 * archivo estaba). Revocar el token en Meta lo hace una persona, y la pantalla lo recuerda.
 */
export async function desconecta(h: Hogar, a: Ambito, args: readonly string[], ahora: Date, base: BaseAbierta): Promise<Resultado> {
  const prohibido = sinSecretosEnArgumentos(args);
  if (prohibido) return prohibido;
  const persona = opcion(args, 'persona'), motivo = opcion(args, 'motivo') ?? 'peticion';
  if (!persona || !ID_DE_PERSONA.test(persona)) return { codigo: 2, salida: '--persona es un id (letras, números, punto o guion), no un nombre' };
  if (!esMotivo(motivo)) return { codigo: 2, salida: `--motivo es uno de ${MOTIVOS_DE_DESCONEXION.join(', ')}` };
  const v = await base.conexiones.vigente(a);
  if (!v) return { codigo: 1, salida: `${a.espacio}: no hay una conexión vigente con Meta` };
  const r = rutasDeSecretos(h.secretos, a);
  const confirma = opcion(args, 'confirmada-por');
  if (!args.includes('--aplicar') || !confirma) {
    return { codigo: 0, salida: `EN SECO: ${persona} desconectaría ${v.conexion} de ${a.espacio} (motivo ${motivo}) y borraría el archivo del token (${textoDePresencia(presencia(r, 'token'))}). Para aplicarla: --aplicar --confirmada-por <persona>.` };
  }
  if (!ID_DE_PERSONA.test(confirma)) return { codigo: 2, salida: '--confirmada-por es un id (letras, números, punto o guion), no un nombre' };
  const tokenBorrado = borraToken(r);
  if (!(await base.conexiones.desconecta(a, v.conexion, { cuando: ahora, persona, confirmadaPor: confirma, motivo, tokenBorrado }))) {
    return { codigo: 1, salida: `${v.conexion}: ya no estaba vigente` };
  }
  return { codigo: 0, salida: [
    `Desconectada ${v.conexion} de ${a.espacio}, con constancia: motivo ${motivo}, archivo del token ${tokenBorrado ? 'borrado' : 'que ya no estaba'}.`,
    'Revocar el token en Meta lo hace una persona: en la configuración del negocio, el usuario del sistema pierde el token o el acceso a la cuenta.',
  ].join('\n') };
}

/**
 * Lo que necesita un comando que lee de Meta (`anuncios-trae`, fase 3): la conexión vigente y sus credenciales. Sin el
 * archivo del token no hay lectura (el interruptor de apagado), y un token distinto del que se conectó tampoco. El token
 * va solo al host contra el que se conectó (`metaBase`, ya normalizado por `baseMeta`): otro puerto de 127.0.0.1 lo
 * recibiría en claro con su appsecret_proof (revisor fresco, hallazgo 1). Se comprueba antes de leer el archivo.
 */
export async function credencialesVigentes(h: Hogar, a: Ambito, base: BaseAbierta, metaBase: string): Promise<{ readonly conexion: Conexion; readonly credenciales: CredencialesMeta } | Resultado> {
  const v = await base.conexiones.vigente(a);
  if (!v) return { codigo: 1, salida: `${a.espacio}: no está conectado a Meta. Se conecta con anuncios-conecta.` };
  const host = v.host ?? HOST_META;
  if (host !== metaBase) return { codigo: 1, salida: `${a.espacio}: ${v.conexion} se conectó contra ${host}, y su token no va a ${metaBase}. Para otro host se conecta otro workspace.` };
  const r = rutasDeSecretos(h.secretos, a);
  const c = credenciales(r);
  if ('codigo' in c) return { codigo: 1, salida: `${a.espacio}: no se lee de Meta (${c.salida.split('. Se guarda')[0]}). Si el archivo se borró a propósito, la conexión se cierra con anuncios-desconecta.` };
  if (huellaTexto(c.token) !== v.huellaToken) return { codigo: 1, salida: `${a.espacio}: el token cambió desde que se conectó ${v.conexion}. Se desconecta y se conecta otra vez.` };
  return { conexion: v, credenciales: c };
}

// ─── Fase 3: traer un lote ──────────────────────────────────────────────────────────────────────────────────────────

/** Lo que `anuncios-trae` entrega a la carga: los bytes, como los guardaría un export, y de dónde vinieron. */
export interface TraidoDeMeta {
  readonly bytes: Uint8Array;
  readonly origen: OrigenMeta;
  readonly paginas: number;
  readonly llamadas: number;
}

/**
 * Los bytes del lote: las páginas tal como llegaron, sin `paging`, en JSON. En la prueba A/B, `{celdas, insights}` (la
 * forma del CLI de creativos). Es la única forma de serializar lo traído: las pruebas cargan estos mismos bytes como
 * export y exigen la misma huella.
 */
export function bytesDe(tipo: TipoTraible, traidos: readonly Traido[]): Uint8Array {
  const paginas = (t: Traido) => t.paginas;
  const cuerpo = tipo === 'prueba_ab' ? { celdas: paginas(traidos[0]!), insights: traidos.slice(1).flatMap(paginas) } : traidos.flatMap(paginas);
  return new TextEncoder().encode(JSON.stringify(cuerpo));
}

/** Los conjuntos de las celdas de un estudio. Una celda por campaña no tiene su consulta declarada: no se adivina. */
function conjuntosDe(celdas: Traido): string[] {
  const ids: string[] = [];
  for (const c of celdas.paginas.flatMap((p) => p.data)) {
    const adsets = (c.adsets as { data?: { id?: unknown }[] } | undefined)?.data ?? [];
    if (!adsets.length) throw new ConsultaInvalida('una celda del estudio no trae conjuntos (¿es por campaña?): solo los Insights por conjunto están declarados');
    for (const x of adsets) if (typeof x.id === 'string') ids.push(x.id);
  }
  return [...new Set(ids)];
}

/**
 * `anuncios-trae`, la parte de Meta: la conexión vigente y sus credenciales, las consultas declaradas con el periodo
 * explícito, página por página, y los bytes con su origen. Una versión servida distinta detiene la carga
 * (`version-servida-distinta`). Lo que Meta rechace (límite, token, consulta) se dice con su código, sin el mensaje.
 */
export async function traeDeMeta(h: Hogar, a: Ambito, real: boolean, args: readonly string[], base: BaseAbierta, red: RedDeMeta): Promise<TraidoDeMeta | Resultado> {
  if (real) return { codigo: 1, salida: SOLO_FICTICIOS_META };
  const prohibido = sinSecretosEnArgumentos(args);
  if (prohibido) return prohibido;
  const tipo = opcion(args, 'tipo'), desde = opcion(args, 'desde'), hasta = opcion(args, 'hasta');
  if (!(TIPOS_TRAIBLES as readonly (string | null)[]).includes(tipo)) return { codigo: 2, salida: `anuncios-trae trae ${TIPOS_TRAIBLES.join(', ')}; el embudo lo arma la clínica (anuncios-carga --tipo embudo)` };
  if (!desde || !hasta) return { codigo: 2, salida: 'anuncios-trae pide --desde y --hasta (AAAA-MM-DD): sin periodo, Meta usaría uno por omisión' };
  if (args.includes('--insights')) return { codigo: 2, salida: 'anuncios-trae no lee --insights: trae de Meta. Un export bajado a mano se carga con anuncios-carga' };
  const metaBase = baseDe(args);
  if (typeof metaBase !== 'string') return metaBase;
  const t = tipo as TipoTraible, periodo: Periodo = { desde, hasta };
  const cv = await credencialesVigentes(h, a, base, metaBase);
  if ('codigo' in cv) return cv;
  let peticiones: PeticionDeMeta[];
  try {
    peticiones = peticionesDe(t, { cuenta: cv.conexion.cuenta, periodo, estudio: opcion(args, 'estudio') ?? undefined, dimension: opcion(args, 'dimension') ?? undefined });
  } catch (e) {
    if (e instanceof ConsultaInvalida || e instanceof DimensionInexistente || (e instanceof Error && /choca con la página de desgloses/.test(e.message))) return { codigo: 2, salida: e.message };
    throw e;
  }
  const traidos: Traido[] = [];
  try {
    traidos.push(await trae(red.fetch, metaBase, cv.credenciales, peticiones[0]!));
    if (t === 'prueba_ab') {
      for (const c of conjuntosDe(traidos[0]!)) {
        const p = insightsDeConjunto(c, periodo);
        peticiones.push(p);
        traidos.push(await trae(red.fetch, metaBase, cv.credenciales, p));
      }
    }
  } catch (e) {
    if (e instanceof ErrorDeMeta) return { codigo: 1, salida: `no se trajo nada: ${e.message}${QUE_SIGUE[e.clase] ?? ''}` };
    if (e instanceof PaginaFuera || e instanceof ConsultaInvalida) return { codigo: 1, salida: `no se trajo nada: ${e.message}` };
    throw e;
  }
  const servidas = [...new Set(traidos.map((x) => x.versionServida).filter((v): v is string => v != null))];
  if (servidas.some((v) => v !== VERSION_API)) throw new LoteRechazado('version-servida-distinta', `se pidió ${VERSION_API} y Meta respondió con ${servidas.join(', ')}`);
  const huellaConsulta = peticiones.length === 1 ? huellaDeConsulta(peticiones[0]!) : huella(peticiones.map(huellaDeConsulta));
  return {
    bytes: bytesDe(t, traidos),
    origen: { conexion: cv.conexion.conexion, huellaConsulta, versionApi: VERSION_API, versionServida: servidas[0] ?? null, desde, hasta },
    paginas: traidos.reduce((n, x) => n + x.paginas.length, 0),
    llamadas: traidos.reduce((n, x) => n + x.llamadas, 0),
  };
}

const claseDeRuta = (ruta: string): 'insights' | 'cells' | 'permissions' | 'adaccounts' =>
  ruta.endsWith('/cells') ? 'cells' : ruta.endsWith('/me/permissions') ? 'permissions' : ruta.endsWith('/me/adaccounts') ? 'adaccounts' : 'insights';

/**
 * El `fetch` con una traza por llamada a Meta: el nombre por la clase de la ruta, el método, el estado, la versión que
 * dijo Meta y el mayor porcentaje de uso. Nunca la URL (lleva la cuenta y `appsecret_proof`), ni el token, ni un nombre.
 */
export function fetchConTraza(f: Fetch, obs: ObsAcotado): Fetch {
  return (u, i) => obs.span(SPANS_ANUNCIOS.meta(claseDeRuta(u.pathname)), { 'http.request.method': 'GET' }, async (_c, s) => {
    try {
      const r = await f(u, i);
      const uso = usoDe(r.headers);
      const mayor = Math.max(...[uso.insightsApp, uso.insightsCuenta, uso.app, uso.cuenta, uso.negocio].filter((x): x is number => x != null), -1);
      s.atributos({ 'http.response.status_code': r.status, 't25.meta.version': versionDe(r.headers) ?? 'no-se-sabe', ...(mayor >= 0 ? { 't25.meta.uso': mayor } : {}) });
      return r;
    } catch (e) {
      s.error(e instanceof Error ? e.name : 'Error');
      throw e;
    }
  }, { tipo: TIPO_SPAN.cliente });
}
