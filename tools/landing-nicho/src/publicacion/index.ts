/**
 * La publicación (`@tu-scope/landing-nicho/publicacion`): el puerto de dominios y publicaciones, las reglas que se
 * revisan antes de publicar, el armado del sitio de un dominio (una foto entera que se cambia de un golpe), el
 * adaptador de archivo del laboratorio y el de la base, con su rol dedicado `lp_publicador`. Ninguno usa `service_role`.
 */
export * from './puerto.js';
export { revisaPublicacion, promesasDe, type Candidata, type ContextoPublicacion } from './reglas.js';
export { armaSitio, activaFoto, type ArchivoPublicado, type PaginaDelSitio } from './sitio.js';
export { publicacionArchivo } from './archivo.js';
export { publicacionPostgres, type Consulta } from './postgres.js';
