/**
 * Los dos campos fijos que el render pone en todo formulario, y que no son datos del negocio: la casilla del aviso de
 * privacidad (el consentimiento) y el campo trampa contra bots. Viven aparte, sin dependencias, porque los usan el
 * render, la lectura del envío y el Supervisor.
 */
export const CAMPO_CASILLA = 'acepto_aviso';
export const VALOR_CASILLA = 'si';
export const CAMPO_TRAMPA = 'pagina_web';
