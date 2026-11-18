// Motor del estudio documental · utilidades comunes. Corre en el navegador (Chromium sin ventana).
// Determinista: nada de Math.random ni reloj. Todo cuadro es función pura del tiempo t.

export const ease = {
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outBack: (x) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
};

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Progreso 0..1 de u entre a y b. */
export const fase = (u, a, b) => clamp((u - a) / Math.max(1e-6, b - a));
export const mezcla = (a, b, k) => a + (b - a) * k;

/** Generador xorshift con semilla: el mismo número da la misma secuencia. */
export function semilla(n) {
  let s = (n >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function hashTexto(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Entrada con carácter: acelera fuerte, se sostiene y hace snap. Devuelve 0..1. */
export function entra(u, t0, dur = 0.38) { return ease.outExpo(fase(u, t0, t0 + dur)); }
/** Salida rápida al final de la escena. */
export function sale(u, d, dur = 0.22) { return 1 - ease.inExpo(fase(u, d - dur, d)); }

export function rgba(hex, a = 1) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Fuente CSS escalada a la resolución (S = lado corto / 1080). */
export function fuente(ctx, papel, px) {
  const f = ctx.marca.fuentes[papel];
  return `${f.peso} ${Math.round(px * ctx.S)}px "${f.familia}"`;
}

/** Parte el texto en líneas que caben en `ancho` px con la fuente activa. */
export function partir(g, texto, ancho) {
  const palabras = String(texto).split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (g.measureText(prueba).width > ancho && actual) { lineas.push(actual); actual = p; } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Ajusta el tamaño para que el texto quepa en `maxLineas` líneas de `ancho`. */
export function ajusta(g, ctx, papel, texto, pxMax, ancho, maxLineas) {
  let px = pxMax;
  for (; px > 24; px -= 6) {
    g.font = fuente(ctx, papel, px);
    if (partir(g, texto, ancho).length <= maxLineas) break;
  }
  g.font = fuente(ctx, papel, px);
  return { px, lineas: partir(g, texto, ancho) };
}

/** Tiempo (relativo a la escena) en que se dice por primera vez una palabra que empieza como `clave`. */
export function cuandoSeDice(esc, clave, porDefecto = 0.15) {
  const norma = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const k = norma(clave);
  if (!k) return porDefecto;
  const w = (esc.palabras || []).find((p) => { const n = norma(p.texto); return n && (n.startsWith(k) || k.startsWith(n) && n.length > 3); });
  return w ? Math.max(0, w.t0 - esc.inicio) : porDefecto;
}

/** Texto de la narración dicho hasta el instante u de la escena (para el tecleado sincronizado). */
export function dichoHasta(esc, u) {
  return (esc.palabras || []).filter((p) => p.t0 - esc.inicio <= u).map((p) => p.texto).join(' ');
}

export function lamina(ctx, esc) { return ctx.marca.laminas[esc.lamina] || ctx.marca.laminas.carbon; }

/** Texto con interletrado (el canvas lo admite como propiedad en Chromium). */
export function conInterletrado(g, px, fn) {
  const previo = g.letterSpacing;
  g.letterSpacing = `${px}px`;
  fn();
  g.letterSpacing = previo || '0px';
}
