#!/usr/bin/env node
/**
 * El recorrido de la vista del laboratorio del cerebro de anuncios (PRP-025, fase 7) con Playwright, contra la app
 * corriendo. Lo que el PRP pide ver en el navegador:
 *  - decidir una propuesta (el seco primero, la orden al confirmar), avanzar una semana y ver su seguimiento;
 *  - cada cifra de la página sale de la entrega: ningún dígito fuera de `data-cifra`, `data-origen`; lo marcado está tal
 *    cual en los datos de la semana que publica la página (ni un texto escrito a mano ni una cifra calculada); y con otra semilla
 *    ninguna cifra se queda fija (contraprueba de una cifra escrita a mano);
 *  - «100 %» no aparece nunca, y el caso del anuncio cansado sale como en la fase 2;
 *  - el semáforo y el orden salen del catálogo, y una semana anterior se mira sin decidir;
 *  - como la pidió el laboratorio: sin el explorador ni el panel de la capa, la conversación arriba (y contesta) y a la
 *    derecha solo los recordatorios del cerebro, que siguen a la orden de una semana a otra.
 * Que un workspace que no es sintético se rechace lo prueba la herramienta (`pruebas/cerebro-vista.ts`): la página no
 * tiene manera de nombrar uno; cada clínica nace en la vista con un inquilino ficticio.
 *
 * Uso: node src/features/cerebro-anuncios/pruebas/recorrido.mjs http://localhost:3017 docs/goals/growth-nova-cerebro-vista
 * Exit: 0 si todo pasa · 1 si algo falla. Escribe una captura por paso y `resumen.json` en la carpeta.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { guardaCaptura } from '../../../../scripts/lib/captura.mjs';

const [base = 'http://localhost:3017', carpeta = 'docs/goals/growth-nova-cerebro-vista'] = process.argv.slice(2);
const RUTA = `${base}/laboratorio-cerebro-anuncios`;
const VISTA = '[data-prueba="vista-cerebro"]';
const DEL_METODO = new Set(['ventana.semanas', 'meta.asistencia']);
const CANSADO = '120240000000030011', OTRO = '120240000000030012', PAUSA = '120240000000030031';
mkdirSync(carpeta, { recursive: true });

/** La guía de primer arranque de la capa, vista: su velo tapa los clics (como en `scripts/recepcion/capturas.ts`). */
const GUIA_VISTA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })];

const navegador = await chromium.launch();
const contexto = await navegador.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'es-MX', colorScheme: 'light' });
await contexto.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, GUIA_VISTA);
const pagina = await contexto.newPage();
const errores = [];
pagina.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
pagina.on('pageerror', (e) => errores.push(e.message));
const pasos = [];
const sel = (p) => `[data-prueba="${p}"]`;

async function paso(n, que, comprueba, foco = null) {
  const archivo = join(carpeta, `${String(n).padStart(2, '0')}-${que.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 48)}.webp`);
  const buffer = await (foco ? pagina.locator(foco).first() : pagina.locator(VISTA)).screenshot();
  await guardaCaptura(buffer, archivo);
  let ok = false, detalle = '';
  try { const r = await comprueba(); ok = r === true; detalle = r === true ? '' : String(r); } catch (e) { detalle = e.message; }
  pasos.push({ paso: n, que, ok, detalle, archivo });
  console.log(`${ok ? '✓' : '✗'} ${n}. ${que}${detalle ? ` — ${detalle}` : ''}`);
}

const semanaEs = (n) => pagina.waitForSelector(`${VISTA}[data-semana="${n}"]`, { timeout: 120_000 });
async function abre(clinica, semana) {
  await pagina.goto(`${RUTA}?clinica=${clinica}${semana ? `&semana=${semana}` : ''}`, { timeout: 120_000 });
  await pagina.waitForSelector(VISTA, { timeout: 120_000 });
}
const tarjeta = (tipo, objeto, semaforo) => pagina.locator(`[data-tipo="${tipo}"]${objeto ? `[data-objeto="${objeto}"]` : ''}${semaforo ? `[data-semaforo="${semaforo}"]` : ''}`).first();
const idDe = async (loc) => (await loc.getAttribute('data-prueba')).replace(/^propuesta-/, '');

