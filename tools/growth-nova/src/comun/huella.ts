/**
 * Huellas: sha256 del JSON canónico de la plataforma (`canonico`, que acepta flotantes) o del texto tal cual. Van con
 * el prefijo `sha256:`, que es la forma que `audita:secretos` reconoce como huella pública y no como secreto.
 */
import { canonico, sha256 } from '../../../plataforma/dist/index.js';

export const huella = (v: unknown): string => `sha256:${sha256(canonico(v))}`;
export const huellaTexto = (t: string): string => `sha256:${sha256(t)}`;
/** Para mostrar: los primeros 12 hex. La comparación siempre es con la huella entera. */
export const corta = (h: string): string => h.replace(/^sha256:/, '').slice(0, 12);
