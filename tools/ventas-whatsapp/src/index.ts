/**
 * @tu-scope/ventas-whatsapp — el vendedor con IA en WhatsApp para pymes (fases 0-3). Núcleo sin
 * dependencias: el almacén, el transporte a Meta, el procesador de pagos y el modelo se inyectan.
 *
 *   import { creaVendedor } from '@tu-scope/ventas-whatsapp'
 *   import { creaMetaSimulada } from '@tu-scope/ventas-whatsapp/simulador'
 *   import { creaCircuito } from '@tu-scope/ventas-whatsapp/laboratorio'
 */
export * from './comun/base.js';
export * from './modelo.js';
export * from './meta/firma.js';
export * from './meta/webhook.js';
export * from './meta/mensajes.js';
export * from './meta/tarifas.js';
export * from './meta/guarda.js';
export * from './meta/graph.js';
export * from './meta/bsp-http.js';
export * from './meta/cronometro.js';
export * from './almacen/almacen.js';
export * from './agente/a2a-modelo.js';
export * from './agente/barreras.js';
export * from './agente/modelos.js';
export * from './agente/orquestador.js';
export * from './agente/optimizacion.js';
export * from './agente/frontera.js';
export * from './agente/conversacion.js';
export * from './agente/plantillas.js';
export * from './agente/vista-modelo.js';
export * from './agente/temas.js';
export * from './dominios/catalogo.js';
export * from './dominios/pedidos.js';
export * from './dominios/pagos.js';
export * from './dominios/citas.js';
export * from './dominios/soporte.js';
export * from './dominios/ventas.js';
export * from './dominios/numeros.js';
export * from './atribucion/dominio.js';
export * from './atribucion/tablero.js';
export * from './flows/cifrado.js';
export * from './flows/token.js';
export * from './flows/endpoint.js';
export * from './trazabilidad/cadena.js';
export * from './bsp/alta.js';
export * from './custodio/cifrado.js';
export * from './custodio/custodio.js';
export * from './custodio/http.js';
export * from './bsp/liga.js';
export * from './bsp/facturacion.js';
export * from './vendedor.js';
export * from './agencia/vigilancia.js';
export * from './agencia/encendido.js';
export * from './agencia/horario.js';
export * from './agencia/traspasos.js';
export * from './agencia/guardado.js';
export * from './agencia/ficha.js';
export * from './agencia/versiones.js';
export * from './agencia/revision.js';
export * from './agencia/cambios.js';
export * from './agencia/casos.js';
export * from './agencia/desidentifica.js';
export * from './agencia/huellas.js';
export * from './agencia/laboratorio.js';
export * from './agencia/aprobacion.js';
export * from './agencia/informe.js';
export * from './agencia/salida.js';
export * from './agencia/modo.js';
