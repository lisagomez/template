/**
 * Borrador técnico (NO ENTREGABLE): cuando no hay saldo para cerrar las estaciones con modelo, prueba el resto de la
 * cadena —voz, escaleta sin modelo, montaje, render, QA, reglas del Supervisor en código y paquete— con el último guion
 * que dejó la crítica, reconstruido SOLO de la caché (tope de 0,001 USD: si algo no estuviera en caché, no se pide).
 * Las frases con hallazgos de código se podan. No pasa por el crítico final ni por el Supervisor con modelo, y no va a
 * aprobación: es evidencia de que la cadena funciona, no un documental para publicar.
 * Uso: node scripts/documental/borrador-tecnico.ts <tarea-de-la-que-sale-el-expediente>
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { modeloPara, type ClaseDeTarea } from '../../src/lib/ai/routing.ts'
import { cargaMotorDeVoz, comparaConGuion, recortaSilencio } from '../../tools/plano-video/dist/index.js'
import { colocaFrases, componer, escaletaSinModelo, reparaGuion, estadoDeGasto, evaluaRubrica, midaRubrica, reglasDelSupervisor, verificaEscaleta, verificaExpediente, type Encargo, type Expediente, type Guion } from '../../tools/documental/dist/index.js'
import { armaPaquete, armaPistaDeVoz, carpetaDeTrabajo, comparaNarracion, cuadrosDelMaster, destellos, GuionNoAprobado, grabaGuion, guionCriticado, hojaDeCuadros, mezclaAudio, planosPorFrase, revisaGuionEnCodigo, rindeVideo, sincronia, sintetizaEfectos, sintetizaMusica, sonda, sonoridad, unaMaster, wav16, wavFlotanteEstereo } from '../../tools/documental/dist/node/index.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const origen = process.argv[2] ?? ''
const base = join(carpetaDeTrabajo(), 'a2a')
const tarea = JSON.parse(await readFile(join(base, 'tareas', `${origen}.json`), 'utf8')) as { encargo: Encargo }
const fx = JSON.parse(await readFile(join(base, 'producciones', origen, 'expediente.json'), 'utf8')) as { expediente: Expediente }
const x = fx.expediente, e = tarea.encargo
const salida = join(carpetaDeTrabajo(), 'borradores', origen)
await mkdir(salida, { recursive: true })
const log = (s: string) => console.log(`${new Date().toISOString().slice(11, 19)} ${s}`)
const elige = (c: ClaseDeTarea) => { const m = modeloPara(c); return { clase: c, modelo: m.modelo, precio: { entrada: m.precio.entrada, salida: m.precio.salida } } }

// 1. El último guion, reconstruido de la caché (nada nuevo se paga).
const ctx = { prompts: process.env.DOCUMENTAL_PROMPTS || join(RAIZ, 'tools/documental/prompts'), log: (s: string) => log(`  ${s}`), modelos: { investigacion: elige('investigacion-de-hechos'), guion: elige('guion-de-video'), critica: elige('critica-de-guion'), escaleta: elige('escaleta-de-documental'), revisionImagen: elige('revision-de-imagen'), supervisor: elige('supervision-de-documental'), imagen: elige('revision-de-imagen') }, llm: { llave: 'solo-cache', cache: join(carpetaDeTrabajo(), 'cache-llm'), topeUsd: 0.001, gastos: [] } }
let g: Guion
if (process.env.DOCUMENTAL_GUION) {
  g = reparaGuion(JSON.parse(await readFile(process.env.DOCUMENTAL_GUION, 'utf8')) as Guion, x)
  log(`guion: leído de ${process.env.DOCUMENTAL_GUION} (NO aprobado por el crítico) y reparado`)
} else try { g = (await guionCriticado(e, x, ctx)).guion } catch (err) {
  if (!(err instanceof GuionNoAprobado)) throw err
  g = err.ultimo
  log(`guion: el último de ${err.rondas.length} rondas (NO aprobado por el crítico)`)
}
const malos = new Set(revisaGuionEnCodigo(g, x, e.minutos).map((h) => h.donde))
g = { ...g, frases: g.frases.filter((f) => !malos.has(f.id)) }
log(`guion podado: ${g.frases.length} frases, ${g.frases.reduce((n, f) => n + f.texto.split(/\s+/).length, 0)} palabras; hallazgos de código que quedan: ${revisaGuionEnCodigo(g, x, e.minutos).map((h) => h.regla).join(', ') || 'ninguno'}`)

// 2. Voz local (con su caché por huella), escaleta sin modelo, montaje y sonido.
const motor = cargaMotorDeVoz(join(RAIZ, 'tools/plano-video'), 4)
const compara = comparaNarracion(comparaConGuion)
const t0 = Date.now()
const voz = await grabaGuion(g, motor, compara, recortaSilencio, (n, total) => { if (n % 20 === 0) log(`voz ${n}/${total}`) }, 3, join(carpetaDeTrabajo(), 'cache-voz'))
if (!voz.ok) throw new Error(`la voz no dice ${voz.frase}: ${voz.motivo}`)
log(`voz: ${voz.frases.length} frases en ${((Date.now() - t0) / 1000).toFixed(0)} s, ${voz.frases.filter((f) => f.tomas > 1).length} regrabadas`)
const col = colocaFrases(g, new Map(voz.frases.map((f) => [f.frase, f.duracion])))
const pista = armaPistaDeVoz(voz.frases, col)
await writeFile(join(salida, 'voz.wav'), wav16(pista.muestras, pista.hz))
const es = escaletaSinModelo(g, x, (id) => planosPorFrase(voz.frases.find((f) => f.frase === id)?.duracion ?? 4))
const comp = componer({ guion: g, expediente: x, escaleta: es, colocacion: col, palabras: pista.palabras, imagenes: {} })
await writeFile(join(salida, 'musica.wav'), wavFlotanteEstereo(sintetizaMusica(comp, new Set(g.capitulos.filter((c) => c.caida).map((c) => c.id)))))
await writeFile(join(salida, 'efectos.wav'), wavFlotanteEstereo(sintetizaEfectos(comp)))
await writeFile(join(salida, 'composicion.json'), JSON.stringify(comp))
log(`composición: ${comp.escenas.length} escenas, ${comp.golpes.length} golpes, ${(comp.duracion / 60).toFixed(2)} min`)

// 3. Render, mezcla, máster.
const marca = JSON.parse(await readFile(join(RAIZ, 'tools/documental/marca/marca.json'), 'utf8'))
const lienzo = { comp, marca, raizRepo: RAIZ, carpetaMotor: join(RAIZ, 'tools/documental/motor'), imagenes: {} }
const r = await rindeVideo(lienzo, join(salida, 'video.mp4'), 4, (n, total) => { if (n % 1500 === 0) log(`render ${n}/${total} cuadros`) })
log(`render: ${r.cuadros} cuadros en ${(r.ms / 60000).toFixed(1)} min con ${r.tramos} tramos (${(r.cuadros / (r.ms / 1000)).toFixed(1)} cuadros/s)`)
const master = join(salida, 'master.mp4')
await unaMaster(join(salida, 'video.mp4'), await mezclaAudio(join(salida, 'voz.wav'), join(salida, 'musica.wav'), join(salida, 'efectos.wav'), salida), master)

// 4. QA con ojos, reglas del Supervisor en código y paquete.
const estante = join(RAIZ, '.claude/estante/god-animation')
const [so, son, des] = await Promise.all([sonda(master), sonoridad(master), destellos(master)])
const sin = await sincronia(master, estante, join(homedir(), '.venvs/god-animation/bin/python'))
await hojaDeCuadros(master, estante, join(salida, 'hoja.jpg'))
const instantes = [Math.min(8, comp.capitulos[0]!.fin / 2), ...['cifra', 'linea-tiempo'].map((t) => comp.escenas.find((s) => s.tipo === t && s.inicio > 30)).filter(Boolean).map((s) => s!.inicio + 2), comp.duracion - 2]
const cuadros = await cuadrosDelMaster(master, instantes, salida)
const rubrica = midaRubrica(g, comp)
const paquete = await armaPaquete({ ...g, titulo: `[BORRADOR TÉCNICO, NO ENTREGABLE] ${g.titulo}`.slice(0, 100) }, x, comp, col.frases, master, lienzo, null, join(salida, 'paquete'), { voz: `${motor.id}, local`, guion: ctx.modelos.guion.modelo, imagenes: null, musica: 'síntesis propia en la misma línea de tiempo' })
const reglas = reglasDelSupervisor({ formato: so, sonoridad: son, destellosPorSegundo: des.maxPorSegundo, sincroniaX: Number.isFinite(sin.picoX) ? sin.picoX : null, rubrica, hallazgosExpediente: verificaExpediente(x), hallazgosGuion: revisaGuionEnCodigo(g, x, e.minutos), hallazgosEscaleta: verificaEscaleta(es, g, x), hallazgosPaquete: paquete.hallazgos, imagenes: [], assets: [], gasto: estadoDeGasto([], e.topeUsd) })
const evidencia = { sonda: { ...so, crudo: undefined }, sonoridad: son, destellos: des, sincronia: sin, rubrica, evaluacion: evaluaRubrica(rubrica), reglas, cuadros, hoja: join(salida, 'hoja.jpg'), paquete: { huella: paquete.huella, archivos: paquete.archivos, hallazgos: paquete.hallazgos }, render: r }
await writeFile(join(salida, 'evidencia.json'), JSON.stringify(evidencia, null, 2))
await writeFile(join(salida, 'NO-ENTREGABLE.txt'), 'Borrador técnico: el guion NO pasó al crítico final y no hubo Supervisor con modelo (sin saldo en la llave). No se aprueba ni se publica.\n')
log(`listo en ${salida}`)
