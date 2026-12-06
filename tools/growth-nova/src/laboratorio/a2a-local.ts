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
import { SKILLS_ANUNCIOS, skillsA2A } from '../contrato.js';
import type { LectorDeLotes } from '../anuncios/lotes.js';
import type { RegistroDeEntregas } from '../anuncios/entrega.js';
import type { RegistroDeInquilinos } from '../marca/inquilinos.js';

/** El análisis de anuncios (PRP-024): de dónde lee los lotes y qué inquilinos conoce. Con `solo`, la Agent Card anuncia solo sus tres skills. */
export interface OpcionesDeAnuncios {
  readonly lotes: LectorDeLotes & RegistroDeEntregas;
  readonly inquilinos: RegistroDeInquilinos;
  readonly solo?: boolean;
}

const sinUso = (que: string) => async (): Promise<never> => { throw new Error(`la entrevista no encarga tareas al ${que}`); };

export interface A2ALocal {
  readonly url: string;
  readonly orquestador: Orquestador;
  /** Un cliente con el token de un inquilino y las skills que se le den. */
  cliente(skills: readonly string[]): ClienteA2A;
  tarjeta(): Promise<unknown>;
  cierra(): Promise<void>;
}

export async function levantaA2A(departamentos: readonly Departamento[], lectores: LectoresDelInquilino, anuncios?: OpcionesDeAnuncios): Promise<A2ALocal> {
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
  const servicio = creaServicioA2A({
    nombre: 'growth-nova', descripcion: 'Growth NOVA de marca blanca: entrevista lo que falta y devuelve casos de uso, estrategia y la siguiente decisión. Solo en local.',
    base: url, skills: anuncios?.solo ? skillsA2A().filter((x) => (SKILLS_ANUNCIOS as readonly string[]).includes(x.id)) : skillsA2A(),
    manejador: anuncios ? manejadorConAnuncios(manejadorGrowth(orquestador, lectores), manejadorAnuncios(anuncios.lotes, anuncios.inquilinos), anuncios.inquilinos) : manejadorGrowth(orquestador, lectores), secretoTokens: secreto, llaveFirma: privateKey, kid: 'growth-nova',
  });
  atiende = servicio.atiende;
  const verificador = verificadorDe({ 'growth-nova': publicKey.export({ type: 'spki', format: 'pem' }).toString() });
  return {
    url, orquestador,
    cliente: (skills) => creaClienteA2A({ urlTarjeta: `${url}/.well-known/agent-card.json`, token: (inquilino) => emiteToken(secreto, { tenant: inquilino, servicio: 'growth-nova', skills, exp: Date.now() + 600_000 }), verificador, plazoMs: 120_000 }),
    tarjeta: async () => (await fetch(`${url}/.well-known/agent-card.json`)).json(),
    cierra: () => servidor.cierra(),
  };
}
