#!/usr/bin/env node
/**
 * Generador de la marca Turno 25: UNA fuente (`.claude/design-systems/turno-25/tokens.json`) y sus
 * proyecciones a cada runtime del repo.
 *
 *   src/app/marca.generada.css        las variables de shadcn (HSL sin función) y las de la marca,
 *                                     en claro (`:root`) y en oscuro (`.dark`)
 *   src/shared/marca/tokens.generado.ts  lo que Tailwind y el código TS leen (familias, curvas,
 *                                     duraciones, radios, paleta)
 *   sitios/turno25/public/assets/css/marca.generada.css  la landing de turno25.com: las fuentes propias
 *                                     (@font-face) y el :root con los nombres de su plantilla (--or, --ink…)
 *   sitios/turno25/public/assets/fuentes/  copia byte a byte de las familias de src/app/fuentes/ que usa
 *                                     la landing, con sus licencias (un woff2 no lleva banner: lo vigila
 *                                     `--comprueba`, que compara los bytes)
 *
 * Es el patrón de `GEMINI.md` y del diccionario GS1: una fuente, una función que la proyecta y un
 * `--comprueba` que regenera en memoria y compara. Lo generado no se edita: se regenera.
 *
 * Uso:  node scripts/marca/genera.mjs               escribe las salidas
 *       node scripts/marca/genera.mjs --comprueba   exit 1 si alguna salida no coincide con la fuente
 *       node scripts/marca/genera.mjs --contraste   tabla WCAG de los pares texto/fondo, claro, oscuro y
 *                                                   vitrina; exit 1 si un par permitido no llega a su nivel
 *       node scripts/marca/genera.mjs --contraste --prueba  la prueba de la prueba: un par sembrado que
 *                                                   no llega tiene que tumbar la tabla
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const FUENTE = '.claude/design-systems/turno-25/tokens.json';
const SALIDA_CSS = 'src/app/marca.generada.css';
const SALIDA_TS = 'src/shared/marca/tokens.generado.ts';
const SALIDA_LANDING = 'sitios/turno25/public/assets/css/marca.generada.css';
const FUENTES_APP = 'src/app/fuentes';
const FUENTES_LANDING = 'sitios/turno25/public/assets/fuentes';
/** Lo que la landing usa de src/app/fuentes/: la variable de Plus Jakarta Sans, Plex Mono 500-700 y las licencias. */
const LATIN1 = 'U+0020-007E, U+00A0-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2013-2014, U+2018-201A, U+201C-201E, U+2020-2022, U+2026, U+2030, U+2039-203A, U+2044, U+20AC, U+2122, U+2212, U+FB01-FB02';
const FUENTES = [
  { archivo: 'plus-jakarta-sans-variable.woff2', familia: 'Plus Jakarta Sans', peso: '200 800' },
  ...[500, 600, 700].map((p) => ({ archivo: `ibm-plex-mono-latin1-${p}.woff2`, familia: 'IBM Plex Mono', peso: String(p), rango: LATIN1 })),
];
const LICENCIAS = ['OFL-plus-jakarta-sans.txt', 'OFL-ibm-plex-mono.txt'];
const MARCA = 'ALTO: ARTEFACTO AUTOGENERADO';
const AVISO = `por scripts/marca/genera.mjs desde ${FUENTE}. No lo edites: cambia los tokens y corre \`npm run marca:genera\`.`;

// ---------------------------------------------------------------- resolver colores
const MEZCLA = /^mezcla\(\s*([\w.]+)\s*,\s*([\w.]+)\s*,\s*([\d.]+)\s*\)$/;

