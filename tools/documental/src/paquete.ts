/**
 * El paquete de entrega: título, descripción (con todas las fuentes y la declaración de IA), capítulos con los
 * tiempos reales del máster y subtítulos SRT. Publicar no es parte de esto: lo hace una persona.
 */
import type { Composicion, Expediente, Guion, Hallazgo, TiempoDeFrase } from './tipos.js';

export interface Declaracion {
  readonly voz: string;
  readonly imagenes: string | null;
  readonly guion: string;
  readonly musica: string;
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

export function marcaDeTiempo(seg: number): string {
  const s = Math.floor(seg);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h > 0 ? `${h}:${dosDigitos(m)}:${dosDigitos(x)}` : `${dosDigitos(m)}:${dosDigitos(x)}`;
}

/** Capítulos de YouTube: el primero en 00:00, al menos 3 y de 10 s o más cada uno. */
export function capitulosDeYoutube(c: Composicion): string[] {
  return c.capitulos.map((x, i) => `${marcaDeTiempo(i === 0 ? 0 : x.inicio)} ${x.tipo === 'prologo' ? 'Prólogo' : x.titulo}`);
}

export function fuentesCitadas(g: Guion, e: Expediente): Array<{ dominio: string; titulo: string; url: string; licencia: string }> {
  const ids = new Set(g.frases.flatMap((f) => f.hechos));
  const usadas = new Set(e.hechos.filter((h) => ids.has(h.id)).flatMap((h) => h.respaldos.map((r) => r.fuente)));
  return e.fuentes.filter((f) => usadas.has(f.id)).map((f) => ({ dominio: f.dominio, titulo: f.titulo, url: f.url, licencia: f.licencia }));
}

export function lineaDeIa(d: Declaracion): string {
  const partes = [`la narración es una voz sintética (${d.voz})`, `el guion lo escribió un modelo de lenguaje (${d.guion}) a partir de las fuentes citadas y lo verificó código`];
  if (d.imagenes) partes.push(`las ilustraciones se generaron con IA (${d.imagenes})`);
  partes.push(`la música y los efectos se sintetizaron por código (${d.musica})`);
  return `Hecho con IA: ${partes.join('; ')}.`;
}

export function descripcion(g: Guion, e: Expediente, c: Composicion, resumen: string, d: Declaracion): string {
  const fuentes = fuentesCitadas(g, e).map((f, i) => `${i + 1}. ${f.titulo} — ${f.url} (${f.licencia})`);
  return [
    resumen.trim(),
    '',
    'Capítulos:',
    ...capitulosDeYoutube(c),
    '',
    'Fuentes (cada cifra y cada fecha del video sale de una de estas):',
    ...fuentes,
    '',
    lineaDeIa(d),
    'Ningún rostro ni voz de personas reales fue generado. Identidad del canal: Expediente (propia).',
  ].join('\n');
}

function srtTiempo(seg: number): string {
  const ms = Math.round(seg * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${dosDigitos(h)}:${dosDigitos(m)}:${dosDigitos(s)},${String(ms % 1000).padStart(3, '0')}`;
}

/** Subtítulos: una entrada por frase, partida en líneas de hasta 42 caracteres y bloques de hasta 2 líneas. */
export function srt(g: Guion, tiempos: readonly TiempoDeFrase[]): string {
  const bloques: string[] = [];
  let n = 1;
  for (const t of tiempos) {
    const f = g.frases.find((x) => x.id === t.frase);
    if (!f) continue;
    const lineas = partirLineas(f.texto, 42);
    const grupos: string[][] = [];
    for (let i = 0; i < lineas.length; i += 2) grupos.push(lineas.slice(i, i + 2));
    const total = lineas.join(' ').length || 1;
    let a = t.t0;
    for (const gr of grupos) {
      const b = a + ((t.t1 - t.t0) * gr.join(' ').length) / total;
      bloques.push(`${n++}\n${srtTiempo(a)} --> ${srtTiempo(b)}\n${gr.join('\n')}\n`);
      a = b;
    }
  }
  return bloques.join('\n');
}

export function partirLineas(texto: string, max: number): string[] {
  const out: string[] = [];
  let l = '';
  for (const w of texto.split(/\s+/).filter(Boolean)) {
    if ((l + ' ' + w).trim().length > max && l) { out.push(l); l = w; } else l = (l + ' ' + w).trim();
  }
  if (l) out.push(l);
  return out;
}

/** Revisa el paquete: capítulos con los tiempos reales, todas las fuentes, la declaración de IA y un título que cabe. */
export function revisaPaquete(titulo: string, desc: string, g: Guion, e: Expediente, c: Composicion): Hallazgo[] {
  const out: Hallazgo[] = [];
  const h = (regla: string, detalle: string) => out.push({ regla, donde: 'paquete', detalle, bloquea: true });
  if (titulo.length === 0 || titulo.length > 100) h('titulo-largo', `${titulo.length} caracteres (YouTube admite 100)`);
  if (desc.length > 5000) h('descripcion-larga', `${desc.length} caracteres (YouTube admite 5000)`);
  for (const f of fuentesCitadas(g, e)) if (!desc.includes(f.url)) h('fuente-ausente', f.url);
  if (!/Hecho con IA:/.test(desc) || !/voz sintética/.test(desc)) h('sin-declaracion-ia', 'la descripción no declara qué se generó con IA');
  const caps = capitulosDeYoutube(c);
  if (caps.length < 3 || !caps[0]!.startsWith('00:00')) h('capitulos-youtube', 'se piden 3 o más, el primero en 00:00');
  c.capitulos.forEach((x, i) => {
    if (i > 0 && !desc.includes(`${marcaDeTiempo(x.inicio)} ${x.titulo}`)) h('capitulo-desfasado', x.titulo);
    if (x.fin - x.inicio < 10) h('capitulo-corto', `${x.titulo}: ${Math.round(x.fin - x.inicio)} s (mínimo 10)`);
  });
  return out;
}
