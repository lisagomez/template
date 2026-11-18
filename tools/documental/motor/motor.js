// Motor del estudio documental: dibuja el cuadro del instante t a partir de la composición (un dato, no código).
// La página lo carga como módulo; el renderizador llama window.motor.prepara(comp) y luego window.motor.dibuja(t).
import { preparaTexturas, fondo, acabado, hud } from './materia.js';
import { apertura, capitulo, titular, documento, cita, cierre, miniatura } from './planos-texto.js';
import { cifra, grafica, lineaTiempo, comparacion, imagen } from './planos-datos.js';

const PLANOS = {
  apertura, capitulo, titular, documento, cita, cierre, miniatura,
  cifra, grafica, 'linea-tiempo': lineaTiempo, comparacion, imagen,
};

const estado = { ctx: null, g: null };

async function cargaFuentes(marca) {
  const vistas = new Set();
  for (const f of Object.values(marca.fuentes)) {
    const clave = `${f.familia}|${f.url}`;
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    const cara = new FontFace(f.familia, `url(${f.url})`, { weight: '100 900' });
    await cara.load();
    document.fonts.add(cara);
  }
  await document.fonts.ready;
}

async function cargaImagenes(lista) {
  const out = {};
  for (const [id, url] of Object.entries(lista || {})) {
    const im = new Image();
    im.src = url;
    await im.decode();
    out[id] = im;
  }
  return out;
}

function escenaEn(comp, t) {
  const lista = comp.escenas;
  let lo = 0, hi = lista.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (lista[m].inicio <= t) lo = m; else hi = m - 1;
  }
  return lista[lo];
}

async function prepara(comp) {
  const c = document.getElementById('lienzo');
  c.width = comp.ancho;
  c.height = comp.alto;
  const g = c.getContext('2d', { alpha: false });
  await cargaFuentes(comp.marca);
  preparaTexturas(comp.ancho, comp.alto);
  // Cada escena conoce las palabras de la narración que caen dentro de ella (el audio como datos).
  for (const e of comp.escenas) e.palabras = comp.palabras.filter((p) => p.t0 >= e.inicio - 0.05 && p.t0 < e.fin);
  estado.g = g;
  estado.ctx = {
    comp, marca: comp.marca, acento: comp.acento, W: comp.ancho, H: comp.alto,
    S: Math.min(comp.ancho, comp.alto) / 1080, imagenes: await cargaImagenes(comp.imagenes),
  };
  return { escenas: comp.escenas.length, tipos: [...new Set(comp.escenas.map((e) => e.tipo))] };
}

function dibuja(t) {
  const { g, ctx } = estado;
  const esc = escenaEn(ctx.comp, t);
  const u = t - esc.inicio;
  const d = esc.fin - esc.inicio;
  const lam = ctx.marca.laminas[esc.lamina] || ctx.marca.laminas.carbon;
  const cuadro = Math.round(t * ctx.comp.fps);
  g.save();
  fondo(g, ctx, lam, cuadro);
  const plano = PLANOS[esc.tipo];
  if (!plano) throw new Error(`plano desconocido: ${esc.tipo}`);
  plano(g, ctx, esc, u, d);
  g.restore();
  if (esc.tipo !== 'miniatura') hud(g, ctx, esc, t);
  acabado(g, ctx, cuadro);
  return esc.id;
}

window.motor = { prepara, dibuja, planos: Object.keys(PLANOS) };
window.motorListo = true;