/** Los textos con un dígito que no sale de la entrega: una cifra escrita a mano. */
const digitosSueltos = () => pagina.evaluate((v) => {
  const sueltos = [];
  const anda = (n) => {
    if (n.nodeType === 3) { if (/\d/.test(n.textContent)) sueltos.push(n.textContent.trim().slice(0, 80)); return; }
    if (n.nodeType !== 1 || n.matches('[data-cifra],[data-origen],script,style,svg,textarea')) return;
    for (const h of n.childNodes) anda(h);
  };
  anda(document.querySelector(v));
  return sueltos;
}, VISTA);
/** El valor de cada cifra, no su texto: la frecuencia plantada arranca igual en todas las semillas y el muestreo la mueve en
 * el tercer decimal, así que «1.6» se escribe igual con valores distintos. Una cifra escrita a mano tiene el mismo valor. */
const cifras = () => pagina.evaluate((v) => Object.fromEntries([...document.querySelectorAll(`${v} [data-cifra]`)].map((e) => [e.getAttribute('data-cifra'), e.getAttribute('data-valor')])), VISTA);
const textoDeLaVista = () => pagina.locator(VISTA).innerText();
/**
 * De dónde sale lo marcado: cada texto de `data-origen="entrega"` y cada par `data-valor` y texto de `data-cifra` tienen que
 * estar tal cual en los datos de la semana que la página publica (`data-prueba="origen"`). Un texto escrito a mano dentro de
 * `DeLaEntrega`, o una cifra que la página calcula dentro de `C`, no están (P1 y P2 del revisor de la fase 8).
 */
const sinProcedencia = () => pagina.evaluate((v) => {
  const crudo = document.querySelector(`${v} [data-prueba="origen"]`)?.textContent;
  if (!crudo) return ['la página no publica los datos de la semana'];
  const textos = new Set(), pares = new Set();
  const anda = (x) => {
    if (typeof x === 'string') { textos.add(x.trim()); return; }
    if (!x || typeof x !== 'object') return;
    if (typeof x.valor === 'number' && typeof x.texto === 'string') pares.add(`${x.valor}|${x.texto}`);
    for (const y of Object.values(x)) anda(y);
  };
  anda(JSON.parse(crudo));
  const fuera = [];
  for (const e of document.querySelectorAll(`${v} [data-origen="entrega"]`)) if (!textos.has(e.textContent.trim())) fuera.push(e.textContent.trim().slice(0, 80));
  for (const e of document.querySelectorAll(`${v} [data-cifra][data-valor]`)) if (!pares.has(`${e.getAttribute('data-valor')}|${e.textContent}`)) fuera.push(`${e.getAttribute('data-cifra')}: ${e.textContent}`);
  return fuera;
}, VISTA);
const limpia = async () => {
  const d = await digitosSueltos();
  if (d.length) return `dígitos fuera de la entrega: ${JSON.stringify(d.slice(0, 5))}`;
  const f = await sinProcedencia();
  if (f.length) return `marcado como de la entrega sin estar en ella: ${JSON.stringify(f.slice(0, 5))}`;
  return /(^|[^0-9.,])100([.,]0+)?\s*%/.test(await textoDeLaVista()) ? 'la página dice «100 %»' : true;
};

// 1. La clínica del prototipo, de cero.
await abre(2);
await pagina.click(sel('reinicia'));
await pagina.waitForURL(/semana=4/, { timeout: 120_000 });
await semanaEs(4);
await paso(1, 'la clinica de cero, semana 4', async () => {
  // Como la pidió el laboratorio (2026-12-07): sin el explorador ni el panel de la capa (ni sus botones), la conversación
  // arriba de la vista y a la derecha solo los recordatorios del cerebro.
  const v = await pagina.evaluate(() => {
    const ocultos = ['.capa-explorador', '.capa-conversacion', '[aria-label="Mostrar u ocultar el explorador"]', '[aria-label="Mostrar u ocultar la conversación"]'];
    const arriba = (a, b) => document.querySelector(a).getBoundingClientRect().top < document.querySelector(b).getBoundingClientRect().top;
    return { ocultos: ocultos.every((s) => getComputedStyle(document.querySelector(s)).display === 'none'), arriba: arriba('[data-prueba="conversacion"]', '[data-prueba="vista-cerebro"] header'), recordatorios: document.querySelectorAll('[data-prueba="recordatorios"] [data-recordatorio="decidir"]').length };
  });
  if (!v.ocultos) return 'el explorador o el panel de la capa siguen a la vista';
  if (!v.arriba) return 'la conversación no va arriba de la vista';
  return v.recordatorios > 0 ? limpia() : 'los recordatorios no traen qué decidir';
});

