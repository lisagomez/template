/** Proceso del Orquestador de juguete: estado en PGlite con RLS, y clientes A2A hacia los otros dos. */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { creaOrquestador } from '../../dist/index.js';
import { AlmacenPglite } from '../../dist/pglite/index.js';
import {
  SKILLS_ORQUESTADOR, creaClienteA2A, creaServicioA2A, emiteToken, exigeEntorno, llavePrivada, manejadorOrquestador,
  puertoEjecutorA2A, puertoSupervisorA2A, sirve, verificadorDe,
} from '../../dist/a2a/index.js';
import { departamentoDemo } from './comun.ts';

const secretoInterno = exigeEntorno('TRIO_SECRETO_INTERNO');
const verificador = verificadorDe(JSON.parse(exigeEntorno('TRIO_PUBLICAS')) as Record<string, string>);
const token = (servicio: string, skills: string[]) => (inquilino: string) => emiteToken(secretoInterno, { tenant: inquilino, servicio, skills, exp: Date.now() + 300_000 });
const plazoMs = Number(process.env.TRIO_PLAZO_CLIENTE_MS ?? 5_000);

const db = new PGlite(process.env.TRIO_PGLITE ?? undefined);
await db.exec(readFileSync(new URL('../../migraciones/propuesta-trio.sql', import.meta.url), 'utf8'));

const orquestador = creaOrquestador({
  almacen: new AlmacenPglite(db),
  ejecutor: puertoEjecutorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_EJECUTOR')}/.well-known/agent-card.json`, token: token('ejecutor', ['ejecuta']), verificador, plazoMs })),
  supervisor: puertoSupervisorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_SUPERVISOR')}/.well-known/agent-card.json`, token: token('supervisor', ['juzga', 'huella']), verificador, plazoMs })),
  departamentos: [departamentoDemo],
  pausaMs: 100,
  sinEstadoMax: Number(process.env.TRIO_SIN_ESTADO_MAX ?? 5),
});
const servicio = creaServicioA2A({
  nombre: 'orquestador', descripcion: 'Entiendo, reparto y llevo el estado. No escribo ni apruebo.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_ORQUESTADOR,
  manejador: manejadorOrquestador(orquestador), secretoTokens: exigeEntorno('TRIO_SECRETO_CLIENTES'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'orquestador',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
