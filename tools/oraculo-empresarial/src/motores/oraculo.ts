/**
 * Motor Central del Oráculo Empresarial.
 * Cuando el usuario hace una pregunta sobre la empresa en el chat, este motor
 * cruza de forma 100% determinista:
 *   1. El Grafo de Reglas y Políticas (con veredicto y cita textual).
 *   2. El Libro Financiero y de Eventos (cifras exactas, CFDIs, alertas 69-B y PPD).
 *   3. Las Tablas Elásticas (agregaciones SQL automáticas sobre cualquier CSV/JSON ingestado).
 *   4. El Índice FTS5 de Conocimiento y Documentos.
 */
import { AlmacenSqliteLocal, formateaMoneda, identificador } from '../almacen/sqlite-local.ts';
import type { ImpactoBusqueda, ReglaEmpresa } from '../almacen/tipos.ts';

export interface RespuestaOraculo {
  pregunta: string;
  estadoBaseDatos: 'CON_DATOS' | 'VACIA_PENDIENTE_INGESTA';
  veredictoReglas: {
    reglasAplicables: ReglaEmpresa[];
    hayRestriccionDura: boolean;
    resumenNormativo: string;
  };
  cifrasDeterministas: {
    ingresosTotales: string;
    egresosTotales: string;
    balanceNeto: string;
    desglosePorTipoEvento: { tipo: string; operaciones: number; totalPesos: number; totalFormateado: string }[];
    desgloseMensual: { mes: string; ingresosPesos: number; egresosPesos: number; netoPesos: number }[];
    alertasFiscalesYOperativas: string[];
  };
  tablasRelacionadas: {
    nombreTabla: string;
    origenArchivo: string;
    totalFilas: number;
    resumenNumerico: Record<string, { suma: number; promedio: number; min: number; max: number }>;
    muestraFilas: Record<string, unknown>[];
  }[];
  entidadesEncontradas: {
    tipo: string;
    clave: string;
    nombre: string;
    estado: string;
    datos: Record<string, unknown>;
    origenArchivo: string;
  }[];
  evidenciaDocumental: ImpactoBusqueda[];
  instruccionParaElAgente: string;
}