// 2. Dinámica: avanzar hasta la semana 8, una a una, y el semáforo en su orden.
for (const n of [5, 6, 7, 8]) { await pagina.click(sel('avanzar')); await semanaEs(n); }
await paso(2, 'semana 8: el semaforo en su orden', async () => {
  const orden = await pagina.locator('[data-semaforo]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-semaforo')));
  const rango = { actuar: 0, vigilar: 1, esperar: 2 };
  return orden.length > 0 && orden.every((s, i) => !i || rango[orden[i - 1]] <= rango[s]) ? limpia() : `orden: ${orden.join(', ')}`;
}, sel('propuestas'));

// 3. Aprobar: el seco primero, y la orden solo al confirmar.
const pausa = tarjeta('pausar_anuncio', PAUSA, 'actuar');
const id = await idDe(pausa);
await pagina.click(sel(`aprueba-${id}`));
await pagina.waitForSelector(sel(`seco-${id}`), { timeout: 120_000 });
await paso(3, 'aprobar muestra el seco', async () => {
  const t = await pagina.locator(sel(`seco-${id}`)).innerText();
  // El seco dice qué dice el escrito sobre esa propuesta: uno que la rechaza no sirve para aprobarla (H3 del revisor de la fase 8).
  if (!t.startsWith('EN SECO:') || !t.includes(`(cita ${id} y dice: aprueba)`)) return `seco: ${t.slice(0, 160)}`;
  return (await pagina.locator(sel(`orden-${id}`)).count()) === 0 ? true : 'el seco escribió la orden';
}, sel(`propuesta-${id}`));
await pagina.click(sel(`confirmar-${id}`));
await pagina.waitForSelector(sel(`orden-${id}`), { timeout: 120_000 });
const recuerda = () => pagina.locator('[data-prueba="recordatorios"] [data-recordatorio]').evaluateAll((xs) => xs.map((x) => `${x.getAttribute('data-recordatorio')}:${x.textContent}`));
await paso(4, 'confirmar emite la orden', async () => {
  if ((await pagina.locator(sel(`orden-${id}`)).getAttribute('data-estado')) !== 'vigente') return 'la orden no está vigente';
  const r = (await recuerda()).filter((x) => x.includes(id)).map((x) => x.split(':')[0]).sort().join(',');
  return r === 'aplicar,revisar,vence' ? true : `los recordatorios de ${id}: ${r}`;
}, sel(`orden-${id}`));

// 5. Rechazar otra, con su motivo de la lista cerrada.
const asis = tarjeta('mejorar_asistencia', null, 'actuar');
const idAsis = await idDe(asis);
await pagina.click(sel(`rechaza-${idAsis}`));
await pagina.waitForSelector(sel(`seco-${idAsis}`), { timeout: 120_000 });
await pagina.click(sel(`confirmar-${idAsis}`));
await pagina.waitForFunction((s) => document.querySelector(s)?.textContent?.includes('rechazada (prefiere_esperar)'), `[data-prueba="estado-${idAsis}"]`, { timeout: 120_000 });
await paso(5, 'rechazar con motivo', async () => true, sel(`propuesta-${idAsis}`));

// 6. La clínica aplica la orden en su Meta (simulado), y la semana siguiente trae el seguimiento.
const orden = (await pagina.locator(`${sel(`orden-${id}`)} [data-prueba^="simula-"]`).getAttribute('data-prueba')).replace(/^simula-/, '');
await pagina.click(sel(`simula-${orden}`));
await pagina.waitForFunction((s) => document.querySelector(s)?.textContent?.includes('la aplicó'), `[data-prueba="simulada-${orden}"]`, { timeout: 120_000 });
await pagina.click(sel('avanzar'));
await semanaEs(9);
await paso(6, 'semana 9: el seguimiento de la orden', async () => {
  const s = pagina.locator(sel(`seguimiento-${orden}`));
  const [aplicada, alcance] = [await s.getAttribute('data-aplicada'), await s.locator(sel('antes-y-despues')).innerText()];
  if (aplicada !== 'si') return `aplicada: ${aplicada}`;
  const r = (await recuerda()).filter((x) => x.includes(id)).map((x) => x.split(':')[0]).sort().join(',');
  if (r !== 'resultado,vence') return `los recordatorios de ${id}: ${r}`;
  return alcance.startsWith('Antes y después, no causa') ? limpia() : `sin el rótulo: ${alcance}`;
}, sel(`orden-${id}`));

