/** Datos sintéticos de las pruebas: un expediente mínimo que verifica, y su guion y escaleta. */
import type { Escaleta, Expediente, Fuente, Guion } from '../dist/index.js';

const fuente = (id: string, dominio: string, idioma: 'en' | 'es', texto: string): Fuente => ({
  id, url: `https://${dominio}/x`, dominio, titulo: id, idioma, licencia: 'CC BY-SA 4.0', obtenida: '2026-11-18T00:00:00Z', huella: 'sha256:0', texto,
});

export const FUENTES: Fuente[] = [
  fuente('wiki-en', 'en.wikipedia.org', 'en', 'In 2003 the company lost DKK 1.4 billion. Sales fell 30 percent in 2004. By 2015 revenue reached DKK 35.8 billion. The founder opened a workshop in 1932.'),
  fuente('wiki-es', 'es.wikipedia.org', 'es', 'En 2004 la empresa estuvo cerca de la quiebra por una expansión mal gestionada.'),
  fuente('guardian', 'theguardian.com', 'en', 'Analysts blamed a poorly managed expansion for the near-bankruptcy of 2004, the paper reported.'),
];

export function expediente(): Expediente {
  return {
    tema: 'prueba', fuentes: FUENTES,
    hechos: [
      { id: 'h1', texto: 'En 2003 la empresa perdió 1400 millones de coronas.', respaldos: [{ fuente: 'wiki-en', fragmento: 'In 2003 the company lost DKK 1.4 billion' }], anio: '2003', sensible: false },
      { id: 'h2', texto: 'En 2015 sus ingresos llegaron a 35800 millones de coronas.', respaldos: [{ fuente: 'wiki-en', fragmento: 'By 2015 revenue reached DKK 35.8 billion' }], anio: '2015', sensible: false },
      { id: 'h3', texto: 'El fundador abrió un taller en 1932.', respaldos: [{ fuente: 'wiki-en', fragmento: 'The founder opened a workshop in 1932' }], anio: '1932', sensible: false },
      { id: 'h4', texto: 'En 2004 una expansión mal gestionada la llevó cerca de la quiebra.', respaldos: [{ fuente: 'wiki-es', fragmento: 'En 2004 la empresa estuvo cerca de la quiebra por una expansión mal gestionada' }, { fuente: 'guardian', fragmento: 'Analysts blamed a poorly managed expansion for the near-bankruptcy of 2004' }], anio: '2004', sensible: true },
    ],
  };
}

export function guion(): Guion {
  return {
    titulo: 'Prueba', tesis: 'Un ladrillo puede romperse y volver a encajar.', acento: '#C8402F',
    capitulos: [
      { id: 'c0', titulo: 'Prólogo', tipo: 'prologo' }, { id: 'c1', titulo: 'El taller', anio: '1932', tipo: 'acto' },
      { id: 'c2', titulo: 'La caída', anio: '2003', tipo: 'acto', caida: true }, { id: 'c3', titulo: 'La otra cara', tipo: 'contrapunto' },
      { id: 'c4', titulo: 'El regreso', anio: '2015', tipo: 'cierre' },
    ],
    frases: [
      { id: 'f1', capitulo: 'c0', texto: 'En 2003 una juguetera perdió 1400 millones de coronas.', hechos: ['h1'] },
      { id: 'f2', capitulo: 'c1', texto: 'Todo empezó en un taller en 1932.', hechos: ['h3'] },
      { id: 'f3', capitulo: 'c2', texto: 'La caída fue de 1400 millones en un año.', hechos: ['h1'] },
      { id: 'f4', capitulo: 'c3', texto: 'Según la prensa, la expansión mal gestionada la llevó al borde en 2004.', hechos: ['h4'] },
      { id: 'f5', capitulo: 'c4', texto: 'En 2015 sus ingresos llegaron a 35800 millones de coronas.', hechos: ['h2'] },
    ],
  };
}

export function escaleta(): Escaleta {
  return {
    imagenes: { img01: 'a cracked plastic toy brick on a dark factory floor, dramatic side light' },
    planos: [
      { frase: 'f1', tipo: 'apertura', lamina: 'carbon', hechos: ['h1'], datos: {} },
      { frase: 'f2', tipo: 'linea-tiempo', lamina: 'papel', hechos: ['h3', 'h1'], datos: { hitos: [{ anio: '1932', texto: 'el taller' }, { anio: '2003', texto: 'la caída' }], actual: 0 } },
      { frase: 'f3', tipo: 'cifra', lamina: 'carbon', hechos: ['h1'], datos: { valor: 1400, sufijo: ' M', etiqueta: 'perdidos en 2003', negativo: true } },
      { frase: 'f3', tipo: 'imagen', lamina: 'carbon', hechos: [], datos: { imagen: 'img01', movimiento: 'acerca' } },
      { frase: 'f4', tipo: 'documento', lamina: 'papel', hechos: ['h4'], datos: { texto: 'Una expansión mal gestionada la llevó cerca de la quiebra.', subrayar: 'mal gestionada' } },
      { frase: 'f5', tipo: 'grafica', lamina: 'papel', hechos: ['h1', 'h2'], datos: { titulo: 'Ingresos', serie: [{ x: '2003', y: 1400 }, { x: '2015', y: 35800 }], unidad: 'M' } },
      { frase: 'f5', tipo: 'titular', lamina: 'carbon', hechos: ['h2'], datos: { texto: 'El regreso', sub: '2015' } },
    ],
  };
}

export const duraciones = (g: Guion, s = 6): Map<string, number> => new Map(g.frases.map((f) => [f.id, s]));
