/** Las imágenes que sube un negocio (spec 016, fase 5): firma, limpieza y variantes. Solo servidor (usa `node:crypto`). */
export { FORMATOS, MAXIMO_SUBIDA, formatoDe, metadatosDe, rechazoDe, type Formato, type Metadatos } from './firma.js';
export { ANCHOS, CALIDAD, huellaDe, preparaImagen, type CanalImagen, type FabricaImagen, type ImagenPreparada, type Preparacion, type Variante } from './prepara.js';
