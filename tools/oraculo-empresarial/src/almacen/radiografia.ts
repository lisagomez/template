/**
 * Devuelve la radiografía completa y determinista del estado actual de la empresa. Separado de
 * `sqlite-local.ts` para no pasar las 500 líneas por archivo.
 */
import { formateaMoneda, identificador, type AlmacenSqliteLocal } from './sqlite-local.ts';
import type { RadiografiaEmpresa, TablaElasticaMeta } from './tipos.ts';

const EXTRA_WHERE_FRAGMENTOS = { ninguno: '', pendientes: "AND estado = 'PENDIENTE'" } as const;

export function obtenerRadiografia(almacen: AlmacenSqliteLocal): RadiografiaEmpresa {
  const contar = (tabla: string, extra: keyof typeof EXTRA_WHERE_FRAGMENTOS = 'ninguno') => {
    const r = almacen.db
      .prepare(
        `SELECT COUNT(*) AS n FROM "${identificador(tabla)}" WHERE inquilino = ? ${EXTRA_WHERE_FRAGMENTOS[extra]}`
      )
      .get(almacen.inquilino) as { n: number };
    return Number(r?.n ?? 0);
  };

  const entidadesPorTipo = almacen.db
    .prepare('SELECT tipo, COUNT(*) AS cantidad FROM entidades WHERE inquilino = ? GROUP BY tipo ORDER BY cantidad DESC')
    .all(almacen.inquilino) as { tipo: string; cantidad: number }[];

  const documentosPorTipo = almacen.db
    .prepare('SELECT tipo, COUNT(*) AS cantidad FROM documentos WHERE inquilino = ? GROUP BY tipo ORDER BY cantidad DESC')
    .all(almacen.inquilino) as { tipo: string; cantidad: number }[];

  const dominioReglas = almacen.db
    .prepare('SELECT dominio, COUNT(*) AS cantidad FROM reglas WHERE inquilino = ? GROUP BY dominio ORDER BY cantidad DESC')
    .all(almacen.inquilino) as { dominio: string; cantidad: number }[];

  const sumasFinanzas = almacen.db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN tipo IN ('cfdi_ingreso', 'venta', 'ingreso', 'cobro') THEN monto_centavos ELSE 0 END), 0) AS ingresos,
        COALESCE(SUM(CASE WHEN tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso', 'pago', 'nomina') THEN monto_centavos ELSE 0 END), 0) AS egresos,
        COUNT(CASE WHEN tipo IN ('cfdi_ingreso', 'venta', 'ingreso') THEN 1 END) AS num_ingresos,
        COUNT(CASE WHEN tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso', 'nomina') THEN 1 END) AS num_egresos
      FROM eventos
      WHERE inquilino = ?
    `)
    .get(almacen.inquilino) as {
      ingresos: number;
      egresos: number;
      num_ingresos: number;
      num_egresos: number;
    };

  const monedas = (
    almacen.db
      .prepare('SELECT DISTINCT moneda FROM eventos WHERE inquilino = ?')
      .all(almacen.inquilino) as { moneda: string }[]
  ).map((m) => m.moneda);

  const topClientes = (
    almacen.db
      .prepare(`
        SELECT
          COALESCE(entidad_id, 'SIN_ID') AS clave,
          COALESCE(entidad_nombre, 'Cliente General') AS nombre,
          ROUND(SUM(monto_centavos) / 100.0, 2) AS totalPesos,
          COUNT(*) AS operaciones
        FROM eventos
        WHERE inquilino = ? AND tipo IN ('cfdi_ingreso', 'venta', 'ingreso')
        GROUP BY clave, nombre
        ORDER BY totalPesos DESC
        LIMIT 5
      `)
      .all(almacen.inquilino) as { clave: string; nombre: string; totalPesos: number; operaciones: number }[]
  );

  const topProveedores = (
    almacen.db
      .prepare(`
        SELECT
          COALESCE(entidad_id, 'SIN_ID') AS clave,
          COALESCE(entidad_nombre, 'Proveedor General') AS nombre,
          ROUND(SUM(monto_centavos) / 100.0, 2) AS totalPesos,
          COUNT(*) AS operaciones
        FROM eventos
        WHERE inquilino = ? AND tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso')
        GROUP BY clave, nombre
        ORDER BY totalPesos DESC
        LIMIT 5
      `)
      .all(almacen.inquilino) as { clave: string; nombre: string; totalPesos: number; operaciones: number }[]
  );

  const tablasDisponibles = (
    almacen.db
      .prepare('SELECT * FROM tablas_elasticas WHERE inquilino = ? ORDER BY nombre_tabla ASC')
      .all(almacen.inquilino) as Record<string, unknown>[]
  ).map((t) => ({
    nombreTabla: String(t.nombre_tabla),
    nombreOriginal: String(t.nombre_original),
    origenArchivo: String(t.origen_archivo),
    columnas: JSON.parse(String(t.columnas_json)) as TablaElasticaMeta['columnas'],
    totalFilas: Number(t.total_filas),
    ingestadoEn: String(t.ingestado_en),
  }));

  const ingresosCentavos = Number(sumasFinanzas.ingresos ?? 0);
  const egresosCentavos = Number(sumasFinanzas.egresos ?? 0);
  const balanceNetoCentavos = ingresosCentavos - egresosCentavos;
  const cadena = almacen.verificarCadenaEventos();

  return {
    inquilino: almacen.inquilino,
    modoAlmacen: (process.env.ORACULO_MODO as 'local' | 'cloudflare') || 'local',
    rutaBaseDatos: almacen.rutaDb,
    resumenGeneral: {
      totalDocumentos: contar('documentos'),
      totalEntidades: contar('entidades'),
      totalEventos: contar('eventos'),
      totalReglas: contar('reglas'),
      totalTablasElasticas: contar('tablas_elasticas'),
      propuestasPendientesFreno: contar('propuestas_freno', 'pendientes'),
    },
    entidadesPorTipo,
    documentosPorTipo,
    finanzas: {
      ingresosCentavos,
      egresosCentavos,
      balanceNetoCentavos,
      ingresosFormateados: formateaMoneda(ingresosCentavos),
      egresosFormateados: formateaMoneda(egresosCentavos),
      balanceFormateado: formateaMoneda(balanceNetoCentavos),
      totalFacturasIngreso: Number(sumasFinanzas.num_ingresos ?? 0),
      totalFacturasEgreso: Number(sumasFinanzas.num_egresos ?? 0),
      monedasDetectadas: monedas.length > 0 ? monedas : ['MXN'],
    },
    topClientes,
    topProveedores,
    tablasDisponibles,
    dominioReglas,
    integridadCadenaEventos: {
      integra: cadena.integra,
      eventosVerificados: cadena.eventosVerificados,
      ultimaHuella: cadena.ultimaHuella,
    },
  };
}
