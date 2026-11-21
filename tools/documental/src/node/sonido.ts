/**
 * Música y efectos sintetizados por código, en la misma línea de tiempo que la imagen (oficio de god-animation):
 * un pulso grave por acto que sube hasta el clímax y golpes programados en el cuadro exacto de cada corte.
 * Nada agudo (biblia del canal). Determinista: misma composición, mismas muestras.
 */
import type { Composicion, Golpe, TipoCapitulo } from '../tipos.js';

export const HZ = 48_000;

function ruido(semilla: number): () => number {
  let s = semilla >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s / 4294967296) * 2 - 1; };
}

const TABLA = (() => {
  const n = 4096, t = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let k = 1; k <= 12; k++) t[i]! += Math.sin((2 * Math.PI * k * i) / n) / k * (k % 2 ? 1 : 0.6);
  const m = Math.max(...t.map(Math.abs));
  return t.map((v) => v / m);
})();
const onda = (fase: number) => TABLA[Math.floor((fase - Math.floor(fase)) * 4096) & 4095]!;

const nota = (semitonos: number) => 55 * Math.pow(2, semitonos / 12);

/** Acordes por tipo de capítulo (semitonos sobre La 55 Hz): tensión menor, caída disonante, contrapunto abierto. */
const ACORDES: Record<TipoCapitulo | 'caida', readonly number[]> = {
  prologo: [0, 3, 7, 10], acto: [5, 8, 12, 15], caida: [0, 1, 7, 13], contrapunto: [3, 7, 10, 14], cierre: [0, 7, 12, 16],
};

interface Tramo { inicio: number; fin: number; acorde: readonly number[]; pulso: boolean; nivel: number }

function tramosDeMusica(c: Composicion, caidas: ReadonlySet<string>): Tramo[] {
  return c.capitulos.map((x, i) => ({
    inicio: x.inicio, fin: x.fin,
    acorde: caidas.has(x.id) ? ACORDES.caida : ACORDES[x.tipo],
    pulso: x.tipo === 'acto' || x.tipo === 'cierre',
    nivel: 0.5 + 0.5 * (i / Math.max(1, c.capitulos.length - 1)),
  }));
}

/** Colchón y pulso por capítulo, estéreo intercalado. Sube de nivel hacia el final. */
export function sintetizaMusica(c: Composicion, caidas: ReadonlySet<string> = new Set()): Float32Array {
  const n = Math.ceil(c.duracion * HZ);
  const out = new Float32Array(n * 2);
  const beat = 60 / 88;
  for (const tr of tramosDeMusica(c, caidas)) {
    const a = Math.floor(tr.inicio * HZ), b = Math.min(n, Math.floor(tr.fin * HZ));
    let lp = 0, lp2 = 0;
    for (let i = a; i < b; i++) {
      const t = i / HZ, u = t - tr.inicio, resto = tr.fin - t;
      const env = Math.min(1, u / 1.5, resto / 0.8) * tr.nivel;
      let pad = 0;
      tr.acorde.forEach((s, k) => { pad += onda(t * nota(s + 12) * (1 + 0.0021 * (k - 1.5))) + 0.5 * onda(t * nota(s) * 1.003); });
      const corte = 0.035 + 0.02 * tr.nivel + 0.01 * Math.sin(t * 0.3);
      lp += corte * (pad / tr.acorde.length - lp);
      lp2 += 0.5 * corte * (pad / tr.acorde.length - lp2);
      let kick = 0;
      if (tr.pulso) { const fb = u % beat; kick = Math.sin(2 * Math.PI * (45 * fb + 40 * (1 - Math.exp(-fb * 30)) / 30)) * Math.exp(-fb * 9) * 0.55; }
      const v = (lp * 0.55 + kick * 0.35) * env;
      out[2 * i] = v + lp2 * 0.08 * env;
      out[2 * i + 1] = v - lp2 * 0.08 * env;
    }
  }
  return out;
}

type Voz = (u: number, r: () => number) => number;

const EFECTOS: Record<string, { dur: number; antes: number; voz: Voz }> = {
  impacto: { dur: 1.4, antes: 0, voz: (u, r) => Math.sin(2 * Math.PI * (32 * u + 30 * (1 - Math.exp(-u * 18)) / 18)) * Math.exp(-u * 3.2) + r() * Math.exp(-u * 40) * 0.5 },
  whoosh: { dur: 0.5, antes: 0.12, voz: (u, r) => r() * Math.sin(Math.PI * Math.min(1, u / 0.5)) ** 2 * 0.6 },
  tic: { dur: 0.03, antes: 0, voz: (u, r) => r() * Math.exp(-u * 300) * 0.5 },
  sello: { dur: 0.45, antes: 0, voz: (u, r) => Math.sin(2 * Math.PI * (55 * u + 50 * (1 - Math.exp(-u * 25)) / 25)) * Math.exp(-u * 9) + r() * Math.exp(-u * 60) * 0.4 },
  riser: { dur: 1.8, antes: 0, voz: (u, r) => (r() * 0.35 + Math.sin(2 * Math.PI * (110 * u + 90 * u * u))) * (u / 1.8) ** 2 * 0.45 },
};

/** Efectos en el cuadro exacto de cada golpe (estéreo intercalado). */
export function sintetizaEfectos(c: Composicion): Float32Array {
  const n = Math.ceil(c.duracion * HZ);
  const out = new Float32Array(n * 2);
  c.golpes.forEach((g: Golpe, k) => {
    const e = EFECTOS[g.tipo];
    if (!e) return;
    const r = ruido(1000 + k * 7919);
    const a = Math.floor((g.t - e.antes) * HZ);
    let lp = 0;
    for (let j = 0; j < e.dur * HZ; j++) {
      const i = a + j;
      if (i < 0 || i >= n) continue;
      const crudo = e.voz(j / HZ, r);
      lp += (g.tipo === 'whoosh' ? 0.08 + 0.5 * (j / (e.dur * HZ)) : 0.35) * (crudo - lp);
      const v = lp * g.fuerza * 0.9;
      out[2 * i] = (out[2 * i] ?? 0) + v;
      out[2 * i + 1] = (out[2 * i + 1] ?? 0) + v;
    }
  });
  return out;
}

/** WAV de 32 bits flotantes estéreo (ffmpeg lo mezcla y normaliza después). */
export function wavFlotanteEstereo(intercalado: Float32Array): Uint8Array {
  const datos = intercalado.length * 4;
  const b = Buffer.alloc(44 + datos);
  b.write('RIFF', 0); b.writeUInt32LE(36 + datos, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(HZ, 24);
  b.writeUInt32LE(HZ * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(datos, 40);
  Buffer.from(intercalado.buffer, intercalado.byteOffset, intercalado.byteLength).copy(b, 44);
  return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
}