export function consultarOraculo(almacen: AlmacenSqliteLocal, pregunta: string): RespuestaOraculo {
  const rad = almacen.obtenerRadiografia();

  if (
    rad.resumenGeneral.totalDocumentos === 0 &&
    rad.resumenGeneral.totalEntidades === 0 &&
    rad.resumenGeneral.totalEventos === 0
  ) {
    return {
      pregunta,
      estadoBaseDatos: 'VACIA_PENDIENTE_INGESTA',
      veredictoReglas: {
        reglasAplicables: [],
        hayRestriccionDura: false,
        resumenNormativo: 'La base de datos del Oráculo aún está vacía.',
      },
      cifrasDeterministas: {
        ingresosTotales: '$0.00',
        egresosTotales: '$0.00',
        balanceNeto: '$0.00',
        desglosePorTipoEvento: [],
        desgloseMensual: [],
        alertasFiscalesYOperativas: [],
      },
      tablasRelacionadas: [],
      entidadesEncontradas: [],
      evidenciaDocumental: [],
      instruccionParaElAgente:
        'La base de datos está vacía. Pídele al usuario la ruta de la carpeta con la información de la empresa y ejecuta la herramienta `oraculo_ingestar_carpeta` con esa ruta.',
    };
  }

  // 1. Búsqueda FTS5 general
  const impactos = almacen.buscarTexto(pregunta, 20);

  // 2. Evaluar Grafo de Reglas
  const todasLasReglas = almacen.listarReglas();
  const tokensPregunta = tokenizarSinAcentos(pregunta);
  const reglasPuntuadas = todasLasReglas
    .map((regla) => {
      const textoRegla = tokenizarSinAcentos(
        `${regla.codigo} ${regla.dominio} ${regla.titulo} ${regla.condicion} ${regla.explicacion} ${regla.citaTextual}`
      );
      let puntos = 0;
      for (const tok of tokensPregunta) {
        if (textoRegla.includes(tok)) puntos += 2;
      }
      return { regla, puntos };
    })
    .filter((x) => x.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, 8)
    .map((x) => x.regla);

  // Si la pregunta menciona reglas/políticas en general y no hubo match específico, devolver las principales
  const reglasAplicables =
    reglasPuntuadas.length > 0
      ? reglasPuntuadas
      : /regla|politica|norma|permitido|prohibido|deducible|autoriza|limite|sla/i.test(pregunta)
        ? todasLasReglas.slice(0, 8)
        : [];

  const hayRestriccionDura = reglasAplicables.some(
    (r) => r.veredicto === 'PROHIBIDO' || r.veredicto === 'REQUIERE_APROBACION'
  );

  const resumenNormativo =
    reglasAplicables.length === 0
      ? 'No se activaron reglas restrictivas específicas para esta consulta.'
      : reglasAplicables
          .map((r) => `[${r.codigo} · ${r.veredicto}] ${r.explicacion} (Fuente: ${r.origenArchivo})`)
          .join(' | ');

  // 3. Cifras deterministas y desgloses
  const desglosePorTipo = (
    almacen.consultarSqlSoloLectura(
      `
      SELECT
        tipo,
        COUNT(*) AS operaciones,
        ROUND(SUM(monto_centavos) / 100.0, 2) AS totalPesos,
        SUM(monto_centavos) AS totalCentavos
      FROM eventos
      WHERE inquilino = ?
      GROUP BY tipo
      ORDER BY totalCentavos DESC
    `,
      [almacen.inquilino]
    ) as { tipo: string; operaciones: number; totalPesos: number; totalCentavos: number }[]
  ).map((d) => ({
    tipo: d.tipo,
    operaciones: Number(d.operaciones),
    totalPesos: Number(d.totalPesos),
    totalFormateado: formateaMoneda(Number(d.totalCentavos)),
  }));

  const desgloseMensual = (
    almacen.consultarSqlSoloLectura(
      `
      SELECT
        SUBSTR(fecha, 1, 7) AS mes,
        ROUND(SUM(CASE WHEN tipo IN ('cfdi_ingreso', 'venta', 'ingreso', 'cobro') THEN monto_centavos ELSE 0 END) / 100.0, 2) AS ingresosPesos,
        ROUND(SUM(CASE WHEN tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso', 'pago', 'nomina') THEN monto_centavos ELSE 0 END) / 100.0, 2) AS egresosPesos
      FROM eventos
      WHERE inquilino = ?
      GROUP BY mes
      ORDER BY mes ASC
    `,
      [almacen.inquilino]
    ) as { mes: string; ingresosPesos: number; egresosPesos: number }[]
  ).map((m) => ({
    mes: m.mes,
    ingresosPesos: Number(m.ingresosPesos),
    egresosPesos: Number(m.egresosPesos),
    netoPesos: Math.round((Number(m.ingresosPesos) - Number(m.egresosPesos)) * 100) / 100,
  }));

  // Alertas automáticas (69-B y CFDIs en PPD)
  const alertasFiscalesYOperativas: string[] = [];
  const cruce69b = almacen.consultarSqlSoloLectura(
    `
    SELECT p.clave AS rfc, p.nombre AS proveedor, a.estado AS situacion_69b
    FROM entidades p
    JOIN entidades a ON p.inquilino = a.inquilino AND p.clave = a.clave
    WHERE p.inquilino = ? AND p.tipo = 'proveedor' AND a.tipo = 'alerta_69b'
  `,
    [almacen.inquilino]
  );
  for (const c of cruce69b) {
    alertasFiscalesYOperativas.push(
      `PROVEEDOR EN LISTA 69-B (EFOS): ${String(c.proveedor)} (${String(c.rfc)}) — Estado: ${String(c.situacion_69b)}`
    );
  }

  const cfdisPpd = almacen.consultarSqlSoloLectura(
    `
    SELECT id, fecha, entidad_nombre, monto_centavos, moneda, concepto, datos_json
    FROM eventos
    WHERE inquilino = ? AND json_extract(datos_json, '$.metodoPago') = 'PPD'
  `,
    [almacen.inquilino]
  );
  for (const p of cfdisPpd) {
    alertasFiscalesYOperativas.push(
      `CFDI PPD pendiente de complemento de pago (REP): ${String(p.entidad_nombre ?? '')} (${String(p.fecha)}) por ${formateaMoneda(Number(p.monto_centavos), String(p.moneda))}`
    );
  }
  alertasFiscalesYOperativas.push(...cruzarPpdConAgenda(almacen, rad.tablasDisponibles.map((t) => t.nombreTabla), cfdisPpd));

  // 4. Buscar entidades coincidentes
  const todasEntidades = almacen.consultarSqlSoloLectura(
    'SELECT * FROM entidades WHERE inquilino = ? ORDER BY actualizado_en DESC',
    [almacen.inquilino]
  );
  const entidadesEncontradas = todasEntidades
    .filter((e) => {
      if (tokensPregunta.length === 0) return true;
      const bolsa = tokenizarSinAcentos(`${String(e.tipo)} ${String(e.clave)} ${String(e.nombre)} ${String(e.datos_json)}`);
      return tokensPregunta.some((t) => bolsa.includes(t));
    })
    .slice(0, 10)
    .map((e) => ({
      tipo: String(e.tipo),
      clave: String(e.clave),
      nombre: String(e.nombre),
      estado: String(e.estado),
      datos: JSON.parse(String(e.datos_json || '{}')) as Record<string, unknown>,
      origenArchivo: String(e.origen_archivo),
    }));

  // 5. Analizar tablas elásticas relevantes
  const tablasRelacionadas = rad.tablasDisponibles.map((meta) => {
    const colsNumericas = meta.columnas.filter((c) => c.tipoSql === 'REAL' || c.tipoSql === 'INTEGER');
    const resumenNumerico: Record<string, { suma: number; promedio: number; min: number; max: number }> = {};

    for (const col of colsNumericas) {
      const stats = almacen.consultarSqlSoloLectura(
        `SELECT
          ROUND(COALESCE(SUM("${identificador(col.nombre)}"), 0), 2) AS suma,
          ROUND(COALESCE(AVG("${identificador(col.nombre)}"), 0), 2) AS promedio,
          ROUND(COALESCE(MIN("${identificador(col.nombre)}"), 0), 2) AS min,
          ROUND(COALESCE(MAX("${identificador(col.nombre)}"), 0), 2) AS max
         FROM "${identificador(meta.nombreTabla)}"`
      )[0];
      if (stats) {
        resumenNumerico[col.nombre] = {
          suma: Number(stats.suma),
          promedio: Number(stats.promedio),
          min: Number(stats.min),
          max: Number(stats.max),
        };
      }
    }

    const muestraFilas = almacen.consultarSqlSoloLectura(
      `SELECT * FROM "${identificador(meta.nombreTabla)}" LIMIT 8`
    );

    return {
      nombreTabla: meta.nombreTabla,
      origenArchivo: meta.origenArchivo,
      totalFilas: meta.totalFilas,
      resumenNumerico,
      muestraFilas,
    };
  });

  return {
    pregunta,
    estadoBaseDatos: 'CON_DATOS',
    veredictoReglas: {
      reglasAplicables,
      hayRestriccionDura,
      resumenNormativo,
    },
    cifrasDeterministas: {
      ingresosTotales: rad.finanzas.ingresosFormateados,
      egresosTotales: rad.finanzas.egresosFormateados,
      balanceNeto: rad.finanzas.balanceFormateado,
      desglosePorTipoEvento: desglosePorTipo,
      desgloseMensual,
      alertasFiscalesYOperativas,
    },
    tablasRelacionadas,
    entidadesEncontradas,
    evidenciaDocumental: impactos,
    instruccionParaElAgente:
      'Responde de manera directa y concreta usando ÚNICAMENTE las cifras deterministas, las reglas citadas y la evidencia documental devuelta aquí. Si necesitas un filtro o cruce específico sobre alguna de las tablas elásticas listadas, ejecuta `oraculo_sql` con una consulta SELECT.',
  };
}

