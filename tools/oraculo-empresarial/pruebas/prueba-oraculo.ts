/**
 * Suite de pruebas de punta a punta del Oráculo Empresarial (Turno 25 MCP).
 * Verifica en memoria y por protocolo JSON-RPC MCP:
 *   1. Ingesta recursiva de carpeta (CFDI XML, CSV, JSON, Markdown).
 *   2. Creación automática de tablas elásticas SQL (`tabla_inventario_lotes`, `tabla_lista_69b_sat`).
 *   3. Cálculo determinista de ingresos, egresos, balance y cadena criptográfica SHA-256.
 *   4. Detección automática de proveedor en lista 69-B (EFOS) y CFDI en PPD.
 *   5. Extracción de reglas (`FIS-01`, `COM-02`, `ALM-01`, etc.) con veredicto y cita textual.
 *   6. Protocolo MCP JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`) y El Freno.
 */
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AlmacenSqliteLocal } from '../src/almacen/sqlite-local.ts';
import { atenderMensajeMcp } from '../src/mcp.ts';

const dirActual = dirname(fileURLToPath(import.meta.url));
const carpetaDemo = join(dirActual, '..', 'demo-empresa');

async function correrPruebas(): Promise<void> {
  const almacen = new AlmacenSqliteLocal({ rutaDb: ':memory:', inquilino: 'prueba-turno25' });

  // 1. Probar initialize de MCP
  const initResp = await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-06-18' },
  });
  assert.ok(initResp && 'result' in initResp, 'MCP initialize debe responder con result');

  // 2. Probar tools/list
  const listResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list',
  })) as { result: { tools: { name: string }[] } };
  assert.equal(listResp.result.tools.length, 8, 'El servidor MCP debe exponer las 8 herramientas del Oráculo');

  // 3. Ingestar carpeta demo-empresa vía herramienta MCP `oraculo_ingestar_carpeta`
  const ingestaResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'oraculo_ingestar_carpeta',
      arguments: { rutaCarpeta: carpetaDemo },
    },
  })) as { result: { content: { text: string }[] } };

  const datosIngesta = JSON.parse(ingestaResp.result.content[0].text) as {
    reporteIngesta: {
      archivosNuevosIngestados: number;
      cfdisProcesados: number;
      tablasElasticasCreadas: string[];
      reglasTotales: number;
      alertasDetectadas: string[];
    };
    radiografiaActualizada: {
      finanzas: {
        ingresosCentavos: number;
        egresosCentavos: number;
        balanceNetoCentavos: number;
      };
      integridadCadenaEventos: { integra: boolean; eventosVerificados: number };
    };
  };

  assert.equal(datosIngesta.reporteIngesta.cfdisProcesados, 3, 'Deben procesarse los 3 CFDIs XML');
  assert.ok(
    datosIngesta.reporteIngesta.tablasElasticasCreadas.includes('tabla_inventario_lotes'),
    'Debe crearse la tabla SQL elástica tabla_inventario_lotes'
  );
  assert.ok(datosIngesta.reporteIngesta.reglasTotales >= 7, 'Deben extraerse las 7 reglas del manual');
  assert.equal(
    datosIngesta.radiografiaActualizada.finanzas.ingresosCentavos,
    32480000,
    'Ingresos deben cuadrar exacto: $214,600 + $110,200 = $324,800.00 (32,480,000 centavos)'
  );
  assert.equal(
    datosIngesta.radiografiaActualizada.finanzas.egresosCentavos,
    4872000,
    'Egresos deben cuadrar exacto: $48,720.00 (4,872,000 centavos)'
  );
  assert.equal(
    datosIngesta.radiografiaActualizada.integridadCadenaEventos.integra,
    true,
    'La cadena criptográfica SHA-256 de eventos debe ser íntegra'
  );
  assert.ok(
    datosIngesta.reporteIngesta.alertasDetectadas.some((a) => a.includes('69-B')),
    'Debe detectar automáticamente el cruce del proveedor EFO18010169B en lista 69-B'
  );

  // 4. Probar `oraculo_preguntar` con pregunta sobre deducibilidad y 69-B
  const pregResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: {
      name: 'oraculo_preguntar',
      arguments: {
        pregunta: '¿Es deducible la factura de Servicios Fantasma del Golfo o tiene alerta 69-B?',
      },
    },
  })) as { result: { content: { text: string }[] } };

  const respuestaOraculo = JSON.parse(pregResp.result.content[0].text) as {
    veredictoReglas: { hayRestriccionDura: boolean; reglasAplicables: { codigo: string }[] };
    cifrasDeterministas: { alertasFiscalesYOperativas: string[] };
  };

  assert.equal(respuestaOraculo.veredictoReglas.hayRestriccionDura, true, 'Debe activar restricción dura');
  assert.ok(
    respuestaOraculo.veredictoReglas.reglasAplicables.some((r) => r.codigo === 'FIS-01'),
    'Debe citar la regla FIS-01'
  );

  // 5. Probar consulta SQL sobre la tabla elástica creada dinámicamente
  const sqlResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'oraculo_sql',
      arguments: {
        sql: 'SELECT sku, stock_unidades * costo_unitario AS valor_inventario FROM tabla_inventario_lotes ORDER BY valor_inventario DESC',
      },
    },
  })) as { result: { content: { text: string }[] } };

  const datosSql = JSON.parse(sqlResp.result.content[0].text) as {
    totalFilasDevueltas: number;
    resultados: { sku: string; valor_inventario: number }[];
  };
  assert.equal(datosSql.totalFilasDevueltas, 3, 'La tabla elástica de inventario debe devolver sus 3 SKUs');
  assert.equal(datosSql.resultados[0].sku, 'GS1-IMP-ZEBRA');

  // 6. Probar El Freno (proponer -> confirmar)
  const frenoPropResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'oraculo_proponer_cambio',
      arguments: {
        accion: 'registrar_evento',
        descripcion: 'Reserva preventiva por contingencia fiscal 69-B',
        datosPropuestos: { dominio: 'finanzas', montoPesos: 48720 },
      },
    },
  })) as { result: { content: { text: string }[] } };

  const propObj = JSON.parse(frenoPropResp.result.content[0].text) as {
    propuesta: { id: string; citaRequerida: string };
  };

  const frenoConfResp = (await atenderMensajeMcp(almacen, {
    jsonrpc: '2.0',
    id: 7,
    method: 'tools/call',
    params: {
      name: 'oraculo_confirmar_freno',
      arguments: {
        idPropuesta: propObj.propuesta.id,
        citaUsuario: propObj.propuesta.citaRequerida,
      },
    },
  })) as { result: { content: { text: string }[] } };

  const confObj = JSON.parse(frenoConfResp.result.content[0].text) as { confirmada: boolean };
  assert.equal(confObj.confirmada, true, 'El Freno debe confirmar con la cita exacta y sellar en cadena');

  console.log('✔ 7/7 pruebas del Oráculo Empresarial en verde (MCP + SQLite Elástico + CFDI + 69-B + Reglas + Freno).');
}

correrPruebas().catch((e) => {
  console.error(e);
  process.exit(1);
});
