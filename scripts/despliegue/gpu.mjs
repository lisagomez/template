/**
 * La GPU del deploy (spec 010) y lo que la cola de vision exige para encenderla. Lo usa
 * `scripts/configura-deploy.mjs`; las siembras las corre `verify:gobernanza`.
 *
 * Se mide, no se supone, y cada camino dice por separado lo que le falta:
 *   - NVIDIA (el VPS): driver cargado, tarjeta en `nvidia-smi` y el runtime `nvidia` de Docker
 *     → perfil `ocr-gpu`.
 *   - AMD bajo WSL2 (medido el 2026-11-20 en una RX 9070 XT): `/dev/dxg`, la `libdxcore.so` de
 *     WSL y la `librocdxg.so` que monta el perfil (`OCR_ROCDXG_LIB`) → perfil `ocr-gpu-rocm`.
 *     Docker no necesita un runtime propio: el dispositivo pasa con `devices`.
 * AMD en Linux nativo (/dev/kfd) y NVIDIA bajo WSL no estan medidos: se dice, no se supone.
 *
 * Las funciones reciben el disco y los comandos inyectados para que las siembras corran sin
 * GPU, sin Docker y sin tocar la maquina.
 */

/** Un commit de Hugging Face: 40 hexadecimales. Una rama o una etiqueta se mueven. */
export const REVISION_HF = /^[0-9a-f]{40}$/;
const ALIAS = /(^|[-:@/])(latest|stable|current|default|head)$/i;
const DXCORE = '/usr/lib/wsl/lib/libdxcore.so';
const CUDA_WSL = '/usr/lib/wsl/lib/libcuda.so.1';

/**
 * @param {{ existe: (ruta: string) => boolean, lee: (ruta: string) => string,
 *   ejecuta: (cmd: string, args: string[]) => string, valores: Map<string, string> }} entorno
 */
export function mideGpu({ existe, lee, ejecuta, valores }) {
  const gpu = { presente: false, proveedor: null, perfil: null, nombre: null, vramMB: null, driver: null, runtimeDocker: false, motivo: '' };
  if (existe('/proc/driver/nvidia/version')) {
    gpu.proveedor = 'nvidia';
    gpu.perfil = 'ocr-gpu';
    gpu.driver = lee('/proc/driver/nvidia/version').split('\n')[0].trim();
    try {
      const salida = ejecuta('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits']).trim().split('\n')[0];
      const [nombre, vram] = salida.split(',').map((t) => t.trim());
      gpu.presente = true; gpu.nombre = nombre; gpu.vramMB = Number(vram) || null;
    } catch { gpu.motivo = 'hay driver pero nvidia-smi no responde'; return gpu; }
    try {
      gpu.runtimeDocker = ejecuta('docker', ['info', '--format', '{{json .Runtimes}}']).includes('nvidia');
      if (!gpu.runtimeDocker) gpu.motivo = 'la GPU existe pero Docker no la expone: instala el NVIDIA Container Toolkit';
    } catch { gpu.motivo = 'no pude preguntar a Docker por sus runtimes'; }
    return gpu;
  }
  if (!existe('/dev/dxg')) { gpu.motivo = 'sin driver NVIDIA cargado ni /dev/dxg de WSL'; return gpu; }
  if (existe(CUDA_WSL)) { gpu.motivo = 'WSL con una GPU NVIDIA: ese camino no esta medido (ni ocr-gpu ni ocr-gpu-rocm)'; return gpu; }
  const lib = valores.get('OCR_ROCDXG_LIB') ?? '';
  if (lib === '') {
    gpu.motivo = 'WSL con /dev/dxg pero sin OCR_ROCDXG_LIB: apunta a la librocdxg.so de rocdxg-roct 1.2.0 (se extrae sin root con dpkg-deb -x) para el perfil ocr-gpu-rocm';
    return gpu;
  }
  if (!existe(lib)) { gpu.motivo = `OCR_ROCDXG_LIB apunta a ${lib}, que no existe`; return gpu; }
  if (!existe(DXCORE)) { gpu.motivo = `falta ${DXCORE}: sin DXCore, ROCDXG no llega a la GPU`; return gpu; }
  gpu.presente = true;
  gpu.proveedor = 'amd-wsl';
  gpu.perfil = 'ocr-gpu-rocm';
  gpu.nombre = 'GPU por WSL (DXCore + ROCDXG)';
  try {
    ejecuta('docker', ['info', '--format', '{{.ServerVersion}}']);
    gpu.runtimeDocker = true;
  } catch { gpu.motivo = 'no pude preguntar a Docker'; }
  return gpu;
}

