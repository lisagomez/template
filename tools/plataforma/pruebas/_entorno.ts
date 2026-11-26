/** Se importa PRIMERO: llaves y laboratorio de las pruebas en temporales, nunca en el home de quien corre el validate. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
process.env['T25_LLAVES'] ??= mkdtempSync(join(tmpdir(), 't25-llaves-prueba-'))
process.env['T25_LAB'] ??= mkdtempSync(join(tmpdir(), 't25-lab-prueba-'))
// Las pruebas construyen releases en registros TEMPORALES con el código que haya: lo declaran y queda en la procedencia.
process.env['T25_PERMITE_SUCIO'] ??= '1'
