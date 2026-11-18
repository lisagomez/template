// Materia del canal: láminas (carbón y papel), grano, viñeta, HUD de orientación y el sello del motivo.
import { semilla, rgba, fuente, clamp, ease, fase, conInterletrado } from './base.js';

const texturas = {};

/** Precalcula grano y fibra con semilla (una vez por resolución). */
export function preparaTexturas(W, H) {
  const lado = 512;
  for (const [nombre, alfa, n] of [['grano', 26, 1], ['fibra', 14, 2]]) {
    texturas[nombre] = [];
    for (let k = 0; k < 6; k++) {
      const c = new OffscreenCanvas(lado, lado);
      const g = c.getContext('2d');
      const img = g.createImageData(lado, lado);
      const r = semilla(9973 * (k + 1) * n);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = nombre === 'fibra' ? 128 + (r() - 0.5) * 90 * (r() > 0.92 ? 2 : 1) : r() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = alfa;
      }
      g.putImageData(img, 0, 0);
      texturas[nombre].push(c);
    }
  }
  texturas.W = W; texturas.H = H;
}

function tesela(g, nombre, cuadro, W, H) {
  const lista = texturas[nombre];
  if (!lista) return;
  const c = lista[cuadro % lista.length];
  const pat = g.createPattern(c, 'repeat');
  g.save();
  g.fillStyle = pat;
  g.globalCompositeOperation = 'overlay';
  g.fillRect(0, 0, W, H);
  g.restore();
}

export function fondo(g, ctx, lam, cuadro) {
  const { W, H } = ctx;
  g.fillStyle = lam.fondo;
  g.fillRect(0, 0, W, H);
  if (lam === ctx.marca.laminas.papel) tesela(g, 'fibra', 0, W, H);
  void cuadro;
}

export function acabado(g, ctx, cuadro) {
  const { W, H } = ctx;
  tesela(g, 'grano', cuadro, W, H);
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

/** HUD: año y folio arriba a la izquierda, fuente arriba a la derecha, barra de progreso por capítulos abajo. */
export function hud(g, ctx, esc, t) {
  const { W, S, comp } = ctx;
  const lam = ctx.marca.laminas[esc.lamina] || ctx.marca.laminas.carbon;
  const m = 56 * S;
  g.save();
  g.textBaseline = 'top';
  const cap = comp.capitulos.find((c) => t >= c.inicio && t < c.fin) || comp.capitulos[0];
  if (esc.anio && esc.tipo !== 'capitulo') {
    g.font = fuente(ctx, 'datos', 46);
    g.fillStyle = lam.tinta;
    g.fillText(String(esc.anio), m, m);
  }
  g.font = fuente(ctx, 'datos', 20);
  g.fillStyle = lam.tenue;
  conInterletrado(g, 3 * S, () => g.fillText(`EXP · ${String(cap ? cap.folio : 0).padStart(2, '0')}  ${cap ? cap.titulo.toUpperCase() : ''}`, m, m + 58 * S));
  if (esc.fuente) {
    g.textAlign = 'right';
    conInterletrado(g, 2 * S, () => g.fillText(`FUENTE · ${esc.fuente}`, W - m, m + 4 * S));
  }
  barra(g, ctx, lam, t, m);
  g.restore();
}

function barra(g, ctx, lam, t, m) {
  const { W, H, S, comp } = ctx;
  const y = H - m * 0.7;
  const ancho = W - 2 * m;
  g.fillStyle = rgba(lam.tenue === '#8C8A84' ? '#ffffff' : '#000000', 0.12);
  g.fillRect(m, y, ancho, 3 * S);
  g.fillStyle = ctx.acento;
  g.fillRect(m, y, ancho * clamp(t / comp.duracion), 3 * S);
  g.fillStyle = lam.tenue;
  for (const c of comp.capitulos) g.fillRect(m + ancho * (c.inicio / comp.duracion), y - 5 * S, 2 * S, 13 * S);
}

/**
 * El sello del canal (el motivo): estampa con un golpe, y se agrieta cuando la empresa cae.
 * k: progreso del estampado 0..1 · grieta: 0..1
 */
export function sello(g, ctx, x, y, escala, k, grieta = 0, color = null) {
  if (k <= 0) return;
  const { S } = ctx;
  const z = escala * S * (1 + 0.6 * (1 - ease.outExpo(k)));
  g.save();
  g.translate(x, y);
  g.rotate(-0.06);
  g.globalAlpha = clamp(k * 3) * 0.92;
  g.strokeStyle = color || ctx.acento;
  g.fillStyle = color || ctx.acento;
  g.lineWidth = 7 * z;
  const w = 520 * z, h = 150 * z;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.lineWidth = 2.5 * z;
  g.strokeRect(-w / 2 + 14 * z, -h / 2 + 14 * z, w - 28 * z, h - 28 * z);
  g.font = `900 ${Math.round(84 * z)}px "${ctx.marca.fuentes.titular.familia}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  conInterletrado(g, 10 * z, () => g.fillText(ctx.marca.sello, 0, 4 * z));
  if (grieta > 0) grietas(g, z, w, h, grieta);
  g.restore();
}

function grietas(g, z, w, h, grieta) {
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = 5 * z;
  g.beginPath();
  const pasos = [[-0.05, -0.5], [0.04, -0.2], [-0.03, 0.05], [0.06, 0.3], [0.0, 0.5]];
  const n = Math.max(1, Math.round(pasos.length * fase(grieta, 0, 1)));
  g.moveTo(pasos[0][0] * w, pasos[0][1] * h);
  for (let i = 1; i < n; i++) g.lineTo(pasos[i][0] * w, pasos[i][1] * h);
  g.stroke();
  g.globalCompositeOperation = 'source-over';
}
