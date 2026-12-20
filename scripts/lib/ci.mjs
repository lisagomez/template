/**
 * El CI de GitHub Actions como PROYECCION del padron de gates (D-SS-8, decidida el 2026-10-22).
 *
 * El workflow no lleva la lista de gates: llama al mismo runner que `npm run validate`
 * (`corre-gates.mjs validate --sigue`), que la deriva de `.claude/gates.json` al correr. Lo que
 * se proyecta es lo que el padron y `package.json` ya dicen: el perfil, la version minima de
 * Node (`engines`), el tope de tiempo (la suma de los timeouts del perfil, con techo en `resto`) y los inactivos, que
 * van a la vista para que nadie lea el CI como cobertura que no hay.
 *
 * Se genera con `npm run proyecta:gates -- --ci github --salida .github/workflows/gates.yml` y
 * `verifica:gates` compara el archivo con la proyeccion: editarlo a mano pone el gate en rojo,
 * igual que con `GEMINI.md`. Cambiar las actions, el runner o esta funcion es un CDC (C1).
 *
 * Todo va fijado: las actions por SHA de commit (la etiqueta solo va de comentario), Node por
 * version exacta. El runner `ubuntu-24.04` es una etiqueta de version, no `latest`; GitHub
 * renueva la imagen cada semana y no deja fijarla por digest.
 *
 * Lo del sistema (CDC del 2026-11-15, PR #305): el video de Plano (spec 016) mide y vuelve a codificar con FFmpeg, y
 * rinde dentro de `unshare -rn`, sin red. La imagen del runner no trae FFmpeg y su AppArmor no deja crear espacios de
 * nombres sin privilegios (`kernel.apparmor_restrict_unprivileged_userns=1`, el valor de Ubuntu 24.04). FFmpeg sale
 * del archivo firmado de Ubuntu de la misma version que el runner, con la version que ese archivo tenga ese dia, como
 * la imagen: el log la imprime. El permiso de los espacios de nombres se abre solo en esta maquina desechable; sin el,
 * el render no corre (nunca corre con red), y sus pruebas caen.
 *
 * uv (CDC del 2026-12-20): `prueba:grafo` prepara sus entornos de Python con uv desde locks con hashes, y la imagen del
 * runner no lo trae (sin el, exit 127 en el CI del #448). Va solo en `resto`, que es donde corre ese gate: los shards de
 * `tools` no lo usan. Se instala con el pip de la imagen, como los locks del grafo: version exacta, la misma que en la
 * maquina del laboratorio, y el hash del wheel que publica PyPI (`--require-hashes`; otro archivo no se instala), sin
 * cache y en una carpeta propia (`--target`), sin tocar el Python del sistema. No va por una action: GitHub solo deja
 * correr `actions/checkout` y `actions/setup-node` en este repo (CDC del 2026-10-22), y la de uv que entro el
 * 2026-12-18 dejo el workflow sin arrancar (`startup_failure`). Python 3.12 lo pone la imagen; `valida.sh` lo pide.
 */
import { gatesDelPerfil, inactivos, MANIFIESTO } from './gates.mjs';

export const RUTA_GITHUB = '.github/workflows/gates.yml';

/**
 * `sombra`: cada PR corre el padrón ENTERO (en paralelo) y la selección solo se anota; un gate no seleccionado que
 * falla deja un aviso «falso verde del selector». `selectivo`: lo no seleccionado no corre y se reporta como tal.
 * Se pasa a `selectivo` con un CDC tras el periodo de sombra que decida el laboratorio (la propuesta: 2 semanas y
 * cero falsos verdes en 30 PR o más).
 */
export const MODO_CI = 'sombra';
/** Trabajos de `prueba:tools`. Con 4 se toca el piso de `tools/soporte-sap` (7,2 min); más no baja hasta partirla. */
export const TRABAJOS_TOOLS = 4;
/**
 * Techo de `resto`, en minutos (CDC del 2026-11-28). Cada gate ya se corta en su `timeout_s` (el más largo, `build`, a
 * los 30), así que la suma de todos (239) solo la alcanzaba un cuelgue FUERA de los gates (`apt-get`, `npm ci`, el
 * propio runner) o muchos gates al límite a la vez, y en un repo privado cada minuto de runner se cobra. Medido: 5:43 a
 * 5:54 con el repo público (4 vCPU) y 9:00 en privado (2 vCPU, #374). 45 deja pasar el peor gate solo más lo normal.
 */
export const TECHO_RESTO_MIN = 45;

