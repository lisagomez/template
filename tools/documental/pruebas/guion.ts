/** El guion en dos tiempos, con un modelo falso: qué se le pide y qué se conserva al corregir. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALIBRACION_DE_LARGO, corrigeSoloLoSenalado, EsperaPersona, escribeGuion, personaEnCarpeta, frasesQueSeQuitan, pide, GuionNoAprobado, guionCriticado, HECHOS_MINIMOS, hechosDeReserva, palabrasPorCapitulo, PODA_FINAL_MAXIMA, type Contexto } from '../dist/node/index.js';
import { hechosEnTension, porcentajeIncoherente, verificaExpediente, type Encargo, type Expediente, type Gasto, type Pendiente } from '../dist/index.js';
import { expediente, guion } from './_datos.ts';

/** El mensaje del usuario llega como texto o como bloques (prefijo cacheado + lo propio). */
const textoDe = (c: unknown): string => (typeof c === 'string' ? c : (c as Array<{ text?: string }>).map((b) => b.text ?? '').join('\n\n'));
const PROMPTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'prompts');
const ENCARGO: Encargo = { tema: 'prueba', idioma: 'es', minutos: 10, topeUsd: 5 };
const ESQUELETO = {
  titulo: 'Prueba', tesis: 'Un ladrillo puede romperse y volver a encajar.', resumen: 'r', miniatura: 'm', acento: '#C8402F',
  capitulos: guion().capitulos.map((c) => ({ ...c, idea: `idea de ${c.id}`, hechos: ['h1'] })),
};
type Previo = NonNullable<Parameters<typeof escribeGuion>[3]>;

/** Un modelo falso que anota cada petición y contesta según lo que se le pide. */
async function contexto(esqueleto: unknown = { ...ESQUELETO, capitulos: [{ id: 'z9', titulo: 'Otro', tipo: 'acto', idea: 'otra', hechos: ['h2'] }] }): Promise<{ ctx: Contexto; pedidos: string[] }> {
  const pedidos: string[] = [];
  const falso = (async (_url: unknown, init?: { body?: unknown }) => {
    const cuerpo = JSON.parse(String(init?.body)) as { messages: Array<{ content: unknown }> };
    const usuario = textoDe(cuerpo.messages[1]!.content);
    pedidos.push(usuario);
    // Una corrección por frase devuelve la señalada f2, su vecina f3, una frase de OTRO capítulo y una de dos lugares más allá.
    const contenido = usuario.includes('CORRIGE SOLO')
      ? { titulo: 'Prueba corregida', tesis: 'Tesis corregida', resumen: 'Resumen corregido', miniatura: 'Nueva' }
      : usuario.includes('CORRIGE ESTAS FRASES')
        ? { cambios: [{ frase: 'f2', nuevas: [{ texto: 'Todo empezó en un taller pequeño en 1932.', hechos: ['h3'] }] }, { frase: 'f5', nuevas: [{ texto: 'INVENTADA EN OTRO CAPÍTULO', hechos: ['h2'] }] }] }
      : usuario.includes('ESCRIBE EL CAPÍTULO')
        ? { frases: [{ texto: 'En 2003 la empresa perdió 1400 millones de coronas.', hechos: ['h1'] }] }
        : esqueleto;
    return new Response(JSON.stringify({ usage: { cost: 0.001 }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const m = { clase: 'guion-de-video', modelo: 'm', precio: { entrada: 1, salida: 1 } };
  const gastos: Gasto[] = [];
  const ctx: Contexto = {
    llm: { llave: 'k', cache: await mkdtemp(join(tmpdir(), 'doc-guion-')), topeUsd: 5, gastos, fetch: falso },
    modelos: { investigacion: m, guion: m, critica: m, escaleta: m, revisionImagen: m, supervisor: m, imagen: m },
    prompts: PROMPTS, log: () => {},
  };
  return { ctx, pedidos };
}

test('SABOTAJE un hallazgo en la tesis corrige la cabecera y conserva los capítulos (no rehace el guion)', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'critico', donde: 'tesis', detalle: 'no está en ningún hecho', bloquea: true }] };
  const g = await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.equal(pedidos.length, 1, 'una sola llamada: la cabecera');
  assert.match(pedidos[0]!, /CORRIGE SOLO titulo, tesis, resumen y miniatura/);
  assert.equal(g.tesis, 'Tesis corregida');
  assert.deepEqual(g.capitulos.map((c) => c.id), guion().capitulos.map((c) => c.id), 'mismos capítulos');
  assert.deepEqual(g.frases.map((f) => f.texto), guion().frases.map((f) => f.texto), 'mismas frases');
});

test('SABOTAJE un hallazgo en una frase corrige esa frase; el resto del guion queda palabra por palabra', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'critico', donde: 'f2', detalle: 'añade «pequeño»', bloquea: true }] };
  const g = await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.equal(pedidos.length, 1, 'una sola llamada: la corrección del capítulo c1');
  assert.match(pedidos[0]!, /CORRIGE ESTAS FRASES DEL CAPÍTULO c1/);
  assert.match(pedidos[0]!, /EL CAPÍTULO COMO ESTÁ \(solo lectura[\s\S]*f2 \[h3\]: Todo empezó en un taller en 1932\./);
  assert.match(pedidos[0]!, /- f2 \(7 palabras\): critico/, 'el guionista sabe cuánto mide lo que sustituye');
  assert.ok(pedidos[0]!.startsWith('TÍTULO: Prueba\nTESIS: '), 'el mismo prefijo que la escritura del capítulo, que va a la caché del proveedor');
  assert.ok(!pedidos.some((p) => p.includes('ESCRIBE EL CAPÍTULO')), 'ningún capítulo se rehace');
  const antes = guion().frases.map((f) => f.texto);
  assert.deepEqual(g.frases.map((f) => f.texto), antes.map((t) => (t === 'Todo empezó en un taller en 1932.' ? 'Todo empezó en un taller pequeño en 1932.' : t)), 'solo cambia la señalada');
  assert.ok(!g.frases.some((f) => f.texto.includes('INVENTADA')), 'un cambio en una frase de otro capítulo se descarta');
});

