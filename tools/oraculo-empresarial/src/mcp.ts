/**
 * Servidor MCP (Model Context Protocol) por stdio del Oráculo Empresarial.
 * Cero dependencias externas: corre directo sobre Node >= 22.18 con node:sqlite.
 */
import { createInterface } from 'node:readline';
import { AlmacenSqliteLocal } from './almacen/sqlite-local.ts';
import { ClienteCloudflareD1, leerConfigCloudflare } from './almacen/cloudflare-d1-r2.ts';
import { ingestarCarpetaEmpresa } from './ingesta/ingestar-carpeta.ts';
import { consultarOraculo } from './motores/oraculo.ts';
import { versionDelOraculo } from './casa.ts';

export const VERSIONES_MCP = ['2025-06-18', '2025-03-26', '2024-11-05'] as const;

// La versión sale del package.json: el cliente del LLM ve cuál corre (antes decía 1.0.0 en todas).
const INFO_SERVIDOR = {
  name: 'oraculo-empresa',
  title: 'Oráculo Empresarial Determinista (Turno 25)',
  version: versionDelOraculo(),
};

const INSTRUCCIONES_ORACULO = [
  'Eres el Oráculo Empresarial conectado a la base de datos elástica y al motor de reglas de la empresa.',
  'REGLA 1: Cuando el usuario te pase una carpeta con información de la empresa, llama INMEDIATAMENTE a `oraculo_ingestar_carpeta`.',
  'REGLA 2: Ante CUALQUIER pregunta sobre la empresa (finanzas, ventas, gastos, clientes, proveedores, facturas CFDI, inventario, políticas o reglas), PROHIBIDO adivinar: llama primero a `oraculo_preguntar`, `oraculo_radiografia` o `oraculo_sql`.',
  'REGLA 3: Responde siempre citando las cifras exactas en pesos/centavos, los códigos de regla ([CODIGO · VEREDICTO]) y el archivo de origen.',
  'REGLA 4: Ninguna escritura ocurre directo; usa `oraculo_proponer_cambio` y pide confirmación humana antes de `oraculo_confirmar_freno`.',
].join(' ');