/** Lo que la cola de vision exige en `.env.production`. Devuelve problemas (bloquean) y avisos. */
export function revisaColaGpu(valores, gpu) {
  const problemas = [];
  const avisos = [];
  const modelo = valores.get('OCR_GPU_MODELO');
  if (!modelo) return { problemas, avisos };
  if (ALIAS.test(modelo)) problemas.push(`OCR_GPU_MODELO="${modelo}" es un alias autoactualizable: el modelo va pineado (C1).`);
  const revision = valores.get('OCR_GPU_REVISION') ?? '';
  if (!REVISION_HF.test(revision)) {
    problemas.push(`OCR_GPU_MODELO va sin OCR_GPU_REVISION fija${revision ? ` («${revision.slice(0, 12)}» no es un commit de 40 caracteres)` : ''}: ` +
      'un repo de Hugging Face sin revision sigue su rama main y los pesos cambian sin aviso (C1). Pon el commit exacto (el `sha` de huggingface.co/api/models/<repo>).');
  }
  if (!gpu.presente || !gpu.runtimeDocker) avisos.push(`OCR_GPU_MODELO esta puesto pero esta maquina no expone GPU a Docker (${gpu.motivo}): no levantes ningun perfil de GPU aqui.`);
  return { problemas, avisos };
}

// --- Siembras: cada chequeo se prueba con el caso malo antes de darlo por bueno -------------
const COMMIT = '2e85a62840ccac27daa451df36c736c4636b8628';
const maquina = (archivos, comandos = {}) => ({
  existe: (r) => r in archivos,
  lee: (r) => archivos[r] ?? '',
  ejecuta: (cmd) => { if (!(cmd in comandos)) throw new Error(`sin ${cmd}`); return comandos[cmd]; },
});
const NVIDIA = { '/proc/driver/nvidia/version': 'NVRM version: 570.0\n' };
const WSL_AMD = { '/dev/dxg': '', [DXCORE]: '', '/opt/rocdxg/librocdxg.so': '' };
const conLib = new Map([['OCR_ROCDXG_LIB', '/opt/rocdxg/librocdxg.so']]);

/** [nombre, maquina, valores, perfil esperado (o null), motivo que debe decir] */
export const SIEMBRAS_GPU = [
  ['NVIDIA con su runtime → ocr-gpu', maquina(NVIDIA, { 'nvidia-smi': 'RTX 4000, 20475', docker: '{"nvidia":{}}' }), new Map(), 'ocr-gpu', null],
  ['NVIDIA sin runtime en Docker → no se expone', maquina(NVIDIA, { 'nvidia-smi': 'RTX 4000, 20475', docker: '{"runc":{}}' }), new Map(), null, /NVIDIA Container Toolkit/],
  ['AMD en WSL con ROCDXG → ocr-gpu-rocm', maquina(WSL_AMD, { docker: '29.1.3' }), conLib, 'ocr-gpu-rocm', null],
  ['AMD en WSL sin OCR_ROCDXG_LIB → no se expone', maquina(WSL_AMD, { docker: '29.1.3' }), new Map(), null, /sin OCR_ROCDXG_LIB/],
  ['OCR_ROCDXG_LIB que no existe → no se expone', maquina({ '/dev/dxg': '', [DXCORE]: '' }, { docker: '29.1.3' }), conLib, null, /que no existe/],
  ['WSL con NVIDIA → no medido, no se finge AMD', maquina({ ...WSL_AMD, [CUDA_WSL]: '' }, { docker: '29.1.3' }), conLib, null, /no esta medido/],
  ['sin GPU → ninguna', maquina({}), new Map(), null, /ni \/dev\/dxg/],
];
const conGpu = { presente: true, runtimeDocker: true, motivo: '' };
/** [nombre, valores, problema que debe salir (o null si ninguno)] */
export const SIEMBRAS_COLA = [
  ['modelo sin revision → problema', new Map([['OCR_GPU_MODELO', 'zai-org/GLM-OCR']]), /sin OCR_GPU_REVISION fija/],
  ['revision «main» → problema', new Map([['OCR_GPU_MODELO', 'zai-org/GLM-OCR'], ['OCR_GPU_REVISION', 'main']]), /no es un commit de 40/],
  ['modelo con alias → problema', new Map([['OCR_GPU_MODELO', 'org/modelo:latest'], ['OCR_GPU_REVISION', COMMIT]]), /alias autoactualizable/],
  ['control: modelo y commit exactos → sin problemas', new Map([['OCR_GPU_MODELO', 'zai-org/GLM-OCR'], ['OCR_GPU_REVISION', COMMIT]]), null],
  ['control: sin modelo → sin problemas', new Map(), null],
];

/** Corre las siembras; devuelve las que no se comportan como deben. */
export function pruebaGpu() {
  const fallidas = [];
  for (const [nombre, m, valores, perfil, motivo] of SIEMBRAS_GPU) {
    const g = mideGpu({ ...m, valores });
    const expuesta = g.presente && g.runtimeDocker ? g.perfil : null;
    if (expuesta !== perfil || (motivo && !motivo.test(g.motivo))) fallidas.push(nombre);
  }
  for (const [nombre, valores, debe] of SIEMBRAS_COLA) {
    const { problemas } = revisaColaGpu(valores, conGpu);
    if (debe === null ? problemas.length > 0 : !problemas.some((p) => debe.test(p))) fallidas.push(nombre);
  }
  return fallidas;
}
