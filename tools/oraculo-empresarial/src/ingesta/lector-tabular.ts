/**
 * Lector elástico de tablas (CSV, TSV y JSON).
 * Convierte cualquier hoja de datos que venga en la carpeta de la empresa en:
 *   1. Una tabla SQL consultable en vivo (`tabla_<nombre>`) dentro de SQLite.
 *   2. Entidades del catálogo maestro si detecta clientes, proveedores, productos, empleados o lotes.
 *   3. Eventos contables/operativos si detecta montos, ventas, gastos o movimientos.
 */
import { basename, extname } from 'node:path';
import type { AlmacenSqliteLocal } from '../almacen/sqlite-local.ts';
import type { TablaElasticaMeta } from '../almacen/tipos.ts';

export function parsearCsv(contenido: string): Record<string, string>[] {
  const lineas = contenido
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lineas.length < 2) return [];

  // Detectar delimitador predominante en la cabecera
  const cabeceraBruta = lineas[0];
  const cuentaComas = (cabeceraBruta.match(/,/g) || []).length;
  const cuentaPuntoYComa = (cabeceraBruta.match(/;/g) || []).length;
  const cuentaTabs = (cabeceraBruta.match(/\t/g) || []).length;
  const delimitador =
    cuentaTabs > cuentaComas && cuentaTabs > cuentaPuntoYComa
      ? '\t'
      : cuentaPuntoYComa > cuentaComas
        ? ';'
        : ',';

  const partirLinea = (linea: string): string[] => {
    const celdas: string[] = [];
    let actual = '';
    let enComillas = false;
    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (ch === '"') {
        if (enComillas && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else {
          enComillas = !enComillas;
        }
      } else if (ch === delimitador && !enComillas) {
        celdas.push(actual.trim());
        actual = '';
      } else {
        actual += ch;
      }
    }
    celdas.push(actual.trim());
    return celdas;
  };

  const cabeceras = partirLinea(cabeceraBruta).map((h, i) => h || `columna_${i + 1}`);
  const filas: Record<string, string>[] = [];

  for (let i = 1; i < lineas.length; i++) {
    const valores = partirLinea(lineas[i]);
    if (valores.every((v) => v === '')) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < cabeceras.length; c++) {
      obj[cabeceras[c]] = valores[c] ?? '';
    }
    filas.push(obj);
  }

  return filas;
}

