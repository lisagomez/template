// Planos de texto: apertura (tesis tecleada al decirse), capítulo, titular, documento, cita y cierre.
import { ease, clamp, fase, entra, sale, fuente, ajusta, cuandoSeDice, dichoHasta, lamina, rgba, conInterletrado, mezcla } from './base.js';
import { sello } from './materia.js';

/** Apertura: la tesis aparece palabra por palabra al decirse, entre corchetes de expediente. */
export function apertura(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const texto = dichoHasta(esc, u) || '';
  const ancho = W * 0.72;
  const { px, lineas } = ajusta(g, ctx, 'titular', esc.datos.texto || texto, 104, ancho, 4);
  g.font = fuente(ctx, 'titular', px);
  const visibles = textoVisible(lineas, texto.split(/\s+/).filter(Boolean).length);
  const alto = visibles.length * px * 1.08 * S;
  let y = H / 2 - alto / 2;
  g.fillStyle = lam.tinta;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  const x0 = (W - ancho) / 2;
  visibles.forEach((l, i) => {
    g.fillText(l, x0, y);
    if (i === visibles.length - 1 && Math.floor(u * 2.5) % 2 === 0) {
      const w = g.measureText(l).width;
      g.fillStyle = ctx.acento;
      g.fillRect(x0 + w + 10 * S, y + px * 0.12 * S, 8 * S, px * 0.86 * S);
      g.fillStyle = lam.tinta;
    }
    y += px * 1.08 * S;
  });
  corchetes(g, ctx, x0 - 50 * S, H / 2 - alto / 2 - 40 * S, ancho + 100 * S, alto + 80 * S, entra(u, 0, 0.5));
  if (esc.datos.sello) sello(g, ctx, W * 0.72, H * 0.8, 0.8, fase(u, d - 1.3, d - 1.05));
}

function textoVisible(lineas, palabrasDichas) {
  const out = [];
  let resto = palabrasDichas;
  for (const l of lineas) {
    const ws = l.split(' ');
    if (resto <= 0) break;
    out.push(ws.slice(0, resto).join(' '));
    resto -= ws.length;
  }
  return out.length ? out : [''];
}

export function corchetes(g, ctx, x, y, w, h, k) {
  if (k <= 0) return;
  const { S } = ctx;
  const l = 60 * S * k;
  g.save();
  g.strokeStyle = ctx.acento;
  g.lineWidth = 5 * S;
  g.globalAlpha = k;
  const esquinas = [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]];
  for (const [cx, cy, sx, sy] of esquinas) {
    g.beginPath();
    g.moveTo(cx + sx * l, cy);
    g.lineTo(cx, cy);
    g.lineTo(cx, cy + sy * l);
    g.stroke();
  }
  g.restore();
}

/** Capítulo: el año enorme cae con golpe, el título se escribe debajo y el sello estampa (agrietado si toca). */
export function capitulo(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const k = entra(u, 0.05, 0.45);
  const anio = String(esc.datos.anio || esc.anio || '');
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = lam.tinta;
  g.globalAlpha = k * sale(u, d);
  const px = Math.min(360, (W / S) * 0.32);
  g.font = fuente(ctx, 'titular', px * mezcla(1.25, 1, k));
  g.fillText(anio, W / 2, H * 0.56);
  g.font = fuente(ctx, 'datos', 26);
  conInterletrado(g, 8 * S, () => g.fillText(`EXPEDIENTE · ${String(esc.datos.folio).padStart(2, '0')}`, W / 2, H * 0.2));
  const titulo = String(esc.datos.titulo || '');
  const n = Math.round(titulo.length * clamp(fase(u, 0.45, 1.3)));
  g.font = fuente(ctx, 'titular', 64);
  g.fillStyle = ctx.acento;
  g.fillText(titulo.slice(0, n).toUpperCase(), W / 2, H * 0.72);
  g.restore();
  if (esc.datos.sello !== false) sello(g, ctx, W * 0.8, H * 0.84, 0.55, fase(u, d - 0.9, d - 0.65), esc.datos.grieta || 0);
}