export interface DefinicionHerramientaMcp {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const HERRAMIENTAS_MCP: readonly DefinicionHerramientaMcp[] = [
  {
    name: 'oraculo_ingestar_carpeta',
    description:
      'Ingesta recursivamente una carpeta con toda la información de la empresa (XML CFDI, CSV, TSV, JSON, Markdown, TXT, PDF). Crea automáticamente tablas SQL elásticas, extrae clientes/proveedores/productos, calcula ingresos/egresos con cadena SHA-256, extrae reglas de negocio e indexa todo en el buscador FTS5.',
    inputSchema: {
      type: 'object',
      properties: {
        rutaCarpeta: {
          type: 'string',
          description: 'Ruta absoluta o relativa de la carpeta con los archivos de la empresa.',
        },
        rfcEmpresa: {
          type: 'string',
          description: 'RFC de la empresa (opcional; si se omite, el ingestor lo autodetecta de los CFDIs o del perfil).',
        },
      },
      required: ['rutaCarpeta'],
    },
  },
  {
    name: 'oraculo_preguntar',
    description:
      'Motor central del Oráculo: recibe cualquier pregunta sobre la empresa y cruza determinísticamente el Grafo de Reglas, el Libro Financiero de Eventos, las Tablas Elásticas y el buscador documental FTS5 para devolver cifras exactas, veredictos normativos y citas.',
    inputSchema: {
      type: 'object',
      properties: {
        pregunta: {
          type: 'string',
          description: 'Pregunta del usuario sobre la empresa (ej. "¿Cuánto facturamos?", "¿Es deducible X?", "¿Qué proveedores tenemos en 69-B?", "¿Cuál es la política de descuentos?").',
        },
      },
      required: ['pregunta'],
    },
  },
  {
    name: 'oraculo_radiografia',
    description:
      'Devuelve la radiografía completa y actualizada de la empresa: conteo de documentos/entidades/eventos/reglas, ingresos, egresos, balance neto, top clientes, top proveedores, tablas SQL elásticas disponibles e integridad de la cadena SHA-256.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'oraculo_sql',
    description:
      'Ejecuta una consulta SQL SELECT de solo lectura directamente sobre la base de datos elástica SQLite. Puedes consultar las tablas base (`entidades`, `eventos`, `documentos`, `reglas`, `tablas_elasticas`) o cualquier tabla dinámica `tabla_<nombre>` creada al ingestar CSVs/JSONs de la empresa.',
    inputSchema: {
      type: 'object',
      properties: {
        sql: {
          type: 'string',
          description: 'Consulta SQL SELECT o WITH de solo lectura.',
        },
      },
      required: ['sql'],
    },
  },
  {
    name: 'oraculo_reglas',
    description:
      'Lista o filtra las reglas y políticas deterministas de la empresa extraídas de sus manuales y documentos, con su veredicto (PERMITIDO, PROHIBIDO, REQUIERE_APROBACION, OBLIGATORIO) y su cita textual.',
    inputSchema: {
      type: 'object',
      properties: {
        dominio: {
          type: 'string',
          description: 'Dominio opcional para filtrar: fiscal, comercial, rh, operaciones, sla, seguridad, general.',
        },
      },
    },
  },
  {
    name: 'oraculo_proponer_cambio',
    description:
      'Propone registrar un nuevo evento, entidad o regla en El Freno (compuerta humana). No escribe en firme hasta que el usuario lo confirme con `oraculo_confirmar_freno`.',
    inputSchema: {
      type: 'object',
      properties: {
        accion: {
          type: 'string',
          enum: ['registrar_evento', 'registrar_entidad', 'registrar_regla'],
          description: 'Tipo de acción propuesta.',
        },
        descripcion: {
          type: 'string',
          description: 'Descripción clara de lo que se va a registrar.',
        },
        datosPropuestos: {
          type: 'object',
          description: 'Datos estructurados del registro propuesto.',
        },
      },
      required: ['accion', 'descripcion', 'datosPropuestos'],
    },
  },
  {
    name: 'oraculo_confirmar_freno',
    description:
      'Confirma y ejecuta una propuesta pendiente en El Freno usando la cita exacta autorizada por el usuario (ej. "CONFIRMAR freno_xxxx").',
    inputSchema: {
      type: 'object',
      properties: {
        idPropuesta: {
          type: 'string',
          description: 'ID de la propuesta en El Freno (ej. freno_a1b2c3d4).',
        },
        citaUsuario: {
          type: 'string',
          description: 'Cita textual de confirmación dada por el usuario.',
        },
      },
      required: ['idPropuesta', 'citaUsuario'],
    },
  },
  {
    name: 'oraculo_sincronizar_cloudflare',
    description:
      'Sincroniza la base de datos elástica local hacia Cloudflare D1 usando las credenciales del entorno (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_D1_DATABASE_ID).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

interface PeticionJsonRpc {
  jsonrpc?: unknown;
  id?: unknown;
  method?: unknown;
  params?: unknown;
}

const okRpc = (id: unknown, result: unknown) => ({ jsonrpc: '2.0', id, result });
const errRpc = (id: unknown, code: number, message: string) => ({
  jsonrpc: '2.0',
  id: id ?? null,
  error: { code, message },
});
type ResultadoMcp = { content: { type: 'text'; text: string }[]; isError?: boolean };
const contenidoTexto = (datos: unknown, isError = false): ResultadoMcp => ({
  content: [
    {
      type: 'text',
      text: typeof datos === 'string' ? datos : JSON.stringify(datos, null, 2),
    },
  ],
  ...(isError ? { isError: true } : {}),
});

export async function ejecutarHerramientaMcp(
  almacen: AlmacenSqliteLocal,
  nombre: string,
  args: Record<string, unknown>
): Promise<ResultadoMcp> {
  try {
    switch (nombre) {
      case 'oraculo_ingestar_carpeta': {
        const rutaCarpeta = String(args.rutaCarpeta ?? '').trim();
        if (!rutaCarpeta) {
          return contenidoTexto('Falta el parámetro obligatorio `rutaCarpeta`.', true);
        }
        const rfcEmpresa = typeof args.rfcEmpresa === 'string' ? args.rfcEmpresa : undefined;
        const reporte = ingestarCarpetaEmpresa(almacen, rutaCarpeta, rfcEmpresa);
        const radiografia = almacen.obtenerRadiografia();
        return contenidoTexto({
          mensaje: `Carpeta ingestada exitosamente en el Oráculo Empresarial (${reporte.archivosNuevosIngestados} archivos nuevos, ${reporte.cfdisProcesados} CFDIs, ${reporte.tablasElasticasCreadas.length} tablas SQL elásticas, ${reporte.reglasTotales} reglas activas).`,
          reporteIngesta: reporte,
          radiografiaActualizada: radiografia,
        });
      }

      case 'oraculo_preguntar': {
        const pregunta = String(args.pregunta ?? '').trim();
        if (!pregunta) {
          return contenidoTexto('Falta el parámetro obligatorio `pregunta`.', true);
        }
        return contenidoTexto(consultarOraculo(almacen, pregunta));
      }

      case 'oraculo_radiografia': {
        return contenidoTexto(almacen.obtenerRadiografia());
      }

      case 'oraculo_sql': {
        const sql = String(args.sql ?? '').trim();
        if (!sql) {
          return contenidoTexto('Falta la sentencia SQL SELECT en `sql`.', true);
        }
        const filas = almacen.consultarSqlSoloLectura(sql);
        return contenidoTexto({
          sqlEjecutado: sql,
          totalFilasDevueltas: filas.length,
          resultados: filas,
        });
      }

      case 'oraculo_reglas': {
        const dominio = typeof args.dominio === 'string' && args.dominio.trim() ? args.dominio.trim() : undefined;
        const reglas = almacen.listarReglas(dominio);
        return contenidoTexto({
          totalReglas: reglas.length,
          dominioFiltrado: dominio ?? 'TODOS',
          reglas,
        });
      }

      case 'oraculo_proponer_cambio': {
        const accion = String(args.accion ?? 'registrar_evento');
        const descripcion = String(args.descripcion ?? '').trim();
        const datosPropuestos =
          typeof args.datosPropuestos === 'object' && args.datosPropuestos !== null
            ? (args.datosPropuestos as Record<string, unknown>)
            : {};
        if (!descripcion) {
          return contenidoTexto('Falta `descripcion` para crear la propuesta en El Freno.', true);
        }
        const propuesta = almacen.crearPropuestaFreno({ accion, descripcion, datosPropuestos });
        return contenidoTexto({
          mensaje: `Propuesta creada en El Freno (estado PENDIENTE). Pide al usuario que confirme con "${propuesta.citaRequerida}".`,
          propuesta,
        });
      }

      case 'oraculo_confirmar_freno': {
        const idPropuesta = String(args.idPropuesta ?? '').trim();
        const citaUsuario = String(args.citaUsuario ?? '').trim();
        const resultado = almacen.confirmarPropuestaFreno(idPropuesta, citaUsuario);
        return contenidoTexto(resultado, !resultado.confirmada);
      }

      case 'oraculo_sincronizar_cloudflare': {
        const cfg = leerConfigCloudflare();
        if (!cfg) {
          return contenidoTexto(
            {
              sincronizado: false,
              modoActual: 'local (SQLite)',
              motivo:
                'El Oráculo opera actualmente en modo 100% local. Para sincronizar a Cloudflare D1, define CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN y CLOUDFLARE_D1_DATABASE_ID en las variables de entorno.',
            },
            false
          );
        }
        const clienteCf = new ClienteCloudflareD1(cfg);
        const res = await clienteCf.sincronizarDesdeLocal(almacen);
        return contenidoTexto(res);
      }

      default:
        return contenidoTexto(
          `No existe la herramienta "${nombre}". Herramientas disponibles: ${HERRAMIENTAS_MCP.map((h) => h.name).join(', ')}`,
          true
        );
    }
  } catch (err) {
    return contenidoTexto(
      `Error en ${nombre}: ${err instanceof Error ? err.message : String(err)}`,
      true
    );
  }
}

export async function atenderMensajeMcp(
  almacen: AlmacenSqliteLocal,
  peticion: PeticionJsonRpc
): Promise<Record<string, unknown> | null> {
  const esNotificacion = peticion.id === undefined;
  if (peticion.jsonrpc !== '2.0' || typeof peticion.method !== 'string') {
    return esNotificacion ? null : errRpc(peticion.id, -32600, 'Petición JSON-RPC 2.0 inválida');
  }

  const params = (peticion.params ?? {}) as {
    protocolVersion?: unknown;
    name?: unknown;
    arguments?: unknown;
    uri?: unknown;
  };

  switch (peticion.method) {
    case 'initialize': {
      const pedida = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
      const version = (VERSIONES_MCP as readonly string[]).includes(pedida) ? pedida : VERSIONES_MCP[0];
      return okRpc(peticion.id, {
        protocolVersion: version,
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
        },
        serverInfo: INFO_SERVIDOR,
        instructions: INSTRUCCIONES_ORACULO,
      });
    }

    case 'ping':
      return okRpc(peticion.id, {});

    case 'tools/list':
      return okRpc(peticion.id, { tools: HERRAMIENTAS_MCP });

    case 'tools/call': {
      const nombre = typeof params.name === 'string' ? params.name : '';
      const argumentos =
        typeof params.arguments === 'object' && params.arguments !== null
          ? (params.arguments as Record<string, unknown>)
          : {};
      return okRpc(peticion.id, await ejecutarHerramientaMcp(almacen, nombre, argumentos));
    }

    case 'resources/list':
      return okRpc(peticion.id, {
        resources: [
          {
            uri: 'oraculo://empresa/radiografia',
            name: 'Radiografía de la Empresa',
            description: 'Estado financiero, entidades, tablas elásticas, reglas e integridad de eventos.',
            mimeType: 'application/json',
          },
        ],
      });

    case 'resources/read':
      return okRpc(peticion.id, {
        contents: [
          {
            uri: String(params.uri ?? 'oraculo://empresa/radiografia'),
            mimeType: 'application/json',
            text: JSON.stringify(almacen.obtenerRadiografia(), null, 2),
          },
        ],
      });

    default:
      if (peticion.method.startsWith('notifications/')) return null;
      return esNotificacion ? null : errRpc(peticion.id, -32601, `Método no soportado: ${peticion.method}`);
  }
}

export function iniciarServidorMcpStdio(
  almacen: AlmacenSqliteLocal,
  entrada: NodeJS.ReadableStream = process.stdin,
  salida: NodeJS.WritableStream = process.stdout
): Promise<void> {
  const rl = createInterface({ input: entrada, crlfDelay: Infinity });
  let cola = Promise.resolve();

  rl.on('line', (linea) => {
    const limpia = linea.trim();
    if (!limpia || /^Content-Length:/i.test(limpia)) return;
    cola = cola.then(async () => {
      let msg: PeticionJsonRpc;
      try {
        msg = JSON.parse(limpia) as PeticionJsonRpc;
      } catch {
        salida.write(`${JSON.stringify(errRpc(null, -32700, 'JSON inválido'))}\n`);
        return;
      }
      const resp = await atenderMensajeMcp(almacen, msg).catch((e: unknown) =>
        errRpc(msg.id, -32603, e instanceof Error ? e.message : String(e))
      );
      if (resp) {
        salida.write(`${JSON.stringify(resp)}\n`);
      }
    });
  });

  return new Promise((resolve) => {
    rl.on('close', () => {
      void cola.then(() => resolve());
    });
  });
}