// 7. Una semana anterior se mira, no se decide.
await pagina.click(sel('semana-8'));
await semanaEs(8);
await paso(7, 'semana anterior: solo lectura', async () => {
  if ((await pagina.locator(sel('solo-lectura')).count()) !== 1) return 'sin el aviso de semana anterior';
  return (await pagina.locator('[data-prueba^="aprueba-"], [data-prueba^="confirmar-"]').count()) === 0 ? true : 'una semana anterior trae botones para decidir';
}, sel('semanas'));

// 8. Con otra semilla, ninguna cifra se queda fija.
const porSemilla = [];
for (const s of [3, 5, 7]) { await abre(s, 12); porSemilla.push(await cifras()); }
await paso(8, 'otra semilla, otras cifras', async () => {
  const [a, ...resto] = porSemilla;
  const fijas = Object.keys(a).filter((k) => !DEL_METODO.has(k) && resto.every((m) => m[k] === a[k]));
  if (Object.keys(a).length < 100) return `muy pocas cifras: ${Object.keys(a).length}`;
  return fijas.length ? `fijas: ${fijas.join(', ')}` : limpia();
}, sel('consultorio'));

// 9. El caso del prototipo (fase 2), en la clínica de cero.
await abre(2);
await pagina.click(sel('reinicia'));
await pagina.waitForURL(/semana=4/, { timeout: 120_000 });
await abre(2, 12);
await paso(9, 'el anuncio cansado vigila', async () => {
  if ((await tarjeta('renovar_anuncio', CANSADO, 'vigilar').count()) !== 1) return 'renovar el anuncio cansado no está en vigilar';
  if ((await tarjeta('pausar_anuncio', OTRO, 'esperar').count()) !== 1) return 'pausar el otro anuncio no espera';
  return (await pagina.locator(sel(`cansancio-${CANSADO}`)).innerText()).includes('Para renovar') ? limpia() : 'el cansancio no lo marca';
}, sel('propuestas'));
await paso(10, 'el consultorio y el embudo', limpia, sel('consultorio'));
await paso(11, 'el cansancio', limpia, sel('cansancio'));
await paso(12, 'el mensaje y el rastro', limpia, sel('mensaje'));

// 13. La conversación de arriba es la de la capa: se le escribe y contesta ahí mismo.
// Con el hilo vacío la capa pinta un saludo, que se va con el primer mensaje: se espera lo dicho y una respuesta después.
const PIDE = 'abre el cerebro de anuncios';
const contesto = (pide) => {
  const ms = [...document.querySelectorAll('[data-prueba="conversacion"] .capa-mensaje')];
  const i = ms.findLastIndex((m) => m.getAttribute('data-de') === 'persona' && m.textContent.includes(pide));
  return i >= 0 && ms.slice(i + 1).some((m) => m.getAttribute('data-de') === 'asistente');
};
await pagina.fill(sel('entrada'), PIDE);
await pagina.click(sel('enviar'));
await pagina.waitForFunction(contesto, PIDE, { timeout: 60_000 }).catch(() => undefined);
await paso(13, 'la conversacion arriba contesta', async () => ((await pagina.evaluate(contesto, PIDE)) ? true : 'la conversación de arriba no contestó'), sel('conversacion'));

await navegador.close();
const ok = pasos.every((p) => p.ok) && errores.length === 0;
writeFileSync(join(carpeta, 'resumen.json'), `${JSON.stringify({ base: 'local', pasos: pasos.map(({ paso: n, que, ok: x, detalle }) => ({ paso: n, que, ok: x, detalle })), erroresDeConsola: errores.length }, null, 2)}\n`);
console.log(`${pasos.filter((p) => p.ok).length}/${pasos.length} pasos · ${errores.length} errores de consola${errores.length ? `: ${errores.slice(0, 3).join(' | ')}` : ''}`);
process.exit(ok ? 0 : 1);
