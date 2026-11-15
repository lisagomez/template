/**
 * Correr UN gate con su tope de tiempo, y que al cortarlo no quede vivo nada suyo.
 *
 * Hasta el 2026-11-15 el runner usaba `spawnSync` con `shell: true` y `timeout`: el tope mataba solo al `sh` de
 * fuera, y `npm`, `node` y lo que estos lanzaran seguian corriendo. En el CI del PR #305 `prueba:tools` se corto a
 * los 1 200 s con soporte-sap a medias; soporte-sap siguio viva y le comio la CPU a `prueba:buzon`, que tambien se
 * paso de su tope, y el runner de GitHub los encontro al final como «orphan process». Un gate cortado ensuciaba al
 * siguiente.
 *
 * Ahora cada gate va en su propio grupo de procesos (`detached`) y el corte es al grupo entero: SIGTERM y, si a los
 * `gracia` ms queda alguno, SIGKILL. Lo que un gate deja vivo al terminar tambien se corta, y se dice: el siguiente
 * gate empieza limpio. La entrada estandar no se hereda (un gate no es interactivo, y un grupo en segundo plano que
 * leyera la terminal se quedaria parado hasta su tope).
 */
import { spawn } from 'node:child_process';

export const GRACIA_MS = 10_000;

const vive = (grupo) => { try { process.kill(-grupo, 0); return true; } catch { return false; } };
const senal = (grupo, s) => { try { process.kill(-grupo, s); } catch { /* ya no estaba */ } };
const espera = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

/** Corta el grupo: SIGTERM, espera hasta `gracia` ms a que se vaya y, si no, SIGKILL. Devuelve si hizo falta. */
export async function cortaGrupo(grupo, gracia = GRACIA_MS) {
  if (!vive(grupo)) return false;
  senal(grupo, 'SIGTERM');
  const fin = Date.now() + gracia;
  while (vive(grupo) && Date.now() < fin) await espera(100);
  if (vive(grupo)) senal(grupo, 'SIGKILL');
  while (vive(grupo)) await espera(50);
  return true;
}

let enCurso = null;

/** Si al runner lo interrumpen (Ctrl+C, el CI cancelado), el gate en curso no se queda corriendo por su cuenta. */
export function cortaAlInterrumpir() {
  for (const [s, codigo] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
    process.on(s, () => {
      const grupo = enCurso;
      if (grupo === null) process.exit(codigo);
      void cortaGrupo(grupo, 3000).finally(() => process.exit(codigo));
    });
  }
}

/**
 * El estado del gate (paso · fallo · no_ejecutable) y su evidencia. `stdio` es para las pruebas: el gate de verdad
 * hereda la salida, que se ve en vivo.
 */
export function correGate(gate, { cwd, gracia = GRACIA_MS, stdio = ['ignore', 'inherit', 'inherit'] } = {}) {
  return new Promise((ok) => {
    let hijo;
    try {
      hijo = spawn(gate.comando, { cwd, shell: true, stdio, detached: true });
    } catch (e) {
      ok({ estado: 'no_ejecutable', evidencia: `${e.code ?? e.name}: ${e.message}` });
      return;
    }
    let vencido = false;
    let remata = null;
    // Al vencer: SIGTERM al grupo y, si ni el `sh` de fuera se va en `gracia` ms, SIGKILL.
    const tope = setTimeout(() => {
      vencido = true;
      senal(hijo.pid, 'SIGTERM');
      remata = setTimeout(() => { senal(hijo.pid, 'SIGKILL'); }, gracia);
    }, gate.timeout_s * 1000);
    hijo.once('error', (e) => {
      clearTimeout(tope);
      clearTimeout(remata);
      enCurso = null;
      ok({ estado: 'no_ejecutable', evidencia: `${e.code ?? e.name}: ${e.message}` });
    });
    if (hijo.pid !== undefined) enCurso = hijo.pid;
    hijo.once('exit', (codigo, senalDeSalida) => {
      clearTimeout(tope);
      clearTimeout(remata);
      void cortaGrupo(hijo.pid, gracia).then((quedaban) => {
        enCurso = null;
        const resto = quedaban ? '; dejo procesos vivos y se cortaron' : '';
        if (vencido) ok({ estado: 'no_ejecutable', evidencia: `timeout tras ${gate.timeout_s}s${resto}` });
        else if (senalDeSalida) ok({ estado: 'no_ejecutable', evidencia: `cortado por ${senalDeSalida}${resto}` });
        else if (codigo === 0) ok({ estado: 'paso', evidencia: `exit 0${resto}` });
        else ok({ estado: 'fallo', evidencia: `exit ${codigo}${resto}` });
      });
    });
  });
}