/** `naranja.500` → hex de la paleta; `#3A1E0E` tal cual; `mezcla(a, b, t)` = a·t + b·(1−t). */
export function resuelve(ref, tokens) {
  if (ref.startsWith('#')) return ref.toUpperCase();
  const m = MEZCLA.exec(ref);
  if (m) {
    const [a, b] = [resuelve(m[1], tokens), resuelve(m[2], tokens)].map(rgbDe);
    const t = Number(m[3]);
    return hexDe(a.map((v, i) => Math.round(v * t + b[i] * (1 - t))));
  }
  const [familia, tono] = ref.split('.');
  const hex = familia.startsWith('_') ? undefined : tokens.paleta[familia]?.[tono];
  if (!hex) throw new Error(`token desconocido: «${ref}»`);
  return hex.toUpperCase();
}

const rgbDe = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexDe = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** `#F26419` → `21 89% 52.4%` (el formato que shadcn envuelve con `hsl(var(--x))`). */
export function hslSinFuncion(hex) {
  const [r, g, b] = rgbDe(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  const f = (n) => Number(n.toFixed(1)).toString();
  return `${f(h)} ${f(s * 100)}% ${f(l * 100)}%`;
}

/** El tema completo: `oscuro` hereda de `claro` lo que no declara. Devuelve alias → hex. */
export function tema(tokens, nombre) {
  const alias = nombre === 'claro' ? tokens.temas.claro : { ...tokens.temas.claro, ...tokens.temas.oscuro };
  return Object.fromEntries(Object.entries(alias).map(([k, v]) => [k, resuelve(v, tokens)]));
}

function estados(tokens, nombre) {
  const fila = tokens.estados[nombre];
  return Object.fromEntries(Object.keys(fila).filter((k) => !k.startsWith('_')).map((k) => [
    k, Object.fromEntries(Object.entries(fila[k]).map(([p, v]) => [p, resuelve(v, tokens)])),
  ]));
}

// ---------------------------------------------------------------- variables por tema
/** Alias de la marca que la app usa con nombre propio (además de los de shadcn). */
const PROPIAS = {
  marca: 'accent', 'marca-hover': 'accent-hover', 'marca-press': 'accent-press', 'marca-fg': 'accent-fg',
  'marca-suave': 'accent-subtle', 'marca-suave-fg': 'accent-subtle-fg', 'marca-borde': 'accent-border',
  'texto-sutil': 'fg-3', 'superficie-muda': 'bg-muted', 'superficie-inversa': 'bg-inverse',
  'texto-inverso': 'fg-inverse', 'borde-fuerte': 'border-strong',
};

export function variablesDeTema(tokens, nombre) {
  const t = tema(tokens, nombre);
  const valor = (ref) => (t[ref] ?? resuelve(ref, tokens));
  const vars = [];
  for (const [k, ref] of Object.entries(tokens.shadcn)) if (!k.startsWith('_')) vars.push([k, hslSinFuncion(valor(ref))]);
  for (const [k, ref] of Object.entries(PROPIAS)) vars.push([k, hslSinFuncion(t[ref])]);
  for (const [estado, partes] of Object.entries(estados(tokens, nombre))) {
    vars.push([estado, hslSinFuncion(partes.base)], [`${estado}-suave`, hslSinFuncion(partes.suave)], [`${estado}-texto`, hslSinFuncion(partes.texto)]);
  }
  return vars;
}

/** La paleta sin las notas: `{familia: {tono: hex}}`. */
export const paleta = (tokens) => Object.fromEntries(Object.entries(tokens.paleta).filter(([k]) => !k.startsWith('_')));

/** Los valores de la vitrina (solo marketing) como variables `--t25-vitrina-*`. */
function vitrina(tokens) {
  const v = tokens.movimiento.vitrina;
  const vars = [];
  for (const [k, x] of Object.entries(v.curvas)) vars.push([`t25-vitrina-ease-${k}`, x]);
  for (const [k, x] of Object.entries(v.duraciones)) vars.push([`t25-vitrina-dur-${k}`, x]);
  vars.push(['t25-vitrina-escalon', v.escalon]);
  for (const [k, x] of Object.entries(v.distancias)) vars.push([`t25-vitrina-dist-${k}`, x]);
  for (const [k, x] of Object.entries(v.desenfoque)) vars.push([`t25-vitrina-blur-${k}`, x]);
  for (const [k, x] of Object.entries(v.escalas)) vars.push([`t25-vitrina-escala-${k}`, x]);
  vars.push(['t25-vitrina-destello-veces', String(v['destello-veces'])]);
  for (const [k, x] of Object.entries(tokens.tipografia.vitrina)) vars.push([`t25-vitrina-texto-${k}`, x]);
  return vars;
}

function constantes(tokens) {
  const vars = [['radius', `${parseInt(tokens.radio.md, 10) / 16}rem`]];
  for (const [familia, tonos] of Object.entries(paleta(tokens))) {
    for (const [tono, hex] of Object.entries(tonos)) vars.push([`t25-${familia}-${tono}`, hex.toUpperCase()]);
  }
  for (const [k, v] of Object.entries(tokens.movimiento.curvas)) vars.push([`t25-ease-${k}`, v]);
  for (const [k, v] of Object.entries(tokens.movimiento.duraciones)) vars.push([`t25-dur-${k}`, v]);
  for (const [k, v] of Object.entries(tokens.sombra)) vars.push([`t25-sombra-${k}`, v]);
  for (const [k, v] of Object.entries(tokens.tipografia.tracking)) vars.push([`t25-tracking-${k}`, v]);
  for (const [k, v] of Object.entries(tokens.radio)) vars.push([`t25-radio-${k}`, v]);
  return [...vars, ...vitrina(tokens)];
}

// ---------------------------------------------------------------- salidas
export function css(tokens) {
  const bloque = (sel, vars) => `${sel} {\n${vars.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
  return [
    `/* ${MARCA} ${AVISO} */`,
    '/* Va FUERA de @layer base a propósito: Tailwind v3 purga de ahí `.dark` si nadie lo usa (aprendizajes-stack). */',
    '',
    bloque(':root', [...variablesDeTema(tokens, 'claro'), ...constantes(tokens)]),
    bloque('.dark', variablesDeTema(tokens, 'oscuro')),
  ].join('\n');
}

export function ts(tokens) {
  const datos = {
    version: tokens.version,
    tipografia: { sans: tokens.tipografia.sans, mono: tokens.tipografia.mono, tamanos: tokens.tipografia.tamanos },
    movimiento: { curvas: tokens.movimiento.curvas, duraciones: tokens.movimiento.duraciones, vitrina: tokens.movimiento.vitrina },
    radio: tokens.radio,
    paleta: paleta(tokens),
  };
  return [
    `// ${MARCA} ${AVISO}`,
    '',
    '/** La marca Turno 25 para el código TS y para `tailwind.config.ts`. Los colores de tema van por CSS (`marca.generada.css`). */',
    `export const MARCA = ${JSON.stringify(datos, null, 2)} as const;`,
    '',
  ].join('\n');
}

