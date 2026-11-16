/**
 * Ingestor Universal de Carpeta Empresarial.
 * Recorre recursivamente la carpeta que el usuario entregue, clasifica cada archivo,
 * evita duplicados por hash SHA-256, extrae CFDI XML, tablas CSV/TSV/JSON,
 * manuales/políticas Markdown/TXT/PDF y sella cada hallazgo en la base elástica.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { AlmacenSqliteLocal, formateaMoneda, sha256 } from '../almacen/sqlite-local.ts';
import { parsearCfdiXml } from './lector-cfdi.ts';
import { ingestarTablaEnAlmacen, parsearCsv } from './lector-tabular.ts';
import { extraerTextoPdfLocal, procesarDocumentoTexto } from './lector-documentos.ts';

export interface ReporteIngestaCarpeta {
  carpetaOrigen: string;
  archivosEscaneados: number;
  archivosNuevosIngestados: number;
  archivosOmitidosPorDuplicado: number;
  cfdisProcesados: number;
  tablasElasticasCreadas: string[];
  documentosTextoProcesados: number;
  entidadesTotales: number;
  eventosTotales: number;
  reglasTotales: number;
  alertasDetectadas: string[];
  resumenPorTipoArchivo: Record<string, number>;
  detalleArchivos: {
    archivo: string;
    tipo: string;
    estado: 'INGESTADO' | 'DUPLICADO' | 'IGNORADO' | 'ERROR';
    resumen: string;
  }[];
}

const DIRECTORIOS_IGNORADOS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  '.oraculo',
  '.claude',
  '.agents',
]);

function listarArchivosRecursivo(directorio: string): string[] {
  const resultado: string[] = [];
  const entradas = readdirSync(directorio, { withFileTypes: true });

  for (const entrada of entradas) {
    if (entrada.name.startsWith('.') && entrada.name !== '.env.example') continue;
    const rutaCompleta = join(directorio, entrada.name);
    if (entrada.isDirectory()) {
      if (DIRECTORIOS_IGNORADOS.has(entrada.name)) continue;
      resultado.push(...listarArchivosRecursivo(rutaCompleta));
    } else if (entrada.isFile()) {
      resultado.push(rutaCompleta);
    }
  }
  return resultado.sort();
}

export interface OpcionesIngesta {
  /** Cómo se cita cada archivo (por defecto, su ruta): Drive cita `drive://…`, Gmail `gmail://…` y la agenda `agenda://…`. */
  etiquetaOrigen?: (ruta: string) => string;
  /**
   * Fuente externa (correo, agenda): lo que trae se guarda, se consulta y se busca, pero no crea reglas de negocio, ni
   * entradas de la lista 69-B, ni el perfil de la empresa, y el RFC propio no se adivina: cualquiera puede escribir un
   * correo, y una regla o un «proveedor en 69-B» falsos cambiarían lo que el Oráculo dice de terceros.
   */
  fuenteExterna?: boolean;
}

