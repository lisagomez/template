/**
 * Trabajador del estudio documental: lo lanza la superficie A2A (un proceso por encargo) o una persona a mano.
 * Conecta el routing (clase → modelo fijado), la contabilidad, la voz local de plano-video y el estudio.
 * Uso: node scripts/documental/trabajador.ts <id-de-tarea>
 */
import { appendFile, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { modeloPara, type ClaseDeTarea } from '../../src/lib/ai/routing.ts'
import { registraUso, type EventoDeUso, type Registrador } from '../../src/lib/ai/contabilidad.ts'
import { cargaMotorDeVoz, comparaConGuion, recortaSilencio } from '../../tools/plano-video/dist/index.js'
import { TopeExcedido, type Encargo, type Gasto } from '../../tools/documental/dist/index.js'
import { carpetaDeTrabajo, comparaNarracion, creaAlmacen, EsperaPersona, expedienteReusable, personaEnCarpeta, leeJsonSiExiste, produce, reabreDesde, type Contexto, type Modelos } from '../../tools/documental/dist/node/index.js'

import { cargaRevisor } from './estilo.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const id = process.argv[2] ?? ''
const almacen = creaAlmacen(join(carpetaDeTrabajo(), 'a2a'))

function elige(clase: ClaseDeTarea) {
  const e = modeloPara(clase)
  return { clase, modelo: e.modelo, precio: { entrada: e.precio.entrada, salida: e.precio.salida } }
}

async function modelos(): Promise<Modelos> {
  const ext = JSON.parse(await readFile(join(RAIZ, 'tools/documental/externos.json'), 'utf8')) as { imagenes: { modelo: string; clase: string; precio: { entrada: number; salida: number } } }
  return {
    investigacion: elige('investigacion-de-hechos'), guion: elige('guion-de-video'), critica: elige('critica-de-guion'),
    escaleta: elige('escaleta-de-documental'), revisionImagen: elige('revision-de-imagen'), supervisor: elige('supervision-de-documental'),
    imagen: { clase: ext.imagenes.clase, modelo: ext.imagenes.modelo, precio: ext.imagenes.precio },
  }
}

/** Contabilidad en archivo, al lado de la producción: el coste desconocido queda null, nunca cero. */
function registrador(ruta: string): Registrador {
  return {
    async guarda(ev: EventoDeUso) { await appendFile(ruta, `${JSON.stringify(ev)}\n`) },
    async resumen() {
      const filas = (await readFile(ruta, 'utf8').catch(() => '')).split('\n').filter(Boolean).map((l) => JSON.parse(l) as EventoDeUso)
      return { gastadoUsd: filas.reduce((n, f) => n + (f.costoUsd ?? 0), 0), filasSinCosto: filas.filter((f) => f.costoUsd === null).length }
    },
  }
}

function llave(): string {
  const archivo = process.env.DOCUMENTAL_ENV_ARCHIVO || join(RAIZ, '.env.local')
  if (!process.env.OPENROUTER_API_KEY && existsSync(archivo)) process.loadEnvFile(archivo)
  const k = process.env.OPENROUTER_API_KEY ?? ''
  if (!k) throw new Error('falta OPENROUTER_API_KEY (presente/ausente: ausente)')
  return k
}

async function contexto(e: Encargo, carpeta: string, notas?: string): Promise<Contexto> {
  const rutaGasto = join(carpeta, 'gasto.json')
  const gastos = (await leeJsonSiExiste<Gasto[]>(rutaGasto)) ?? []
  const reg = registrador(join(carpeta, 'contabilidad.jsonl'))
  const clases = new Set<string>(['investigacion-de-hechos', 'guion-de-video', 'critica-de-guion', 'escaleta-de-documental', 'revision-de-imagen', 'supervision-de-documental'])
  return {
    modelos: await modelos(), prompts: join(RAIZ, 'tools/documental/prompts'), notas,
    // Las reglas de estilo del grafo (`mx-guion-documental`, sembradas en el conocimiento 0.4.0): encendidas; las apaga
    // DOCUMENTAL_ESTILO=0. Lo que bloquean se arregla antes de pagarle al crítico.
    ...(process.env.DOCUMENTAL_ESTILO === '0' ? {} : { estilo: cargaRevisor() }),
    // Una persona al final (firmada el 2026-11-20): con DOCUMENTAL_PERSONA=1, lo último lo resuelve una persona por A2A.
    ...(process.env.DOCUMENTAL_PERSONA === '1' ? { persona: personaEnCarpeta(carpeta) } : {}),
    log: (s) => { void appendFile(join(carpeta, 'bitacora.log'), `${new Date().toISOString()} ${s}\n`) },
    llm: {
      llave: llave(), cache: join(carpetaDeTrabajo(), 'cache-llm'), topeUsd: e.topeUsd, gastos,
      alGastar: async (g) => {
        await writeFile(rutaGasto, JSON.stringify(gastos, null, 2))
        if (clases.has(g.clase)) await registraUso(reg, g.clase as ClaseDeTarea, g.entrada !== undefined && g.salida !== undefined ? { entrada: g.entrada, salida: g.salida } : null)
      },
    },
  }
}

const compara = comparaNarracion(comparaConGuion)

async function corre(e: Encargo, carpeta: string, notas?: string) {
  const marca = JSON.parse(await readFile(join(RAIZ, 'tools/documental/marca/marca.json'), 'utf8'))
  const motor = cargaMotorDeVoz(join(RAIZ, 'tools/plano-video'), 4)
  return produce(e, carpeta, {
    ctx: await contexto(e, carpeta, notas), voz: { motor, compara, recorta: recortaSilencio },
    raizRepo: RAIZ, carpetaMotor: join(RAIZ, 'tools/documental/motor'), marca, trabajadores: 4, cacheVoz: join(carpetaDeTrabajo(), 'cache-voz'),
    estante: join(RAIZ, '.claude/estante/god-animation'), venvPython: join(homedir(), '.venvs/god-animation/bin/python'),
    paso: async (estacion, estado, nota) => {
      if ((await almacen.lee(id))?.estado === 'canceled') { console.error('tarea cancelada: el trabajador sale'); process.exit(0) }
      await almacen.paso(id, estacion, estado, nota)
    },
  })
}

const culpable = (estaciones: readonly string[]): 'guion' | 'escaleta' | 'render' | null =>
  estaciones.includes('guion') ? 'guion' : estaciones.some((s) => ['escaleta', 'visuales'].includes(s)) ? 'escaleta' : estaciones.some((s) => ['montaje', 'render', 'paquete'].includes(s)) ? 'render' : null

async function principal(): Promise<void> {
  const t = await almacen.lee(id)
  if (!t) throw new Error(`no existe la tarea ${id}`)
  const e = t.encargo as Encargo
  const carpeta = almacen.carpetaDe(id)
  await writeFile(join(almacen.base, 'tareas', `${id}.pid`), String(process.pid))
  // Un encargo igual reciente deja su expediente: el reintento es reproducible y lo ya pagado sale de la caché.
  if (!existsSync(join(carpeta, 'expediente.json'))) {
    const previo = await expedienteReusable(almacen.base, e)
    if (previo) {
      await mkdir(carpeta, { recursive: true })
      await copyFile(previo.ruta, join(carpeta, 'expediente.json'))
      await appendFile(join(carpeta, 'bitacora.log'), `${new Date().toISOString()} expediente reusado de ${previo.tarea}\n`)
    }
  }
  let r = await corre(e, carpeta)
  if (r.veredicto.veredicto === 'rechazado') {
    const estaciones = [...r.veredicto.reglas.filter((x) => !x.ok).map((x) => x.estacion), ...r.veredicto.hallazgosModelo.filter((h) => h.bloquea).map((h) => h.donde)]
    const vuelta = culpable(estaciones)
    if (vuelta) {
      const notas = [...r.veredicto.reglas.filter((x) => !x.ok).map((x) => `${x.id}: ${x.detalle}`), ...r.veredicto.hallazgosModelo.filter((h) => h.bloquea).map((h) => `${h.regla}: ${h.detalle}`)].join('\n')
      await reabreDesde(carpeta, vuelta)
      r = await corre(e, carpeta, notas)
    }
  }
  if (r.veredicto.veredicto === 'rechazado') {
    await almacen.estado(id, 'failed', `el Supervisor rechazó el paquete: ${r.veredicto.bloqueantes} bloqueantes (ver veredicto.json)`)
    return
  }
  await almacen.paso(id, 'aprobacion', 'en-curso', 'esperando a una persona')
  await almacen.estado(id, 'input-required', `listo para revisar: una persona aprueba la huella ${r.paquete.huella}`, {
    huellaPaquete: r.paquete.huella,
    artefactos: { titulo: r.paquete.titulo, carpeta: r.paquete.carpeta, archivos: r.paquete.archivos, capitulos: r.paquete.capitulos, veredicto: { veredicto: r.veredicto.veredicto, bloqueantes: r.veredicto.bloqueantes } },
  })
}

principal().catch(async (err: Error) => {
  if (err instanceof EsperaPersona) {
    await almacen.estado(id, 'input-required', `el guion espera a una persona: ${err.pendientes.length} frase(s) que el crítico no deja pasar (vuelta ${err.vuelta})`, { espera: 'ediciones', artefactos: { vuelta: err.vuelta, pendientes: err.pendientes } })
    return
  }
  const bloqueado = err instanceof TopeExcedido ? `BLOQUEADO por tope de gasto: ${err.message}` : err.message
  try { await almacen.estado(id, 'failed', bloqueado.slice(0, 500)) } catch { /* la tarea puede no existir */ }
  console.error(bloqueado)
  process.exitCode = 1
})