function buscarColumna(claves: string[], patrones: RegExp[]): string | null {
  for (const p of patrones) {
    const encontrada = claves.find((k) => p.test(k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
    if (encontrada) return encontrada;
  }
  return null;
}

export function ingestarTablaEnAlmacen(
  almacen: AlmacenSqliteLocal,
  rutaArchivo: string,
  filas: Record<string, string | number | boolean | null>[]
): {
  tablaMeta: TablaElasticaMeta | null;
  entidadesCreadas: number;
  eventosCreados: number;
  resumen: string;
} {
  const nombreBase = basename(rutaArchivo, extname(rutaArchivo));
  const tablaMeta = almacen.crearTablaElastica(nombreBase, rutaArchivo, filas);
  if (!tablaMeta || filas.length === 0) {
    return { tablaMeta: null, entidadesCreadas: 0, eventosCreados: 0, resumen: 'Tabla vacía' };
  }

  const claves = Object.keys(filas[0]);
  const nombrePalabras = nombreBase.toLowerCase().replace(/[_-]+/g, ' ');

  let entidadesCreadas = 0;
  let eventosCreados = 0;

  const colClave = buscarColumna(claves, [/^(id|codigo|clave|rfc|sku|curp|lote|cuenta|folio)$/i, /(rfc|sku|codigo|clave|id)/i]);
  const colNombre = buscarColumna(claves, [/^(nombre|razon_social|cliente|proveedor|producto|empleado|descripcion|concepto|titulo)$/i, /(nombre|razon|cliente|proveedor|producto|empleado)/i]);
  const colMonto = buscarColumna(claves, [/^(total|monto|importe|subtotal|precio|costo|sueldo|salario|saldo|valor)$/i, /(total|monto|importe|precio|costo|saldo)/i]);
  const colFecha = buscarColumna(claves, [/^(fecha|date|periodo|mes|creado|emision)$/i, /(fecha|periodo)/i]);
  const colTipoMov = buscarColumna(claves, [/^(tipo|categoria|movimiento|naturaleza|flujo)$/i]);

  // Determinar si la tabla describe un catálogo de entidades
  const esCatalogoEntidad =
    /\b(clientes?|proveedore?s?|productos?|inventarios?|catalogos?|empleados?|personal|nominas?|activos?|lotes?|directorios?)\b/i.test(nombrePalabras);

  // Determinar si la tabla describe transacciones/eventos individuales (y no saldos bancarios o presupuestos agregados)
  const esTablaSaldosOResumen =
    /\b(bancos?|flujos?|presupuestos?|antiguedad|cartera|comisione?s?|indicadore?s?|kpis?|temperaturas?|tickets?|movimientos?)\b/i.test(nombrePalabras);
  const esTablaEventos =
    !esTablaSaldosOResumen &&
    /\b(ventas?|ingresos?|gastos?|egresos?|compras?|facturas?|transaccione?s?|cobros?|pagos?|pedidos?)\b/i.test(nombrePalabras);

  const tipoEntidadInferido =
    /\b(clientes?|directorios?)\b/i.test(nombrePalabras)
      ? 'cliente'
      : /\bproveedore?s?\b/i.test(nombrePalabras)
        ? 'proveedor'
        : /\b(empleados?|personal|nominas?)\b/i.test(nombrePalabras)
          ? 'empleado'
          : /\blotes?\b/i.test(nombrePalabras)
            ? 'lote'
            : /\bactivos?\b/i.test(nombrePalabras)
              ? 'activo'
              : 'producto';

  for (let i = 0; i < filas.length; i++) {
    const f = filas[i];
    const datosLimpios: Record<string, unknown> = { ...f };

    if (esCatalogoEntidad && (colClave || colNombre)) {
      const claveVal = String(f[colClave ?? colNombre!] ?? `${nombreBase}_${i + 1}`).trim();
      const nombreVal = String(f[colNombre ?? colClave!] ?? claveVal).trim();
      if (claveVal && nombreVal) {
        almacen.guardarEntidad({
          tipo: tipoEntidadInferido,
          clave: claveVal,
          nombre: nombreVal,
          datos: datosLimpios,
          origenArchivo: rutaArchivo,
        });
        entidadesCreadas++;
      }
    }

    if (esTablaEventos && colMonto) {
      const brutoMonto = String(f[colMonto] ?? '0').replace(/[$,\s]/g, '');
      const montoNum = Number(brutoMonto);
      if (Number.isFinite(montoNum) && montoNum !== 0) {
        const tipoFila = colTipoMov ? String(f[colTipoMov] ?? '').toLowerCase() : '';
        const esEgreso =
          /\b(gastos?|egresos?|compras?|pagos?|costos?|salidas?)\b/i.test(nombrePalabras) ||
          /gasto|egreso|compra|pago|cargo|salida/i.test(tipoFila) ||
          montoNum < 0;

        const tipoEvento = esEgreso ? 'gasto' : 'venta';
        const dominio = esEgreso ? 'compras' : 'ventas';
        const fechaVal = colFecha ? String(f[colFecha] ?? '').slice(0, 10) : new Date().toISOString().slice(0, 10);
        const entidadNombre = colNombre ? String(f[colNombre] ?? '') : null;
        const entidadClave = colClave ? String(f[colClave] ?? '') : entidadNombre;

        almacen.registrarEvento({
          id: `evt_tab_${tablaMeta.nombreTabla}_${i + 1}`,
          dominio,
          tipo: tipoEvento,
          fecha: fechaVal || '2026-01-01',
          entidadId: entidadClave || null,
          entidadNombre: entidadNombre || null,
          montoCentavos: Math.round(Math.abs(montoNum) * 100),
          moneda: String(f['moneda'] ?? f['Moneda'] ?? 'MXN'),
          concepto: `${nombreBase}: ${entidadNombre || claveResumen(f)}`,
          datos: datosLimpios,
          origenArchivo: rutaArchivo,
        });
        eventosCreados++;
      }
    }
  }

  const listaCols = tablaMeta.columnas.map((c) => `${c.nombre} (${c.tipoSql})`).join(', ');
  const resumen = `Tabla SQL "${tablaMeta.nombreTabla}" con ${filas.length} filas y columnas: [${listaCols}]. Entidades extraídas: ${entidadesCreadas}, Eventos: ${eventosCreados}.`;

  return { tablaMeta, entidadesCreadas, eventosCreados, resumen };
}

function claveResumen(fila: Record<string, unknown>): string {
  return Object.entries(fila)
    .slice(0, 3)
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(', ');
}
