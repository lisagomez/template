/**
 * La bitacora CDC, entera aunque viva en varios archivos.
 *
 * `BITACORA-CDC.md` es append-only y crecia sin techo (608 104 bytes, 181 entradas el 2026-11-24): quien la
 * abria para firmar o consultar el modelo pineado cargaba el registro entero. Desde ese dia las entradas de los
 * trimestres cerrados se MUEVEN byte a byte a `bitacora-cdc/<AAAA>-trimestre-<N>.md` y el archivo vigente queda con la
 * cabecera, el modelo pineado, el formato, un indice de lo rotado y las entradas del trimestre en curso, donde se
 * sigue anadiendo al final. Nada se edita ni se pierde, y eso no se promete: se comprueba.
 *
 *   - `textoCompleto` devuelve la bitacora como si nunca se hubiera rotado: la cabecera vigente sin la seccion
 *     del indice, y las entradas rotadas delante de las vigentes. En el commit de la rotacion es IDENTICA byte a
 *     byte al archivo original. Todo lector (6b de `verify:gobernanza`, routing, versiones, el analista) lee esto.
 *   - `revisaRotacion` es la no-perdida: cada archivo rotado conserva su huella (inmutable desde la rotacion) y la
 *     secuencia de entradas, rotadas + vigentes, empieza por los mismos bytes que tenia al rotar (huella `sha256:` en
 *     `bitacora-cdc/indice.json`). Borrar, editar o reordenar una entrada vieja, en cualquiera de los dos lados, es
 *     rojo; anadir una al final no.
 *   - `rota` es la rotacion misma, pura: la usa `scripts/gobernanza/rota-bitacora.mjs` y la prueban las siembras.
 *
 * Todas reciben `lee(rutaRelativa) -> string | null`: el disco por defecto, un `git show` para leer una foto
 * (el analista) o un mapa en memoria (las siembras).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BITACORA = '.claude/gobernanza/BITACORA-CDC.md';
export const DIR_ROTADOS = '.claude/gobernanza/bitacora-cdc';
export const INDICE = `${DIR_ROTADOS}/indice.json`;
/** El titulo de la seccion del indice en el archivo vigente. Va justo antes de `## Entradas`. */
export const TITULO_INDICE = '## Entradas rotadas (índice)';
const MARCA_APPEND_ONLY = /NO editar (las|los) anteriores/i;
const LINEA_ENTRADAS = /^##[ \t]+Entradas[ \t]*$/m;
// `2026-trimestre-3`, no la abreviatura de una letra y un digito: esa forma es la del identificador de un
// caso-trampa, y 3i de `verify:gobernanza` la prohibe en todo el arbol (lo cazo la primera rotacion).
const ARCHIVO_ROTADO = /^\d{4}-trimestre-[1-4]\.md$/;

const raizRepo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** La huella se guarda como `sha256:<hex>`, la forma de un ancla publica: `audita:secretos` caza 64 hex sueltos
 *  (estilo HCLOUD) y solo exceptua los que van tras `:`. Sin el prefijo, el indice pondria el auditor en rojo. */
export const huella = (contenido) => `sha256:${createHash('sha256').update(contenido).digest('hex')}`;
const bytes = (texto) => Buffer.byteLength(texto, 'utf8');
export const rutaRotado = (archivo) => `${DIR_ROTADOS}/${archivo}`;

/** El lector del disco, relativo a la raiz del repo. */
export function leeDisco(raiz = raizRepo) {
  return (rel) => (existsSync(join(raiz, rel)) ? readFileSync(join(raiz, rel), 'utf8') : null);
}
/** Los `.md` de la carpeta de rotados que hay en disco (para cazar un rotado que el indice no nombra). */
export function listaDisco(raiz = raizRepo) {
  return () => (existsSync(join(raiz, DIR_ROTADOS))
    ? readdirSync(join(raiz, DIR_ROTADOS)).filter((n) => n.endsWith('.md')).sort()
    : []);
}

/**
 * Parte un registro en `cabecera` (hasta la linea `## Entradas` incluida), `hueco` (lo que va de ahi a la primera
 * entrada) y `entradas` (cada una desde su `### ` hasta la siguiente, con sus lineas en blanco: unidas dan el
 * cuerpo exacto). null si no hay `## Entradas`.
 */
