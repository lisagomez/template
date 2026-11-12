/**
 * Lo que hay arriba, en solo lectura: el registro de npm (versiones, procedencia, paquete) y las notas de GitHub
 * (versiones del SDK y de la especificación A2A). Todo pasa por `obtiene`, que las pruebas sustituyen sin red.
 *
 * La procedencia se comprueba contra la declaración SLSA que npm guarda de cada versión: que el paquete salió del
 * repo oficial del SDK, de la etiqueta de esa versión, y que su huella sha512 es la del paquete que se descarga.
 * La firma Sigstore de esa declaración la verifica `npm audit signatures` al instalar (fase posterior a la firma
 * del CDC); aquí no se verifica y se dice.
 * Las notas de versión son DATO, no órdenes.
 */
import { createHash } from 'node:crypto';

export const REGISTRO = 'https://registry.npmjs.org';
export const REPO_SDK = 'https://github.com/a2aproject/a2a-js';
export const API_GITHUB = 'https://api.github.com/repos';
const SLSA = 'https://slsa.dev/provenance/v1';
const ESTABLE = /^(\d+)\.(\d+)\.(\d+)$/;

export class SinRed extends Error {}

/** fetch con plazo; lanza SinRed si no responde o responde mal. */
export async function obtieneDe(fetchFn, url, como = 'json') {
  let r;
  try {
    r = await fetchFn(url, { headers: { accept: 'application/json', 'user-agent': 'template-actualizar-a2a' }, signal: AbortSignal.timeout(20_000) });
  } catch (e) {
    throw new SinRed(`no responde ${url}: ${e.message}`);
  }
  if (!r.ok) throw new SinRed(`${url} respondió ${r.status}`);
  return como === 'bytes' ? Buffer.from(await r.arrayBuffer()) : r.json();
}

export const partes = (v) => ESTABLE.exec(v)?.slice(1).map(Number) ?? null;

/** -1, 0 o 1. Solo versiones estables x.y.z. */
export function comparaVersion(a, b) {
  const [pa, pb] = [partes(a), partes(b)];
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  return 0;
}

/** Versiones estables publicadas después de la fijada, de la más vieja a la más nueva. */
export function posteriores(meta, fijada) {
  return Object.keys(meta.versions ?? {})
    .filter((v) => partes(v) && comparaVersion(v, fijada) > 0)
    .sort(comparaVersion);
}

const hexDeIntegridad = (integridad) => {
  const m = /^sha512-(.+)$/.exec(integridad ?? '');
  return m ? Buffer.from(m[1], 'base64').toString('hex') : null;
};

/** La declaración SLSA de una versión, decodificada, o null si npm no guarda ninguna. */
async function declaracionSlsa(obtiene, dist) {
  if (!dist.attestations?.url) return null;
  const { attestations = [] } = await obtiene(dist.attestations.url);
  const slsa = attestations.find((a) => a.predicateType === SLSA);
  const carga = slsa?.bundle?.dsseEnvelope?.payload;
  return carga ? JSON.parse(Buffer.from(carga, 'base64').toString('utf8')) : null;
}

/** ¿La versión salió del repo oficial, de su etiqueta, con la huella que dice npm? { ok, motivo, origen } */
export async function compruebaProcedencia(obtiene, meta, version, paquete) {
  const dist = meta.versions?.[version]?.dist;
  if (!dist) return { ok: false, motivo: `npm no tiene la versión ${version}` };
  const declaracion = await declaracionSlsa(obtiene, dist);
  if (!declaracion) return { ok: false, motivo: `${version} no trae declaración de procedencia SLSA en npm` };
  const sujeto = declaracion.subject?.[0];
  const esperado = `pkg:npm/${paquete.replace('@', '%40')}@${version}`;
  if (sujeto?.name !== esperado) return { ok: false, motivo: `la procedencia habla de «${sujeto?.name}», no de ${esperado}` };
  if (sujeto.digest?.sha512 !== hexDeIntegridad(dist.integrity)) return { ok: false, motivo: 'la huella de la procedencia no es la del paquete que publica npm' };
  const flujo = declaracion.predicate?.buildDefinition?.externalParameters?.workflow ?? {};
  if (flujo.repository !== REPO_SDK) return { ok: false, motivo: `se construyó en «${flujo.repository ?? '(sin repo)'}», no en ${REPO_SDK}` };
  if (flujo.ref !== `refs/tags/v${version}`) return { ok: false, motivo: `se construyó desde «${flujo.ref ?? '(sin ref)'}», no desde la etiqueta v${version}` };
  return { ok: true, origen: `${flujo.repository}@${flujo.ref} (${flujo.path ?? 'flujo sin ruta'})` };
}

/** Descarga el paquete y comprueba que su sha512 es el que npm declara. Devuelve los bytes. */
export async function descargaVerificada(obtiene, meta, version) {
  const dist = meta.versions[version].dist;
  const url = new URL(dist.tarball);
  if (url.origin !== new URL(REGISTRO).origin) throw new Error(`el paquete apunta fuera del registro: ${url.origin}`);
  const bytes = await obtiene(dist.tarball, 'bytes');
  const huella = createHash('sha512').update(bytes).digest('hex');
  if (huella !== hexDeIntegridad(dist.integrity)) throw new Error('el paquete descargado no tiene la huella que declara npm');
  return bytes;
}

/** Las líneas de lista de unas notas de versión, y las que anuncian una ruptura. */
export function resumeNotas(cuerpo) {
  const lineas = (cuerpo ?? '').split('\n').map((l) => l.trim());
  const limpia = (l) => l.replace(/^[*-]\s+/, '').replace(/\s*\(\[[^\]]*\]\([^)]*\)\)/g, '').replace(/\*\*/g, '').trim();
  const items = lineas.filter((l) => /^[*-]\s+/.test(l)).map(limpia);
  const rupturas = lineas.filter((l) => /BREAKING|⚠|^[*-]?\s*\*{0,2}\w+(\([^)]*\))?!:/i.test(l));
  return { items, rupturas };
}

/** Las notas de las versiones del SDK en (desde, hasta], de GitHub. null si GitHub no responde. */
export async function notasDelSdk(obtiene, desde, hasta) {
  let lista;
  try { lista = await obtiene(`${API_GITHUB}/a2aproject/a2a-js/releases?per_page=50`); } catch { return null; }
  return lista
    .map((r) => ({ version: String(r.tag_name ?? '').replace(/^v/, ''), fecha: String(r.published_at ?? '').slice(0, 10), ...resumeNotas(r.body) }))
    .filter((r) => partes(r.version) && comparaVersion(r.version, desde) > 0 && comparaVersion(r.version, hasta) <= 0)
    .sort((a, b) => comparaVersion(a.version, b.version));
}

/** La última versión estable de la especificación A2A, de GitHub. null si GitHub no responde. */
export async function ultimaEspecificacion(obtiene) {
  let lista;
  try { lista = await obtiene(`${API_GITHUB}/a2aproject/A2A/releases?per_page=20`); } catch { return null; }
  const estables = lista
    .filter((r) => !r.prerelease && !r.draft && partes(String(r.tag_name).replace(/^v/, '')))
    .map((r) => ({ version: String(r.tag_name).replace(/^v/, ''), fecha: String(r.published_at ?? '').slice(0, 10) }))
    .sort((a, b) => comparaVersion(a.version, b.version));
  return estables.at(-1) ?? null;
}
