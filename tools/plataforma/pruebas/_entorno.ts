/** Se importa PRIMERO: llaves y laboratorio de las pruebas en temporales, nunca en el home de quien corre el validate. */
import { mkdtempSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
// El laboratorio VIVO (el de la pool en marcha), antes de apuntar el de las pruebas a un temporal: los sabotajes contra
// las superficies vivas leen de ahí sus credenciales.
process.env['T25_LAB_VIVO'] ??= process.env['T25_LAB'] ?? join(homedir(), '.t25-lab')
process.env['T25_LLAVES'] ??= mkdtempSync(join(tmpdir(), 't25-llaves-prueba-'))
process.env['T25_LAB'] ??= mkdtempSync(join(tmpdir(), 't25-lab-prueba-'))
// Las pruebas construyen releases en registros TEMPORALES con el código que haya: lo declaran y queda en la procedencia.
process.env['T25_PERMITE_SUCIO'] ??= '1'