export function partes(texto) {
  const m = LINEA_ENTRADAS.exec(texto);
  if (!m) return null;
  let fin = m.index + m[0].length;
  if (texto[fin] === '\n') fin += 1;
  const cabecera = texto.slice(0, fin);
  const cuerpo = texto.slice(fin);
  const primera = cuerpo.search(/^### /m);
  if (primera === -1) return { cabecera, hueco: cuerpo, entradas: [] };
  return { cabecera, hueco: cuerpo.slice(0, primera), entradas: cuerpo.slice(primera).split(/(?=^### )/m) };
}

const tituloDe = (entrada) => entrada.slice(4).split('\n')[0].trim();
const fechaDe = (entrada) => entrada.slice(4, 14).match(/^\d{4}-\d{2}-\d{2}$/)?.[0] ?? null;
/** `2026-08-23` -> `2026-trimestre-3`. Se ordenan bien como texto: el ano va delante. */
export const trimestre = (fecha) => `${fecha.slice(0, 4)}-trimestre-${Math.floor((Number(fecha.slice(5, 7)) - 1) / 3) + 1}`;

/** La cabecera vigente sin la seccion del indice: lo que la cabecera era antes de la primera rotacion. */
function cabeceraSinIndice(cabecera) {
  const i = cabecera.indexOf(`\n${TITULO_INDICE}\n`);
  if (i === -1) return cabecera;
  const fin = cabecera.search(LINEA_ENTRADAS);
  return cabecera.slice(0, i + 1) + cabecera.slice(fin);
}

/** La seccion del indice que se inserta antes de `## Entradas`. Se GENERA de `indice.json`: no se edita a mano. */
export function seccionIndice(indice) {
  const filas = indice.archivos.map((a) =>
    `| ${a.trimestre} | [\`bitacora-cdc/${a.archivo}\`](bitacora-cdc/${a.archivo}) | ${a.entradas} | ${a.desde} | ${a.hasta} |`);
  return [
    TITULO_INDICE,
    '',
    'Las entradas de los trimestres cerrados se **movieron byte a byte** a `bitacora-cdc/`: ninguna se editó ni se',
    'perdió, y cada archivo rotado está cerrado (NO editar las anteriores, tampoco allí). Lo nuevo se sigue añadiendo',
    'al final de ESTE archivo. Los lectores leen la bitácora completa (`scripts/lib/bitacora.mjs`) y `verify:gobernanza`',
    'compara las huellas de `bitacora-cdc/indice.json`: borrar, editar o reordenar una entrada vieja la pone en rojo.',
    'Esta sección se genera desde ese índice (`node scripts/gobernanza/rota-bitacora.mjs`), no se edita a mano.',
    '',
    '| Trimestre | Archivo | Entradas | Desde | Hasta |',
    '|---|---|---|---|---|',
    ...filas,
    '',
    '',
  ].join('\n');
}

/** El encabezado de un archivo rotado: lo que es, de donde salio y que no se toca. */
function encabezadoRotado(a, rotacion) {
  return [
    `# Bitácora CDC — ${a.trimestre} (entradas rotadas)`,
    '',
    `> Las ${a.entradas} entradas de \`../BITACORA-CDC.md\` fechadas del ${a.desde} al ${a.hasta}, **movidas byte a byte**`,
    `> y en su orden original el ${rotacion.fecha} (rotación sobre \`${rotacion.base}\`). Registro **append-only y cerrado**:`,
    '> NO editar las anteriores ni añadir aquí; lo nuevo va al final de `../BITACORA-CDC.md`. La huella de este archivo',
    '> está en `indice.json` y `verify:gobernanza` la compara en cada pasada.',
    '',
    '## Entradas',
    '',
    '',
  ].join('\n');
}

/** El indice de rotados, o null si nunca se roto. Lanza si existe y no es JSON: no poder leerlo no es «sin rotar». */
export function leeIndice(lee) {
  const crudo = lee(INDICE);
  if (crudo === null) return null;
  const indice = JSON.parse(crudo);
  if (!Array.isArray(indice.archivos) || !Array.isArray(indice.rotaciones)) {
    throw new Error(`${INDICE} no declara \`archivos\` y \`rotaciones\``);
  }
  return indice;
}

/**
 * La bitacora completa: cabecera vigente sin el indice + hueco + entradas rotadas (en el orden del indice) +
 * entradas vigentes. null si no existe `BITACORA-CDC.md`. Lanza si el indice nombra un rotado que no esta o que
 * perdio su `## Entradas`: devolver la bitacora sin el seria perder entradas en silencio.
 */
export function textoCompleto(lee = leeDisco()) {
  const vigente = lee(BITACORA);
  if (vigente === null) return null;
  const indice = leeIndice(lee);
  if (indice === null) return vigente;
  const p = partes(vigente);
  if (p === null) return vigente; // sin `## Entradas`: lo dice 6b, que es quien lo exige
  const rotadas = indice.archivos.flatMap((a) => {
    const texto = lee(rutaRotado(a.archivo));
    if (texto === null) throw new Error(`falta ${rutaRotado(a.archivo)}, que el indice nombra`);
    const pr = partes(texto);
    if (pr === null) throw new Error(`${rutaRotado(a.archivo)} perdio su \`## Entradas\``);
    return pr.entradas;
  });
  return cabeceraSinIndice(p.cabecera) + p.hueco + rotadas.join('') + p.entradas.join('');
}

/** La secuencia de entradas completa (rotadas + vigentes), tal cual. */
function secuencia(lee) {
  const completo = textoCompleto(lee);
  const p = completo === null ? null : partes(completo);
  return p === null ? null : p.entradas;
}

/**
 * La no-perdida. Devuelve la lista de fallos (vacia = en verde). `lista()` da los `.md` de la carpeta de rotados.
 */
export function revisaRotacion(lee = leeDisco(), lista = listaDisco()) {
  const fallos = [];
  let indice;
  try {
    indice = leeIndice(lee);
  } catch (e) {
    return [`${INDICE} no se puede leer (${e.message})`];
  }
  const enDisco = lista();
  if (indice === null) {
    return enDisco.length ? [`hay rotados (${enDisco.join(', ')}) y no hay ${INDICE}: nadie los lee`] : [];
  }
  const nombrados = new Set(indice.archivos.map((a) => a.archivo));
  for (const huerfano of enDisco.filter((n) => !nombrados.has(n))) {
    fallos.push(`${rutaRotado(huerfano)} no esta en el indice: sus entradas no las lee nadie`);
  }
  for (const a of indice.archivos) {
    const ruta = rutaRotado(a.archivo);
    const texto = lee(ruta);
    if (!ARCHIVO_ROTADO.test(a.archivo)) fallos.push(`${a.archivo}: nombre fuera de forma (AAAA-trimestre-N.md)`);
    if (texto === null) { fallos.push(`falta ${ruta}`); continue; }
    if (huella(texto) !== a.huella) fallos.push(`${ruta} cambio desde la rotacion (huella distinta): un rotado es inmutable`);
    if (!MARCA_APPEND_ONLY.test(texto)) fallos.push(`${ruta} perdio la marca append-only`);
    const pr = partes(texto);
    if (pr === null) fallos.push(`${ruta} perdio su \`## Entradas\``);
    else if (pr.entradas.length !== a.entradas) fallos.push(`${ruta}: ${pr.entradas.length} entradas, el indice dice ${a.entradas}`);
  }
  const vigente = lee(BITACORA);
  if (vigente === null) return [...fallos, `falta ${BITACORA}`];
  if (!vigente.includes(seccionIndice(indice))) {
    fallos.push(`el indice de ${BITACORA} no coincide con ${INDICE} (se genera con scripts/gobernanza/rota-bitacora.mjs)`);
  }
  let entradas;
  try {
    entradas = secuencia(lee);
  } catch (e) {
    return [...fallos, e.message];
  }
  if (entradas === null) return [...fallos, `${BITACORA} perdio su \`## Entradas\``];
  const todo = Buffer.from(entradas.join(''), 'utf8');
  for (const r of indice.rotaciones) {
    const s = r.secuencia;
    if (entradas.length < s.entradas || todo.length < s.bytes
      || huella(todo.subarray(0, s.bytes)) !== s.huella) {
      fallos.push(`las ${s.entradas} entradas que habia al rotar el ${r.fecha} ya no son los mismos bytes `
        + 'en el mismo orden: se borro, edito o reordeno una entrada vieja');
    }
  }
  return fallos;
}

/**
 * La rotacion, pura. Mueve al principio de la secuencia las entradas de trimestres <= `hasta` (contiguas desde
 * la primera vigente: la primera de un trimestre posterior corta, y lo que venga detras se queda aunque sea
 * viejo). Un trimestre ya rotado no se reabre. Devuelve los archivos a escribir, o lanza.
 *
 * @param {(rel: string) => string | null} lee  el estado actual
 * @param {{hasta: string, fecha: string, base: string}} opciones
 * @returns {{escribe: Record<string, string>, movidas: number, quedan: number}}
 */
export function rota(lee, { hasta, fecha, base }) {
  const antes = textoCompleto(lee);
  if (antes === null) throw new Error(`falta ${BITACORA}`);
  const indice = leeIndice(lee) ?? {
    _comentario: 'Huellas de la bitacora CDC rotada. Lo escribe scripts/gobernanza/rota-bitacora.mjs y lo comprueba verify:gobernanza (scripts/lib/bitacora.mjs): no se edita a mano.',
    rotaciones: [],
    archivos: [],
  };
  const p = partes(lee(BITACORA));
  const grupos = [];
  let i = 0;
  for (; i < p.entradas.length; i++) {
    const f = fechaDe(p.entradas[i]);
    if (f === null || trimestre(f) > hasta) break;
    const t = trimestre(f);
    if (grupos.at(-1)?.trimestre !== t) grupos.push({ trimestre: t, entradas: [] });
    grupos.at(-1).entradas.push(p.entradas[i]);
  }
  if (grupos.length === 0) throw new Error(`no hay entradas de ${hasta} o antes al principio de la vigente`);
  const ya = new Set(indice.archivos.map((a) => a.trimestre));
  const vistos = new Set();
  for (const g of grupos) {
    if (ya.has(g.trimestre)) throw new Error(`${g.trimestre} ya esta rotado y cerrado: su entrada tardia se queda en la vigente`);
    if (vistos.has(g.trimestre)) throw new Error(`${g.trimestre} aparece en dos tramos no contiguos: rotarlo reordenaria entradas`);
    vistos.add(g.trimestre);
  }
  const previas = secuencia(lee);
  const todo = previas.join('');
  const rotacion = {
    fecha,
    base,
    secuencia: { entradas: previas.length, bytes: bytes(todo), huella: huella(todo) },
    archivos: grupos.map((g) => `${g.trimestre}.md`),
  };
  const escribe = {};
  for (const g of grupos) {
    const fechas = g.entradas.map(fechaDe).sort();
    const a = { trimestre: g.trimestre, archivo: `${g.trimestre}.md`, entradas: g.entradas.length, desde: fechas[0], hasta: fechas.at(-1) };
    const texto = encabezadoRotado(a, rotacion) + g.entradas.join('');
    escribe[rutaRotado(a.archivo)] = texto;
    indice.archivos.push({ ...a, primera: tituloDe(g.entradas[0]), ultima: tituloDe(g.entradas.at(-1)), bytes: bytes(texto), huella: huella(texto) });
  }
  indice.rotaciones.push(rotacion);
  const cabecera = cabeceraSinIndice(p.cabecera);
  const corte = cabecera.search(LINEA_ENTRADAS);
  escribe[BITACORA] = cabecera.slice(0, corte) + seccionIndice(indice) + cabecera.slice(corte) + p.hueco + p.entradas.slice(i).join('');
  escribe[INDICE] = `${JSON.stringify(indice, null, 2)}\n`;
  // La prueba de que no se perdio nada, antes de que se escriba un byte: lo rotado se lee igual que lo de antes.
  const despues = (rel) => (rel in escribe ? escribe[rel] : lee(rel));
  if (textoCompleto(despues) !== antes) throw new Error('la bitacora completa no seria identica tras rotar: no se escribe nada');
  const nuevos = Object.keys(escribe).filter((r) => r.startsWith(`${DIR_ROTADOS}/`) && r.endsWith('.md')).map((r) => r.slice(DIR_ROTADOS.length + 1));
  const fallos = revisaRotacion(despues, () => [...new Set([...indice.archivos.map((a) => a.archivo), ...nuevos])].sort());
  if (fallos.length) throw new Error(`la rotacion no pasaria su propia comprobacion: ${fallos.join(' | ')}`);
  return { escribe, movidas: i, quedan: p.entradas.length - i };
}

// --- La prueba de la prueba ------------------------------------------------------------------
// Un registro minimo, rotado en memoria, y lo que la no-perdida tiene que ver en el. Las corre
// `verify:gobernanza` en cada pasada: una comprobacion que deja de cazar una entrada borrada se pone roja sola.

const REGISTRO = [
  '# R\n\n> Append-only. NO editar las anteriores.\n\n## Formato\n\n### <fecha> — plantilla\n\n---\n\n## Entradas\n\n',
  '### 2026-08-30 — la primera, que se rota — radio: menor\n- **Aprobado por**: **lisagomez**\n\n',
  '### 2026-09-02 — la segunda, que se rota — radio: menor\n- **Aprobado por**: **lisagomez**\n\n',
  '### 2026-09-01 — tardia del mismo trimestre, que se rota — radio: menor\n- **Aprobado por**: **lisagomez**\n\n',
  '### 2026-10-02 — la vigente — radio: menor\n- **Aprobado por**: **lisagomez**\n\n',
  '### 2026-09-30 — vieja detras de una nueva: se queda — radio: menor\n- **Aprobado por**: **lisagomez**\n',
].join('');
const ROTADO = rutaRotado('2026-trimestre-3.md');
const cambia = (ruta, de, a) => (m) => { m[ruta] = m[ruta].replace(de, a); };

/** [nombre, mutacion del mapa, cuantos fallos espera: 0 o «al menos 1»] */
export const SIEMBRAS_ROTACION = [
  ['control: sin tocar nada', () => {}, 0],
  ['control: una entrada nueva al final de la vigente', (m) => { m[BITACORA] += '\n### 2026-11-24 — nueva — radio: menor\n- **Aprobado por**: **lisagomez**\n'; }, 0],
  ['borrar una entrada rotada', cambia(ROTADO, /### 2026-09-02[^]*?(?=### )/, ''), 1],
  ['editar un byte de una entrada rotada', cambia(ROTADO, 'la segunda', 'la Segunda'), 1],
  ['borrar el archivo rotado', (m) => { delete m[ROTADO]; }, 1],
  ['editar una entrada vigente anterior a la rotacion', cambia(BITACORA, 'la vigente', 'la vigente, retocada'), 1],
  ['borrar una entrada vigente anterior a la rotacion', cambia(BITACORA, /### 2026-10-02[^]*?(?=### )/, ''), 1],
  ['devolver una entrada rotada a la vigente', (m) => {
    const e = m[ROTADO].match(/### 2026-09-01[^]*$/)[0];
    m[ROTADO] = m[ROTADO].replace(e, '');
    m[BITACORA] = m[BITACORA].replace('### 2026-10-02', `${e}### 2026-10-02`);
  }, 1],
  ['un rotado que el indice no nombra', (m) => { m[rutaRotado('2026-trimestre-2.md')] = '# x\nNO editar las anteriores\n## Entradas\n\n### 2026-05-01 — x\n'; }, 1],
  ['el indice de la vigente editado a mano', cambia(BITACORA, '| 3 |', '| 4 |'), 1],
  ['borrar indice.json con rotados en disco', (m) => { delete m[INDICE]; }, 1],
];

/** Rota el registro minimo y corre las siembras; devuelve las que no se comportan como deben. */
export function pruebaRotacion() {
  const base = { [BITACORA]: REGISTRO };
  let rotado;
  try {
    rotado = { ...base, ...rota((r) => base[r] ?? null, { hasta: '2026-trimestre-3', fecha: '2026-11-24', base: 'siembra' }).escribe };
  } catch (e) {
    return [`la rotacion del registro minimo fallo: ${e.message}`];
  }
  const malas = [];
  if (textoCompleto((r) => rotado[r] ?? null) !== REGISTRO) malas.push('control: la bitacora completa no es identica a la original');
  if (partes(rotado[BITACORA]).entradas.length !== 2) malas.push('control: la entrada vieja detras de una nueva no se quedo en la vigente');
  for (const [nombre, muta, espera] of SIEMBRAS_ROTACION) {
    const m = { ...rotado };
    muta(m);
    const lista = () => Object.keys(m).filter((r) => r.startsWith(`${DIR_ROTADOS}/`) && r.endsWith('.md')).map((r) => r.slice(DIR_ROTADOS.length + 1)).sort();
    const fallos = revisaRotacion((r) => m[r] ?? null, lista);
    if (espera === 0 ? fallos.length !== 0 : fallos.length === 0) malas.push(nombre);
  }
  return malas;
}
