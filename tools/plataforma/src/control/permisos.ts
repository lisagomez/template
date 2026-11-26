/**
 * RBAC común: UN catálogo de permisos para toda la plataforma y los roles comunes de la propuesta (§2). Cada producto
 * mapea SUS roles a estos (el SGI tiene `auditor_interno`, el Oráculo `contador`…), así que un permiso nuevo se
 * declara una vez y lo entienden el MCP remoto, el A2A, la web y el sync.
 *
 * Regla: el permiso decide qué se anuncia y qué se ejecuta; el tenant NO es un permiso, sale del token.
 */
export const PERMISOS = {
  'datos:leer': 'Consultar cifras, preguntas, radiografía y catálogo de métricas',
  'datos:sql': 'SQL de solo lectura sobre la base del tenant',
  'datos:ingestar': 'Conectar fuentes e ingestar datos',
  'datos:sacar': 'Sacar datos del perímetro del tenant (sincronizar fuera): C4',
  'filtro:definir': 'Definir filtros de fila del modelo semántico',
  'tablero:editar': 'Editar tableros y sus versiones',
  'metrica:proponer': 'Proponer una métrica (diff del YAML)',
  'metrica:aprobar': 'Aprobar métricas del modelo semántico',
  'alerta:crear': 'Registrar alertas (sin canal)',
  'cambio:proponer': 'Proponer un cambio al freno',
  'cambio:confirmar': 'Confirmar un cambio del freno: irreversible',
  'release:aprobar': 'Aprobar que un release se aplique en el tenant',
  'solucion:aplicar': 'Aprobar que una solución se aplique en el tenant',
  'bitacora:leer': 'Leer bitácoras y trazas',
  'org:administrar': 'SSO, usuarios, facturación',
  'breakglass:usar': 'Acceso de soporte con caducidad y registro',
} as const

export type Permiso = keyof typeof PERMISOS

export const ROLES = {
  admin_org: ['org:administrar', 'release:aprobar', 'bitacora:leer', 'datos:leer'],
  admin_datos: ['datos:leer', 'datos:sql', 'datos:ingestar', 'datos:sacar', 'filtro:definir', 'metrica:aprobar'],
  analista: ['datos:leer', 'datos:sql', 'tablero:editar', 'metrica:proponer', 'alerta:crear', 'cambio:proponer'],
  direccion: ['datos:leer'],
  aprobador: ['datos:leer', 'cambio:confirmar', 'release:aprobar', 'solucion:aplicar'],
  auditor: ['bitacora:leer'],
  agente: ['datos:leer', 'cambio:proponer', 'metrica:proponer'],
  soporte_t25: ['bitacora:leer', 'breakglass:usar'],
} as const satisfies Record<string, readonly Permiso[]>

export type Rol = keyof typeof ROLES

export const esRol = (r: string): r is Rol => Object.hasOwn(ROLES, r)

/** Los permisos de un conjunto de roles. Un rol desconocido no da nada: se niega por defecto. */
export function permisosDe(roles: readonly string[]): Set<Permiso> {
  const s = new Set<Permiso>()
  for (const r of roles) if (esRol(r)) for (const p of ROLES[r]) s.add(p)
  return s
}

/** Los roles propios de cada producto, mapeados a los comunes. Lo que un producto no mapea, no existe. */
export const MAPEO_PRODUCTOS: Readonly<Record<string, Readonly<Record<string, readonly Rol[]>>>> = {
  oraculo: { dueno: ['admin_org', 'admin_datos', 'aprobador'], contador: ['analista'], consulta: ['direccion'] },
  estudio: { editor: ['analista'], lector: ['direccion'], gobierno_datos: ['admin_datos'] },
  sgi: { admin_pyme: ['admin_org'], alta_direccion: ['direccion'], dueno_proceso: ['analista'], auditor_interno: ['auditor'], consultor: ['analista'] },
}

export function rolesComunes(producto: string, rolPropio: string): readonly Rol[] {
  return MAPEO_PRODUCTOS[producto]?.[rolPropio] ?? []
}