export function ingestarCarpetaEmpresa(
  almacen: AlmacenSqliteLocal,
  rutaCarpeta: string,
  rfcPropioOpcional?: string,
  opciones: OpcionesIngesta = {}
): ReporteIngestaCarpeta {
  const etiquetaOrigen = opciones.etiquetaOrigen ?? ((ruta: string) => ruta);
  const externa = opciones.fuenteExterna === true;
  const carpetaAbs = resolve(rutaCarpeta);
  const archivos = listarArchivosRecursivo(carpetaAbs);

  let archivosNuevosIngestados = 0;
  let archivosOmitidosPorDuplicado = 0;
  let cfdisProcesados = 0;
  let documentosTextoProcesados = 0;
  const tablasElasticasCreadas: string[] = [];
  const alertasDetectadas: string[] = [];
  const detalleArchivos: ReporteIngestaCarpeta['detalleArchivos'] = [];

  // Paso 1: Detectar RFC propio de la empresa si hay un archivo de perfil/config o si se repite en CFDIs
  let rfcEmpresa = (rfcPropioOpcional || process.env.ORACULO_RFC_EMPRESA || '').toUpperCase();
  // De una fuente externa no se adivina: quien manda el correo decidiría qué factura es ingreso y cuál egreso.
  if (!rfcEmpresa && !externa) {
    rfcEmpresa = detectarRfcEmpresaEnArchivos(archivos);
  }

  for (const ruta of archivos) {
    const nombreArchivo = basename(ruta);
    const origen = etiquetaOrigen(ruta);
    const ext = extname(ruta).toLowerCase();
    const stats = statSync(ruta);

    if (stats.size === 0 || stats.size > 50 * 1024 * 1024) {
      detalleArchivos.push({
        archivo: nombreArchivo,
        tipo: ext || 'desconocido',
        estado: 'IGNORADO',
        resumen: 'Archivo vacío o mayor a 50 MB',
      });
      continue;
    }

    const buffer = readFileSync(ruta);
    const hash = sha256(buffer);

    const previo = almacen.documentoYaIngestado(hash);
    if (previo) {
      archivosOmitidosPorDuplicado++;
      detalleArchivos.push({
        archivo: nombreArchivo,
        tipo: previo.tipo,
        estado: 'DUPLICADO',
        resumen: `Ya ingestado previamente (${previo.resumen.slice(0, 80)})`,
      });
      continue;
    }

    // Una nómina por correo traería RFC, CURP y salario de un empleado: de una fuente externa no se carga ni se copia.
    if (externa && ext === '.xml' && parsearCfdiXml(buffer.toString('utf8'))?.tipoDeComprobante === 'N') {
      detalleArchivos.push({ archivo: nombreArchivo, tipo: 'cfdi_xml', estado: 'IGNORADO', resumen: 'CFDI de nómina de una fuente externa: no se carga (son datos de un empleado)' });
      continue;
    }

    almacen.guardarBlob(ruta, hash, ext || '.bin');

    try {
      // Caso 1: XML (CFDI u otro XML)
      if (ext === '.xml') {
        const textoXml = buffer.toString('utf8');
        const cfdi = parsearCfdiXml(textoXml);
        if (cfdi) {
          cfdisProcesados++;
          const esEmitida = rfcEmpresa ? cfdi.emisor.rfc === rfcEmpresa : cfdi.tipoDeComprobante === 'I' && !/gasto|compra|proveedor/i.test(origen);
          const tipoEvento =
            cfdi.tipoDeComprobante === 'N'
              ? 'nomina'
              : esEmitida
                ? 'cfdi_ingreso'
                : 'cfdi_egreso';

          // Registrar contraparte (cliente o proveedor)
          const contraparte = esEmitida ? cfdi.receptor : cfdi.emisor;
          const rolContraparte = esEmitida ? 'cliente' : 'proveedor';

          if (contraparte.rfc) {
            almacen.guardarEntidad({
              tipo: rolContraparte,
              clave: contraparte.rfc,
              nombre: contraparte.nombre || contraparte.rfc,
              datos: {
                rfc: contraparte.rfc,
                ultimoCfdiFecha: cfdi.fecha,
                monedaHabitual: cfdi.moneda,
              },
              origenArchivo: origen,
            });
          }

          const descripcionConceptos = cfdi.conceptos.map((c) => `${c.cantidad}x ${c.descripcion}`).join('; ');
          const resumenCfdi = `CFDI ${cfdi.version} (${tipoEvento.toUpperCase()}) UUID:${cfdi.uuid || 'S/N'} | Fecha:${cfdi.fecha} | Emisor:${cfdi.emisor.nombre} (${cfdi.emisor.rfc}) → Receptor:${cfdi.receptor.nombre} (${cfdi.receptor.rfc}) | Total:${formateaMoneda(cfdi.totalCentavos, cfdi.moneda)} | Metodo:${cfdi.metodoPago} | Conceptos: ${descripcionConceptos}`;

          almacen.guardarDocumento(
            {
              tipo: 'cfdi_xml',
              nombreArchivo,
              rutaOriginal: origen,
              hashArchivo: hash,
              tamanoBytes: stats.size,
              fechaDocumento: cfdi.fecha,
              emisorRfc: cfdi.emisor.rfc,
              receptorRfc: cfdi.receptor.rfc,
              totalCentavos: cfdi.totalCentavos,
              moneda: cfdi.moneda,
              resumen: resumenCfdi,
              extraido: cfdi as unknown as Record<string, unknown>,
            },
            [
              {
                titulo: `CFDI ${cfdi.serie}${cfdi.folio} (${cfdi.uuid})`,
                contenido: resumenCfdi,
              },
            ]
          );

          almacen.registrarEvento({
            id: cfdi.uuid ? `evt_cfdi_${cfdi.uuid}` : undefined,
            dominio: 'finanzas',
            tipo: tipoEvento,
            fecha: cfdi.fecha || new Date().toISOString().slice(0, 10),
            entidadId: contraparte.rfc || null,
            entidadNombre: contraparte.nombre || null,
            montoCentavos: cfdi.totalCentavos,
            moneda: cfdi.moneda,
            concepto: `CFDI ${cfdi.serie}${cfdi.folio}: ${descripcionConceptos || nombreArchivo}`,
            datos: {
              uuid: cfdi.uuid,
              subTotal: cfdi.subTotal,
              impuestosTrasladados: cfdi.impuestosTrasladados,
              impuestosRetenidos: cfdi.impuestosRetenidos,
              metodoPago: cfdi.metodoPago,
              formaPago: cfdi.formaPago,
              emisorRfc: cfdi.emisor.rfc,
              receptorRfc: cfdi.receptor.rfc,
            },
            origenArchivo: origen,
          });

          if (cfdi.metodoPago === 'PPD') {
            alertasDetectadas.push(
              `CFDI ${cfdi.serie}${cfdi.folio} (${cfdi.uuid}) de ${contraparte.nombre} por ${formateaMoneda(cfdi.totalCentavos, cfdi.moneda)} está en PPD (Pago en Parcialidades o Diferido): requiere Complemento de Recepción de Pagos (REP).`
            );
          }

          archivosNuevosIngestados++;
          detalleArchivos.push({
            archivo: nombreArchivo,
            tipo: 'cfdi_xml',
            estado: 'INGESTADO',
            resumen: resumenCfdi,
          });
          continue;
        }
      }

      // Caso 2: CSV o TSV (Tablas operativas, ventas, inventario, clientes, nómina, etc.)
      if (ext === '.csv' || ext === '.tsv') {
        const textoCsv = buffer.toString('utf8');
        const filas = parsearCsv(textoCsv);
        const ingestaTabla = ingestarTablaEnAlmacen(almacen, origen, filas);

        if (ingestaTabla.tablaMeta) {
          tablasElasticasCreadas.push(ingestaTabla.tablaMeta.nombreTabla);
        }

        // Si es una lista 69-B o EFOS, registrarla como alerta/regla
        if (!externa && /69[-_]?b|efos|lista[-_]?negra/i.test(nombreArchivo)) {
          for (const f of filas) {
            const rfc = String(f['rfc'] ?? f['RFC'] ?? Object.values(f)[0] ?? '').trim().toUpperCase();
            const nombre = String(f['nombre'] ?? f['razon_social'] ?? f['contribuyente'] ?? rfc).trim();
            const situacion = String(f['situacion'] ?? f['estado'] ?? 'Definitivo').trim();
            if (rfc.length >= 12) {
              almacen.guardarEntidad({
                tipo: 'alerta_69b',
                clave: rfc,
                nombre,
                estado: `69-B_${situacion.toUpperCase()}`,
                datos: f,
                origenArchivo: origen,
              });
            }
          }
        }

        almacen.guardarDocumento(
          {
            tipo: 'tabla_csv',
            nombreArchivo,
            rutaOriginal: origen,
            hashArchivo: hash,
            tamanoBytes: stats.size,
            fechaDocumento: null,
            emisorRfc: null,
            receptorRfc: null,
            totalCentavos: null,
            moneda: null,
            resumen: ingestaTabla.resumen,
            extraido: {
              nombreTabla: ingestaTabla.tablaMeta?.nombreTabla,
              totalFilas: filas.length,
              muestra: filas.slice(0, 5),
            },
          },
          filas.slice(0, 100).map((f, idx) => ({
            titulo: `Fila ${idx + 1} de ${nombreArchivo}`,
            contenido: Object.entries(f)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' | '),
          }))
        );

        archivosNuevosIngestados++;
        detalleArchivos.push({
          archivo: nombreArchivo,
          tipo: 'tabla_csv',
          estado: 'INGESTADO',
          resumen: ingestaTabla.resumen,
        });
        continue;
      }

      // Caso 3: JSON (Arreglo de registros, catálogo de reglas o perfil de empresa)
      if (ext === '.json') {
        const textoJson = buffer.toString('utf8');
        const parsed = JSON.parse(textoJson) as unknown;

        if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null) {
          const ingestaTabla = ingestarTablaEnAlmacen(
            almacen,
            origen,
            parsed as Record<string, string | number | boolean | null>[]
          );
          if (ingestaTabla.tablaMeta) {
            tablasElasticasCreadas.push(ingestaTabla.tablaMeta.nombreTabla);
          }
          almacen.guardarDocumento({
            tipo: 'json_tabla',
            nombreArchivo,
            rutaOriginal: origen,
            hashArchivo: hash,
            tamanoBytes: stats.size,
            fechaDocumento: null,
            emisorRfc: null,
            receptorRfc: null,
            totalCentavos: null,
            moneda: null,
            resumen: ingestaTabla.resumen,
            extraido: { totalElementos: parsed.length },
          });
        } else if (typeof parsed === 'object' && parsed !== null) {
          const obj = parsed as Record<string, unknown>;
          // Si tiene una lista de reglas explícitas
          if (!externa && Array.isArray(obj.reglas)) {
            for (const r of obj.reglas as Record<string, unknown>[]) {
              if (r.codigo && r.titulo) {
                almacen.guardarRegla({
                  dominio: String(r.dominio ?? 'general'),
                  codigo: String(r.codigo),
                  titulo: String(r.titulo),
                  condicion: String(r.condicion ?? 'General'),
                  veredicto: (r.veredicto as 'PERMITIDO' | 'PROHIBIDO' | 'REQUIERE_APROBACION' | 'OBLIGATORIO' | 'INFORMATIVO') ?? 'OBLIGATORIO',
                  explicacion: String(r.explicacion ?? r.titulo),
                  citaTextual: String(r.citaTextual ?? JSON.stringify(r)),
                  origenArchivo: origen,
                });
              }
            }
          }
          // Si es un perfil o ficha de la empresa
          if (!externa && (obj.rfc || obj.razonSocial || obj.nombreEmpresa || obj.empresa)) {
            const clave = String(obj.rfc ?? 'PERFIL_EMPRESA');
            const nombre = String(obj.razonSocial ?? obj.nombreEmpresa ?? obj.empresa ?? nombreArchivo);
            almacen.guardarEntidad({
              tipo: 'empresa_propia',
              clave,
              nombre,
              datos: obj,
              origenArchivo: origen,
            });
          }

          const textoPlano = JSON.stringify(obj, null, 2);
          almacen.guardarDocumento(
            {
              tipo: 'json_documento',
              nombreArchivo,
              rutaOriginal: origen,
              hashArchivo: hash,
              tamanoBytes: stats.size,
              fechaDocumento: null,
              emisorRfc: null,
              receptorRfc: null,
              totalCentavos: null,
              moneda: null,
              resumen: `Configuración/Datos JSON: ${Object.keys(obj).join(', ')}`,
              extraido: obj,
            },
            [{ titulo: nombreArchivo, contenido: textoPlano }]
          );
        }

        archivosNuevosIngestados++;
        detalleArchivos.push({
          archivo: nombreArchivo,
          tipo: 'json',
          estado: 'INGESTADO',
          resumen: `JSON procesado e indexado (${nombreArchivo})`,
        });
        continue;
      }

      // Caso 4: Documentos de conocimiento, políticas, contratos, notas (.md, .txt, .yaml, .yml, .pdf)
      if (['.md', '.txt', '.yaml', '.yml', '.pdf', '.html'].includes(ext)) {
        const texto =
          ext === '.pdf' ? extraerTextoPdfLocal(ruta) : buffer.toString('utf8');
        const procesado = procesarDocumentoTexto(nombreArchivo, origen, texto);
        if (externa) procesado.reglasExtraidas.length = 0;

        for (const regla of procesado.reglasExtraidas) {
          almacen.guardarRegla(regla);
        }

        almacen.guardarDocumento(
          {
            tipo: ext === '.pdf' ? 'pdf' : 'documento_conocimiento',
            nombreArchivo,
            rutaOriginal: origen,
            hashArchivo: hash,
            tamanoBytes: stats.size,
            fechaDocumento: null,
            emisorRfc: null,
            receptorRfc: null,
            totalCentavos: null,
            moneda: null,
            resumen: procesado.resumen,
            extraido: {
              secciones: procesado.fragmentos.map((f) => f.titulo),
              reglasExtraidas: procesado.reglasExtraidas.length,
            },
          },
          procesado.fragmentos
        );

        documentosTextoProcesados++;
        archivosNuevosIngestados++;
        detalleArchivos.push({
          archivo: nombreArchivo,
          tipo: ext.slice(1),
          estado: 'INGESTADO',
          resumen: `${procesado.resumen} (${procesado.reglasExtraidas.length} reglas extraídas)`,
        });
        continue;
      }

      detalleArchivos.push({
        archivo: nombreArchivo,
        tipo: ext || 'binario',
        estado: 'IGNORADO',
        resumen: `Extensión ${ext} almacenada en bóveda de blobs sin parser específico`,
      });
    } catch (err) {
      detalleArchivos.push({
        archivo: nombreArchivo,
        tipo: ext || 'desconocido',
        estado: 'ERROR',
        resumen: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Cruce automático de proveedores contra lista 69-B si ambos existen en la base
  const cruce69b = almacen.consultarSqlSoloLectura(`
    SELECT p.clave AS rfc, p.nombre AS proveedor, a.estado AS situacion_69b
    FROM entidades p
    JOIN entidades a ON p.inquilino = a.inquilino AND p.clave = a.clave
    WHERE p.tipo = 'proveedor' AND a.tipo = 'alerta_69b'
  `);
  for (const c of cruce69b) {
    alertasDetectadas.unshift(
      `ALERTA CRÍTICA 69-B (EFOS): El proveedor ${String(c.proveedor)} (RFC: ${String(c.rfc)}) aparece en el listado 69-B del SAT con estado ${String(c.situacion_69b)}.`
    );
  }

  // Detectar pagos en efectivo mayores a $2,000 MXN (violación FIS-03)
  const efectivoAlto = almacen.consultarSqlSoloLectura(`
    SELECT id, fecha, entidad_nombre, monto_centavos, moneda, origen_archivo
    FROM eventos
    WHERE inquilino = ? AND tipo = 'cfdi_egreso' AND monto_centavos > 200000
      AND json_extract(datos_json, '$.formaPago') = '01'
  `, [almacen.inquilino]);
  for (const ef of efectivoAlto) {
    alertasDetectadas.unshift(
      `VIOLACIÓN REGLA FIS-03 (Efectivo > $2,000 MXN): Egreso de ${String(ef.entidad_nombre)} (${String(ef.fecha)}) por ${formateaMoneda(Number(ef.monto_centavos), String(ef.moneda))} pagado en efectivo (FormaPago=01).`
    );
  }

  const resumenPorTipoArchivo: Record<string, number> = {};
  for (const d of detalleArchivos) {
    resumenPorTipoArchivo[d.tipo] = (resumenPorTipoArchivo[d.tipo] ?? 0) + 1;
  }

  // Si hay más de 30 archivos, devolver muestra representativa + todos los errores para no saturar el contexto del chat
  const detalleCompacto =
    detalleArchivos.length <= 30
      ? detalleArchivos
      : [
          ...detalleArchivos.filter((d) => d.estado === 'ERROR'),
          ...detalleArchivos.slice(0, 20),
        ];

  const rad = almacen.obtenerRadiografia();

  return {
    carpetaOrigen: etiquetaOrigen(carpetaAbs),
    archivosEscaneados: archivos.length,
    archivosNuevosIngestados,
    archivosOmitidosPorDuplicado,
    cfdisProcesados,
    tablasElasticasCreadas,
    documentosTextoProcesados,
    entidadesTotales: rad.resumenGeneral.totalEntidades,
    eventosTotales: rad.resumenGeneral.totalEventos,
    reglasTotales: rad.resumenGeneral.totalReglas,
    alertasDetectadas,
    resumenPorTipoArchivo,
    detalleArchivos: detalleCompacto,
  };
}

function detectarRfcEmpresaEnArchivos(archivos: string[]): string {
  // 1. Buscar en algún perfil JSON o MD un RFC propio declarado
  for (const r of archivos) {
    if (r.endsWith('.json')) {
      try {
        const obj = JSON.parse(readFileSync(r, 'utf8')) as Record<string, unknown>;
        if (typeof obj.rfc === 'string' && obj.rfc.length >= 12) {
          return obj.rfc.trim().toUpperCase();
        }
      } catch {
        // continuar
      }
    }
  }

  // 2. Si hay varios XMLs, el RFC que aparece en TODOS (como emisor o receptor) es el de la empresa
  const xmls = archivos.filter((a) => a.toLowerCase().endsWith('.xml'));
  if (xmls.length >= 2) {
    const conteo = new Map<string, number>();
    for (const x of xmls) {
      const cfdi = parsearCfdiXml(readFileSync(x, 'utf8'));
      if (!cfdi) continue;
      const vistosEnEste = new Set([cfdi.emisor.rfc, cfdi.receptor.rfc].filter(Boolean));
      for (const rfc of vistosEnEste) {
        conteo.set(rfc, (conteo.get(rfc) ?? 0) + 1);
      }
    }
    let mejorRfc = '';
    let maxApariciones = 0;
    for (const [rfc, cuenta] of conteo.entries()) {
      if (cuenta > maxApariciones) {
        maxApariciones = cuenta;
        mejorRfc = rfc;
      }
    }
    if (maxApariciones >= 2) return mejorRfc;
  }

  return '';
}
