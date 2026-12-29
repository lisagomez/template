/**
 * El vendedor del proceso de Next: un solo ejemplar, armado con lo que dice la configuración.
 * - almacén: un archivo JSON en `.datos/ventas-whatsapp/` (fuera de git). La base de datos
 *   compartida NO se toca: el esquema con RLS es una propuesta validada en efímero.
 * - transporte: por el custodio de los tokens (P-02): el del Worker con su dirección; sin ella, uno en el proceso
 *   sembrado con los tokens del simulador. La app nunca tiene el token de un cliente real.
 * - pagos: el procesador por su conector HTTP (en el laboratorio, el simulado).
 * - modelo: SIEMPRE el simulado. El real queda fuera hasta el CDC del routing y la firma.
 * - fase 3: con llave de firma, `pedidos` y `atribucion` van por la pasarela A2A (SDK oficial).
 */
import { createHmac, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { join, resolve } from 'node:path';
import { verifyAgentCardSignature } from '@a2a-js/sdk';
import { almacenArchivo, anclasEnArchivo, colaEnArchivo, constanciasEnArchivo, poolEnArchivo, registroAltasEnArchivo } from '../../../../../tools/ventas-whatsapp/dist/almacen/archivo.js';
import { creaMetaBspSimulada, creaRegistroNumerosSimulado, type MetaBspSimulada } from '../../../../../tools/ventas-whatsapp/dist/simulador/index.js';
import { creaPasarelaA2A, destinoRemoto, emiteTokenA2A } from '../../../../../tools/ventas-whatsapp/dist/a2a/index.js';
import {
  agenteAtribucion, agentePedidos, avisosEnMemoria, canonico, clienteDelCustodio, clienteGraphHttp, comunesEnMemoria, conectorPagosHttp, creaBsp,
  creaGestorNumeros, creaModoAgencia, creaVendedor, custodioDelLaboratorio, idsAleatorios, llaveDeHuellas, modeloSimulado,
  type Almacen, type BovedaTokens, type ClienteGraph, type GraphBsp, type AlmacenAnclas, type Ancla, type Bsp, type Destino, type GestorNumeros, type ModoAgencia, type Personal, type Vendedor,
} from '../nucleo.ts';
import { configuracion, type Configuracion } from './configuracion.ts';

const KID = 'plataforma-laboratorio';
let vendedor: Vendedor | null = null;
/** El modelo del vendedor, un solo objeto: el modo agencia pregunta si es el real (RF-103). */
const modelo = modeloSimulado();
/**
 * Los avisos fuera del chat (traspasos, informe del mes, baja). El canal no está decidido (duda de RF-109): en el
 * laboratorio se guardan en memoria y el panel de la agencia los enseña; fuera de él no hay a dónde mandarlos.
 */
const avisos = avisosEnMemoria();
export const avisosDelServidor = () => avisos;
let almacenProceso: Almacen | null = null;
let pasarela: ReturnType<typeof creaPasarelaA2A> | null = null;
/** Anclas de la cadena: su archivo, su llave de firma y su verificador (fuera del almacén del inquilino). */
let anclaje: {
  anclas: AlmacenAnclas; firmar: (a: Omit<Ancla, 'firma'>) => string; verifica: (a: Omit<Ancla, 'firma'>, firma: string) => boolean;
  /** La misma llave para lo demás que la plataforma firma: la constancia de borrado (RF-143). */
  firma: (v: unknown) => string;
} | null = null;

export const anclajeDelServidor = () => anclaje;

const pem = (b64: string) => Buffer.from(b64, 'base64').toString('utf8');

/** El Meta del alta, simulado en el proceso (solo en el laboratorio): el custodio y la plataforma usan el mismo. */
let metaBspLab: MetaBspSimulada | null = null;
const metaBspDelLaboratorio = () => (metaBspLab ??= creaMetaBspSimulada({ reloj: Date.now }));

/**
 * El custodio de los tokens (P-02). Con `VENTAS_WA_CUSTODIO_URL`, el Worker; sin ella, el del laboratorio, que la
 * configuración solo deja armar contra el simulador local (`guardaCustodio`).
 */
let custodio: { graph: ClienteGraph; bsp: GraphBsp; boveda: BovedaTokens; seudonimo(inquilino: string, waId: string): Promise<string> } | null = null;
function custodioDelServidor(cfg: Configuracion) {
  if (custodio) return custodio;
  if (cfg.VENTAS_WA_CUSTODIO_URL && cfg.VENTAS_WA_CUSTODIO_CREDENCIAL) {
    return (custodio = clienteDelCustodio({ url: cfg.VENTAS_WA_CUSTODIO_URL, credencial: cfg.VENTAS_WA_CUSTODIO_CREDENCIAL, fetch }));
  }
  const meta = { graph: (token: string) => clienteGraphHttp({ base: cfg.VENTAS_WA_GRAPH_URL, fetch, token }), bsp: metaBspDelLaboratorio().graph };
  return (custodio = custodioDelLaboratorio({ tokens: cfg.tokens, meta, reloj: Date.now }));
}
const carpetaDatos = () => resolve(/*turbopackIgnore: true*/ process.env['VENTAS_WA_DATOS'] || '.datos/ventas-whatsapp');

export function vendedorDelServidor(): { ok: true; vendedor: Vendedor; pasarela: ReturnType<typeof creaPasarelaA2A> | null } | { ok: false; error: string } {
  const c = configuracion();
  if (!c.ok) return c;
  if (vendedor) return { ok: true, vendedor, pasarela };
  const cfg = c.valor;
  // turbopackIgnore: la carpeta se decide en tiempo de ejecución (aprendizaje del 2026-09-20).
  const carpeta = carpetaDatos();
  const almacen = almacenArchivo(join(/*turbopackIgnore: true*/ carpeta, 'almacen.json'));
  almacenProceso = almacen;
  const graph = custodioDelServidor(cfg).graph;
  const pagos = conectorPagosHttp({ base: cfg.VENTAS_WA_PAGOS_URL, secreto: cfg.VENTAS_WA_PAGOS_SECRETO, fetch });
  const ids = idsAleatorios();
  let remotos: Partial<Record<'pedidos' | 'atribucion', Destino>> | undefined;
  if (cfg.VENTAS_WA_A2A_LLAVE && cfg.VENTAS_WA_A2A_SECRETO) {
    const privada = createPrivateKey(pem(cfg.VENTAS_WA_A2A_LLAVE));
    const publica = createPublicKey(privada);
    const secreto = cfg.VENTAS_WA_A2A_SECRETO;
    const base = 'http://localhost/api/ventas-whatsapp';
    pasarela = creaPasarelaA2A({
      base, agentes: [agentePedidos, agenteAtribucion], secretoTokens: secreto, llaveFirma: privada, kid: KID,
      contexto: async (tenant) => {
        const inquilino = await almacen.inquilino(tenant);
        if (!inquilino) throw new Error('inquilino desconocido');
        return { inquilino, datos: almacen.de(tenant), reloj: Date.now, ids, servicios: { graph, pagos } };
      },
      bus: () => vendedor!.bus,
    });
    const p = pasarela;
    const enProceso: typeof fetch = async (entrada, init) => p.atiende(new Request(entrada, init));
    const verificador = verifyAgentCardSignature(async (kid) => { if (kid !== KID) throw new Error('llave desconocida'); return publica; });
    const token = (tenant: string) => emiteTokenA2A(secreto, { tenant, dominios: ['pedidos', 'atribucion'], exp: Date.now() + 3_600_000 });
    remotos = {
      pedidos: destinoRemoto({ dominio: 'pedidos', urlTarjeta: `${base}/a2a/pedidos/.well-known/agent-card.json`, fetch: enProceso, token, verificador }),
      atribucion: destinoRemoto({ dominio: 'atribucion', urlTarjeta: `${base}/a2a/atribucion/.well-known/agent-card.json`, fetch: enProceso, token, verificador }),
    };
  }
  vendedor = creaVendedor({
    almacen, graph, pagos, modelo, ids, ...(cfg.VENTAS_WA_LABORATORIO === '1' ? { avisos } : {}),
    // El cuerpo verificado se guarda ANTES del 200; al arrancar se reproduce lo pendiente.
    colaDurable: colaEnArchivo(join(/*turbopackIgnore: true*/ carpeta, 'cola')),
    // El seudónimo de quien escribe lo calcula el custodio con su llave (P-02); la app no la tiene.
    ...(cfg.VENTAS_WA_TRAZA_LLAVE ? { trazabilidad: { llaveHuella: cfg.VENTAS_WA_TRAZA_LLAVE, seudonimo: custodioDelServidor(cfg).seudonimo } } : {}),
    secretos: { app: cfg.VENTAS_WA_APP_SECRET, verifyToken: cfg.VENTAS_WA_VERIFY_TOKEN, tokensFlow: cfg.VENTAS_WA_FLOW_SECRET },
    llavePrivadaFlows: createPrivateKey(pem(cfg.VENTAS_WA_FLOWS_LLAVE)),
    dominiosLiga: cfg.VENTAS_WA_DOMINIOS_LIGA.split(',').map((d) => d.trim()).filter(Boolean),
    ...(remotos ? { remotos } : {}),
  });
  if (cfg.VENTAS_WA_ANCLA_LLAVE) {
    const privada = createPrivateKey(pem(cfg.VENTAS_WA_ANCLA_LLAVE));
    const publica = createPublicKey(privada);
    const firma = (v: unknown) => sign(null, Buffer.from(canonico(v)), privada).toString('base64');
    anclaje = {
      anclas: anclasEnArchivo(join(/*turbopackIgnore: true*/ carpeta, 'anclas', 'anclas.json')),
      firmar: firma, firma,
      verifica: (a, firma) => verify(null, Buffer.from(canonico(a)), publica, Buffer.from(firma, 'base64')),
    };
  }
  return { ok: true, vendedor, pasarela };
}

/**
 * La plataforma (N-01 números, N-02 BSP propio), SOLO en el laboratorio: Embedded Signup y el alta de
 * números corren contra simuladores en proceso. Las altas, el embudo, los nonces y el pool viven en
 * archivo; los tokens de negocio, en el custodio (P-02): la plataforma solo ve sus referencias. El
 * secreto de las ligas y los PIN se derivan del secreto de la app con su propia etiqueta.
 */
let plataforma: { bsp: Bsp; numeros: GestorNumeros; metaBsp: MetaBspSimulada; almacen: Almacen } | null = null;

export function plataformaDelServidor(): ({ ok: true } & NonNullable<typeof plataforma>) | { ok: false; error: string } {
  const v = vendedorDelServidor();
  if (!v.ok) return v;
  const cfg = configuracion();
  if (!cfg.ok) return cfg;
  if (cfg.valor.VENTAS_WA_LABORATORIO !== '1') return { ok: false, error: 'el BSP real necesita ser Tech Provider y C3/C4 firmados: hoy solo corre en el laboratorio' };
  if (plataforma) return { ok: true, ...plataforma };
  const app = cfg.valor.VENTAS_WA_APP_SECRET;
  const deriva = (etiqueta: string) => createHmac('sha256', app).update(etiqueta).digest();
  const pin = (id: string) => String(deriva(`pin|${id}`).readUInt32BE(0) % 1_000_000).padStart(6, '0');
  const carpeta = carpetaDatos();
  const reloj = Date.now;
  const metaBsp = metaBspDelLaboratorio();
  const tokens = custodioDelServidor(cfg.valor);
  const regNumeros = creaRegistroNumerosSimulado({ reloj, portafolioVerificado: true });
  const numeros = creaGestorNumeros({ pool: poolEnArchivo(join(/*turbopackIgnore: true*/ carpeta, 'numeros.json')), meta: regNumeros.registro, buzon: regNumeros.buzon, reloj, pin });
  const almacen = almacenProceso!;
  const bsp = creaBsp({
    graph: tokens.bsp, boveda: tokens.boveda, almacen, reloj, modalidad: 'tech_provider', pin, numeros,
    registro: registroAltasEnArchivo(join(/*turbopackIgnore: true*/ carpeta, 'altas.json')), secretoLigas: deriva('ligas-alta').toString('base64url'),
  });
  plataforma = { bsp, numeros, metaBsp, almacen };
  return { ok: true, ...plataforma };
}

export const almacenDelServidor = () => almacenProceso;

/**
 * El modo agencia (spec 036), SOLO en el laboratorio hasta el gate humano: los clientes de la agencia son inquilinos del
 * mismo almacén, y quién ve a quién sale de `VENTAS_WA_AGENCIA_TOKENS` (en producción, de t25). Los casos comunes viven
 * en memoria (brecha declarada: su almacén de producción va en el esquema propuesto). Las constancias de borrado van en
 * su archivo, fuera del almacén, firmadas con la llave de las anclas; sin esa llave la salida no borra.
 */
let modoAgencia: { modo: ModoAgencia; personal: Personal } | null = null;

export function agenciaDelServidor(): { ok: true; modo: ModoAgencia; personal: Personal; vendedor: Vendedor } | { ok: false; error: string } {
  const pl = plataformaDelServidor();
  if (!pl.ok) return pl;
  const v = vendedorDelServidor();
  const cfg = configuracion();
  if (!v.ok || !cfg.ok) return { ok: false, error: 'canal sin configurar' };
  if (modoAgencia) return { ok: true, ...modoAgencia, vendedor: v.vendedor };
  const asignaciones = new Map([...cfg.valor.agencia.values()].map((p) => [p.persona, p.clientes]));
  const personal: Personal = {
    async asignados(persona) { return [...(asignaciones.get(persona) ?? [])]; },
    async asignadasA(clienteId) { return [...asignaciones].filter(([, cs]) => cs.includes(clienteId)).map(([p]) => p).sort(); },
  };
  const modo = creaModoAgencia({
    almacen: pl.almacen, personal, traza: v.vendedor.trazabilidad, reloj: Date.now, ids: idsAleatorios(), comunes: comunesEnMemoria(),
    llaveHuellas: llaveDeHuellas(cfg.valor.VENTAS_WA_APP_SECRET), modelo, vigilancia: v.vendedor.vigilancia, bsp: pl.bsp, avisos,
    constancias: constanciasEnArchivo(join(/*turbopackIgnore: true*/ carpetaDatos(), 'constancias', 'constancias.json')),
    firmar: anclaje?.firma ?? null,
  });
  modoAgencia = { modo, personal };
  return { ok: true, modo, personal, vendedor: v.vendedor };
}
