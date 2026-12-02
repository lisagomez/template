/**
 * Los releases del recorrido. Cada uno es una variante declarada, no un parche a mano: qué versión del paquete
 * semántico (y con qué cambio), qué migraciones, qué runtime. Tres llevan un defecto SEMBRADO a propósito, y su nombre
 * lo dice: el preflight o el SLO tienen que pararlos.
 */
export interface ParcheTexto { readonly archivo: string; readonly busca: string; readonly pon: string }

export interface DefRelease {
  readonly version: string
  readonly notas: string
  readonly minimoInstalado: string | null
  /** `archivos`: una carpeta de `tools/plataforma/laboratorio/` cuyos archivos se AÑADEN al paquete (nunca pisan uno). */
  readonly semantica: { readonly version: string; readonly parches: readonly ParcheTexto[]; readonly archivos?: string; readonly explicaciones?: Record<string, string> }
  readonly migraciones: readonly string[]
  readonly procesos: number
  /** Defecto sembrado en el contrato del Oráculo: quita una herramienta y declara una versión menor. */
  readonly contratoRoto?: { readonly quita: string; readonly versionDeclarada: string }
  readonly defecto?: 'dorada' | 'slo' | 'contrato'
  readonly arreglo?: boolean
}

const METRICA_NUEVA: ParcheTexto = {
  archivo: 'models/semantic/sem_metricas.yml',
  busca: '  - name: ticket_promedio\n',
  pon: '  - name: venta_por_unidad\n    label: "Venta neta por unidad"\n    description: "Ventas netas entre unidades vendidas: precio efectivo promedio."\n    type: ratio\n    type_params:\n      numerator: ventas_netas\n      denominator: unidades\n    meta: {dueno: "Comercial", unidad: "MXN"}\n\n  - name: ticket_promedio\n',
}

const VENTA_NETA_ROTA: ParcheTexto = {
  archivo: 'models/semantic/sem_modelos.yml',
  busca: '      - name: venta_neta\n        agg: sum\n',
  pon: '      - name: venta_neta\n        agg: sum\n        expr: venta_bruta\n',
}

export const RELEASES: readonly DefRelease[] = [
  { version: '1.0.0', notas: 'Primera versión de la plataforma en el tenant: el Oráculo y el Estudio sobre el paquete semántico base 1.0.0.', minimoInstalado: null, semantica: { version: '1.0.0', parches: [] }, migraciones: ['001_expand_legado_resumen'], procesos: 2 },
  { version: '1.1.0', notas: 'Métrica nueva venta_por_unidad (paquete semántico 1.1.0), anotaciones del analista (expand) y retiro de la tabla de transición de 1.0.0 (contract).', minimoInstalado: '1.0.0', semantica: { version: '1.1.0', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.2.0', defecto: 'dorada', notas: 'DEFECTO SEMBRADO: la medida venta_neta pasa a sumar la venta bruta. Ninguna explicación: las consultas doradas tienen que pararlo.', minimoInstalado: '1.0.0', semantica: { version: '1.2.0', parches: [METRICA_NUEVA, VENTA_NETA_ROTA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.3.0', defecto: 'slo', notas: 'DEFECTO SEMBRADO: el runtime sube MetricFlow a 12 procesos. Pasa el preflight (las cifras no cambian) y revienta el presupuesto de memoria de la celda: el SLO tiene que revertirlo.', minimoInstalado: '1.0.0', semantica: { version: '1.1.0', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 12 },
  { version: '1.4.0', defecto: 'contrato', notas: 'DEFECTO SEMBRADO: el Oráculo quita oraculo_reglas y declara 1.7.0 (menor). Quitar una herramienta es mayor: el preflight de contrato tiene que pararlo.', minimoInstalado: '1.0.0', semantica: { version: '1.1.0', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2, contratoRoto: { quita: 'oraculo_reglas', versionDeclarada: '1.7.0' } },
  { version: '1.6.0', notas: 'Plataforma 0.2.0: el agente de tableros como herramienta del contrato (agente_tablero, añade: menor) y su presupuesto fail-closed en la pool.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.7.0', notas: 'Plataforma 0.3.0: operaciones de mantenimiento del runtime (lista cerrada) para los runbooks del grafo de soluciones, y la tarea A2A aplicar_solucion (solo A2A: el tools/list del MCP no cambia).', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.7.1', arreglo: true, notas: 'ARREGLO: lo de 1.7.0 como release de tipo arreglo, lo único que entra a un anillo congelado por error budget.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.8.0', notas: 'Plataforma 0.4.0: los arreglos del revisor fresco (permiso y dueño de tarea en el A2A, colector con secreto, congelación que falla cerrada) y los códigos de error en minúsculas.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.9.0', notas: 'Plataforma 0.4.5 y Oráculo 1.6.1. El Oráculo lleva el contrato corregido por el CDC del 2026-11-22 (huella f5914226f5aa) con un número que no repite el de 1.6.0, que en este registro lleva el contrato anterior. La plataforma suma, desde 0.4.1, los arreglos del revisor fresco (N19, N20, N22), N21 y el subpath ./superficies. Runtime, semántica y migraciones, los de 1.8.0.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '2.0.0', notas: 'Oráculo 2.0.0 y plataforma 0.5.0: lo mismo que 1.9.0 con los números que cubren su cambio. Frente al contrato que tienen instalado los tenants (el de 1.8.0), el del Oráculo cambia de forma mayor (entradas estrictas: un cliente que mandaba campos de más recibe un error; y el efecto de oraculo_sincronizar_cloudflare), y el de la plataforma también (el efecto de agente_tablero). El preflight rechazó 1.9.0 porque los declaraba como parche. Runtime, semántica y migraciones, los de 1.8.0.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '2.1.0', notas: 'Plataforma 0.6.0 y paquete semántico 1.3.0 (spec 021): las siete herramientas jira_* y las métricas de scrum del Jira del cliente, por proyecto, tablero, sprint o etiqueta, nunca por persona. Las vistas leen los agregados de la carpeta de Jira del tenant al consultar; sin Jira, salen sin filas. Añadir herramientas y métricas es menor; las doradas no cambian.', minimoInstalado: '1.0.0', semantica: { version: '1.3.0', parches: [METRICA_NUEVA], archivos: 'paquete-jira' }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
  { version: '1.5.0', notas: 'Release de cierre tras los tres rechazos: lo de 1.1.0 más una regresión de conducta ampliada; deja el anillo en verde.', minimoInstalado: '1.0.0', semantica: { version: '1.1.1', parches: [METRICA_NUEVA] }, migraciones: ['002_expand_anotaciones', '003_contract_legado_resumen'], procesos: 2 },
]

export const defRelease = (v: string): DefRelease => {
  const d = RELEASES.find((r) => r.version === v)
  if (!d) throw new Error(`no hay release ${v} en el laboratorio`)
  return d
}