/** `#FF9900` → `255 153 0`, para `rgb(var(--or-rgb) / .12)`: la transparencia también sale del token. */
const tripleta = (hex) => rgbDe(hex).join(' ');
const pila = (familias) => familias.map((f) => (/\s/.test(f) && !f.includes('-') ? `'${f}'` : f)).join(', ');

export function cssLanding(tokens) {
  const caras = FUENTES.map((f) => [
    '@font-face {', `  font-family: '${f.familia}';`, `  src: url('/assets/fuentes/${f.archivo}') format('woff2');`,
    `  font-weight: ${f.peso};`, '  font-style: normal;', '  font-display: swap;', ...(f.rango ? [`  unicode-range: ${f.rango};`] : []), '}',
  ].join('\n'));
  const alias = Object.entries(tokens.landing).filter(([k]) => !k.startsWith('_'));
  const vars = [
    ...alias.flatMap(([k, ref]) => { const hex = resuelve(ref, tokens); return [[k, hex], [`${k}-rgb`, tripleta(hex)]]; }),
    ['t25-font-sans', pila(tokens.tipografia.sans)], ['t25-font-mono', pila(tokens.tipografia.mono)],
    ...constantes(tokens).filter(([k]) => k !== 'radius'),
  ];
  return [
    `/* ${MARCA} ${AVISO} */`,
    '/* La marca de turno25.com: sus fuentes, servidas por el propio sitio, y el :root con los nombres que usa el CSS de',
    '   plantilla/index.html (--or, --ink…). Cada nombre apunta a un token: la landing y la app salen de la misma paleta. */',
    '',
    ...caras.map((c) => `${c}\n`),
    `:root {\n${vars.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`,
  ].join('\n');
}