/** Lo que las pruebas necesitan del sistema y la imagen del runner no trae. */
export const SISTEMA = {
  apt: ['ffmpeg'],
  sysctl: 'kernel.apparmor_restrict_unprivileged_userns=0',
  uv: '0.13.12',
  // El wheel manylinux x86_64 de uv 0.13.12 en PyPI (subido el 2026-12-01), el que pip elige en el runner.
  uvHash: 'sha256:b474962e22ab0a1ee00921698763df427e944c166e27b0699c7f87db4dc80f7a',
};

/** Comprobadas con `git ls-remote` el 2026-10-22: las etiquetas son ligeras y apuntan a estos commits. */
export const ACCIONES = {
  checkout: { uso: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', version: 'v7.0.1' },
  setupNode: { uso: 'actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1', version: 'v7.1.0' },
};
export const RUNNER = 'ubuntu-24.04';

/** `engines.node` (`>=26.13`) como version exacta: el CI prueba el minimo que el repo promete. */
export function nodeDelMinimo(engines) {
  const m = /^>=\s*(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(engines ?? '').trim());
  if (!m) throw new Error(`engines.node tiene que ser «>=X.Y»: es «${engines}»`);
  return `${m[1]}.${m[2]}.${m[3] ?? 0}`;
}

const comentario = (s) => s.replace(/\s+/g, ' ').trim();

const PASOS_DE_GATES = (nodo) => [
  `      - uses: ${ACCIONES.checkout.uso} # ${ACCIONES.checkout.version}`,
  '        # Historia completa: `prueba:analista`, `revisa:binarios`, `audita:fugas` y `verify:gobernanza` (que lee',
  '        # `origin/golden-sets`) leen blobs de la historia, y sin credenciales persistidas un clon parcial no podria',
  '        # traerlos despues. El checkout completo tarda ~5 s (corrida 45047019316): `blob:none` no compensa aqui.',
  '        with:',
  '          fetch-depth: 0',
  '          persist-credentials: false',
  `      - uses: ${ACCIONES.setupNode.uso} # ${ACCIONES.setupNode.version}`,
  '        with:',
  `          node-version: ${nodo}`,
  '          cache: npm',
  '      # FFmpeg del archivo de Ubuntu: el video de Plano (spec 016) mide y vuelve a codificar con el.',
  `      - run: sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends ${SISTEMA.apt.join(' ')} && ffmpeg -version | head -1`,
  '      # El render de Plano corre sin red, dentro de `unshare -rn`: en esta maquina desechable se deja crear',
  '      # espacios de nombres sin privilegios, que el AppArmor de Ubuntu 24.04 restringe.',
  `      - run: sudo sysctl -w ${SISTEMA.sysctl}`,
  '      - run: npm ci --no-audit --no-fund',
];

/**
 * El workflow, como texto. Puro: mismo padron y mismo package.json, mismo archivo.
 *
 * Cinco trabajos en paralelo tras `plan`: `resto` (todo el perfil menos `prueba:tools`, con el mismo runner que
 * `npm run validate`) y `tools` en 4 shards LPT. `veredicto` es el check que decide: verde solo si los dos lo son.
 * Cada noche y a mano corre todo (el postsubmit). En modo `sombra` cada PR corre todo y anota la seleccion.
 */
export function proyectaGithub(manifiesto, paquete, perfil = 'validate') {
  const gates = gatesDelPerfil(manifiesto, perfil);
  const tope = (g) => Math.ceil(g.reduce((s, x) => s + x.timeout_s, 0) / 60);
  const resto = gates.filter((g) => g.nombre !== 'prueba:tools');
  const tools = gates.filter((g) => g.nombre === 'prueba:tools');
  const nodo = nodeDelMinimo(paquete.engines?.node);
  const l = [
    `# ALTO: ARTEFACTO AUTOGENERADO desde ${MANIFIESTO} y package.json. No lo edites a mano.`,
    `# Se regenera con: npm run proyecta:gates -- --ci github --salida ${RUTA_GITHUB}`,
    '# `verifica:gates` lo compara con la proyeccion y se pone rojo si divergen. Cambiar las actions,',
    '# el runner o la proyeccion (scripts/lib/ci.mjs) es un CDC (C1).',
    '#',
    `# Corre el perfil \`${perfil}\` (${gates.length} gates activos) con el mismo runner que \`npm run ${perfil}\`, repartido en`,
    `# ${1 + TRABAJOS_TOOLS} trabajos en paralelo. Modo de seleccion: ${MODO_CI} (scripts/lib/ci.mjs).`,
    '# Inactivos declarados en el padron: NO se corren y NO cuentan como pasados.',
    ...inactivos(manifiesto).map((g) => `#   ${g.nombre}: ${comentario(g.motivo).split('. ')[0].replace(/\.$/, '')}.`),
    'name: gates',
    'on:',
    '  pull_request:',
    '    branches: [main]',
    // El postsubmit (el padron entero cada noche sobre main) solo tiene sentido si los PR seleccionan: en sombra cada
    // PR ya corre todo y la nocturna repetiria lo mismo (+1 263 min de runner al mes, medido con 42,1 por corrida).
    ...(MODO_CI === 'selectivo' ? [
      '  # El postsubmit: el padron entero cada noche sobre main, lo que la seleccion pudiera no haber visto.',
      '  schedule:',
      "    - cron: '23 5 * * *'",
    ] : []),
    '  workflow_dispatch:',
    'permissions:',
    '  contents: read',
    'concurrency:',
    '  group: gates-${{ github.ref }}',
    '  cancel-in-progress: true',
    'jobs:',
    '  plan:',
    `    runs-on: ${RUNNER}`,
    '    timeout-minutes: 10',
    '    outputs:',
    '      seleccion: ${{ steps.plan.outputs.seleccion }}',
    '      shards: ${{ steps.plan.outputs.shards }}',
    '    steps:',
    `      - uses: ${ACCIONES.checkout.uso} # ${ACCIONES.checkout.version}`,
    '        # Sin blobs de la historia: el plan solo necesita commits, arboles y el checkout.',
    '        with:',
    '          fetch-depth: 0',
    '          filter: blob:none',
    '          persist-credentials: false',
    `      - uses: ${ACCIONES.setupNode.uso} # ${ACCIONES.setupNode.version}`,
    '        with:',
    `          node-version: ${nodo}`,
    '      - id: plan',
    "        run: node scripts/ci/plan.mjs --github --base \"origin/${{ github.base_ref || 'main' }}\" ${{ github.event_name != 'pull_request' && '--todo' || '' }}",
    '  resto:',
    '    needs: plan',
    `    runs-on: ${RUNNER}`,
    '    # Cada gate ya se corta en el suyo; el techo para lo de fuera de los gates (TECHO_RESTO_MIN en scripts/lib/ci.mjs).',
    `    timeout-minutes: ${Math.min(tope(resto), TECHO_RESTO_MIN)}`,
    '    env:',
    '      SELECCION: ${{ needs.plan.outputs.seleccion }}',
    '    steps:',
    ...PASOS_DE_GATES(nodo),
    '      # uv para `prueba:grafo`: por pip, version exacta y hash del wheel, sin actions de terceros (scripts/lib/ci.mjs).',
    '      - run: |',
    '          d="$RUNNER_TEMP/uv"',
    `          echo 'uv==${SISTEMA.uv} --hash=${SISTEMA.uvHash}' > "$d.txt"`,
    '          python3 -m pip install --disable-pip-version-check --no-cache-dir --no-deps --only-binary :all: --require-hashes --target "$d" -r "$d.txt"',
    '          echo "$d/bin" >> "$GITHUB_PATH"',
    '          "$d/bin/uv" --version',
    `      - run: node scripts/corre-gates.mjs ${perfil} --sigue --excepto prueba:tools`,
    '  tools:',
    '    needs: plan',
    `    runs-on: ${RUNNER}`,
    `    timeout-minutes: ${tope(tools)}`,
    '    strategy:',
    '      fail-fast: false',
    '      matrix:',
    `        shard: [${Array.from({ length: TRABAJOS_TOOLS }, (_, i) => i + 1).join(', ')}]`,
    '    env:',
    '      SELECCION: ${{ needs.plan.outputs.seleccion }}',
    '      SHARDS: ${{ needs.plan.outputs.shards }}',
    '    steps:',
    ...PASOS_DE_GATES(nodo),
    '      - run: node scripts/prepara-gate.mjs',
    '      - run: node scripts/ci/corre-shard.mjs ${{ matrix.shard }}',
    '  veredicto:',
    '    needs: [plan, resto, tools]',
    '    if: always()',
    `    runs-on: ${RUNNER}`,
    '    timeout-minutes: 5',
    '    steps:',
    '      - run: test "${{ needs.resto.result }}" = success && test "${{ needs.tools.result }}" = success',
  ];
  return `${l.join('\n')}\n`;
}
