/**
 * `node dist/laboratorio/cli-jira-cuota.js`: spec 021, TAR-20 (RNF-3, D-13). Mide, contra el Jira simulado, cuántas
 * llamadas y cuántos puntos de la cuota de Atlassian gasta UNA actualización completa de un tenant de cada tamaño
 * (`jira-juego-escalado.ts`), con el mismo código que corre la diaria, y calcula cuántos tenants caben en la cuota de
 * partida. Los puntos los cobra el simulado con la fórmula documentada (1 por llamada, 1 por objeto, 2 por usuario).
 *
 * Lo que NO mide: la latencia de Atlassian, ni si la cuota ya se aplica (la página no lo deja claro: plan, D-13).
 * Escribe la evidencia en `evidencia/jira-cuota.md`.
 */
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { basePglite, migra } from '../base/pglite.js'
import { altaCelda, altaTenant, siembraCatalogo } from '../control/plano.js'
import { actualizaJira, PRESUPUESTO_PUNTOS_DIA, type DepsActualiza } from '../fuentes/jira/actualiza.js'
import { almacenEnCarpeta } from '../fuentes/jira/almacen.js'
import { completaConsentimiento, iniciaConsentimiento, type Quien } from '../fuentes/jira/conexion.js'
import { mesEn, restaMeses, VENTANA_MESES } from '../fuentes/jira/metricas.js'
import { eligeProyectos, PUNTOS_POR_TICKET } from '../fuentes/jira/proyectos.js'
import { juegoEscalado, TAMANOS, type Tamano } from './jira-juego-escalado.js'
import { arrancaJiraSimulado } from './jira-simulado.js'
import { DIR_EVIDENCIA } from './tenants.js'

/** La cuota de partida de una app (plan 021, «Lo que se lee de Jira»): por hora y compartida entre todos sus clientes. */
const CUOTA_HORA = 65_000
const AHORA = Date.parse('2026-11-30T12:00:00.000Z')

interface Medida { readonly tamano: Tamano; readonly tickets: number; readonly enVentana: number; readonly historias: number; readonly llamadas: number; readonly puntos: number; readonly cuentaCliente: number; readonly porRuta: Record<string, { llamadas: number }>; readonly ms: number; readonly estado: string }

