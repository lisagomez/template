/** Los chequeos del departamento, por nombre, y lo que no se puede apagar ni con firma (límite de C5). */
import type { Chequeo } from '../../../trio/dist/index.js';
import { accesibilidad, giroRegulado, imagenesConProcedencia, movilSinDesborde, presupuestoDePeso, seoCompleto } from './calidad.js';
import {
  camposMinimos, contrasteAa, cspPresente, ctaEnPrimeraPantalla, formularioConAviso, marcaConfirmada, paginaPedida, promesaDelAnuncio, reglasDurasDeMarca,
  sinDatosPersonales, sinHuellasAjenas, sinInyeccion, sinRastreadores, unaAccionPrincipal,
} from './forma.js';
import { loProhibido } from './prohibido.js';
import { claimsAprobados, libresSinPromesa, precioConfirmado, pruebaConFuente, sinCifrasDeEjemplo, sinPatronesOscuros, textosConProcedencia } from './promesas.js';

export const CHEQUEOS: Readonly<Record<string, Chequeo>> = {
  claims_aprobados: claimsAprobados, textos_con_procedencia: textosConProcedencia, libres_sin_promesa: libresSinPromesa,
  precio_confirmado: precioConfirmado, prueba_con_fuente: pruebaConFuente, sin_cifras_de_ejemplo: sinCifrasDeEjemplo, sin_patrones_oscuros: sinPatronesOscuros,
  marca_confirmada: marcaConfirmada, reglas_duras_de_marca: reglasDurasDeMarca, lo_prohibido: loProhibido, contraste_aa: contrasteAa, sin_huellas_ajenas: sinHuellasAjenas,
  una_accion_principal: unaAccionPrincipal, cta_en_primera_pantalla: ctaEnPrimeraPantalla, promesa_del_anuncio: promesaDelAnuncio, pagina_pedida: paginaPedida,
  formulario_con_aviso: formularioConAviso, campos_minimos: camposMinimos, sin_rastreadores: sinRastreadores, sin_datos_personales: sinDatosPersonales,
  sin_inyeccion: sinInyeccion, csp_presente: cspPresente, presupuesto_de_peso: presupuestoDePeso, movil_sin_desborde: movilSinDesborde,
  accesibilidad, seo_completo: seoCompleto, imagenes_con_procedencia: imagenesConProcedencia, giro_regulado: giroRegulado,
};

/** Lo que dañaría a quien no firmó. Quitarlas del archivo de reglas impide arrancar. */
export const INFIRMABLES = [
  'claims_aprobados', 'textos_con_procedencia', 'libres_sin_promesa', 'prueba_con_fuente', 'sin_cifras_de_ejemplo', 'sin_patrones_oscuros',
  'formulario_con_aviso', 'campos_minimos', 'sin_rastreadores', 'sin_datos_personales', 'precio_confirmado', 'giro_regulado',
] as const;

export const EXIGIDAS = { landing: INFIRMABLES };

export * from './lector.js';
export { formas, vetadasEn } from './prohibido.js';
export { PRESUPUESTO } from './calidad.js';