/** Titular: una a cuatro palabras enormes que caen cuando se dicen, con subrayado de acento. */
export function titular(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const t0 = cuandoSeDice(esc, String(esc.datos.texto).split(/\s+/)[0]);
  const k = entra(u, t0, 0.32);
  const { px, lineas } = ajusta(g, ctx, 'titular', String(esc.datos.texto).toUpperCase(), 220, W * 0.82, 2);
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.globalAlpha = k * sale(u, d);
  g.fillStyle = lam.tinta;
  g.font = fuente(ctx, 'titular', px);
  const paso = px * 1.0 * S;
  const y0 = H / 2 - ((lineas.length - 1) * paso) / 2 - 20 * S;
  lineas.forEach((l, i) => {
    g.save();
    g.translate(W / 2, y0 + i * paso + (1 - k) * 90 * S);
    g.scale(mezcla(1.12, 1, k), mezcla(1.12, 1, k));
    g.fillText(l, 0, 0);
    g.restore();
  });
  const w = Math.min(W * 0.6, g.measureText(lineas[lineas.length - 1]).width);
  g.fillStyle = ctx.acento;
  g.fillRect(W / 2 - w / 2, y0 + (lineas.length - 0.4) * paso, w * ease.outExpo(fase(u, t0 + 0.2, t0 + 0.8)), 12 * S);
  if (esc.datos.sub) {
    g.font = fuente(ctx, 'datos', 30);
    g.fillStyle = lam.tenue;
    conInterletrado(g, 4 * S, () => g.fillText(String(esc.datos.sub).toUpperCase(), W / 2, y0 + (lineas.length + 0.35) * paso));
  }
  g.restore();
}

/** Documento: una ficha de papel con el dato de la fuente, la frase clave subrayada con marcador al decirse. */
export function documento(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const papel = ctx.marca.laminas.papel;
  const k = entra(u, 0, 0.5);
  const fw = Math.min(W * 0.66, 1240 * S);
  const medida = ajusta(g, ctx, 'texto', String(esc.datos.texto || ''), 64, fw - 110 * S, 6);
  const fh = Math.min(H * 0.8, (170 + medida.lineas.length * medida.px * 1.32 + 40) * S);
  g.save();
  g.translate(W / 2 + (1 - k) * 260 * S, H / 2 + 20 * S);
  g.rotate(-0.025 + 0.012 * Math.sin(u * 0.4));
  g.shadowColor = 'rgba(0,0,0,0.45)';
  g.shadowBlur = 40 * S;
  g.shadowOffsetY = 18 * S;
  g.fillStyle = papel.fondo;
  g.fillRect(-fw / 2, -fh / 2, fw, fh);
  g.shadowColor = 'transparent';
  g.fillStyle = papel.tenue;
  g.font = fuente(ctx, 'datos', 22);
  g.textBaseline = 'top';
  conInterletrado(g, 3 * S, () => g.fillText(`FOLIO ${String(esc.datos.folio || 1).padStart(3, '0')} · ${esc.fuente || ''}`.toUpperCase(), -fw / 2 + 48 * S, -fh / 2 + 40 * S));
  g.fillRect(-fw / 2 + 48 * S, -fh / 2 + 80 * S, fw - 96 * S, 2 * S);
  lineasDeFicha(g, ctx, esc, u, d, fw, fh, papel);
  g.restore();
}

function lineasDeFicha(g, ctx, esc, u, d, fw, fh, papel) {
  const { S } = ctx;
  const texto = String(esc.datos.texto || '');
  const { px, lineas } = ajusta(g, ctx, 'texto', texto, 64, fw - 110 * S, 6);
  g.font = fuente(ctx, 'texto', px);
  const clave = String(esc.datos.subrayar || '');
  const tClave = cuandoSeDice(esc, clave.split(/\s+/)[0], 0.8);
  let y = -fh / 2 + 120 * S;
  const totalCar = texto.length;
  // Se teclea rápido: el texto queda completo antes del 40 % del plano, para que se pueda leer quieto.
  const cps = Math.max(70, totalCar / Math.max(0.8, d * 0.4));
  let vistos = Math.round(totalCar * clamp(fase(u, 0.15, 0.15 + totalCar / cps)));
  for (const l of lineas) {
    const visible = l.slice(0, Math.max(0, vistos));
    vistos -= l.length + 1;
    const i = clave ? l.toLowerCase().indexOf(clave.toLowerCase().slice(0, 18)) : -1;
    if (i >= 0) {
      const x0 = -fw / 2 + 55 * S + g.measureText(l.slice(0, i)).width;
      const wC = g.measureText(l.slice(i, i + clave.length)).width;
      g.fillStyle = rgba(ctx.acento, 0.38);
      g.fillRect(x0 - 4 * S, y + px * 0.18 * S, (wC + 8 * S) * ease.outExpo(fase(u, tClave, tClave + 0.6)), px * 0.9 * S);
    }
    g.fillStyle = papel.tinta;
    g.fillText(visible, -fw / 2 + 55 * S, y);
    y += px * 1.32 * S;
  }
}

