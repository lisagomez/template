/**
 * Qué es un binario y qué es evidencia: un solo criterio para la línea base, el freno y el almacén de evidencia.
 *
 * Por extensión, no por contenido: la historia tiene decenas de miles de blobs y abrir cada uno para buscar un NUL
 * cuesta más que lo que mide. La lista sale de lo que `git diff --numstat` marca como binario en el árbol (medido el
 * 2026-11-24 sobre d199b790: png, jpg, mp4, webp, pdf, woff2, wav, onnx…) más las vecinas obvias.
 */
export const MIB = 1024 * 1024;

export const EXTENSIONES_BINARIAS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'ico', 'bmp', 'tif', 'tiff', 'heic',
  'mp4', 'webm', 'mov', 'mkv', 'm4a', 'mp3', 'wav', 'ogg', 'oga', 'opus', 'flac', 'aac',
  'pdf', 'zip', 'gz', 'tgz', 'xz', 'bz2', '7z', 'tar', 'jar',
  'woff', 'woff2', 'ttf', 'otf', 'eot',
  'wasm', 'onnx', 'bin', 'pt', 'npy', 'pyc', 'so', 'dylib', 'dll', 'exe',
  'sqlite', 'db', 'xlsx', 'xls', 'docx', 'pptx', 'odt', 'ods', 'pkl',
]);

const extension = (ruta) => (ruta.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();

export const esBinario = (ruta) => EXTENSIONES_BINARIAS.has(extension(ruta));

/** Las dos carpetas de evidencia de goals: lo que sale del árbol al almacén (fase 2 de la propuesta). */
export const CARPETAS_EVIDENCIA = ['docs/goals/', '.claude/goals/'];

export const esEvidencia = (ruta) => CARPETAS_EVIDENCIA.some((c) => ruta.startsWith(c)) && esBinario(ruta);