test('SABOTAJE la corrección por frase solo toca lo señalado: una vecina por señalada, nada a dos lugares, como mucho 2 frases', () => {
  const frases = ['a', 'b', 'c', 'd', 'e'].map((t, i) => ({ id: `f${i + 1}`, capitulo: 'c1', texto: t, hechos: ['h1'] }));
  const nueva = (texto: string) => ({ texto, hechos: ['h1'] });
  const r = corrigeSoloLoSenalado(frases, new Set(['f2']), [
    { frase: 'f2', nuevas: [nueva('B1'), nueva('B2'), nueva('B3')] }, // tres: se queda con dos
    { frase: 'f2', nuevas: [nueva('otra vez')] }, // repetida: se descarta
    { frase: 'f3', nuevas: [nueva('C')] }, // vecina: pasa
    { frase: 'f1', nuevas: [nueva('A')] }, // otra vecina: ya se usó la de esta señalada
    { frase: 'f4', nuevas: [nueva('D')] }, // a dos lugares: se descarta
    { frase: 42, nuevas: [nueva('X')] }, { frase: 'f9' }, // basura: se descarta
  ]);
  assert.deepEqual(r.frases.map((f) => f.texto), ['a', 'B1', 'B2', 'C', 'd', 'e']);
  assert.deepEqual({ tocadas: r.tocadas, vecinas: r.vecinas, ignoradas: r.ignoradas }, { tocadas: 2, vecinas: 1, ignoradas: 5 });
  assert.deepEqual(corrigeSoloLoSenalado(frases, new Set(['f2']), [{ frase: 'f2', nuevas: [] }]).frases.map((f) => f.texto), ['a', 'c', 'd', 'e'], 'vacío la quita');
  assert.deepEqual(corrigeSoloLoSenalado(frases, new Set(['f2']), []).frases.map((f) => f.texto), ['a', 'b', 'c', 'd', 'e'], 'sin cambios, nada cambia');
});

test('SABOTAJE un hallazgo del capítulo (no de una frase) sigue rehaciendo ese capítulo', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'critico', donde: 'f2', detalle: 'x', bloquea: true }, { regla: 'critico', donde: 'c1', detalle: 'el capítulo no sigue su idea', bloquea: true }] };
  await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.ok(pedidos.some((p) => p.includes('ESCRIBE EL CAPÍTULO c1') && p.includes('TU VERSIÓN ANTERIOR')));
  assert.ok(!pedidos.some((p) => p.includes('CORRIGE ESTAS FRASES')));
});

test('SABOTAJE las reglas duras y el estilo de la corrección son los del capítulo, byte a byte', async () => {
  const desde = (t: string) => t.slice(t.indexOf('Reglas duras'));
  const capitulo = await readFile(join(PROMPTS, 'guion-capitulo.md'), 'utf8');
  const correccion = await readFile(join(PROMPTS, 'guion-correccion.md'), 'utf8');
  assert.ok(capitulo.includes('Reglas duras') && correccion.includes('Reglas duras'));
  assert.equal(desde(correccion), desde(capitulo), 'si cambia una regla del capítulo, cambia también en la corrección');
});

test('SABOTAJE un hallazgo estructural sí rehace el esqueleto entero', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'sin-contrapunto', donde: 'guion', detalle: 'falta', bloquea: true }] };
  const g = await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.deepEqual(g.capitulos.map((c) => c.id), ['z9']);
  assert.ok(!pedidos.some((p) => p.includes('CORRIGE SOLO')));
});

test('SABOTAJE de cero se pide el largo calibrado; al corregir, el justo y cuántas palabras tenía', async () => {
  const base = palabrasPorCapitulo(ESQUELETO, Math.round(ENCARGO.minutos * 60 * 2.3)).get('c0')!;
  const deCero = await contexto(ESQUELETO);
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'largo-fuera-de-rango', donde: 'guion', detalle: '842 palabras', bloquea: true }] };
  await escribeGuion(ENCARGO, expediente(), deCero.ctx, { ...previo, esqueleto: undefined });
  const prologo = deCero.pedidos.find((p) => p.includes('ESCRIBE EL CAPÍTULO c0'))!;
  const pedido = Number(/Largo: unas (\d+) palabras/.exec(prologo)![1]);
  // Medido: escribe ≈ 0,63 de lo pedido. Para llegar a 1104 de 1380 hay que pedir al menos 1104 / (1380 × 0,63) ≈ 1,27 veces.
  assert.ok(pedido >= base * 1.27, `de cero pide ${pedido} y la base es ${base}: sin calibrar, el guion sale corto`);
  assert.equal(pedido, Math.round(base * CALIBRACION_DE_LARGO));
  const corrige = await contexto();
  await escribeGuion(ENCARGO, expediente(), corrige.ctx, previo);
  const p0 = corrige.pedidos.find((p) => p.includes('ESCRIBE EL CAPÍTULO c0'))!;
  assert.match(p0, new RegExp(`Largo: unas ${base} palabras`));
  assert.match(p0, new RegExp(`tu versión anterior tiene 9 palabras y este capítulo pide unas ${base}: añade unas ${base - 9}`));
});

