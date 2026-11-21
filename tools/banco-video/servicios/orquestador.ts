/**
 * Proceso del Orquestador del banco: estado en PGlite con RLS (laboratorio), y clientes A2A hacia el
 * Ejecutor y el Supervisor que verifican la firma de su Agent Card antes de delegar.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { creaOrquestador } from '../../trio/dist/index.js';
import { AlmacenPglite } from '../../trio/dist/pglite/index.js';
import {
  SKILLS_ORQUESTADOR, creaClienteA2A, creaServicioA2A, emiteToken, exigeEntorno, llavePrivada, manejadorOrquestador,
  puertoEjecutorA2A, puertoSupervisorA2A, sirve, verificadorDe,
} from '../../trio/dist/a2a/index.js';
import { departamentoClips, departamentoLista } from '../dist/index.js';
import { rutas } from './comun.ts';

const secreto = exigeEntorno('TRIO_SECRETO_INTERNO');
const verificador = verificadorDe(JSON.parse(exigeEntorno('TRIO_PUBLICAS')) as Record<string, string>);
const token = (servicio: string, skills: string[]) => (inquilino: string) => emiteToken(secreto, { tenant: inquilino, servicio, skills, exp: Date.now() + 300_000 });
const plazoMs = Number(process.env.TRIO_PLAZO_CLIENTE_MS ?? 30_000);

const db = new PGlite(join(rutas.raiz, 'orquestador-pglite'));
await db.exec(readFileSync(new URL('../../trio/migraciones/propuesta-trio.sql', import.meta.url), 'utf8'));

const orquestador = creaOrquestador({
  almacen: new AlmacenPglite(db),
  ejecutor: puertoEjecutorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_EJECUTOR')}/.well-known/agent-card.json`, token: token('ejecutor', ['ejecuta']), verificador, plazoMs })),
  supervisor: puertoSupervisorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_SUPERVISOR')}/.well-known/agent-card.json`, token: token('supervisor', ['juzga', 'huella']), verificador, plazoMs })),
  departamentos: [departamentoClips, departamentoLista],
  pausaMs: Number(process.env.BANCO_VIDEO_PAUSA_MS ?? 250),
  plazoMs: 3_600_000,
});
const servicio = creaServicioA2A({
  nombre: 'orquestador', descripcion: 'Reparto las tomas de la prueba de motores de video (departamento de prueba, no el generador de tomas) y llevo su estado. No genero ni apruebo.',
  base: exigeEntorno('TRIO_BASE'), skills: SKILLS_ORQUESTADOR, manejador: manejadorOrquestador(orquestador),
  secretoTokens: exigeEntorno('TRIO_SECRETO_CLIENTES'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'orquestador',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
