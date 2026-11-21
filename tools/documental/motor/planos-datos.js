// Planos de datos: cifra que corre, gráfica que se dibuja, línea de tiempo, comparación e imagen con movimiento.
import { ease, clamp, fase, entra, sale, fuente, ajusta, cuandoSeDice, lamina, rgba, conInterletrado, mezcla } from './base.js';

const fmt = (v, dec) => v.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });

/** Cifra: el número corre desde `desde` hasta `valor` cuando se dice, con su etiqueta y su fuente. */
export function cifra(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const x = esc.datos;
  const t0 = cuandoSeDice(esc, String(x.clave || Math.abs(x.valor)), 0.2);
  const k = ease.outExpo(fase(u, t0, t0 + 1.4));
  const v = mezcla(Number(x.desde || 0), Number(x.valor), k);
  const texto = `${x.prefijo || ''}${fmt(v, x.decimales || 0)}${x.sufijo || ''}`;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Visible desde el corte; la cifra corre cuando se dice (nunca un plano en blanco esperando la palabra).
  g.globalAlpha = entra(u, 0, 0.3) * sale(u, d);
  const { px } = ajusta(g, ctx, 'titular', `${x.prefijo || ''}${fmt(Number(x.valor), x.decimales || 0)}${x.sufijo || ''}`, 250, W * 0.84, 1);
  g.font = fuente(ctx, 'titular', px);
  g.fillStyle = x.negativo ? ctx.acento : lam.tinta;
  g.fillText(texto, W / 2, H * 0.46);
  g.font = fuente(ctx, 'texto', 46);
  g.fillStyle = lam.tinta;
  const et = ajusta(g, ctx, 'texto', String(x.etiqueta || ''), 46, W * 0.7, 2);
  et.lineas.forEach((l, i) => g.fillText(l, W / 2, H * 0.64 + i * et.px * 1.2 * S));
  g.fillStyle = ctx.acento;
  const w = Math.min(W * 0.5, 520 * S) * ease.outExpo(fase(u, t0 + 1.2, t0 + 1.7));
  g.fillRect(W / 2 - w / 2, H * 0.57, w, 6 * S);
  g.restore();
}

/** Gráfica de línea: la serie se dibuja en el tiempo, con el punto resaltado que late en el acento. */
export function grafica(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const serie = (esc.datos.serie || []).map((p) => ({ x: String(p.x), y: Number(p.y) }));
  if (serie.length < 2) return;
  const x0 = W * 0.14, x1 = W * 0.86, y0 = H * 0.78, y1 = H * 0.3;
  const ys = serie.map((p) => p.y);
  const min = Math.min(0, ...ys), max = Math.max(...ys) * 1.08;
  const px = (i) => mezcla(x0, x1, i / (serie.length - 1));
  const py = (y) => mezcla(y0, y1, (y - min) / (max - min || 1));
  g.save();
  g.globalAlpha = sale(u, d);
  g.strokeStyle = lam.linea;
  g.lineWidth = 2 * S;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  if (min < 0) { g.setLineDash([8 * S, 8 * S]); g.beginPath(); g.moveTo(x0, py(0)); g.lineTo(x1, py(0)); g.stroke(); g.setLineDash([]); }
  g.font = fuente(ctx, 'datos', 24);
  g.fillStyle = lam.tenue;
  g.textAlign = 'center';
  serie.forEach((p, i) => g.fillText(p.x, px(i), y0 + 40 * S));
  const k = ease.inOutCubic(fase(u, 0.3, Math.min(d - 0.8, 2.6)));
  const tramo = k * (serie.length - 1);
  g.strokeStyle = ctx.acento;
  g.lineWidth = 7 * S;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(px(0), py(serie[0].y));
  for (let i = 1; i <= Math.ceil(tramo); i++) {
    const f = Math.min(1, tramo - (i - 1));
    g.lineTo(mezcla(px(i - 1), px(i), f), mezcla(py(serie[i - 1].y), py(serie[i].y), f));
  }
  g.stroke();
  etiquetasDeSerie(g, ctx, esc, serie, px, py, tramo, lam);
  g.font = fuente(ctx, 'titular', 58);
  g.textAlign = 'left';
  g.fillStyle = lam.tinta;
  g.fillText(String(esc.datos.titulo || ''), x0, H * 0.2);
  g.restore();
}

function etiquetasDeSerie(g, ctx, esc, serie, px, py, tramo, lam) {
  const { S } = ctx;
  const r = esc.datos.resaltar ?? serie.length - 1;
  g.font = fuente(ctx, 'datos', 26);
  g.textAlign = 'center';
  serie.forEach((p, i) => {
    if (i > tramo + 0.01) return;
    const grande = i === r;
    g.fillStyle = grande ? ctx.acento : lam.tinta;
    g.beginPath();
    g.arc(px(i), py(p.y), (grande ? 13 : 7) * S, 0, Math.PI * 2);
    g.fill();
    if (grande || serie.length <= 6) g.fillText(`${p.y.toLocaleString('es-MX')}${esc.datos.unidad ? ' ' + esc.datos.unidad : ''}`, px(i), py(p.y) - 30 * S);
  });
}