/** El expediente de prueba con un par en tensión (el de Knudstorp, medido en las corridas reales) y uno que no choca. */
function conTension(): Expediente {
  const x = expediente();
  const r = x.hechos[0]!.respaldos;
  return { ...x, hechos: [...x.hechos,
    { id: 'h5', texto: 'En 2004 Knudstorp fue el primer director ajeno a la familia.', respaldos: r, anio: '2004', sensible: false },
    { id: 'h6', texto: 'Knudstorp fue la segunda persona ajena a la familia en liderar la empresa.', respaldos: r, sensible: false },
    { id: 'h7', texto: 'En 2005 se vendió el 70% de los parques Legoland y la empresa conserva el 30%.', respaldos: r, anio: '2005', sensible: false },
    { id: 'h8', texto: 'La empresa vendió los cuatro parques Legoland a Merlin.', respaldos: r, sensible: false },
    { id: 'h9', texto: 'Knudstorp llegó desde McKinsey en 2001.', respaldos: r, anio: '2001', sensible: false },
  ] };
}

test('SABOTAJE los hechos en tensión: «primero» frente a «segunda» y «el 70 %» frente a «los cuatro», nada más', () => {
  const t = hechosEnTension(conTension());
  assert.deepEqual(t.map((z) => `${z.a}-${z.b}`), ['h5-h6', 'h7-h8']);
  assert.deepEqual(t[0]!.nombres, ['Knudstorp']);
  const comun = conTension();
  const muchos = { ...comun, hechos: comun.hechos.map((h) => ({ ...h, texto: `${h.texto} Knudstorp.` })) };
  assert.ok(!hechosEnTension(muchos).some((z) => z.nombres.includes('Knudstorp')), 'un nombre que está en casi todo no empareja');
});

/** Una palabra distinta en cada llamada (solo letras: una cifra sin respaldo tumbaría el código): la caché no repite. */
const palabraUnica = (k: number): string => `${'abcdefghijklmnopqrstuvwxyz'[k % 26]}${'x'.repeat(Math.floor(k / 26))}`;
const SIETE = [{ id: 'c0', titulo: 'Prólogo', tipo: 'prologo' }, ...[1, 2, 3, 4].map((i) => ({ id: `c${i}`, titulo: `Acto ${i}`, tipo: 'acto', anio: '1932' })), { id: 'c5', titulo: 'Otra cara', tipo: 'contrapunto' }, { id: 'c6', titulo: 'Cierre', tipo: 'cierre' }];

