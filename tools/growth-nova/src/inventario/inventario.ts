/**
 * El inventario de la base de conocimiento por inquilino: cada fuente con ruta, huella y qué afirma; lo que falta se
 * declara (ausente no es cero). Dos entradas:
 *  - la CASA (Turno 25): lee del repo por un lector inyectado (marca, índice de productos, manifiestos, promesas);
 *  - un CLIENTE: un paquete de fuentes (alta, CFDI, catálogo, costos, políticas, reuniones) que entrega la agencia.
 *
 * Lo que una fuente cierra entra al expediente con procedencia `fuente`, y la entrevista ya no lo pregunta.
 */
import { anota, anotaFuente, declaraFaltante, type Expediente, type FuenteInventariada } from '../expediente/expediente.js';
import { huella, huellaTexto } from '../comun/huella.js';
import type { ReunionGrabada } from './tipos.js';

export interface Documento { readonly nombre: string; readonly texto: string }

export interface PaqueteDeFuentes {
  /** Raíz con la que se nombran las rutas (p. ej. `sintetico:tostadora-bruma`). */
  readonly raiz: string;
  readonly alta: { readonly nombre: string; readonly giro: string; readonly rfcPropio: string };
  readonly cfdi: readonly Documento[];
  readonly catalogo: string | null;
  /** CSV `concepto,centavos_mes`. */
  readonly costos: string | null;
  readonly politicas: readonly Documento[];
  readonly reuniones: readonly ReunionGrabada[];
}

const fuente = (id: string, tipo: FuenteInventariada['tipo'], ruta: string, h: string, afirma: string, alimenta: string[]): FuenteInventariada => ({ id, tipo, ruta, huella: h, afirma, alimenta });

/** Suma los centavos de la hoja de costos; una fila que no se lee se reporta, no se adivina. */
export function sumaCostos(csv: string): { total: number; filas: number; ilegibles: string[] } {
  const filas = csv.split('\n').slice(1).filter((l) => l.trim());
  let total = 0;
  const ilegibles: string[] = [];
  for (const l of filas) {
    const m = /^(.+),(\d+)$/.exec(l.trim());
    if (m) total += Number(m[2]);
    else ilegibles.push(l);
  }
  return { total, filas: filas.length, ilegibles };
}

/** Las fuentes del paquete. Los CFDI entran como una carpeta cuya huella es la de la lista de sus huellas. */
export function inventariaPaquete(e0: Expediente, p: PaqueteDeFuentes): Expediente {
  let e = e0;
  const huellasCfdi = p.cfdi.map((d) => ({ nombre: d.nombre, huella: huellaTexto(d.texto) }));
  const alta = huella(p.alta);
  e = anotaFuente(e, fuente('alta', 'documento', `${p.raiz}/alta.json`, alta, `alta del cliente: ${p.alta.nombre}, ${p.alta.giro}`, ['marca', 'estratega']));
  if (p.cfdi.length) e = anotaFuente(e, fuente('cfdi', 'cfdi', `${p.raiz}/cfdi/`, huella(huellasCfdi), `${p.cfdi.length} CFDI 4.0 (ingresos y complementos de pago)`, ['crecimiento', 'finanzas']));
  if (p.catalogo) e = anotaFuente(e, fuente('catalogo', 'documento', `${p.raiz}/catalogo.csv`, huellaTexto(p.catalogo), 'segmento de cada cliente B2B', ['crecimiento']));
  if (p.costos) e = anotaFuente(e, fuente('costos', 'costos', `${p.raiz}/costos.csv`, huellaTexto(p.costos), 'hoja de costos fijos mensuales', ['finanzas']));
  for (const d of p.politicas) e = anotaFuente(e, fuente(`politicas-${d.nombre}`, 'documento', `${p.raiz}/politicas/${d.nombre}`, huellaTexto(d.texto), 'políticas de la casa en formato [COD-nn]', ['reglas']));
  for (const r of p.reuniones) {
    e = anotaFuente(e, fuente(`reunion-${r.reunion.id}`, 'reunion', `${p.raiz}/reuniones/${r.reunion.id}.json`, huella(r), `${r.reunion.tipoReunion} con ${r.reunion.cuenta} (${r.transcripcion.segmentos.length} segmentos)`, ['asesor-ventas', 'casos-uso']));
  }
  e = anota(e, 'identidad.nombre', p.alta.nombre, p.alta.nombre, { tipo: 'fuente', ruta: `${p.raiz}/alta.json`, huella: alta, afirma: 'nombre del alta' });
  e = anota(e, 'identidad.giro', p.alta.giro, p.alta.giro, { tipo: 'fuente', ruta: `${p.raiz}/alta.json`, huella: alta, afirma: 'giro del alta' });
  const datos = [p.cfdi.length ? `${p.cfdi.length} CFDI` : null, p.catalogo ? 'catálogo de clientes' : null, p.costos ? 'hoja de costos' : null, p.politicas.length ? 'políticas' : null, p.reuniones.length ? `${p.reuniones.length} reuniones grabadas` : null].filter(Boolean).join(', ');
  e = anota(e, 'negocio.datos', datos, datos, { tipo: 'fuente', ruta: `${p.raiz}/`, huella: huella(e.fuentes.map((f) => f.huella)), afirma: 'lo que trae el paquete de fuentes' });
  if (p.costos) {
    const c = sumaCostos(p.costos);
    if (c.ilegibles.length === 0) e = anota(e, 'finanzas.gastoFijoMensual', `suma de ${c.filas} filas de la hoja de costos`, c.total, { tipo: 'fuente', ruta: `${p.raiz}/costos.csv`, huella: huellaTexto(p.costos), afirma: `suma de ${c.filas} conceptos` });
  }
  if (!p.cfdi.length) e = declaraFaltante(e, 'finanzas.ingresosMensuales', 'el paquete no trae CFDI: los ingresos quedan ausentes, no en cero');
  return e;
}

