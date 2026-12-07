/**
 * El agente A2A del producto, SOLO EN LOCAL (127.0.0.1): el servicio del trío (`creaServicioA2A`) con el manejador de
 * Growth NOVA y las skills generadas del contrato de la plataforma. Llaves efímeras del proceso: nunca se imprimen ni
 * se guardan. Exponerlo a un socio o a internet es gate humano con C3 + C4, y no es de este goal.
 */
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { AlmacenMemoria, creaOrquestador, type Departamento, type Orquestador } from '../../../trio/dist/index.js';
import { creaClienteA2A, creaServicioA2A, emiteToken, sirve, verificadorDe, type ClienteA2A } from '../../../trio/dist/a2a/index.js';
import { manejadorGrowth, type LectoresDelInquilino } from '../a2a/manejador.js';
import { manejadorAnuncios, manejadorConAnuncios } from '../a2a/anuncios.js';
import { manejadorPropuestas, type OpcionesDePropuestas } from '../a2a/propuestas.js';
import { SKILLS_ANUNCIOS, skillsA2A } from '../contrato.js';
import type { LectorDeLotes } from '../anuncios/lotes.js';
import type { RegistroDeEntregas } from '../anuncios/entrega.js';
import { SKILL_PROPUESTAS, type LectorDePropuestas } from '../anuncios/propuestas.js';
import type { RegistroDeInquilinos } from '../marca/inquilinos.js';
import { SPANS_ANUNCIOS, TIPO_SPAN } from '../anuncios/trazas.js';
import { sinObs, type Obs } from '../../../plataforma/dist/obs/index.js';

/**
 * El análisis de anuncios (PRP-024): de dónde lee los lotes y qué inquilinos conoce. Con `propuestas`, también el
 * cerebro (PRP-025), que lee del mismo almacén. Con `solo`, la Agent Card anuncia solo el análisis y, si está, las
 * propuestas.
 */
export interface OpcionesDeAnuncios {
  readonly lotes: LectorDeLotes & RegistroDeEntregas;
  readonly inquilinos: RegistroDeInquilinos;
  readonly propuestas?: LectorDePropuestas & RegistroDeEntregas;
  readonly opcionesDePropuestas?: OpcionesDePropuestas;
  readonly solo?: boolean;
}

const sinUso = (que: string) => async (): Promise<never> => { throw new Error(`la entrevista no encarga tareas al ${que}`); };

export interface A2ALocal {
  readonly url: string;
  readonly orquestador: Orquestador;
  /** Un cliente con el token de un inquilino y las skills que se le den. Con `f`, sus peticiones salen por ese fetch. */
  cliente(skills: readonly string[], f?: typeof fetch): ClienteA2A;
  tarjeta(): Promise<unknown>;
  cierra(): Promise<void>;
}

/**
 * La frontera HTTP en una traza: cada petición abre `invoke_agent` (o el de la Agent Card) con el `traceparent` que
 * trae como padre. El agente lleva su propio trazador, así que la cabecera es lo único que lo une al llamador.
 */
function trazada(atiende: (r: Request) => Promise<Response>, obs: Obs): (r: Request) => Promise<Response> {
  return (r) => {
    const tarjeta = new URL(r.url).pathname === '/.well-known/agent-card.json';
    const nombre = tarjeta ? SPANS_ANUNCIOS.tarjeta : SPANS_ANUNCIOS.agente;
    const atributos = tarjeta ? { 'http.request.method': r.method } : { 'gen_ai.operation.name': 'invoke_agent', 'gen_ai.agent.name': 'growth-nova', 'http.request.method': r.method };
    return obs.span(nombre, atributos, async (_c, s) => {
      const respuesta = await atiende(r);
      s.atributos({ 'http.response.status_code': respuesta.status });
      return respuesta;
    }, { padre: r.headers.get('traceparent'), tipo: TIPO_SPAN.servidor });
  };
}

export async function levantaA2A(departamentos: readonly Departamento[], lectores: LectoresDelInquilino, anuncios?: OpcionesDeAnuncios, obs: Obs = sinObs): Promise<A2ALocal> {
  const orquestador = creaOrquestador({
    almacen: new AlmacenMemoria(),
    ejecutor: { encarga: sinUso('ejecutor'), estado: sinUso('ejecutor') },
    supervisor: { juzga: sinUso('supervisor'), huella: async () => null },
    departamentos,
  });
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const secreto = randomBytes(32).toString('base64url');
  let atiende: (r: Request) => Promise<Response> = async () => new Response('arrancando', { status: 503 });
  const servidor = await sirve((r) => atiende(r), 0);
  const url = `http://127.0.0.1:${servidor.puerto}`;
  const conPropuestas = anuncios?.propuestas != null;
  const anunciadas = new Set<string>([...SKILLS_ANUNCIOS, ...(conPropuestas ? [SKILL_PROPUESTAS] : [])]);
  // La tarjeta completa es la del contrato (L15); `solo` anuncia el análisis y, si está, las propuestas.
  const skills = anuncios?.solo ? skillsA2A().filter((x) => anunciadas.has(x.id)) : skillsA2A();
  const manejador = anuncios
    ? manejadorConAnuncios(manejadorGrowth(orquestador, lectores), manejadorAnuncios(anuncios.lotes, anuncios.inquilinos, obs), anuncios.inquilinos,
      anuncios.propuestas ? manejadorPropuestas(anuncios.propuestas, anuncios.inquilinos, obs, anuncios.opcionesDePropuestas) : undefined)
    : manejadorGrowth(orquestador, lectores);
  const servicio = creaServicioA2A({
    nombre: 'growth-nova', descripcion: 'Growth NOVA de marca blanca: entrevista lo que falta y devuelve casos de uso, estrategia y la siguiente decisión. Solo en local.',
    base: url, skills, manejador, secretoTokens: secreto, llaveFirma: privateKey, kid: 'growth-nova',
  });
  atiende = trazada(servicio.atiende, obs);
  const verificador = verificadorDe({ 'growth-nova': publicKey.export({ type: 'spki', format: 'pem' }).toString() });
  return {
    url, orquestador,
    cliente: (skills, f) => creaClienteA2A({ urlTarjeta: `${url}/.well-known/agent-card.json`, token: (inquilino) => emiteToken(secreto, { tenant: inquilino, servicio: 'growth-nova', skills, exp: Date.now() + 600_000 }), verificador, plazoMs: 120_000, ...(f ? { fetch: f } : {}) }),
    tarjeta: async () => (await fetch(`${url}/.well-known/agent-card.json`)).json(),
    cierra: () => servidor.cierra(),
  };
}