/** Un ciclo entero con modelo falso: 24 frases por capítulo (pasan el código) y un crítico con guion. */
type Frase = { texto: string; hechos: string[] };
async function ciclo(veredictos: Array<string | null>, cuantas: (k: number) => number = () => 24, extra: (usuario: string) => Frase[] = () => []): Promise<{ ctx: Contexto; pedidos: string[]; criticas: () => number }> {
  const pedidos: string[] = [];
  let capitulos = 0, criticas = 0;
  const falso = (async (_url: unknown, init?: { body?: unknown }) => {
    const usuario = textoDe((JSON.parse(String(init?.body)) as { messages: Array<{ content: unknown }> }).messages[1]!.content);
    pedidos.push(usuario);
    let contenido: unknown;
    if (usuario.includes('ESCRIBE EL CAPÍTULO')) {
      const k = capitulos++, palo = palabraUnica(k);
      contenido = { frases: [...Array.from({ length: cuantas(k) }, () => ({ texto: `El fundador abrió un taller de ${palo} en 1932.`, hechos: ['h3'] })), ...extra(usuario)] };
    } else if (usuario.includes('CORRIGE ESTAS FRASES')) {
      // Cada señalada se sustituye por una frase nueva del largo que se le dice (una palabra distinta en cada llamada: la
      // caché no repite). Así se porta un guionista que obedece; si devuelve algo corto, el código lo ve como largo.
      const palo = palabraUnica(capitulos++);
      const pedidas = [...(usuario.split('HALLAZGOS QUE HAY QUE RESOLVER:')[1] ?? '').matchAll(/^- (f\d+) \((\d+) palabras\):/gm)];
      const larga = (n: number) => `El fundador abrió un taller de ${palo}${' y siguió abierto'.repeat(Math.max(0, Math.ceil((n - 8) / 3)))} en 1932.`;
      contenido = { cambios: pedidas.map((m) => ({ frase: m[1]!, nuevas: [{ texto: larga(Number(m[2])), hechos: ['h3'] }] })) };
    } else if (usuario.includes('FRASES:')) {
      // «titulo: …» cae en la cabecera (no se poda); «muchas: …» son 4 frases; «otra: …», la f026; lo demás, la f025.
      const v = veredictos[Math.min(criticas++, veredictos.length - 1)];
      const donde = !v ? [] : v.startsWith('titulo:') ? ['titulo'] : v.startsWith('muchas:') ? ['f025', 'f026', 'f027', 'f028'] : v.startsWith('dos:') ? ['f025', 'f026'] : v.startsWith('otra:') ? ['f026'] : ['f025'];
      contenido = { hallazgos: donde.map((frase) => ({ frase, problema: v, bloquea: true })) };
    } else contenido = { ...ESQUELETO, capitulos: SIETE.map((c) => ({ ...c, idea: 'idea', hechos: ['h3'] })) };
    return new Response(JSON.stringify({ usage: { cost: 0.001 }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const { ctx } = await contexto();
  return { ctx: { ...ctx, llm: { ...ctx.llm, fetch: falso } }, pedidos, criticas: () => criticas };
}

test('SABOTAJE el ciclo recuerda lo señalado en rondas anteriores y el guionista ve los hechos en tensión', async () => {
  const c = await ciclo(['ERROR-UNO inventa una fecha', 'ERROR-DOS inventa una causa', null]);
  const r = await guionCriticado(ENCARGO, conTension(), c.ctx);
  assert.equal(r.rondas.length, 3);
  const reescrituras = c.pedidos.filter((p) => p.includes('CORRIGE ESTAS FRASES DEL CAPÍTULO c1'));
  assert.equal(reescrituras.length, 2, 'el hallazgo cae en una frase: se corrige esa, no el capítulo');
  assert.ok(!reescrituras[0]!.includes('YA TE LO SEÑALARON'), 'en la ronda 1 no hay nada anterior');
  const memoria = reescrituras[1]!.split('YA TE LO SEÑALARON')[1] ?? '';
  assert.match(memoria, /ronda 1, c1: ERROR-UNO/, 'la segunda reescritura recuerda la ronda 1');
  assert.ok(!memoria.includes('ERROR-DOS'), 'lo de esta ronda va en sus hallazgos, no en la memoria');
  const escritura = c.pedidos.filter((p) => !p.includes('FRASES:'));
  assert.ok(escritura.length > 0 && escritura.every((p) => p.includes('HECHOS EN TENSIÓN') && p.includes('h5 ↔ h6') && p.includes('h7 ↔ h8')));
  assert.ok(c.pedidos.filter((p) => p.includes('FRASES:')).every((p) => !p.includes('HECHOS EN TENSIÓN')), 'el crítico sigue viendo solo hechos y frases');
});

test('SABOTAJE un crítico que nunca aprueba frena en la ronda 6, no en la 4', async () => {
  // Con el título bloqueado no se reescribe ningún capítulo: el guion se repite y su crítica sale de la caché local;
  // por eso se cuentan las rondas del ciclo, no las llamadas.
  const c = await ciclo(['titulo: siempre hay algo']);
  await assert.rejects(guionCriticado(ENCARGO, conTension(), c.ctx), (e: unknown) => e instanceof GuionNoAprobado && e.rondas.length === 6 && e.rondas.every((r) => !r.codigo.length));
});

test('SABOTAJE una reparación de código no gasta ronda del crítico: 6 críticas aunque haya rondas de código', async () => {
  const c = await ciclo(['titulo: siempre hay algo'], (k) => (k < 7 ? 10 : 24));
  await assert.rejects(guionCriticado(ENCARGO, conTension(), c.ctx), (e: unknown) => e instanceof GuionNoAprobado && e.rondas.length === 7 && e.rondas[0]!.codigo.some((h) => h.regla === 'largo-fuera-de-rango') && /6 rondas del crítico \(7 vueltas/.test(e.message));
});

test('SABOTAJE las reparaciones de código tienen tope: se agotan sin llamar al crítico', async () => {
  const c = await ciclo([null], () => 10);
  await assert.rejects(guionCriticado(ENCARGO, conTension(), c.ctx), (e: unknown) => e instanceof GuionNoAprobado && e.rondas.length === 7);
  assert.equal(c.criticas(), 0);
});

test('SABOTAJE los hechos que el esqueleto no previó van, por año, al acto más cercano con hueco; ninguno a dos', () => {
  const x = conTension();
  const otros = [['h10', '1934'], ['h11', '1949'], ['h12', '2004'], ['h13', '2005'], ['h14', '']] as const;
  const xx = { ...x, hechos: [...x.hechos, ...otros.map(([id, anio]) => ({ id, texto: `Un dato de ${anio || 'algún año'}.`, respaldos: x.hechos[0]!.respaldos, ...(anio ? { anio } : {}), sensible: false }))] };
  const esq = { capitulos: [
    { id: 'c0', tipo: 'prologo', hechos: ['h1'] }, { id: 'c1', tipo: 'acto', anio: '1932', hechos: ['h3'] },
    { id: 'c2', tipo: 'acto', anio: '2003', hechos: ['h1', 'h5', 'h6', 'h7', 'h8', 'h9'] }, { id: 'c3', tipo: 'contrapunto', hechos: ['h4'] }, { id: 'c4', tipo: 'cierre', hechos: ['h2'] },
  ] };
  const r = hechosDeReserva(esq, xx);
  assert.deepEqual(r.get('c2'), ['h12'], 'el de 2004, al de 2003, que con él llega a su mínimo');
  assert.deepEqual(r.get('c1'), ['h10', 'h11', 'h13'], 'los de 1934 y 1949 al de 1932; y el de 2005, con el de 2003 lleno, al más cercano con hueco');
  assert.deepEqual(r.get('c3'), ['h14'], 'el que no tiene año, al que más le falta');
  assert.deepEqual([r.get('c0'), r.get('c4')], [[], []], 'el prólogo y el cierre no reciben reserva');
  const todos = [...r.values()].flat();
  assert.equal(new Set(todos).size, todos.length);
  const lleno = hechosDeReserva({ capitulos: [{ id: 'c2', tipo: 'acto', anio: '2003', hechos: Array.from({ length: HECHOS_MINIMOS.acto! + 2 }, (_, i) => `h${i}`) }] }, xx);
  assert.deepEqual(lleno.get('c2'), [], 'un capítulo que ya llega a su mínimo y su holgura no recibe más');
});

test('SABOTAJE de cero, cada capítulo recibe sus hechos de reserva y cuántos usar como mínimo', async () => {
  const d = await contexto(ESQUELETO);
  const x = { ...expediente(), hechos: [...expediente().hechos, { ...expediente().hechos[2]!, id: 'h10', texto: 'El taller se amplió en 1935.', anio: '1935' }] };
  await escribeGuion(ENCARGO, x, d.ctx);
  const c1 = d.pedidos.find((p) => p.includes('ESCRIBE EL CAPÍTULO c1 '))!;
  assert.match(c1, /Hechos de reserva \(ningún otro capítulo los tiene[^\n]*dilo como salto con su fecha\): h3 \(1932\), h10 \(1935\)\n/, 'los libres de 1932 y 1935, al acto de 1932, fechados');
  assert.match(c1, /Usa al menos 3 hechos distintos/, 'el mínimo no pasa de los hechos que tiene: h1 previsto + h3 y h10 de reserva');
});

test('SABOTAJE una frase con una cifra sin respaldo se poda sin llamar al modelo si el largo aguanta', async () => {
  const mala = (u: string) => (u.includes('ESCRIBE EL CAPÍTULO c1 ') && !u.includes('TU VERSIÓN ANTERIOR') ? [{ texto: 'En 1999 el taller cerró sus puertas para siempre.', hechos: ['h3'] }] : []);
  const c = await ciclo([null], () => 24, mala);
  const r = await guionCriticado(ENCARGO, conTension(), c.ctx);
  assert.deepEqual(r.rondas.map((x) => [x.codigo.map((h) => h.regla), x.aprobado]), [[['cifra-sin-respaldo'], false], [[], true]]);
  assert.equal(c.pedidos.filter((p) => p.includes('ESCRIBE EL CAPÍTULO')).length, 7, 'ninguna reescritura');
  assert.ok(!r.guion.frases.some((f) => f.texto.includes('1999')));
});

test('SABOTAJE si podar deja el guion corto, se repara con el modelo', async () => {
  const larga = (u: string) => (u.includes('ESCRIBE EL CAPÍTULO c1 ') && !u.includes('TU VERSIÓN ANTERIOR') ? [{ texto: `En 1999 ${'el taller siguió abierto y '.repeat(8)}nadie supo más.`, hechos: ['h3'] }] : []);
  const c = await ciclo([null], (k) => (k < 7 ? 17 : 24), larga);
  const r = await guionCriticado(ENCARGO, conTension(), c.ctx);
  assert.equal(c.pedidos.filter((p) => p.includes('ESCRIBE EL CAPÍTULO')).length, 7, 'ningún capítulo se rehace');
  assert.equal(c.pedidos.filter((p) => p.includes('CORRIGE ESTAS FRASES DEL CAPÍTULO c1')).length, 1, 'podar sola no bastaba: se corrigió la frase con el modelo');
  assert.deepEqual(r.rondas.map((x) => x.codigo.map((h) => h.regla)), [['cifra-sin-respaldo'], []], 'sin una vuelta de más por podar a un guion corto');
});

test('SABOTAJE el crítico tiene sitio para pensar: su tope pasa con holgura la mayor salida medida (7741 tokens)', async () => {
  const c = await ciclo([null]);
  const topes: number[] = [];
  const fetchOriginal = c.ctx.llm.fetch!;
  const ctx = { ...c.ctx, llm: { ...c.ctx.llm, fetch: (async (u: unknown, init?: { body?: unknown }) => {
    const b = JSON.parse(String(init?.body)) as { max_tokens: number; messages: Array<{ content: unknown }> };
    if (textoDe(b.messages[1]!.content).includes('FRASES:')) topes.push(b.max_tokens);
    return fetchOriginal(u as string, init as RequestInit);
  }) as typeof fetch } };
  await guionCriticado(ENCARGO, conTension(), ctx);
  assert.equal(topes.length, 1);
  assert.ok(topes[0]! >= 7741 * 1.5, `tope del crítico ${topes[0]}: con 8000 una corrida real se cortó`);
});

/** Un modelo falso que guarda el cuerpo crudo de cada petición y deja pasar un poco de tiempo en cada una. */
async function crudo(modelo: string, uso: Record<string, unknown> = {}): Promise<{ ctx: Contexto; cuerpos: Array<{ content: unknown }>; eventos: string[] }> {
  const cuerpos: Array<{ content: unknown }> = [], eventos: string[] = [];
  let n = 0;
  const falso = (async (_u: unknown, init?: { body?: unknown }) => {
    const k = n++, mensaje = (JSON.parse(String(init?.body)) as { messages: Array<{ content: unknown }> }).messages[1]!;
    cuerpos.push(mensaje);
    eventos.push(`inicio ${k}`);
    await new Promise((ok) => setTimeout(ok, 5));
    eventos.push(`fin ${k}`);
    const capitulo = textoDe(mensaje.content).includes('ESCRIBE EL CAPÍTULO');
    const contenido = capitulo ? { frases: [{ texto: `El fundador abrió un taller en 1932 ${'a'.repeat(k + 1)}.`, hechos: ['h3'] }] } : ESQUELETO;
    return new Response(JSON.stringify({ usage: { cost: 0.001, prompt_tokens: 100, completion_tokens: 10, ...uso }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const { ctx } = await contexto();
  const m = { clase: 'guion-de-video', modelo, precio: { entrada: 1, salida: 1 } };
  return { cuerpos, eventos, ctx: { ...ctx, llm: { ...ctx.llm, fetch: falso }, modelos: { ...ctx.modelos, guion: m } } };
}

test('SABOTAJE en Anthropic, los hechos y el esqueleto van primero, marcados para la caché e idénticos en cada capítulo', async () => {
  const c = await crudo('anthropic/prueba');
  await escribeGuion(ENCARGO, conTension(), { ...c.ctx, tensiones: hechosEnTension(conTension()) });
  const caps = c.cuerpos.filter((b) => Array.isArray(b.content)) as Array<{ content: Array<{ text: string; cache_control?: { type: string } }> }>;
  assert.equal(caps.length, ESQUELETO.capitulos.length, 'cada capítulo, en dos bloques');
  for (const b of caps) {
    assert.equal(b.content.length, 2);
    assert.deepEqual(b.content[0]!.cache_control, { type: 'ephemeral' });
    assert.match(b.content[0]!.text, /HECHOS:\n[\s\S]*HECHOS EN TENSIÓN/);
    assert.match(b.content[1]!.text, /^ESCRIBE EL CAPÍTULO/);
    assert.ok(!b.content[1]!.text.includes('HECHOS:\n'), 'los hechos no se repiten en la parte propia');
  }
  assert.equal(new Set(caps.map((b) => b.content[0]!.text)).size, 1, 'el prefijo es el mismo byte a byte');
  const otro = await crudo('openai/prueba');
  await escribeGuion(ENCARGO, conTension(), otro.ctx);
  assert.ok(otro.cuerpos.every((b) => typeof b.content === 'string'), 'fuera de Anthropic, texto plano y sin marca');
});

test('SABOTAJE el primer capítulo escribe la caché solo; los demás empiezan después de que termine', async () => {
  const c = await crudo('anthropic/prueba');
  await escribeGuion(ENCARGO, conTension(), c.ctx);
  const primero = c.cuerpos.findIndex((b) => textoDe(b.content).includes('ESCRIBE EL CAPÍTULO'));
  const finPrimero = c.eventos.indexOf(`fin ${primero}`);
  const otros = c.cuerpos.map((b, k) => (k !== primero && textoDe(b.content).includes('ESCRIBE EL CAPÍTULO') ? c.eventos.indexOf(`inicio ${k}`) : Infinity)).filter(Number.isFinite);
  assert.ok(otros.length > 1 && otros.every((i) => i > finPrimero), 'ningún capítulo arranca antes de que el primero termine');
  const enVuelo = c.eventos.reduce<[number, number]>(([a, max], e) => { const v = a + (e.startsWith('inicio') ? 1 : -1); return [v, Math.max(max, v)]; }, [0, 0])[1];
  assert.ok(enVuelo > 1, 'los demás sí van en paralelo');
});

test('SABOTAJE lo que se lee y se escribe en la caché del proveedor queda en el gasto', async () => {
  const gastos: Gasto[] = [];
  const falso = (async () => new Response(JSON.stringify({ usage: { cost: 0.001, prompt_tokens: 1000, completion_tokens: 10, prompt_tokens_details: { cached_tokens: 900, cache_write_tokens: 0 } }, choices: [{ message: { content: '{}' } }] }))) as typeof fetch;
  await pide({ llave: 'k', cache: await mkdtemp(join(tmpdir(), 'doc-cache-')), topeUsd: 5, gastos, fetch: falso }, { clase: 'guion-de-video', modelo: 'anthropic/x', precio: { entrada: 1, salida: 1 }, sistema: 's', usuario: 'u', prefijo: 'p', maxTokens: 10 });
  assert.equal(gastos[0]!.cacheLeidos, 900);
  assert.equal(gastos[0]!.cacheEscritos, 0);
});

test('SABOTAJE al agotar las rondas, si quedan pocas frases bloqueadas se podan y el crítico revisa una vez más', async () => {
  const c = await ciclo(['inventa', 'inventa', 'inventa', 'inventa', 'inventa', 'inventa', null]);
  const r = await guionCriticado(ENCARGO, conTension(), c.ctx);
  assert.equal(c.criticas(), 7, 'seis rondas y la revisión de lo podado');
  assert.equal(r.rondas.at(-1)!.aprobado, true);
  assert.equal(r.guion.frases.length, 24 * 7 - 1, 'se fue solo la frase bloqueada');
});

test('SABOTAJE la poda final ocurre una vez, no poda la cabecera ni más de PODA_FINAL_MAXIMA frases', async () => {
  const una = await ciclo(['inventa', 'inventa', 'inventa', 'inventa', 'inventa', 'inventa', 'otra: inventa']);
  await assert.rejects(guionCriticado(ENCARGO, conTension(), una.ctx), GuionNoAprobado);
  assert.equal(una.criticas(), 7, 'una sola poda final: lo que bloquea la revisión de lo podado ya no se poda');
  const muchas = await ciclo(['muchas: inventa']);
  await assert.rejects(guionCriticado(ENCARGO, conTension(), muchas.ctx), GuionNoAprobado);
  assert.equal(muchas.criticas(), 6, `con más de ${PODA_FINAL_MAXIMA} frases bloqueadas no se poda`);
});

test('SABOTAJE un porcentaje que no cuadra con las cifras del propio hecho se detecta; el redondeo, los años y lo que cuadra, no', () => {
  assert.deepEqual(porcentajeIncoherente('En 2016, la compañía experimentó un aumento del 600% en su facturación, pasando de 6300 millones a 37900 millones.'), { dice: 600, dan: 502 });
  assert.equal(porcentajeIncoherente('un aumento del 500 %, pasando de 6300 millones a 37900 millones'), null, 'redondeo');
  assert.equal(porcentajeIncoherente('las ventas cayeron un 54 % de 9100 a 4200'), null, 'una caída que cuadra');
  assert.equal(porcentajeIncoherente('las ventas cayeron un 30 % de 2003 a 2004'), null, 'un rango de años no son dos cifras');
  assert.equal(porcentajeIncoherente('las ventas aumentaron un 32 %'), null, 'sin cifras con qué cotejar');
  const x = conTension();
  const malo = { ...x.hechos[0]!, id: 'h20', texto: 'En 2016 la facturación aumentó un 600% pasando de 6300 millones a 37900 millones.' };
  assert.ok(verificaExpediente({ ...x, hechos: [malo] }).some((h) => h.regla === 'porcentaje-incoherente' && h.donde === 'h20'), 'el verificador lo descarta al investigar');
});

test('SABOTAJE un expediente reusado con un porcentaje que no cuadra: ese hecho no llega al guionista', async () => {
  const c = await ciclo([null]);
  const x = conTension();
  const malo = { ...x.hechos[0]!, id: 'h20', texto: 'En 2016 la facturación aumentó un 600% pasando de 6300 millones a 37900 millones.', anio: '2016' };
  await guionCriticado(ENCARGO, { ...x, hechos: [...x.hechos, malo] }, c.ctx);
  const escritura = c.pedidos.filter((p) => !p.includes('FRASES:'));
  assert.ok(escritura.length > 0 && escritura.every((p) => !p.includes('h20')));
});

test('SABOTAJE al podar, se va también la frase que se apoya en la quitada (en su capítulo, hasta 2)', () => {
  const f = (id: string, capitulo: string, texto: string) => ({ id, capitulo, texto, hechos: ['h3'] });
  const g = { frases: [
    f('f1', 'c1', 'La empresa externalizó el 80 % de su fabricación.'), f('f2', 'c1', 'Esa externalización redujo la plantilla.'),
    f('f3', 'c1', 'Por eso la fábrica de Billund quedó casi vacía.'), f('f4', 'c1', 'Así que nadie esperaba más recortes.'),
    f('f5', 'c1', 'En 2004 llegó un nuevo director.'), f('f6', 'c2', 'Esa misma semana cambió todo.'),
  ] };
  assert.deepEqual([...frasesQueSeQuitan(g, new Set(['f1']))], ['f1', 'f2', 'f3'], 'hasta 2 detrás');
  assert.deepEqual([...frasesQueSeQuitan(g, new Set(['f5']))], ['f5'], 'otro capítulo no cuenta');
});

test('SABOTAJE lo que bloquea el estilo se resuelve antes de pagarle al crítico', async () => {
  const sinEstilo = await ciclo([null], () => 24, (u) => (u.includes('ESCRIBE EL CAPÍTULO c1 ') && !u.includes('TU VERSIÓN ANTERIOR') ? [{ texto: 'Fue el peor año de la historia en 1932.', hechos: ['h3'] }] : []));
  await guionCriticado(ENCARGO, conTension(), sinEstilo.ctx);
  const criticadoSin = sinEstilo.pedidos.filter((p) => p.includes('FRASES:'))[0]!;
  assert.ok(criticadoSin.includes('el peor año'), 'sin revisor, la frase llega al crítico');
  const conEstilo = await ciclo([null], () => 24, (u) => (u.includes('ESCRIBE EL CAPÍTULO c1 ') && !u.includes('TU VERSIÓN ANTERIOR') ? [{ texto: 'Fue el peor año de la historia en 1932.', hechos: ['h3'] }] : []));
  const revisor = (t: string, a: string) => (/peor/.test(t) && !/peor/.test(a) ? { regla: 'Superlativo', palabras: ['peor'] } : null);
  const r = await guionCriticado(ENCARGO, conTension(), { ...conEstilo.ctx, estilo: revisor });
  assert.ok(conEstilo.pedidos.filter((p) => p.includes('FRASES:')).every((p) => !p.includes('el peor año')), 'con revisor, el crítico ya no la ve');
  assert.deepEqual(r.rondas[0]!.codigo.map((h) => h.regla), ['estilo-sin-respaldo']);
});

type Pedido = { pendientes: readonly Pendiente[]; vuelta: number };
const conPersona = (c: Awaited<ReturnType<typeof ciclo>>, responde: (p: Pedido) => Array<{ donde: string; texto: string; hechos?: string[] }> | null) => {
  const pedidos: Pedido[] = [];
  return { pedidos, ctx: { ...c.ctx, persona: async (pendientes: Pedido['pendientes'], vuelta: number) => { pedidos.push({ pendientes, vuelta }); return responde({ pendientes, vuelta }); } } };
};
const lineasDeFrase = (p: string) => (p.split('FRASES:\n')[1] ?? '').split('\n').filter((l) => /^f\d+ /.test(l));

test('SABOTAJE con ≤ 3 bloqueantes, una persona edita y el crítico revisa solo lo que ella tocó', async () => {
  const c = await ciclo(['dos: inventa', null]);
  const p = conPersona(c, () => [{ donde: 'f025', texto: 'El fundador abrió un taller de pino en 1932.' }, { donde: 'f026', texto: '' }]);
  const r = await guionCriticado(ENCARGO, conTension(), p.ctx);
  assert.equal(c.criticas(), 2, 'una crítica completa y una de lo editado');
  assert.deepEqual(p.pedidos.map((x) => [x.vuelta, x.pendientes.map((y) => y.donde)]), [[1, ['f025', 'f026']]]);
  const acotada = c.pedidos.filter((x) => x.includes('FRASES:')).at(-1)!;
  assert.deepEqual(lineasDeFrase(acotada).map((l) => l.split(' ')[0]), ['f025'], 'la crítica acotada solo ve la frase editada');
  assert.equal(r.guion.frases.length, 24 * 7 - 1, 'la quitada se fue');
  assert.ok(r.guion.frases.some((f) => f.texto === 'El fundador abrió un taller de pino en 1932.'));
  assert.equal(r.rondas.at(-1)!.aprobado, true);
});

test('SABOTAJE sin persona el ciclo sigue como siempre; con más de PERSONA_AL_FINAL bloqueantes no se le pregunta', async () => {
  const c = await ciclo(['dos: inventa', 'dos: inventa', null]);
  const p = conPersona(c, () => null);
  const r = await guionCriticado(ENCARGO, conTension(), p.ctx);
  assert.equal(r.rondas.at(-1)!.aprobado, true);
  assert.ok(c.pedidos.filter((x) => x.includes('FRASES:')).every((x) => lineasDeFrase(x).length > 100), 'todas las críticas fueron completas');
  const m = await ciclo(['muchas: inventa', null]);
  const pm = conPersona(m, () => [{ donde: 'f025', texto: 'x' }]);
  await guionCriticado(ENCARGO, conTension(), pm.ctx);
  assert.equal(pm.pedidos.length, 0, 'con 4 bloqueantes no se llama a la persona');
});

test('SABOTAJE lo que escribe la persona pasa por el código: una cifra sin respaldo vuelve a ella', async () => {
  const c = await ciclo(['dos: inventa', null]);
  const p = conPersona(c, ({ vuelta }) => (vuelta === 1
    ? [{ donde: 'f025', texto: 'En 1999 el taller creció muchísimo.' }, { donde: 'f026', texto: '' }]
    : [{ donde: 'f025', texto: 'El fundador abrió un taller de roble en 1932.' }]));
  const r = await guionCriticado(ENCARGO, conTension(), p.ctx);
  assert.deepEqual(p.pedidos.map((x) => x.vuelta), [1, 2]);
  assert.match(p.pedidos[1]!.pendientes[0]!.detalle, /1999/);
  assert.ok(r.guion.frases.some((f) => f.texto.includes('roble')) && !r.guion.frases.some((f) => f.texto.includes('1999')));
});

test('SABOTAJE solo se aplica lo pendiente; sin respuesta se espera; dos vueltas sin resolver no aprueban', async () => {
  const c = await ciclo(['dos: inventa', null]);
  const p = conPersona(c, () => [{ donde: 'f025', texto: 'El fundador abrió un taller de haya en 1932.' }, { donde: 'f001', texto: 'Esto no estaba pendiente.' }, { donde: 'f026', texto: '' }]);
  const r = await guionCriticado(ENCARGO, conTension(), p.ctx);
  assert.ok(!r.guion.frases.some((f) => f.texto === 'Esto no estaba pendiente.'), 'una edición fuera de lo pendiente no entra');
  const e = await ciclo(['dos: inventa']);
  const espera = { ...e.ctx, persona: async (pend: readonly { donde: string }[], vuelta: number) => { throw new EsperaPersona(pend as never, vuelta); } };
  await assert.rejects(guionCriticado(ENCARGO, conTension(), espera), (err: unknown) => err instanceof EsperaPersona && err.pendientes.length === 2);
  const t = await ciclo(['dos: inventa', 'dos: sigue mal']);
  const terca = conPersona(t, () => [{ donde: 'f025', texto: 'El fundador abrió un taller de olmo en 1932.' }, { donde: 'f026', texto: 'El fundador abrió un taller de abeto en 1932.' }]);
  await assert.rejects(guionCriticado(ENCARGO, conTension(), terca.ctx), GuionNoAprobado);
  assert.equal(terca.pedidos.length, 2, 'dos vueltas y no más');
});

test('SABOTAJE la persona en disco: sin respuesta espera; con la de ESTOS pendientes, sus ediciones; con otra, espera', async () => {
  const { writeFile } = await import('node:fs/promises');
  const carpeta = await mkdtemp(join(tmpdir(), 'doc-persona-'));
  const pend = [{ donde: 'f025', texto: 'Fue el peor año.', detalle: 'superlativo', hechos: ['h1'] }];
  const hook = personaEnCarpeta(carpeta);
  await assert.rejects(hook(pend, 1), (e: unknown) => e instanceof EsperaPersona && e.vuelta === 1);
  await writeFile(join(carpeta, 'ediciones-1.json'), JSON.stringify({ vuelta: 1, pendientes: pend, ediciones: [{ donde: 'f025', texto: 'Fue un año de pérdidas.' }] }));
  assert.deepEqual(await hook(pend, 1), [{ donde: 'f025', texto: 'Fue un año de pérdidas.' }]);
  await assert.rejects(hook([{ ...pend[0]!, texto: 'Otra frase.' }], 1), EsperaPersona, 'la respuesta era a otros pendientes');
  await assert.rejects(hook(pend, 2), EsperaPersona, 'la vuelta 2 tiene su propia respuesta');
});
