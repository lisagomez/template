// Las rutas de la metadata de los WORKSPACES en el borde (RF-106 a RF-116), sobre la D1 del tenant por binding.
// La base es una proyección de solo lectura del plano de control (`migraciones-d1/0001_workspaces.sql`): aquí solo se
// lee. Este archivo no importa nada de Node para que corra igual en el Worker, en Miniflare y en las pruebas.
//
// Las reglas, en el orden en que se aplican:
// - La base tiene que ser del tenant del token y estar completa (fila de `proyeccion`). Si no, 503 sin datos.
// - El workspace sale SOLO del token (RF-108). Un `workspace` en la URL o en el cuerpo no se lee (RF-109).
// - La asignación la dice `workspace_personas` (RF-114). Un workspace sin asignar responde EXACTAMENTE igual que uno
//   que no existe (RF-116): mismo estado y mismo cuerpo.
//
// Lo que el borde NO hace: anotar en la bitácora el intento de RF-116. La bitácora encadenada vive en Postgres y el
// borde no escribe ahí; ese registro queda en el plano de control.

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } })
const NO_EXISTE = { error: 'no existe' }
const NO_DISPONIBLE = { error: 'la metadata de workspaces no está disponible en este borde' }

/** La fila de `proyeccion`, o null si la base no tiene la tabla o la carga no terminó. */
async function proyeccion(db) {
  try { return await db.prepare('select tenant_id, generada_en, huella from proyeccion where unica = 1').first() } catch { return null }
}

const SQL_ASIGNADO = 'select w.id, w.nombre, w.estado, w.cerrado_en, w.retencion_dias from workspaces w join workspace_personas p on p.workspace_id = w.id where w.id = ?1 and p.usuario_id = ?2'

async function detalle(db, ws) {
  const contexto = await db.prepare('select pregunta, leen_tableros, decisiones_recurrentes, quiere_diagnostico, datos_salen_del_perimetro, pide_agente_sin_persona, entrevistado_en from workspace_contexto where workspace_id = ?1').bind(ws).first()
  const apps = (await db.prepare('select aplicacion_id, version, alcance from workspace_indice where workspace_id = ?1 order by aplicacion_id').bind(ws).all()).results
  const mods = (await db.prepare('select aplicacion_id, modulo_id, encendido, aprobado_por, aprobado_en from workspace_indice_modulos where workspace_id = ?1 order by aplicacion_id, modulo_id').bind(ws).all()).results
  return {
    contexto: contexto && {
      pregunta: JSON.parse(contexto.pregunta),
      leenTableros: JSON.parse(contexto.leen_tableros),
      decisionesRecurrentes: contexto.decisiones_recurrentes,
      quiereDiagnostico: contexto.quiere_diagnostico === 1,
      datosSalenDelPerimetro: contexto.datos_salen_del_perimetro === 1,
      pideAgenteSinPersona: contexto.pide_agente_sin_persona === 1,
      entrevistadoEn: contexto.entrevistado_en,
    },
    indice: apps.map((a) => ({
      aplicacion: a.aplicacion_id, version: a.version, alcance: a.alcance,
      modulos: mods.filter((m) => m.aplicacion_id === a.aplicacion_id).map((m) => ({ modulo: m.modulo_id, encendido: m.encendido === 1, aprobadoPor: m.aprobado_por, aprobadoEn: m.aprobado_en })),
    })),
  }
}

/**
 * Atiende `GET /workspaces` y `GET /workspace`. Devuelve null si la ruta no es suya, para que el Worker siga con las
 * demás. `claims` ya viene verificado (ES256, emisor, audiencia, caducidad) y `db` es la D1 del tenant del token.
 */
export async function atiendeWorkspaces(req, claims, db) {
  const { pathname } = new URL(req.url)
  if (req.method !== 'GET' || (pathname !== '/workspaces' && pathname !== '/workspace')) return null
  const p = await proyeccion(db)
  if (!p || p.tenant_id !== claims.tenant) return json(NO_DISPONIBLE, 503)
  const usuario = String(claims.sub ?? '')
  if (pathname === '/workspaces') {
    // RF-114: el selector, con los asignados a la persona. No depende del workspace en el que está parada.
    const filas = (await db.prepare('select w.id, w.nombre, w.estado from workspaces w join workspace_personas p on p.workspace_id = w.id where p.usuario_id = ?1 order by w.id').bind(usuario).all()).results
    return json({ tenant: claims.tenant, workspaces: filas, proyeccion: { generadaEn: p.generada_en, huella: p.huella } })
  }
  // RF-108 y RF-109: solo el del token.
  const ws = typeof claims.workspace === 'string' ? claims.workspace : ''
  if (!ws) return json(NO_EXISTE, 404)
  const w = await db.prepare(SQL_ASIGNADO).bind(ws, usuario).first()
  if (!w) return json(NO_EXISTE, 404)
  return json({
    tenant: claims.tenant,
    workspace: { id: w.id, nombre: w.nombre, estado: w.estado, cerradoEn: w.cerrado_en, retencionDias: w.retencion_dias },
    ...(await detalle(db, ws)),
    proyeccion: { generadaEn: p.generada_en, huella: p.huella },
  })
}
