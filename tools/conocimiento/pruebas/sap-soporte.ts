/**
 * La primera regla real de `sap-soporte` (0.3.0), por el camino de quien la consume: el motor del grafo sobre el paquete
 * ensamblado, con el documento que arma el triage de Soporte SAP a partir de la huella («Objetos: …»). Un dump
 * MESSAGE_TYPE_UNKNOWN va al experto con su diagnóstico; sin ese dump, o en un sistema que la regla no nombra, no hay regla.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import conocimiento from '../dist/index.js'
import { evaluaSeguro, validaConocimiento } from '../../grafo-conocimiento/dist/index.js'

const c = validaConocimiento(conocimiento).conocimiento!
const pregunta = (regimen: string, descripcion: string) =>
  evaluaSeguro(c, { contexto: { jurisdiccion: 'MX', dimension: 'soporte_sap', regimen }, conceptos: [{ descripcion }] })
const concepto = (r: ReturnType<typeof pregunta>) => ('conceptos' in r ? r.conceptos[0] : undefined)

test('un dump MESSAGE_TYPE_UNKNOWN, en S/4HANA o en ECC, va al experto con la regla y su fuente', () => {
  for (const sistema of ['S4HANA', 'ECC']) {
    const x = concepto(pregunta(sistema, 'Objetos: MESSAGE_TYPE_UNKNOWN, CL_WDR_VIEW, SAPLSRFC.'))
    assert.equal(x?.categoria, 'SAP_DUMP_MESSAGE_TYPE_UNKNOWN', sistema)
    assert.equal(x?.veredicto, 'escalar_al_experto', sistema)
    assert.equal(x?.fuente?.clave, 'SAP-DUMP-MESSAGE-TYPE-UNKNOWN', sistema)
    assert.match(x?.fuente?.cita ?? '', /^Experiencia documentada del experto/)
  }
})

test('sin el dump, o en un sistema que la regla no nombra, no hay regla: no se afirma nada', () => {
  assert.notEqual(concepto(pregunta('S4HANA', 'Objetos: MESSAGE_TYPE_X, CX_SY_ZERODIVIDE.'))?.motivo, 'regla')
  assert.notEqual(concepto(pregunta('GENERAL', 'Objetos: MESSAGE_TYPE_UNKNOWN.'))?.motivo, 'regla')
})
