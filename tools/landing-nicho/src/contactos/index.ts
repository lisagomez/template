/**
 * Los contactos del formulario (`@tu-scope/landing-nicho/contactos`): el puerto, la lectura de un envío, los límites,
 * la hoja CSV, el adaptador de archivo del laboratorio y los de la base (la recepción con su rol dedicado, detrás del
 * gate de la captura real, y el panel con la sesión del usuario y el RLS por membresía). Ninguno usa `service_role`.
 */
export * from './puerto.js';
export * from './gate.js';
export { leeEnvio, utmDe, TOPE_BYTES, type Lectura, type CampoDeclarado, type CampoFormulario } from './envio.js';
export * from './campos.js';
export { creaLimites, type Limites } from './limites.js';
export { aCsv } from './csv.js';
export { contactosArchivo, type ContactosDeArchivo, type EstadoDeVersion, type OpcionesArchivo } from './archivo.js';
export { recepcionPostgres, type Consulta } from './postgres.js';
export { contactosSupabase } from './supabase.js';
