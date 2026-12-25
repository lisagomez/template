/**
 * La ruta `/goal` pasa por la spec (constitucion, art. 2: «la spec manda»).
 *
 * `/goal-compiler` escribe el `spec.md` de cada goal en `docs/goals/`, fuera del protocolo de `.claude/specs/`.
 * El 2026-12-25 se midio lo que eso dejo: de 28 specs de goal, 7 citaban una spec del protocolo y ninguna la
 * declaraba como suya; el servicio del grafo (#448) se construyo sin que la spec 004 se enterara, y la 004 siguio
 * diciendo durante tres meses que su PRP no estaba aprobado. Desde entonces cada spec de goal declara la suya en la
 * cabecera, antes de la primera seccion, en UNA linea:
 *
 *   > **Spec**: `.claude/specs/NNN-<nombre>/`          (una o varias; el QUE vive ahi)
 *   > **Spec**: no aplica — <motivo>                   (el goal no anade ni cambia comportamiento)
 *
 * Puro: recibe textos y el conjunto de specs que existen; quien lee el disco es `verifica-specs.mjs`.
 */

/**
 * Una spec de goal se reconoce por su titulo, el de la plantilla A de `/goal-compiler` («# <nombre> — Spec»), con
 * las dos variantes medidas en `docs/goals/` el 2026-12-25: «— Spec del goal» y «<frase>. Spec».
 */
const TITULO_GOAL = /^# .+(?: —|\.) Spec(?: del goal)?\s*$/;
const LINEA_SPEC = /^>\s*\*\*Spec\*\*:\s*(.*)$/m;
const RUTA_SPEC = /\.claude\/specs\/(\d{3}-[a-z0-9]+(?:-[a-z0-9]+)*)/g;
const NO_APLICA = /^no aplica\s*[—–-]\s*(.+)$/i;
/** Un motivo es una frase, no una etiqueta: «refactor» no explica por que no hay QUE que fijar. */
const MOTIVO_MINIMO = 20;

export function esSpecDeGoal(texto) {
  return TITULO_GOAL.test(texto.split('\n', 1)[0]);
}

/** La linea `**Spec**:` de la cabecera, o null. La cabecera acaba en la primera seccion `## `. */
function lineaSpec(texto) {
  const cabecera = texto.split(/^##\s/m)[0];
  return LINEA_SPEC.exec(cabecera)?.[1].trim() ?? null;
}

/** Devuelve null si la spec de goal declara bien su spec, o el problema en una frase. */
export function revisaGoal(texto, specs) {
  const valor = lineaSpec(texto);
  if (valor === null) return 'sin la línea «> **Spec**:» en la cabecera';
  const noAplica = NO_APLICA.exec(valor);
  if (noAplica) {
    return noAplica[1].trim().length >= MOTIVO_MINIMO ? null : '«no aplica» sin un motivo que se pueda leer';
  }
  const citadas = [...valor.matchAll(RUTA_SPEC)].map(([, carpeta]) => carpeta);
  if (citadas.length === 0) return '«**Spec**:» no nombra ninguna `.claude/specs/NNN-<nombre>/`';
  const faltan = citadas.filter((carpeta) => !specs.has(carpeta));
  return faltan.length ? `nombra una spec que no existe: ${faltan.join(', ')}` : null;
}

/** El motivo, si la spec de goal se declara «no aplica»; si no, null. */
export function motivoNoAplica(texto) {
  const valor = lineaSpec(texto);
  return valor === null ? null : (NO_APLICA.exec(valor)?.[1].trim() ?? null);
}

// --- Siembras: lo que la comprobacion tiene que ver, y lo que no ---------------------------------
// Las corre `verifica-specs.mjs` en cada pasada: si una deja de cazarse, el gate cae con su nombre.
const EXISTEN = new Set(['004-grafo-de-conocimiento', '019-plataforma-t25']);
const goal = (cabecera, cuerpo = '') =>
  `# Un goal de prueba — Spec\n\n> Compilado con \`/goal-compiler\`.\n${cabecera}\n\n## MISIÓN\n\nAlgo.\n${cuerpo}`;

const SIEMBRAS = [
  ['sin la línea de spec', goal(''), true],
  ['una spec que no existe', goal('> **Spec**: `.claude/specs/099-no-existe/`'), true],
  ['una de dos specs no existe', goal('> **Spec**: `.claude/specs/004-grafo-de-conocimiento/` y `.claude/specs/098-tampoco/`'), true],
  ['la línea sin ruta', goal('> **Spec**: la del grafo'), true],
  ['«no aplica» sin motivo', goal('> **Spec**: no aplica — refactor'), true],
  ['la línea fuera de la cabecera', goal('', '\n> **Spec**: `.claude/specs/004-grafo-de-conocimiento/`\n'), true],
  ['control: una spec que existe', goal('> **Spec**: `.claude/specs/004-grafo-de-conocimiento/` (la extiende)'), false],
  ['control: dos specs que existen', goal('> **Spec**: `.claude/specs/004-grafo-de-conocimiento/` y `.claude/specs/019-plataforma-t25/`'), false],
  ['control: «no aplica» con motivo', goal('> **Spec**: no aplica — optimiza el repo sin quitar ni cambiar ninguna función'), false],
];

/** Corre las siembras; devuelve los nombres de las que no se ven como deben. */
export function pruebaGoalsConSpec() {
  const fallan = SIEMBRAS.filter(([, texto, conProblema]) => (revisaGoal(texto, EXISTEN) !== null) !== conProblema);
  if (esSpecDeGoal('# Reporte del goal grafo-servicio\n')) fallan.push(['control: un reporte no es spec de goal']);
  if (!esSpecDeGoal('# Calendario: el motor de agenda — Spec\n')) fallan.push(['el título de la plantilla A sí lo es']);
  if (!esSpecDeGoal('# El grafo traído a la casa — Spec del goal\n')) fallan.push(['«— Spec del goal» también lo es']);
  if (!esSpecDeGoal('# Una marca y un banco de motores. Spec\n')) fallan.push(['«<frase>. Spec» también lo es']);
  if (esSpecDeGoal('# Specs del protocolo — Specs\n')) fallan.push(['control: «Specs» no es el título de un goal']);
  return fallan.map(([nombre]) => nombre);
}
