/**
 * El Freno (compuerta humana para escrituras propuestas por el agente), la verificación de la cadena
 * criptográfica de eventos y el borrado total de la casa. Separado de `sqlite-local.ts` para no pasar las
 * 500 líneas por archivo.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { guardarEntidad, guardarRegla, registrarEvento } from './escrituras.ts';
import { identificador, sha256, type AlmacenSqliteLocal } from './sqlite-local.ts';
import type { EventoEmpresa, PropuestaFreno, ReglaEmpresa } from './tipos.ts';

/**
 * Borra todo lo cargado, de todos los inquilinos: filas, tablas elásticas, índice de búsqueda y las copias de los
 * documentos. Borrar filas no basta (medido el 2026-11-16 con la demo): sin `VACUUM`, el RFC 69-B seguía 11 veces en
 * las páginas libres del archivo; y con la base abierta, sin vaciar el WAL, seguía 214 veces en `-wal`. En
 * `archivos/` solo se borra lo que tiene nombre de copia (hash + extensión): lo demás no es del Oráculo.
 */
export function vaciarTodo(almacen: AlmacenSqliteLocal): { tablasBorradas: number; copiasBorradas: number } {
  const tablas = almacen.consultarSqlSoloLectura('SELECT nombre_tabla FROM tablas_elasticas');
  almacen.db.exec(`
    DELETE FROM entidades;
    DELETE FROM eventos;
    DELETE FROM documentos;
    DELETE FROM reglas;
    DELETE FROM propuestas_freno;
    DELETE FROM indice_busqueda;
  `);
  for (const t of tablas) almacen.db.exec(`DROP TABLE IF EXISTS "${identificador(String(t.nombre_tabla))}";`);
  almacen.db.exec('DELETE FROM tablas_elasticas;');
  almacen.db.exec('VACUUM;');
  almacen.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');

  let copiasBorradas = 0;
  if (almacen.rutaDb !== ':memory:' && existsSync(almacen.rutaBlobs)) {
    for (const nombre of readdirSync(almacen.rutaBlobs)) {
      if (!/^[0-9a-f]{64}\.[a-z0-9]{1,10}$/.test(nombre)) continue;
      rmSync(join(almacen.rutaBlobs, nombre));
      copiasBorradas++;
    }
  }
  return { tablasBorradas: tablas.length, copiasBorradas };
}

/** Verifica de punta a punta la cadena criptográfica SHA-256 de los eventos. */
export function verificarCadenaEventos(
  almacen: AlmacenSqliteLocal
): { integra: boolean; eventosVerificados: number; ultimaHuella: string; falloEnId?: string } {
  const filas = almacen.db
    .prepare('SELECT * FROM eventos WHERE inquilino = ? ORDER BY rowid ASC')
    .all(almacen.inquilino) as Record<string, unknown>[];

  let huellaEsperadaPrevia = 'GENESIS_00000000000000000000000000000000000000000000000000000000';
  for (const f of filas) {
    if (String(f.huella_previa) !== huellaEsperadaPrevia) {
      return {
        integra: false,
        eventosVerificados: filas.length,
        ultimaHuella: huellaEsperadaPrevia,
        falloEnId: String(f.id),
      };
    }
    const material = [
      String(f.inquilino),
      String(f.id),
      String(f.dominio),
      String(f.tipo),
      String(f.fecha),
      String(f.entidad_id ?? ''),
      String(f.monto_centavos),
      String(f.moneda),
      String(f.concepto),
      String(f.datos_json),
      huellaEsperadaPrevia,
    ].join('|');
    const calculada = sha256(material);
    if (calculada !== String(f.huella)) {
      return {
        integra: false,
        eventosVerificados: filas.length,
        ultimaHuella: calculada,
        falloEnId: String(f.id),
      };
    }
    huellaEsperadaPrevia = calculada;
  }

  return {
    integra: true,
    eventosVerificados: filas.length,
    ultimaHuella: huellaEsperadaPrevia,
  };
}