/** Cita textual de una fuente (solo texto que existe tal cual en un hecho). */
export function cita(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const k = entra(u, 0.1, 0.5);
  g.save();
  g.globalAlpha = k * sale(u, d);
  g.fillStyle = ctx.acento;
  g.font = fuente(ctx, 'titular', 260);
  g.textBaseline = 'top';
  g.fillText('“', W * 0.12, H * 0.14);
  const { px, lineas } = ajusta(g, ctx, 'texto', String(esc.datos.texto), 64, W * 0.66, 5);
  g.font = fuente(ctx, 'texto', px);
  g.fillStyle = lam.tinta;
  lineas.forEach((l, i) => g.fillText(l, W * 0.2, H * 0.3 + i * px * 1.3 * S + (1 - k) * 30 * S));
  g.font = fuente(ctx, 'datos', 26);
  g.fillStyle = lam.tenue;
  conInterletrado(g, 3 * S, () => g.fillText(`— ${String(esc.datos.atribucion || esc.fuente || '').toUpperCase()}`, W * 0.2, H * 0.3 + lineas.length * px * 1.3 * S + 30 * S));
  g.restore();
}

/** Cierre: la tesis vuelve transformada, el sello estampa entero y se invita a las fuentes. */
export function cierre(g, ctx, esc, u, d) {
  const { W, H, S } = ctx;
  const lam = lamina(ctx, esc);
  const k = entra(u, 0.2, 0.6);
  g.save();
  g.textAlign = 'center';
  g.fillStyle = lam.tinta;
  g.globalAlpha = k;
  const { px, lineas } = ajusta(g, ctx, 'titular', String(esc.datos.texto || ''), 96, W * 0.74, 3);
  g.font = fuente(ctx, 'titular', px);
  lineas.forEach((l, i) => g.fillText(l, W / 2, H * 0.36 + i * px * 1.1 * S));
  g.font = fuente(ctx, 'datos', 24);
  g.fillStyle = lam.tenue;
  conInterletrado(g, 4 * S, () => g.fillText('TODAS LAS FUENTES, EN LA DESCRIPCIÓN', W / 2, H * 0.88));
  g.restore();
  sello(g, ctx, W / 2, H * 0.68, 0.9, fase(u, Math.min(d * 0.5, 2.2), Math.min(d * 0.5, 2.2) + 0.25));
}

/** Miniatura: palabras enormes sobre bandas del acento y la tinta, la imagen detrás en duotono y el sello. */
export function miniatura(g, ctx, esc) {
  const { W, H, S } = ctx;
  const img = ctx.imagenes[esc.datos.imagen];
  if (img) {
    const e = Math.max(W / img.width, H / img.height) * 1.05;
    g.filter = 'grayscale(1) contrast(1.25) brightness(0.7)';
    g.drawImage(img, W / 2 - (img.width * e) / 2, H / 2 - (img.height * e) / 2, img.width * e, img.height * e);
    g.filter = 'none';
    g.fillStyle = rgba(ctx.acento, 0.22);
    g.globalCompositeOperation = 'color';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
  const palabras = String(esc.datos.texto || '').toUpperCase().split(/\s+/).filter(Boolean);
  const mitad = Math.ceil(palabras.length / 2);
  const lineas = [palabras.slice(0, mitad).join(' '), palabras.slice(mitad).join(' ')].filter(Boolean);
  lineas.forEach((l, i) => {
    const r = ajusta(g, ctx, 'titular', l, 230, W * 0.86, 1);
    g.font = fuente(ctx, 'titular', r.px);
    const w = g.measureText(l).width, alto = r.px * 1.02 * S;
    const x = W * 0.06, y = H * 0.16 + i * (alto + 18 * S);
    g.save();
    g.translate(x, y);
    g.rotate(i ? 0.012 : -0.018);
    g.fillStyle = i ? ctx.acento : '#ECE7DD';
    g.fillRect(-18 * S, 0, w + 36 * S, alto);
    g.fillStyle = i ? '#ECE7DD' : '#101312';
    g.textBaseline = 'top';
    g.fillText(l, 0, alto * 0.02);
    g.restore();
  });
  sello(g, ctx, W * 0.8, H * 0.8, 0.95, 1, esc.datos.grieta || 0);
}
