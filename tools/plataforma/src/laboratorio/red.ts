/**
 * F1 · el tenant EN SU RED: genera el compose con rutas absolutas de esta máquina (montadas en la MISMA ruta dentro
 * del contenedor, así `actual.json` y el venv pineado valen igual) y tres servicios en dos redes `internal: true`:
 *   tenant  (red interna)          — el agente de sync, el runtime y su MCP por stdio; nada más alcanza;
 *   puerta  (interna + salida)     — la única salida: GET de releases/canales y POST de reportes;
 *   registro (salida)              — el registro privado. Ninguna de las dos redes tiene internet.
 */
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { DIR_LAB, DIR_TOOLS } from './tenants.js'
import { ANCLA } from './llaves.js'
import { pythonDelLock } from './alta.js'

export const IMAGEN_NODE = 'node:26-bookworm-slim@sha256:5df79989ed685e09f0a98019db4cebfb22fb9df1a53c0161664a011f7ff6b0f1'

export function composeEnSuRed(tenant = 't-sureste'): string {
  const dir = join(DIR_LAB, 'red', tenant)
  mkdirSync(join(DIR_LAB, 'reportes', tenant), { recursive: true })
  const venv = join(homedir(), '.cache', 'estudio-dashboards-semantica')
  // El Python que el venv del lock enlaza (uv lo instala aparte): se monta en su misma ruta.
  const python = dirname(dirname(dirname(realpathSync(pythonDelLock()))))
  const plataforma = join(DIR_TOOLS, 'plataforma')
  const t = join(DIR_LAB, 'tenants', tenant)
  const yml = `# GENERADO por tools/plataforma (laboratorio/red.ts). F1: ${tenant} en su red. Nada se publica: ningún puerto al host.
name: t25-${tenant}
services:
  registro:
    image: ${IMAGEN_NODE}
    command: ["node", "/t25/red/registro.mjs"]
    volumes: ["${join(plataforma, 'laboratorio', 'red')}:/t25/red:ro", "${join(DIR_LAB, 'registro')}:/srv/registro:ro", "${join(DIR_LAB, 'reportes', tenant)}:/srv/reportes"]
    networks: [salida]
    read_only: true
    user: "${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}"
  puerta:
    image: ${IMAGEN_NODE}
    command: ["node", "/t25/red/puerta.mjs"]
    volumes: ["${join(plataforma, 'laboratorio', 'red')}:/t25/red:ro"]
    networks: [interna, salida]
    read_only: true
  tenant:
    image: ${IMAGEN_NODE}
    command: ["node", "-e", "setInterval(() => {}, 1 << 30)"]
    working_dir: ${join(t, 'agente')}
    user: "${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}"
    environment: { HOME: "${join(t, 'hogar')}", ESTUDIO_MF_VENV: "${dirname(dirname(pythonDelLock()))}" }
    volumes:
      - "${t}:${t}"
      - "${ANCLA}:${ANCLA}:ro"
      - "${venv}:${venv}:ro"
      - "${python}:${python}:ro"
    networks: [interna]
    mem_limit: 3g
networks:
  interna: { internal: true }
  salida: { internal: true }
`
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'compose.yml'), yml)
  return join(dir, 'compose.yml')
}

if (process.argv[1]?.endsWith('red.js')) console.log(composeEnSuRed(process.argv[2]))