/** Crea una propuesta en El Freno para que ninguna escritura ocurra sin confirmación humana. */
export function crearPropuestaFreno(
  almacen: AlmacenSqliteLocal,
  entrada: { accion: string; descripcion: string; datosPropuestos: Record<string, unknown> }
): PropuestaFreno {
  const id = `freno_${randomUUID().slice(0, 8)}`;
  const ahora = new Date().toISOString();
  const citaRequerida = `CONFIRMAR ${id}`;
  const datosStr = JSON.stringify(entrada.datosPropuestos);
  const huella = sha256(`${almacen.inquilino}|${id}|${entrada.accion}|${datosStr}|${ahora}`);

  almacen.db
    .prepare(`
      INSERT INTO propuestas_freno (
        id, inquilino, accion, descripcion, datos_json, cita_requerida, huella, estado, creado_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', ?)
    `)
    .run(id, almacen.inquilino, entrada.accion, entrada.descripcion, datosStr, citaRequerida, huella, ahora);

  return {
    id,
    inquilino: almacen.inquilino,
    accion: entrada.accion,
    descripcion: entrada.descripcion,
    datosPropuestos: entrada.datosPropuestos,
    citaRequerida,
    huella,
    estado: 'PENDIENTE',
    creadoEn: ahora,
    resueltoEn: null,
  };
}

/** Confirma y ejecuta una propuesta de El Freno verificando la cita textual exacta. */
export function confirmarPropuestaFreno(
  almacen: AlmacenSqliteLocal,
  idPropuesta: string,
  citaUsuario: string
): { confirmada: boolean; motivo: string; eventoGenerado?: EventoEmpresa } {
  const fila = almacen.db
    .prepare('SELECT * FROM propuestas_freno WHERE inquilino = ? AND id = ?')
    .get(almacen.inquilino, idPropuesta) as Record<string, unknown> | undefined;

  if (!fila) {
    return { confirmada: false, motivo: `No existe la propuesta ${idPropuesta}.` };
  }
  if (String(fila.estado) !== 'PENDIENTE') {
    return { confirmada: false, motivo: `La propuesta ${idPropuesta} ya está en estado ${String(fila.estado)}.` };
  }
  const citaEsperada = String(fila.cita_requerida);
  if (citaUsuario.trim() !== citaEsperada) {
    return {
      confirmada: false,
      motivo: `Cita de confirmación incorrecta. Para autorizar esta acción debes indicar exactamente: "${citaEsperada}"`,
    };
  }

  const ahora = new Date().toISOString();
  const datos = JSON.parse(String(fila.datos_json)) as Record<string, unknown>;
  const accion = String(fila.accion);

  // Ejecutar acción y sellar evento en la cadena
  if (accion === 'registrar_regla' && typeof datos.codigo === 'string') {
    guardarRegla(almacen, {
      dominio: String(datos.dominio ?? 'general'),
      codigo: String(datos.codigo),
      titulo: String(datos.titulo ?? datos.codigo),
      condicion: String(datos.condicion ?? 'Siempre'),
      veredicto: (datos.veredicto as ReglaEmpresa['veredicto']) ?? 'OBLIGATORIO',
      explicacion: String(datos.explicacion ?? ''),
      citaTextual: String(datos.citaTextual ?? fila.descripcion),
      origenArchivo: 'aprobado_por_freno',
    });
  } else if (accion === 'registrar_entidad' && typeof datos.clave === 'string') {
    guardarEntidad(almacen, {
      tipo: String(datos.tipo ?? 'general'),
      clave: String(datos.clave),
      nombre: String(datos.nombre ?? datos.clave),
      datos,
      origenArchivo: 'aprobado_por_freno',
    });
  }

  const evento = registrarEvento(almacen, {
    dominio: String(datos.dominio ?? 'operacion'),
    tipo: accion,
    fecha: String(datos.fecha ?? ahora.slice(0, 10)),
    entidadId: typeof datos.entidadId === 'string' ? datos.entidadId : null,
    entidadNombre: typeof datos.entidadNombre === 'string' ? datos.entidadNombre : null,
    montoCentavos: typeof datos.montoPesos === 'number' ? Math.round(datos.montoPesos * 100) : 0,
    moneda: typeof datos.moneda === 'string' ? datos.moneda : 'MXN',
    concepto: String(fila.descripcion),
    datos: { ...datos, frenoId: idPropuesta, huellaPropuesta: String(fila.huella) },
    origenArchivo: 'freno_humano',
  });

  almacen.db
    .prepare("UPDATE propuestas_freno SET estado = 'CONFIRMADA', resuelto_en = ? WHERE id = ?")
    .run(ahora, idPropuesta);

  return {
    confirmada: true,
    motivo: `Propuesta ${idPropuesta} confirmada y sellada en la cadena con huella ${evento.huella.slice(0, 16)}…`,
    eventoGenerado: evento,
  };
}