const ruta = (r: string) => r.replace(/^\/ex\/jira\/[^/]+/, '').replace(/\/board\/\d+\//, '/board/{id}/')

async function mide(t: Tamano): Promise<Medida> {
  const juego = juegoEscalado(t, AHORA)
  const sim = await arrancaJiraSimulado({ juego, reloj: () => AHORA, vuelta: 'http://127.0.0.1:9/jira/vuelta' })
  const base = await basePglite()
  const dir = mkdtempSync(join(tmpdir(), 't25-jira-cuota-'))
  try {
    await migra(base)
    await siembraCatalogo(base)
    await altaCelda(base, { id: 'pool-1', region: 'mx-lab', modo: 'pool', anillo: 'anillo-1' })
    await altaTenant(base, { id: 't-golfo', nombre: 'Tenant de la medición', modo: 'pool', celda: 'pool-1', rfc: 'XXX000000XX0' })
    const d: DepsActualiza = { base, config: { auth: sim.url, api: sim.url, cliente: sim.cliente }, llave: randomBytes(32), almacen: almacenEnCarpeta((x) => join(dir, x)), reloj: () => AHORA, presupuesto: Number.MAX_SAFE_INTEGER }
    const q: Quien = { tenant: 't-golfo', sub: 'datos@t-golfo', roles: ['admin_datos'] }
    const i = await iniciaConsentimiento(d, q)
    if (!i.ok) throw new Error(i.mensaje)
    const v = new URL((await fetch(i.url, { redirect: 'manual' })).headers.get('location') ?? '').searchParams
    if (!(await completaConsentimiento(d, q, { code: v.get('code') ?? '', state: v.get('state') ?? '' })).ok) throw new Error('no conectó')
    if (!(await eligeProyectos(d, q, juego.proyectos.map((p) => p.key))).ok) throw new Error('no eligió')
    const [p0, c0] = [sim.registro.puntos, sim.registro.peticiones.length]
    const t0 = performance.now()
    const r = await actualizaJira(d, 't-golfo', { manual: false, actor: 'medicion' })
    const ms = Math.round(performance.now() - t0)
    const peticiones = sim.registro.peticiones.slice(c0)
    const porRuta: Record<string, { llamadas: number }> = {}
    for (const p of peticiones) (porRuta[`${p.metodo} ${ruta(p.ruta)}`] ??= { llamadas: 0 }).llamadas += 1
    // Lo que cuenta `search/approximate-count` para la estimación al elegir: abiertos y terminados en la ventana.
    const margen = new Date(Date.parse(`${restaMeses(mesEn('America/Mexico_City')(AHORA), VENTANA_MESES - 1)}-01T00:00:00.000Z`) - 864e5).toISOString().slice(0, 10)
    const enVentana = juego.tickets.filter((x) => x.meta.categoria !== 'done' || x.meta.actualizado.slice(0, 10) >= margen).length
    return {
      tamano: t, tickets: juego.tickets.length, enVentana, historias: juego.tickets.reduce((n, x) => n + x.historias.length, 0),
      llamadas: peticiones.length, puntos: sim.registro.puntos - p0, cuentaCliente: r.estado === 'actualizada' ? r.puntos : -1, porRuta, ms, estado: r.estado,
    }
  } finally {
    await sim.cierra()
    await base.cierra()
    rmSync(dir, { recursive: true, force: true })
  }
}

const fmt = (n: number) => n.toLocaleString('es-MX')
const medidas: Medida[] = []
for (const t of TAMANOS) {
  const m = await mide(t)
  medidas.push(m)
  console.log(`${t.nombre}: ${fmt(m.tickets)} tickets (${fmt(m.enVentana)} en la ventana, ${(m.puntos / m.enVentana).toFixed(2)} puntos por ticket contado) · ${fmt(m.historias)} cambios · ${fmt(m.llamadas)} llamadas · ${fmt(m.puntos)} puntos (el conector contó ${fmt(m.cuentaCliente)}) · ${m.estado} en ${fmt(m.ms)} ms`)
}

const filas = medidas.map((m) => {
  const cabeEnElDia = m.puntos <= PRESUPUESTO_PUNTOS_DIA
  const cabeEnLaHora = m.puntos <= CUOTA_HORA
  const porHora = Math.floor(CUOTA_HORA / m.puntos)
  return { m, cabeEnElDia, cabeEnLaHora, porDia: porHora * 24 }
})
const md = [
  '# Spec 021, TAR-20: lo que cuesta actualizar un tenant en la cuota de Atlassian',
  '',
  `Medido el ${new Date().toISOString().slice(0, 10)} con \`node dist/laboratorio/cli-jira-cuota.js\`, contra el Jira simulado, con el mismo código de la diaria. Los puntos los cobra el simulado con la fórmula documentada (1 por llamada, 1 por objeto, 2 por usuario devuelto). Los tamaños son supuestos (\`jira-juego-escalado.ts\`): un equipo, un área y una empresa, con un año de historia.`,
  '',
  `Ventana de ${VENTANA_MESES} meses (D-2) y presupuesto de ${fmt(PRESUPUESTO_PUNTOS_DIA)} puntos por tenant y día (D-13). El laboratorio decidió el 2026-12-02, tras la primera medición (12 meses: 4.380, 64.757 y 430.754 puntos), bajar la ventana a 6 meses y que el área mediana quepa. La opción proponía 32.000 de presupuesto; con la búsqueda por sprint acotada, que evita perder tickets, el mediano gasta 31.744, así que el presupuesto quedó en 36.000 para que quepa con margen. Una sola constante, si el laboratorio prefiere otro número.`,
  '',
  '| Tamaño | Proyectos | Tickets en el año | En la ventana (el conteo) | Cambios | Llamadas | Puntos por actualización | Estimación al elegir (' + PUNTOS_POR_TICKET + ' por ticket contado) | ¿Cabe en el presupuesto del día? | ¿Cabe en una hora de la cuota (' + fmt(CUOTA_HORA) + ')? | Tenants así por día, solo con la diaria |',
  '|---|---|---|---|---|---|---|---|---|---|---|',
  ...filas.map(({ m, cabeEnElDia, cabeEnLaHora, porDia }) => `| ${m.tamano.nombre} | ${m.tamano.proyectos} | ${fmt(m.tickets)} | ${fmt(m.enVentana)} | ${fmt(m.historias)} | ${fmt(m.llamadas)} | ${fmt(m.puntos)} | ${fmt(m.enVentana * PUNTOS_POR_TICKET)} | ${cabeEnElDia ? 'sí' : '**no**: no se deja elegir'} | ${cabeEnLaHora ? 'sí' : '**no**'} | ${porDia ? fmt(porDia) : '**ninguno**'} |`),
  '',
  '**Llamadas por ruta**, de una actualización:',
  '',
  ...medidas.map((m) => `- ${m.tamano.nombre}: ${Object.entries(m.porRuta).map(([r, x]) => `\`${r}\` ×${fmt(x.llamadas)}`).join(' · ')}`),
  '',
  'Un tenant que no cabe puede elegir menos proyectos. Cabrán más cuando Atlassian conceda la cuota por cliente, que hay que pedir antes del primer cliente real (plan, D-13).',
  '',
  `«Tenants por día» supone las actualizaciones repartidas en las 24 h sin choque (D-13 las reparte por hora fija) y nada más: ni actualizaciones a mano, ni la lista de proyectos. La cuota de partida (${fmt(CUOTA_HORA)} puntos por hora) es de la app, compartida entre TODOS sus clientes; la cuota por cliente solo la da Atlassian tras revisar la app.`,
  '',
]
const archivo = join(DIR_EVIDENCIA, 'jira-cuota.md')
writeFileSync(archivo, `${md.join('\n')}\n`)
console.log(`\nevidencia: ${archivo}`)
for (const { m, cabeEnElDia, cabeEnLaHora, porDia } of filas) console.log(`${m.tamano.nombre}: ${cabeEnElDia ? 'cabe' : 'NO cabe'} en el presupuesto del día · ${cabeEnLaHora ? 'cabe' : 'NO cabe'} en una hora · ${porDia ? `${fmt(porDia)} tenants por día` : 'ninguno'}`)
