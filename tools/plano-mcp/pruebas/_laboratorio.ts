/**
 * Un laboratorio entero en proceso para probar `plano` sin red ni gasto: la galería real (creaPanel, almacén en archivo,
 * dos negocios sintéticos con una landing cada uno), un Orquestador y un trío del video de mentira, un Supervisor que
 * mide sin Chromium, y delante **un puente con el mismo mapa de rutas y la misma firma que la app**
 * (`src/features/landing-pages/services/servidor/laboratorio.ts`): lo que llega con `Authorization: Bearer plano_ag_…`
 * se firma con su huella para la galería; lo demás, 401. La app de verdad la prueba la evidencia, no esto.
 */
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { almacenArchivo, archivoDeAcceso, type PuertoAlmacen } from '../../landing-nicho/dist/almacen/index.js';
import { CABECERA_AGENTE, CABECERA_PERSONA, credencialDe, firmaAgente, firmaPersona, huellaDeCredencial } from '../../landing-nicho/dist/sesion/index.js';
import type { ClienteA2A } from '../../trio/dist/a2a/index.js';
import type { TrioVideo } from '../../plano-video/dist/index.js';
import { creaPanel } from '../../landing-nicho/servicios/panel.ts';
import { A, ANA, B, BETO, CIRO, CUANDO, LAB } from '../../landing-nicho/pruebas/_acceso.ts';
import { especificacion, inquilinos, marcaDe, medicionSana, temporal } from '../../landing-nicho/pruebas/_ayuda.ts';

export { A, ANA, B, BETO, CIRO, LAB };

/** El mapa de la app: `/api/landing-pages/…` a la ruta de la galería (las mismas que reenvían sus `route.ts`). */
export function rutaDeGaleria(metodo: string, ruta: string): string | null {
  const r = ruta.replace(/^\/api\/landing-pages/, '');
  if (r === '' || r === '/') return metodo === 'POST' ? '/api/pedidos' : '/api/panel';
  const m = /^\/(editor|videos|publicacion|contactos|agentes|acceso|externos|imagenes|marca)\/(.+)$/.exec(r);
  if (m) return `/api/${m[1] === 'editor' ? 'landings' : m[1]}/${m[2]}`;
  const p = /^\/([a-z0-9-]{1,64})\/([0-9a-f-]{1,64})$/.exec(r);
  return p ? `/api/pedidos/${p[1]}/${p[2]}` : null;
}

const vista = { id: 's1', contextId: 'c1', estado: 'en_ejecucion', artefactos: { solicitud: { fase: 'en_trio', pregunta: null, vista_previa: null, rechazo: null, tareas: [] } } };

export interface Laboratorio {
  /** La dirección del puente que hace de app: la que recibe `plano`. */
  readonly app: string;
  readonly deA: string;
  readonly deB: string;
  readonly pedidos: unknown[];
  readonly videos: unknown[];
  /** Una persona, firmada como la firmaría la app con su sesión, directo a la galería. */
  persona(usuario: string, metodo: string, ruta: string, cuerpo?: unknown): Promise<Response>;
  /** Con la credencial de un agente, por el puente, como lo haría cualquiera que la tenga. */
  conCredencial(secreto: string, metodo: string, ruta: string, cuerpo?: unknown): Promise<Response>;
  /** Una credencial nueva para el negocio, dada por el laboratorio. */
  credencial(inquilino: string, nombre: string): Promise<{ id: string; secreto: string }>;
  cierra(): Promise<void>;
}

const escucha = async (s: Server) => { await new Promise<void>((ok) => { s.listen(0, '127.0.0.1', ok); }); return `http://127.0.0.1:${(s.address() as AddressInfo).port}`; };
const leeCuerpo = async (req: IncomingMessage) => { const t: Buffer[] = []; for await (const x of req) t.push(x as Buffer); return Buffer.concat(t); };

