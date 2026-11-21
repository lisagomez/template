/**
 * El contrato de la plataforma misma: las herramientas que no son de un producto sino de la capa que los une. Hoy
 * una, la única que llama a un modelo: `agente_tablero` (el agente del Estudio edita un tablero desde una frase, con
 * el modelo pineado del release). Por ser la única con coste, es la que pasa por el presupuesto fail-closed.
 */
import { z } from 'zod'
import type { Contrato } from '../contrato/tipos.js'

export const VERSION_PLATAFORMA = '0.4.0'

export const CONTRATO_PLATAFORMA: Contrato = {
  producto: 'plataforma',
  version: VERSION_PLATAFORMA,
  titulo: 'Plataforma Turno 25',
  descripcion: 'La capa común de los productos: lo que no es de ninguno en particular.',
  herramientas: [
    {
      nombre: 'agente_tablero', titulo: 'Editar un tablero con una frase', efecto: 'escribe', permiso: 'tablero:editar', mundoAbierto: true,
      descripcion: 'El agente del Estudio interpreta una instrucción y propone el parche mínimo al tablero, validado por el esquema y el catálogo. En seco salvo `aplicar: true`. Llama al modelo pineado del release y gasta del presupuesto del tenant: sin presupuesto, no llama.',
      entrada: z.object({
        tablero: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,60}$/).describe('Nombre del tablero (growth, ejecutivo…).'),
        instruccion: z.string().min(3).max(400).describe('Lo que se quiere ver, en una frase.'),
        aplicar: z.boolean().describe('Guardar la versión nueva (por defecto, en seco).').optional(),
      }).strict(),
      cli: { comando: 'agente', posicionales: ['tablero', 'instruccion'] },
      // Solo MCP: su presupuesto fail-closed vive en el MCP remoto. Por A2A llegaba al runtime sin guardia (revisor fresco).
      superficies: ['mcp'],
    },
    {
      nombre: 'aplicar_solucion', titulo: 'Aplicar una solución del grafo', efecto: 'destructiva', permiso: 'cambio:proponer', superficies: ['a2a'],
      descripcion: 'Tarea larga para OTRO agente: dada la huella de un error del tenant, propone la solución con mejor tasa de éxito verificada en otros tenants, espera la aprobación de una PERSONA en la sala (input-required, atada al sha256 del plan), la aplica, la verifica y deja la aplicación en el grafo de soluciones.',
      entrada: z.object({ huella: z.string().regex(/^[0-9a-f]{16}$/).describe('Huella del error (t25-…).'), solucion: z.string().regex(/^[a-z0-9-]+@\d+$/).describe('Solución@versión a aplicar (opcional: la de mejor tasa).').optional() }).strict(),
      cli: { comando: null },
    },
  ],
}