const SIN_PESO = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'sa', 'cv', 'rl', 'sab', 'sapi', 'sociedad', 'anonima', 'capital', 'variable', 'responsabilidad', 'limitada', 'grupo', 'servicios', 'comercial', 'mexico']);

/**
 * Cruza cada factura en PPD con los eventos de la agenda cargada (`tabla_agenda_*`). Un evento la nombra si menciona
 * su UUID (los 8 primeros caracteres), su serie y folio, el RFC de alguna de las partes, o al menos dos palabras con
 * peso del nombre de la contraparte. Es una coincidencia de texto, no una prueba: por eso dice «posible».
 */
export function cruzarPpdConAgenda(almacen: AlmacenSqliteLocal, tablas: string[], ppd: Record<string, unknown>[]): string[] {
  const agendas = tablas.filter((t) => /^tabla_agenda_[a-z0-9_]+$/.test(t));
  if (!agendas.length || !ppd.length) return [];
  const eventos = agendas.flatMap((t) =>
    almacen.consultarSqlSoloLectura(
      `SELECT fecha_inicio, titulo, descripcion FROM "${identificador(t)}" ORDER BY fecha_inicio`
    )
  ).map((e) => ({ fecha: String(e.fecha_inicio ?? '').slice(0, 10), titulo: String(e.titulo ?? ''), texto: ` ${tokenizarSinAcentos(`${String(e.titulo ?? '')} ${String(e.descripcion ?? '')}`).join(' ')} ` }));
  return ppd.map((p) => {
    const datos = JSON.parse(String(p.datos_json || '{}')) as Record<string, unknown>;
    const nombre = String(p.entidad_nombre ?? '');
    const folio = /^CFDI\s+(\S+):/.exec(String(p.concepto ?? ''))?.[1] ?? '';
    const claves = [String(datos.uuid ?? '').slice(0, 8), folio, String(datos.emisorRfc ?? ''), String(datos.receptorRfc ?? '')]
      .map((c) => tokenizarSinAcentos(c).join(' ')).filter((c) => c.length >= 4);
    const palabras = tokenizarSinAcentos(nombre).filter((w) => w.length >= 4 && !SIN_PESO.has(w));
    const hallado = eventos.find((e) => claves.some((c) => e.texto.includes(` ${c} `)) || palabras.filter((w) => e.texto.includes(` ${w} `)).length >= 2);
    return hallado
      ? `PPD de ${nombre}: posible vencimiento en la agenda el ${hallado.fecha} («${hallado.titulo}»)`
      : `PPD de ${nombre}: sin vencimiento en la agenda cargada`;
  });
}

function tokenizarSinAcentos(texto: string): string[] {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((p) => p.length >= 3);
}
