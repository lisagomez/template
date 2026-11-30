import type { Reunion, Transcripcion } from '../../../asesor-ventas/dist/index.js';

/** Una reunión de venta grabada, en el formato de `tools/asesor-ventas`, con el segmento de la cuenta si se sabe. */
export interface ReunionGrabada { readonly reunion: Reunion; readonly transcripcion: Transcripcion; readonly segmento?: string }
