/**
 * Proceso del Orquestador de landings: entiende sin modelo, lleva el estado en PGlite con RLS y
 * reparte por A2A. El Ejecutor no conoce la dirección del Supervisor: la conoce solo este proceso.
 *
 * Una liga solo se abre si está en la lista: abrir ligas es superficie de red y aquí es laboratorio.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { creaOrquestador } from '../../trio/dist/index.js';
import { AlmacenPglite } from '../../trio/dist/pglite/index.js';
import {
  SKILLS_ORQUESTADOR, creaClienteA2A, creaServicioA2A, emiteToken, exigeEntorno, llavePrivada, manejadorOrquestador, puertoEjecutorA2A, puertoSupervisorA2A, sirve, verificadorDe,
} from '../../trio/dist/a2a/index.js';
import { Expediente, cargaInquilinos, cargaPerfiles, departamentoLanding } from '../dist/index.js';
import { REPO, rutas } from './comun.ts';

const r = rutas();
const secretoInterno = exigeEntorno('TRIO_SECRETO_INTERNO');
const verificador = verificadorDe(JSON.parse(exigeEntorno('TRIO_PUBLICAS')) as Record<string, string>);
const token = (servicio: string, skills: string[]) => (inquilino: string) => emiteToken(secretoInterno, { tenant: inquilino, servicio, skills, exp: Date.now() + 300_000 });
const plazoMs = 10_000;

mkdirSync(dirname(r.pglite), { recursive: true });
const db = new PGlite(r.pglite);
await db.exec(readFileSync(new URL('../../trio/migraciones/propuesta-trio.sql', import.meta.url), 'utf8'));

const inquilinos = cargaInquilinos({ repo: REPO });
const permitidas = (process.env.LANDING_SITIOS_PERMITIDOS ?? '').split(',').filter(Boolean);
async function leeSitio(url: string): Promise<string> {
  if (!permitidas.some((p) => url.startsWith(p))) throw new Error('Esa liga no la puedo abrir aquí. Descríbeme tu marca en una frase, como «verde bosque y crema».');
  const resp = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  return (await resp.text()).slice(0, 200_000);
}

const orquestador = creaOrquestador({
  almacen: new AlmacenPglite(db),
  ejecutor: puertoEjecutorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_EJECUTOR')}/.well-known/agent-card.json`, token: token('ejecutor', ['ejecuta']), verificador, plazoMs })),
  supervisor: puertoSupervisorA2A(creaClienteA2A({ urlTarjeta: `${exigeEntorno('TRIO_URL_SUPERVISOR')}/.well-known/agent-card.json`, token: token('supervisor', ['juzga', 'huella']), verificador, plazoMs })),
  departamentos: [departamentoLanding({ inquilino: (s) => inquilinos.get(s) ?? null, expediente: new Expediente(r.expediente), perfiles: cargaPerfiles(), leeSitio })],
  pausaMs: 200, plazoMs: 1_800_000,
});
const recuperadas = await orquestador.recuperaHuerfanas([...inquilinos.keys()]);
if (recuperadas.length) console.error(`[orquestador] huérfanas: ${recuperadas.join(', ')}`);

const servicio = creaServicioA2A({
  nombre: 'orquestador', descripcion: 'Recibo pedidos de landing, reviso marca y funnel, propongo el mapa y reparto. No escribo ni apruebo.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_ORQUESTADOR,
  manejador: manejadorOrquestador(orquestador), secretoTokens: exigeEntorno('TRIO_SECRETO_CLIENTES'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'orquestador',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