/** Línea de tiempo: la cámara viaja al hito actual; los anteriores quedan atenuados. */
export function lineaTiempo(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const hitos = esc.datos.hitos || [];
  if (!hitos.length) return;
  const actual = clamp(esc.datos.actual ?? hitos.length - 1, 0, hitos.length - 1);
  const paso = 520 * S;
  const desde = Math.max(0, actual - 1);
  const cam = mezcla(desde, actual, ease.inOutCubic(fase(u, 0.2, 1.4)));
  const y = H * 0.55;
  g.save();
  g.globalAlpha = sale(u, d);
  g.strokeStyle = lam.linea;
  g.lineWidth = 4 * S;
  g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  hitos.forEach((h, i) => {
    const x = W / 2 + (i - cam) * paso;
    if (x < -paso || x > W + paso) return;
    const es = i === actual;
    const kk = es ? entra(u, 1.2, 0.35) : 1;
    g.fillStyle = es ? ctx.acento : rgba(lam.tinta === '#1B1B19' ? '#1B1B19' : '#ECE7DD', i < actual ? 0.45 : 0.8);
    g.beginPath(); g.arc(x, y, (es ? 22 * kk : 10) * S, 0, Math.PI * 2); g.fill();
    g.textAlign = 'center';
    g.font = fuente(ctx, 'titular', es ? 120 : 64);
    g.fillText(String(h.anio), x, y - (es ? 70 : 40) * S);
    g.font = fuente(ctx, 'texto', es ? 40 : 28);
    const tl = ajusta(g, ctx, 'texto', String(h.texto || ''), es ? 40 : 28, paso * 0.85, 3);
    tl.lineas.forEach((l, j) => g.fillText(l, x, y + (70 + j * tl.px * 1.25) * S));
  });
  g.restore();
}

/** Comparación: dos columnas que se enfrentan; los valores corren y la raya del centro hace snap. */
export function comparacion(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const lados = [esc.datos.izquierda || {}, esc.datos.derecha || {}];
  g.save();
  g.globalAlpha = sale(u, d);
  g.fillStyle = ctx.acento;
  g.fillRect(W / 2 - 3 * S, H * 0.2, 6 * S, H * 0.6 * entra(u, 0.1, 0.4));
  lados.forEach((l, i) => {
    const cx = i === 0 ? W * 0.28 : W * 0.72;
    const k = entra(u, 0.3 + i * 0.5, 0.4);
    g.globalAlpha = k * sale(u, d);
    g.textAlign = 'center';
    g.fillStyle = lam.tenue;
    g.font = fuente(ctx, 'datos', 30);
    conInterletrado(g, 4 * S, () => g.fillText(String(l.titulo || '').toUpperCase(), cx, H * 0.3));
    g.fillStyle = i === 1 ? ctx.acento : lam.tinta;
    const r = ajusta(g, ctx, 'titular', String(l.valor || ''), 150, W * 0.38, 2);
    g.font = fuente(ctx, 'titular', r.px);
    r.lineas.forEach((ln, j) => g.fillText(ln, cx, H * 0.5 + j * r.px * S + (1 - k) * 40 * S));
    g.fillStyle = lam.tinta;
    const n = ajusta(g, ctx, 'texto', String(l.nota || ''), 36, W * 0.34, 3);
    n.lineas.forEach((ln, j) => g.fillText(ln, cx, H * 0.7 + j * n.px * 1.25 * S));
  });
  g.restore();
}

/** Imagen generada con movimiento de cámara, tratada en duotono del canal y con rótulo de expediente. */
export function imagen(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const img = ctx.imagenes[esc.datos.imagen];
  const lam = lamina(ctx, esc);
  if (!img) { g.fillStyle = lam.fondo; g.fillRect(0, 0, W, H); return; }
  const mov = esc.datos.movimiento || 'acerca';
  const k = ease.inOutCubic(fase(u, 0, d));
  const z = mov === 'aleja' ? mezcla(1.16, 1.02, k) : mezcla(1.02, 1.16, k);
  const dx = mov === 'paneo-izq' ? mezcla(40, -40, k) : mov === 'paneo-der' ? mezcla(-40, 40, k) : 0;
  const esc2 = Math.max(W / img.width, H / img.height) * z;
  g.save();
  g.filter = 'grayscale(1) contrast(1.15) brightness(0.92)';
  g.drawImage(img, W / 2 - (img.width * esc2) / 2 + dx * S, H / 2 - (img.height * esc2) / 2, img.width * esc2, img.height * esc2);
  g.filter = 'none';
  g.globalCompositeOperation = 'color';
  g.fillStyle = rgba(ctx.acento, 0.3);
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgba(16,19,18,0.25)';
  g.fillRect(0, 0, W, H);
  g.restore();
  if (esc.datos.texto) rotulo(g, ctx, String(esc.datos.texto), u, d);
}

function rotulo(g, ctx, texto, u, d) {
  const { W, H, S } = ctx;
  const k = entra(u, 0.5, 0.4) * sale(u, d);
  g.save();
  g.globalAlpha = k;
  g.font = fuente(ctx, 'titular', 64);
  const w = g.measureText(texto.toUpperCase()).width + 60 * S;
  g.fillStyle = 'rgba(16,19,18,0.82)';
  g.fillRect(W * 0.08, H * 0.72, w, 100 * S);
  g.fillStyle = ctx.acento;
  g.fillRect(W * 0.08, H * 0.72, 10 * S, 100 * S);
  g.fillStyle = '#ECE7DD';
  g.textBaseline = 'middle';
  g.fillText(texto.toUpperCase(), W * 0.08 + 36 * S, H * 0.72 + 52 * S);
  g.restore();
}
