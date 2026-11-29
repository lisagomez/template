/**
 * El MUNDO del laboratorio: los dos inquilinos (Turno 25, la casa, y Agencia Lumbre, ficticia, que revende a la pyme
 * sintética), sus expedientes inventariados y lo que las piezas sacan de sus fuentes. El laboratorio puede leer la
 * pyme sintética (`../sinteticos`); la verdad plantada solo la lee la calibración.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as xml from '../../../extractor-documental/dist/xml/index.js';
import { ESPEC_DISTRIBUIDORA } from '../../../crecimiento-demostrado/dist/sinteticos/index.js';
import { cargaInquilinos } from '../../../landing-nicho/dist/index.js';
import { validaCatalogoRangos, type CatalogoRangos } from '../../../estratega-360/dist/index.js';
import { expedienteNuevo, type Expediente } from '../expediente/expediente.js';
import { inventariaCasa, inventariaPaquete, type PaqueteDeFuentes } from '../inventario/inventario.js';
import { cierraIngresos, hechosDeReuniones, sellaCfdi, type CfdiSellado, type InsightCitado } from '../hechos/piezas.js';
import { inquilinoDeLaCasa, registroDeInquilinos, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import { huellaTexto } from '../comun/huella.js';
import type { PlantillaDeSupuestos } from '../terminos/caso.js';
import type { ContextoDeReunion } from '../casos-uso/casos.js';
import { NOMBRE_PROPIO, RFC_PROPIO, POLITICAS, catalogoCsv, cfdiDeLaPyme, costosCsv, reunionesDeLaPyme } from '../sinteticos/index.js';

export const REPO = fileURLToPath(new URL('../../../../', import.meta.url));
export const HERRAMIENTA = fileURLToPath(new URL('../../', import.meta.url));
export const leeDelRepo = (ruta: string): string | null => (existsSync(join(REPO, ruta)) ? readFileSync(join(REPO, ruta), 'utf8') : null);

/** La llave del seudónimo de clientes de la pyme sintética: de laboratorio, nunca un secreto real. */
const LLAVE_SINTETICA = 'llave-de-laboratorio-tostadora-bruma';

export const RUTA_PLANTILLA = 'tools/estratega-360/laboratorio/casos/taller-cocinas.json';
export const RUTA_RANGOS = 'tools/estratega-360/laboratorio/rangos.json';

export function plantillaDeSupuestos(): PlantillaDeSupuestos {
  const texto = leeDelRepo(RUTA_PLANTILLA)!;
  const c = JSON.parse(texto) as { politica: PlantillaDeSupuestos['politica']; semilla: number };
  return { ruta: RUTA_PLANTILLA, huella: huellaTexto(texto), politica: c.politica, semilla: c.semilla };
}

export function rangosFirmados(): CatalogoRangos | null {
  const v = validaCatalogoRangos(JSON.parse(leeDelRepo(RUTA_RANGOS)!));
  return v.ok ? v.catalogo : null;
}

export function paqueteSintetico(): PaqueteDeFuentes {
  return {
    raiz: 'sintetico:tostadora-bruma', alta: { nombre: NOMBRE_PROPIO, giro: 'Tostadora de café de especialidad (5 personas)', rfcPropio: RFC_PROPIO },
    cfdi: cfdiDeLaPyme(), catalogo: catalogoCsv(), costos: costosCsv(), politicas: [{ nombre: 'politicas-y-reglas.md', texto: POLITICAS }], reuniones: reunionesDeLaPyme(),
  };
}

export interface Mundo {
  readonly inquilinos: RegistroDeInquilinos;
  readonly casa: InquilinoGrowth;
  readonly agencia: InquilinoGrowth;
  readonly paquete: PaqueteDeFuentes;
  readonly cfdi: CfdiSellado;
  readonly expedientes: Readonly<Record<string, Expediente>>;
  readonly insights: Readonly<Record<string, readonly InsightCitado[]>>;
  readonly cuentaDe: (inquilino: string) => (reunion: string) => ContextoDeReunion;
  readonly plantilla: PlantillaDeSupuestos;
  readonly rangos: CatalogoRangos | null;
}

export function armaMundo(): Mundo {
  const landing = cargaInquilinos({ repo: REPO }).get('turno-25');
  if (!landing?.marca) throw new Error('falta el inquilino turno-25 (con su marca) en el corpus de landing-nicho');
  const marcaCasa = landing.marca;
  const casa = inquilinoDeLaCasa({ slug: landing.slug, nombre: landing.nombre, ficticia: landing.ficticia, marca: marcaCasa });
  const agenciaCruda: unknown = JSON.parse(readFileSync(join(HERRAMIENTA, 'datos/inquilinos/agencia-lumbre.json'), 'utf8'));
  const inquilinos = registroDeInquilinos([casa, agenciaCruda]);
  const agencia = inquilinos.de('agencia-lumbre');
  const paquete = paqueteSintetico();
  // La base de la especificación: la de una pyme B2B con CFDI de crecimiento-demostrado (sus SA-nn), dicha.
  const cfdi = sellaCfdi(agencia.id, xml, paquete, LLAVE_SINTETICA, agencia.cliente.id, ESPEC_DISTRIBUIDORA);
  let pyme = inventariaPaquete(expedienteNuevo(agencia.id, agencia.cliente), paquete);
  pyme = cierraIngresos(pyme, cfdi);
  const deLaCasa = inventariaCasa(expedienteNuevo(casa.id, casa.cliente), leeDelRepo, { marca: marcaCasa, claims: landing.claims, nichos: landing.nichos.map((n) => n.nombre) });
  const insights = { [agencia.id]: hechosDeReuniones(agencia.id, paquete.raiz, paquete.reuniones), [casa.id]: [] };
  const segmentos: Record<string, string> = { CAF: 'Cafeterías de especialidad', SUS: 'Suscriptores en casa', RES: 'Restaurantes por la distribuidora' };
  const cuentaDe = (inquilino: string) => (reunion: string): ContextoDeReunion => {
    const r = inquilino === agencia.id ? paquete.reuniones.find((x) => x.reunion.id === reunion) : undefined;
    return { quien: r?.segmento ? (segmentos[r.segmento] ?? r.segmento) : 'una cuenta sin segmento', tipo: r?.reunion.tipoReunion ?? 'desconocida', fecha: r?.reunion.fecha ?? 'sin fecha' };
  };
  return { inquilinos, casa, agencia, paquete, cfdi, expedientes: { [agencia.id]: pyme, [casa.id]: deLaCasa }, insights, cuentaDe, plantilla: plantillaDeSupuestos(), rangos: rangosFirmados() };
}
