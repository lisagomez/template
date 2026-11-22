/**
 * Las carpetas que las pruebas crean con `mkdtemp` y nadie borra. En esta maquina `/tmp` es tmpfs: vive en la RAM.
 * El 2026-11-22 habia 21 962 sueltas (`landing-`, `trio-`, `doc-guion-`, `plano-*`, `t25-*`, `banco-*`...), y el
 * 2026-11-21 llenaron `/tmp` al 96 %, la memoria libre bajo a 0 y se cayo un validate.
 *
 * No hay lista de prefijos: se quedaria atras con la primera prueba nueva. Se reconoce la FORMA de `mkdtemp`
 * (`<prefijo>-` + 6 caracteres) y se deja quieto todo lo que pueda estar vivo:
 *   - lo que no es tuyo, lo que no es carpeta (un symlink tampoco) y lo que no tiene esa forma;
 *   - lo que algun proceso nombra: cwd, root, archivos abiertos, mapeos, linea de comandos o entorno;
 *   - lo que tiene algo tocado hace menos de `minutos`.
 */
import { lstatSync, readdirSync, readFileSync, readlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const FORMA_MKDTEMP = /^[A-Za-z0-9][A-Za-z0-9._-]*-[A-Za-z0-9]{6}$/;
// Aunque tuvieran la forma: el scratchpad de Claude Code, la cache de Node y los sockets de sesion.
const PROTEGIDAS = /^(claude-|node-compile-cache|systemd|snap|tmux|ssh-|pulse|vscode|wsl)/;

const intenta = (f, si_falla) => { try { return f(); } catch { return si_falla; } };

/** Lo que un proceso nombra: sus rutas abiertas y las que lleva en la linea de comandos o en el entorno. */
function textosDe(pid) {
  const p = `/proc/${pid}`;
  const enlaces = ['cwd', 'root', 'exe'].map((e) => intenta(() => readlinkSync(`${p}/${e}`), ''));
  const fds = intenta(() => readdirSync(`${p}/fd`), []).map((fd) => intenta(() => readlinkSync(`${p}/fd/${fd}`), ''));
  const archivos = ['maps', 'cmdline', 'environ'].map((a) => intenta(() => readFileSync(`${p}/${a}`, 'latin1'), ''));
  return [...enlaces, ...fds, ...archivos];
}

/** Los nombres de primer nivel bajo `base` que algun proceso visible esta usando. */
export function enUsoPorProcesos(base) {
  const escapada = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ruta = new RegExp(`${escapada}/([^/:\\s\\0]+)`, 'g');
  const usados = new Set();
  for (const pid of intenta(() => readdirSync('/proc'), []).filter((n) => /^\d+$/.test(n))) {
    if (Number(pid) === process.pid) continue;
    for (const texto of textosDe(pid)) for (const m of texto.matchAll(ruta)) usados.add(m[1]);
  }
  return usados;
}

/** Bytes en RAM (bloques, no largo aparente) y el mtime mas reciente de todo lo que cuelga de `dir`. */
export function mide(dir) {
  let bytes = 0;
  let ultimo = 0;
  const pila = [dir];
  while (pila.length) {
    const d = pila.pop();
    const st = intenta(() => lstatSync(d), null);
    if (!st) continue;
    bytes += st.blocks * 512;
    ultimo = Math.max(ultimo, st.mtimeMs, st.ctimeMs);
    if (st.isDirectory()) for (const h of intenta(() => readdirSync(d), [])) pila.push(join(d, h));
  }
  return { bytes, ultimo };
}

/** Clasifica sin borrar nada. `ahora` y `uid` se inyectan para la prueba. */
export function revisa({ base, minutos = 120, ahora = Date.now(), uid = process.getuid() }) {
  const entradas = readdirSync(base);
  const usados = enUsoPorProcesos(base);
  const r = { base, total: entradas.length, ajenas: 0, enUso: [], recientes: [], sueltas: [] };
  for (const nombre of entradas) {
    const st = intenta(() => lstatSync(join(base, nombre)), null);
    if (!st || !st.isDirectory() || st.uid !== uid || !FORMA_MKDTEMP.test(nombre) || PROTEGIDAS.test(nombre)) {
      r.ajenas += 1;
      continue;
    }
    if (usados.has(nombre)) { r.enUso.push(nombre); continue; }
    const { bytes, ultimo } = mide(join(base, nombre));
    if (ahora - ultimo < minutos * 60_000) r.recientes.push(nombre);
    else r.sueltas.push({ nombre, bytes });
  }
  return r;
}

/** Borra las sueltas y devuelve cuantas y cuanto libero. Un fallo no para a las demas. */
export function borra(base, sueltas) {
  let carpetas = 0;
  let bytes = 0;
  const fallos = [];
  for (const s of sueltas) {
    try {
      rmSync(join(base, s.nombre), { recursive: true, force: true });
      carpetas += 1;
      bytes += s.bytes;
    } catch (e) {
      fallos.push(`${s.nombre}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { carpetas, bytes, fallos };
}

/** `landing-Ab12Cd` → `landing-`: para resumir por quien las deja. */
export const prefijo = (nombre) => nombre.slice(0, -6);