// ---------------------------------------------------------------- contraste WCAG
const luminancia = (hex) => {
  const c = rgbDe(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/**
 * Pares texto/fondo que emiten los tokens, con dónde se usan y el NIVEL que tienen que dar:
 *   texto      4,5:1 (AA para texto normal)
 *   grande     3:1, y solo se usa en texto grande de WCAG (24 px, o 19 px en negrita)
 *   contorno   3:1 (WCAG 1.4.11: un borde o un anillo de foco contra lo que tiene al lado)
 *   prohibido  la referencia de una regla: no se usa nunca, y la tabla lo declara
 * Un nombre de tema (`fg-1`) se resuelve en su tema; una referencia de paleta (`naranja.700`), tal cual.
 */
const PARES = [
  ['fg-1', 'bg-page', 'texto principal sobre papel', 'texto'], ['fg-1', 'bg-surface', 'texto en tarjeta', 'texto'],
  ['fg-2', 'bg-page', 'texto secundario', 'texto'], ['fg-2', 'bg-surface', 'texto secundario en tarjeta', 'texto'],
  ['fg-3', 'bg-page', 'texto sutil (etiquetas, nav, metadatos)', 'texto'], ['fg-3', 'bg-surface', 'texto sutil en tarjeta', 'texto'],
  ['fg-1', 'bg-subtle', 'texto sobre fondo apagado', 'texto'], ['fg-2', 'bg-subtle', 'texto secundario sobre fondo apagado', 'texto'],
  ['accent-fg', 'accent', 'botón primario (tinta sobre naranja)', 'texto'], ['accent-fg', 'accent-hover', 'botón primario en hover', 'texto'],
  ['accent-fg', 'accent-press', 'botón primario al presionar', 'texto'],
  ['accent-subtle-fg', 'accent-subtle', 'bloque de resultado', 'texto'], ['accent-subtle-fg', 'bg-surface', 'texto naranja sobre superficie', 'texto'],
  ['focus-ring', 'bg-page', 'anillo de foco sobre papel', 'contorno'], ['focus-ring', 'bg-surface', 'anillo de foco sobre tarjeta', 'contorno'],
  ['gris.0', 'accent', 'blanco sobre naranja (PROHIBIDO por la marca)', 'prohibido'],
];

/**
 * Los de la vitrina (turno25.com), con los nombres de su plantilla: se resuelven por `tokens.landing`, igual que los
 * escribe `cssLanding()`. Si un alias cambia de token, la tabla mide el color que de verdad sale en el CSS.
 */
const PARES_VITRINA = [
  ['or-titular', 'white', 'la palabra naranja del titular (42-80 px, 800)', 'grande'],
  ['or-ink', 'white', 'texto naranja sobre blanco', 'texto'], ['or-ink', 'paper', 'texto naranja sobre papel (Turnito)', 'texto'],
  ['or-ink', 'or-soft', 'ceja y resultado', 'texto'],
  ['slate', 'white', 'nav y etiquetas sobre blanco', 'texto'], ['slate', 'paper', 'nav y etiquetas sobre papel', 'texto'],
  ['muted', 'paper', 'texto apagado sobre papel', 'texto'], ['ink', 'or', 'tinta sobre el CTA', 'texto'],
  ['dark-texto', 'dark', 'texto sobre banda oscura', 'texto'], ['dark-muted', 'dark-card', 'texto apagado en tarjeta oscura', 'texto'],
  ['dark-etiqueta', 'dark-card', 'entregable y chips en tarjeta oscura', 'texto'],
  ['or-sobre-oscuro', 'dark', 'texto naranja en banda oscura', 'texto'], ['or-sobre-oscuro', 'dark-card', 'texto naranja en tarjeta oscura', 'texto'],
  ['or', 'dark-card', 'cifras naranjas del cierre (mono 700)', 'texto'],
  ['dark-tenue', 'dark', '«/05» del contador y cierre antes de iluminarse (32-118 px)', 'grande'],
  ['or', 'white', 'naranja 500 como texto sobre blanco (PROHIBIDO: va en --or-ink)', 'prohibido'],
];

/** `or-ink` → `naranja.800`, por el mismo camino que `cssLanding()`. Un alias que no existe es un error, no un gris. */
function deLanding(alias, tokens) {
  const ref = tokens.landing[alias];
  if (!ref || alias.startsWith('_')) throw new Error(`alias de la landing desconocido: «${alias}»`);
  return ref;
}

const UMBRAL = { texto: 4.5, grande: 3, contorno: 3 };
export const cumple = (f) => f.nivel === 'prohibido' || f.ratio >= UMBRAL[f.nivel];

export function filasDeContraste(tokens, pares = PARES, vitrina = PARES_VITRINA) {
  const filas = [];
  for (const nombre of ['claro', 'oscuro']) {
    const t = tema(tokens, nombre);
    const v = (ref) => t[ref] ?? resuelve(ref, tokens);
    for (const [fg, bg, uso, nivel] of pares) filas.push({ tema: nombre, fg, bg, uso, nivel, ratio: contraste(v(fg), v(bg)) });
    for (const [estado, p] of Object.entries(estados(tokens, nombre))) {
      filas.push({ tema: nombre, fg: `${estado}-texto`, bg: `${estado}-suave`, uso: `estado «${estado}»`, nivel: 'texto', ratio: contraste(p.texto, p.suave) });
    }
    const d = (ref) => v(tokens.shadcn[ref]);
    filas.push({ tema: nombre, fg: 'destructive-foreground', bg: 'destructive', uso: 'botón destructivo', nivel: 'texto', ratio: contraste(d('destructive-foreground'), d('destructive')) });
  }
  for (const [fg, bg, uso, nivel] of vitrina) {
    const [rf, rb] = [deLanding(fg, tokens), deLanding(bg, tokens)];
    filas.push({ tema: 'vitrina', fg: `--${fg} (${rf})`, bg: `--${bg} (${rb})`, uso, nivel, ratio: contraste(resuelve(rf, tokens), resuelve(rb, tokens)) });
  }
  return filas;
}

// ---------------------------------------------------------------- main
const cargaTokens = () => JSON.parse(readFileSync(join(raiz, FUENTE), 'utf8'));
const salidas = (tokens) => [[SALIDA_CSS, css(tokens)], [SALIDA_TS, ts(tokens)], [SALIDA_LANDING, cssLanding(tokens)]];
/** Las fuentes que copia a la landing: [origen, destino]. */
const copias = () => [...FUENTES.map((f) => f.archivo), ...LICENCIAS].map((n) => [join(FUENTES_APP, n), join(FUENTES_LANDING, n)]);

function comprueba(tokens) {
  let mal = 0;
  for (const [ruta, esperado] of salidas(tokens)) {
    const actual = existsSync(join(raiz, ruta)) ? readFileSync(join(raiz, ruta), 'utf8') : null;
    const ok = actual === esperado;
    if (!ok) mal++;
    console.log(`${ok ? '✓' : '✗'} ${ruta} ${ok ? 'coincide con su fuente' : 'NO coincide con la fuente: no se edita a mano, se regenera con `npm run marca:genera`'}`);
  }
  for (const [origen, destino] of copias()) {
    const ok = existsSync(join(raiz, destino)) && readFileSync(join(raiz, origen)).equals(readFileSync(join(raiz, destino)));
    if (!ok) mal++;
    console.log(`${ok ? '✓' : '✗'} ${destino} ${ok ? `idéntico a ${origen}` : `NO es la copia de ${origen}: se regenera con \`npm run marca:genera\``}`);
  }
  return mal === 0 ? 0 : 1;
}

function imprimeContraste(filas) {
  console.log('| tema | texto / fondo | uso | contraste | nivel | ¿cumple? |');
  console.log('|---|---|---|---|---|---|');
  for (const f of filas) {
    const veredicto = f.nivel === 'prohibido' ? 'prohibido, declarado' : cumple(f) ? 'sí' : 'NO';
    console.log(`| ${f.tema} | ${f.fg} / ${f.bg} | ${f.uso} | ${f.ratio.toFixed(2).replace('.', ',')}:1 | ${f.nivel} | ${veredicto} |`);
  }
  const malas = filas.filter((f) => !cumple(f));
  const prohibidas = filas.filter((f) => f.nivel === 'prohibido').length;
  console.log(malas.length ? `✗ ${malas.length} par(es) permitidos no llegan a su nivel` : `✓ ${filas.length - prohibidas} pares permitidos en su nivel; ${prohibidas} prohibidos, declarados`);
  return malas.length ? 1 : 0;
}

/**
 * La prueba de la prueba: un texto secundario en gris 400 (2,22:1 sobre papel) tiene que tumbar la tabla, y también
 * un alias de la landing que pasa a un token que no llega (`or-ink` en naranja 500: 2,14:1 sobre blanco).
 */
function pruebaContraste(tokens) {
  const sembrado = { ...tokens, temas: { ...tokens.temas, claro: { ...tokens.temas.claro, 'fg-2': 'gris.400' } } };
  const cae = filasDeContraste(sembrado).some((f) => f.tema === 'claro' && f.fg === 'fg-2' && !cumple(f));
  const alias = { ...tokens, landing: { ...tokens.landing, 'or-ink': 'naranja.500' } };
  const caeAlias = filasDeContraste(alias).some((f) => f.tema === 'vitrina' && f.fg.startsWith('--or-ink ') && !cumple(f));
  const limpio = filasDeContraste(tokens).every(cumple);
  console.log(`${cae ? '✓' : '✗'} siembra «fg-2 en gris.400» cazada por la tabla`);
  console.log(`${caeAlias ? '✓' : '✗'} siembra «--or-ink en naranja.500» (el alias que escribe el CSS de la landing) cazada por la tabla`);
  console.log(`${limpio ? '✓' : '✗'} los tokens de hoy, sin siembra, cumplen`);
  return cae && caeAlias && limpio ? 0 : 1;
}

const esPrincipal = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const tokens = cargaTokens();
  if (process.argv.includes('--comprueba')) process.exit(comprueba(tokens));
  if (process.argv.includes('--contraste')) process.exit(process.argv.includes('--prueba') ? pruebaContraste(tokens) : imprimeContraste(filasDeContraste(tokens)));
  for (const [ruta, texto] of salidas(tokens)) {
    mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
    writeFileSync(join(raiz, ruta), texto);
    console.log(`✓ escrito ${ruta}`);
  }
  mkdirSync(join(raiz, FUENTES_LANDING), { recursive: true });
  for (const [origen, destino] of copias()) copyFileSync(join(raiz, origen), join(raiz, destino));
  console.log(`✓ copiadas ${copias().length} fuentes y licencias a ${FUENTES_LANDING}/`);
}