export async function levantaLaboratorio(): Promise<Laboratorio> {
  const datos = temporal();
  const raiz = join(datos, 'landings');
  archivoDeAcceso(raiz).cambia(() => ({
    laboratorio: [LAB],
    miembros: [
      { inquilino: A, usuario: LAB, rol: 'dueno', creado: CUANDO }, { inquilino: B, usuario: LAB, rol: 'dueno', creado: CUANDO },
      { inquilino: A, usuario: ANA, rol: 'dueno', creado: CUANDO }, { inquilino: A, usuario: BETO, rol: 'editor', creado: CUANDO },
      { inquilino: B, usuario: CIRO, rol: 'dueno', creado: CUANDO },
    ],
    permisos: [{ inquilino: A, usuario: ANA, permiso: 'aprueba', por: LAB, cuando: CUANDO }], bitacora: [],
  }));
  const almacen: PuertoAlmacen = almacenArchivo(raiz);
  const deA = (await almacen.crea({ inquilino: A, titulo: 'Comedores', origen: 'plantilla:a1', especificacion: await especificacion(A, 'comedores-de-oficina', 'descubre'), autor: 'trío', cuando: CUANDO })).id;
  const deB = (await almacen.crea({ inquilino: B, titulo: 'Ortodoncia', origen: 'plantilla:b1', especificacion: await especificacion(B, 'ortodoncia', 'descubre'), autor: 'trío', cuando: CUANDO })).id;
  const pedidos: unknown[] = [];
  const videos: unknown[] = [];
  const cliente = {
    envia: async (inquilino: string, _h: string, e: { entrada: unknown }) => { pedidos.push({ inquilino, entrada: e.entrada }); return vista; },
    lee: async () => vista,
  } as unknown as ClienteA2A;
  let n = 0;
  const trio = () => ({
    volumen: temporal(),
    orquestador: {
      async pide(inquilino: string, _d: string, entrada: Record<string, unknown>) {
        videos.push({ inquilino, ...entrada });
        return { id: 's1', fase: 'en_trio', pregunta: null, vista_previa: null, rechazo: null, tareas: [{ task_id: `video-comedores-v${String(entrada.version)}-0000000${(n += 1)}`, estado: 'recibida', intentos: 0, huella: null, motivo: null, objetivo: 'video' }] };
      },
      async lee() { return null; },
      async aprueba() { return { ok: false }; },
      async quietas() {},
    },
  }) as unknown as TrioVideo;
  const llave = 'g'.repeat(40);
  const medida = medicionSana(marcaDe(inquilinos.get(A)!));
  const panel = creaPanel({
    cliente, redactor: 'plantillas', galeria: 'http://127.0.0.1:1', datos, llave, almacen,
    medir: async () => medida, video: { trio, listo: async () => null },
  });
  const galeria = createServer((req, res) => {
    req.headers.host = '127.0.0.1:1';
    void panel.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, () => ({ filas: [], solicitudes: [] }) as never);
  });
  const urlGaleria = await escucha(galeria);

  // El puente: lo que hace `abre()` en la app con una credencial, y nada más.
  const puente = createServer((req, res) => {
    void (async () => {
      const ruta = new URL(req.url ?? '/', 'http://x').pathname;
      const metodo = req.method ?? 'GET';
      const destino = rutaDeGaleria(metodo, ruta);
      const credencial = credencialDe(req.headers.authorization);
      const cuerpo = metodo === 'POST' ? await leeCuerpo(req) : undefined;
      if (!destino) { res.statusCode = 404; res.end('{"error":"no encontrado"}'); return; }
      if (!credencial) { res.statusCode = 401; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ error: credencial === null ? 'Esa credencial no tiene la forma de una de Plano.' : 'sin sesión' })); return; }
      const r = await fetch(`${urlGaleria}${destino}`, {
        method: metodo, headers: { 'content-type': 'application/json', [CABECERA_AGENTE]: firmaAgente(llave, huellaDeCredencial(credencial), metodo, destino) },
        ...(cuerpo ? { body: cuerpo } : {}),
      });
      res.statusCode = r.status;
      res.setHeader('content-type', r.headers.get('content-type') ?? 'application/json');
      res.end(Buffer.from(await r.arrayBuffer()));
    })();
  });
  const app = await escucha(puente);

  const persona = (usuario: string, metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${urlGaleria}${ruta}`, {
    method: metodo, headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: firmaPersona(llave, usuario, metodo, ruta) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
  return {
    app, deA, deB, pedidos, videos, persona,
    conCredencial: (secreto, metodo, ruta, cuerpo) => fetch(`${app}${ruta}`, {
      method: metodo, headers: { authorization: `Bearer ${secreto}`, 'content-type': 'application/json' }, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    }),
    async credencial(inquilino, nombre) {
      const r = await persona(LAB, 'POST', `/api/agentes/${inquilino}`, { accion: 'emite', nombre });
      if (r.status !== 201) throw new Error(`no se dio la credencial: ${r.status} ${await r.text()}`);
      const d = (await r.json()) as { nueva: { credencial: { id: string }; secreto: string } };
      return { id: d.nueva.credencial.id, secreto: d.nueva.secreto };
    },
    cierra: async () => {
      await new Promise<void>((ok) => { puente.close(() => { ok(); }); });
      await new Promise<void>((ok) => { galeria.close(() => { ok(); }); });
    },
  };
}
