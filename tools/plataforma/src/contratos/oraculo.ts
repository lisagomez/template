/**
 * El contrato del Oráculo Empresarial: la fuente de las ocho herramientas que antes vivían escritas a mano en
 * `tools/oraculo-empresarial/src/mcp.ts`. El Oráculo sigue sin dependencias: lee el archivo GENERADO
 * (`src/contrato.generado.json`), y la prueba de contrato compara ese archivo, su `tools/list` real y su `--help`
 * con lo que sale de aquí.
 */
import { z } from 'zod'
import type { Contrato } from '../contrato/tipos.js'

const texto = (d: string) => z.string().min(1).describe(d)

export const CONTRATO_ORACULO: Contrato = {
  producto: 'oraculo',
  version: '1.6.0',
  titulo: 'Oráculo Empresarial Determinista (Turno 25)',
  descripcion: 'Ingiere la carpeta de una empresa en una base SQL elástica y responde con un motor determinista, con cita.',
  herramientas: [
    {
      nombre: 'oraculo_ingestar_carpeta', titulo: 'Ingestar la carpeta de la empresa', efecto: 'escribe', permiso: 'datos:ingestar',
      descripcion: 'Ingesta recursivamente una carpeta con toda la información de la empresa (XML CFDI, CSV, TSV, JSON, Markdown, TXT, PDF). Crea automáticamente tablas SQL elásticas, extrae clientes/proveedores/productos, calcula ingresos/egresos con cadena SHA-256, extrae reglas de negocio e indexa todo en el buscador FTS5.',
      entrada: z.object({
        rutaCarpeta: texto('Ruta absoluta o relativa de la carpeta con los archivos de la empresa.'),
        rfcEmpresa: z.string().describe('RFC de la empresa (opcional; si se omite, el ingestor lo autodetecta de los CFDIs o del perfil).').optional(),
      }).strict(),
      cli: { comando: 'ingestar', posicionales: ['rutaCarpeta', 'rfcEmpresa'] },
    },
    {
      nombre: 'oraculo_preguntar', titulo: 'Preguntar a la empresa', efecto: 'lee', permiso: 'datos:leer',
      descripcion: 'Motor central del Oráculo: recibe cualquier pregunta sobre la empresa y cruza determinísticamente el Grafo de Reglas, el Libro Financiero de Eventos, las Tablas Elásticas y el buscador documental FTS5 para devolver cifras exactas, veredictos normativos y citas.',
      entrada: z.object({ pregunta: texto('Pregunta del usuario sobre la empresa (ej. "¿Cuánto facturamos?", "¿Es deducible X?", "¿Qué proveedores tenemos en 69-B?", "¿Cuál es la política de descuentos?").') }).strict(),
      cli: { comando: 'preguntar', posicionales: ['pregunta'] },
    },
    {
      nombre: 'oraculo_radiografia', titulo: 'Radiografía de la empresa', efecto: 'lee', permiso: 'datos:leer',
      descripcion: 'Devuelve la radiografía completa y actualizada de la empresa: conteo de documentos/entidades/eventos/reglas, ingresos, egresos, balance neto, top clientes, top proveedores, tablas SQL elásticas disponibles e integridad de la cadena SHA-256.',
      entrada: z.object({}).strict(),
      cli: { comando: 'radiografia' },
    },
    {
      nombre: 'oraculo_sql', titulo: 'SQL de solo lectura', efecto: 'lee', permiso: 'datos:sql',
      descripcion: 'Ejecuta una consulta SQL SELECT de solo lectura directamente sobre la base de datos elástica SQLite. Puedes consultar las tablas base (`entidades`, `eventos`, `documentos`, `reglas`, `tablas_elasticas`) o cualquier tabla dinámica `tabla_<nombre>` creada al ingestar CSVs/JSONs de la empresa.',
      entrada: z.object({ sql: texto('Consulta SQL SELECT o WITH de solo lectura.') }).strict(),
      cli: { comando: 'sql', posicionales: ['sql'] },
    },
    {
      nombre: 'oraculo_reglas', titulo: 'Reglas de la empresa', efecto: 'lee', permiso: 'datos:leer',
      descripcion: 'Lista o filtra las reglas y políticas deterministas de la empresa extraídas de sus manuales y documentos, con su veredicto (PERMITIDO, PROHIBIDO, REQUIERE_APROBACION, OBLIGATORIO) y su cita textual.',
      entrada: z.object({ dominio: z.string().describe('Dominio opcional para filtrar: fiscal, comercial, rh, operaciones, sla, seguridad, general.').optional() }).strict(),
      cli: { comando: 'reglas', posicionales: ['dominio'] },
    },
    {
      nombre: 'oraculo_proponer_cambio', titulo: 'Proponer un cambio al freno', efecto: 'escribe', permiso: 'cambio:proponer',
      descripcion: 'Propone registrar un nuevo evento, entidad o regla en El Freno (compuerta humana). No escribe en firme hasta que el usuario lo confirme con `oraculo_confirmar_freno`.',
      entrada: z.object({
        accion: z.enum(['registrar_evento', 'registrar_entidad', 'registrar_regla']).describe('Tipo de acción propuesta.'),
        descripcion: texto('Descripción clara de lo que se va a registrar.'),
        datosPropuestos: z.record(z.string(), z.unknown()).describe('Datos estructurados del registro propuesto.'),
      }).strict(),
      cli: { comando: 'proponer', posicionales: ['accion', 'descripcion', 'datosPropuestos'] },
    },
    {
      nombre: 'oraculo_confirmar_freno', titulo: 'Confirmar un cambio del freno', efecto: 'destructiva', permiso: 'cambio:confirmar',
      descripcion: 'Confirma y ejecuta una propuesta pendiente en El Freno usando la cita exacta autorizada por el usuario (ej. "CONFIRMAR freno_xxxx").',
      entrada: z.object({
        idPropuesta: texto('ID de la propuesta en El Freno (ej. freno_a1b2c3d4).'),
        citaUsuario: texto('Cita textual de confirmación dada por el usuario.'),
      }).strict(),
      cli: { comando: 'confirmar', posicionales: ['idPropuesta', 'citaUsuario'] },
    },
    {
      nombre: 'oraculo_sincronizar_cloudflare', titulo: 'Sincronizar hacia Cloudflare D1', efecto: 'destructiva', permiso: 'datos:sacar', mundoAbierto: true,
      descripcion: 'Sincroniza la base de datos elástica local hacia Cloudflare D1 usando las credenciales del entorno (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_D1_DATABASE_ID). Saca datos del perímetro: sin decisión C4 ni AISIA, solo datos sintéticos.',
      entrada: z.object({}).strict(),
      cli: { comando: null },
    },
  ],
}
