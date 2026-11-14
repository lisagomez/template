/**
 * El almacén de landings (`@tu-scope/landing-nicho/almacen`): el puerto, el adaptador de archivo del laboratorio y
 * el de Supabase, que corre con la sesión del usuario y el RLS por membresía (sin `service_role`).
 */
export * from './puerto.js';
export { almacenArchivo, idDeOrigen } from './archivo.js';
export { almacenSupabase, type ClienteRpc, type ErrorRpc, type OpcionesSupabase } from './supabase.js';
export { permisosDeArchivo, puedeApagar, puedeEncender, puedeFijarTope, serviciosArchivo } from './servicios-archivo.js';
export { accesoDe, accesosArchivo, archivoDeAcceso, hayLaboratorio, puedeOtorgar, puedeRetirar, reclamaLaboratorio, type ArchivoDeAcceso, type EstadoAcceso } from './acceso.js';
export { agentesArchivo, entradaArchivo, puedeEmitir, puedeRevocar } from './agentes-archivo.js';
