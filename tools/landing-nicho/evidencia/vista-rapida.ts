/**
 * Una página con plantillas, sin trío y sin gasto: para mirar el diseño mientras se trabaja.
 * Uso: node evidencia/vista-rapida.ts <inquilino> <nicho|madre> <etapa> <carpeta>
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { LibroDeGasto, creaMedidor as creaMedidorDeGasto } from '../../trio/dist/index.js';
import { cargaInquilinos, contextoAusente, escribePaquete, generaEspecificacion, leeRecursos, peticionDeCopy, redactorPlantillas, renderiza, type Etapa } from '../dist/index.js';
import { capturaPagina, creaMedidor, sirveCarpeta } from '../servicios/medidor.ts';

const [inq = 'turno-25', nichoSlug = 'despachos-contables', etapa = 'descubre', salida = '/tmp/vista'] = process.argv.slice(2);
const repo = resolve(import.meta.dirname, '../../..');
const i = cargaInquilinos({ repo }).get(inq)!;
const marca = i.marca!;
const nicho = nichoSlug === 'madre' ? null : i.nichos.find((n) => n.slug === nichoSlug)!;
const e = etapa as Etapa;
const contexto = contextoAusente();
const gasto = creaMedidorDeGasto(new LibroDeGasto(join(salida, 'gasto.jsonl')), { porTareaUsd: 1, porInquilinoUsd: 1, totalUsd: 1, ventana: { ms: 1, usd: 1 }, supuestoSinDatoUsd: 0 }, { inquilino: inq, taskId: 'x', intento: 1 }, Date.now);
const copy = await redactorPlantillas.redacta(peticionDeCopy(i, nicho, e, marca, contexto, []), gasto);
const spec = generaEspecificacion({ inquilino: i, marca, nicho, etapa: e, contexto, copy });
mkdirSync(salida, { recursive: true });
escribePaquete(salida, renderiza(spec, leeRecursos(spec, repo)));
const m = creaMedidor();
const r = await m.medir(salida, marca.reglasDuras);
console.log(JSON.stringify({ ...r, movil: { ...r.movil, bajoContraste: r.movil.bajoContraste.slice(0, 5) }, escritorio: { ...r.escritorio, bajoContraste: r.escritorio.bajoContraste.slice(0, 5) } }, null, 1));
await m.cierra();
const s = await sirveCarpeta(join(salida, 'sitio'));
await capturaPagina(s.url, join(salida, 'captura'));
await s.cierra();