/** El lector del repo, inyectado: devuelve el texto de una ruta relativa a la raíz, o null si no existe. */
export type LectorDelRepo = (ruta: string) => string | null;

export interface CasaLeida {
  readonly marca: { readonly nombre: string };
  readonly claims: readonly { readonly id: string; readonly texto: string; readonly fuente: string }[];
  readonly nichos: readonly string[];
}

export const RUTAS_DE_LA_CASA = {
  marca: '.claude/design-systems/turno-25/tokens.json',
  indice: 'BUSINESS_LOGIC.md',
  promesas: 'docs/goals/landing-nicho-casa.json',
  manifiestos: ['productos/estratega-360.json', 'productos/recepcion.json', 'productos/soporte-sap.json', 'productos/ventas-whatsapp.json'],
  /** Los CFDI de «Grupo Industrial Turno 25» del Oráculo son su demo ficticia: se inventarían para decir que NO son ingresos. */
  demoOraculo: 'tools/oraculo-empresarial/demo-empresa',
} as const;

/** Filas de la tabla de productos (§1) del índice. */
export function filasDelIndice(md: string): string[] {
  const s = md.split(/^## 1\. Productos$/m)[1]?.split(/^## /m)[0] ?? '';
  return s.split('\n').filter((l) => /^\| [^-|]/.test(l) && !/^\| Producto \|/.test(l)).map((l) => l.split('|')[1]!.trim());
}

export function inventariaCasa(e0: Expediente, leer: LectorDelRepo, casa: CasaLeida): Expediente {
  let e = e0;
  const exige = (ruta: string) => {
    const t = leer(ruta);
    if (t === null) throw new Error(`la fuente de la casa no existe: ${ruta}`);
    return t;
  };
  const marca = exige(RUTAS_DE_LA_CASA.marca);
  e = anotaFuente(e, fuente('marca', 'marca', RUTAS_DE_LA_CASA.marca, huellaTexto(marca), `marca única «${casa.marca.nombre}», confirmada en su guía`, ['marca']));
  const indice = exige(RUTAS_DE_LA_CASA.indice);
  const productos = filasDelIndice(indice);
  e = anotaFuente(e, fuente('indice', 'indice', `${RUTAS_DE_LA_CASA.indice}#1-productos`, huellaTexto(indice), `${productos.length} productos en el índice del portafolio`, ['diagnostico']));
  for (const m of RUTAS_DE_LA_CASA.manifiestos) {
    const t = exige(m);
    e = anotaFuente(e, fuente(`manifiesto-${m.split('/')[1]!.replace('.json', '')}`, 'manifiesto', m, huellaTexto(t), `manifiesto de producto ${m.split('/')[1]}`, ['diagnostico']));
  }
  const promesas = exige(RUTAS_DE_LA_CASA.promesas);
  e = anotaFuente(e, fuente('promesas', 'promesas', RUTAS_DE_LA_CASA.promesas, huellaTexto(promesas), `${casa.claims.length} promesas aprobadas y ${casa.nichos.length} nichos de landing-nicho`, ['diagnostico', 'estrategia']));
  const procMarca = { tipo: 'fuente' as const, ruta: RUTAS_DE_LA_CASA.marca, huella: huellaTexto(marca), afirma: 'nombre de la marca' };
  e = anota(e, 'identidad.nombre', casa.marca.nombre, casa.marca.nombre, procMarca);
  const textoPromesas = casa.claims.map((c) => `${c.id}: ${c.texto}`).join(' · ');
  e = anota(e, 'oferta.promesas', textoPromesas, textoPromesas, { tipo: 'fuente', ruta: RUTAS_DE_LA_CASA.promesas, huella: huellaTexto(promesas), afirma: 'promesas aprobadas de la casa' });
  const datos = `repo: índice con ${productos.length} productos, ${RUTAS_DE_LA_CASA.manifiestos.length} manifiestos, promesas y nichos de landing; sin CFDI ni CRM propios`;
  e = anota(e, 'negocio.datos', datos, datos, { tipo: 'fuente', ruta: RUTAS_DE_LA_CASA.indice, huella: huellaTexto(indice), afirma: 'lo que la casa tiene en el repo' });
  e = declaraFaltante(e, 'finanzas.ingresosMensuales', `Turno 25 no tiene datos de ingresos en el repo; los CFDI de «Grupo Industrial Turno 25» en ${RUTAS_DE_LA_CASA.demoOraculo} son la demo ficticia del Oráculo y no se cuentan`);
  e = declaraFaltante(e, 'finanzas.gastoFijoMensual', 'sin hoja de costos de la casa en el repo');
  return e;
}
