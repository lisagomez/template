# AISIA — lo que deciden los agentes de la plataforma (borrador, sin firma)

## 1. Partes afectadas
Las personas del cliente que leen tableros (dirección, analistas) y las que dependen de las cifras (clientes,
proveedores, auditores). El LLM nunca da un veredicto fiscal: eso lo da el motor determinista del Oráculo.

## 2. Daños posibles SIN atacante
- `agente_tablero` propone un tablero que se lee mal (métrica equivocada para la pregunta). Mitigado: en seco por
  defecto, parche mínimo validado por esquema y catálogo; guardar exige `aplicar` y el permiso `tablero:editar`.
- `aplicar_solucion` aplica un runbook que no era: solo runbooks versionados en código (lista cerrada), solo tras la
  aprobación de una PERSONA del tenant sobre el sha256 exacto del plan, y verificación después. Un runbook que verifica
  mal queda como `failed` en el grafo y no suma a la tasa de éxito.
- Corte de servicio por presupuesto: el corte al 100 % lo decide la app por plan (decisión con víctima, C4). En el
  laboratorio el corte es solo del agente; el resto de herramientas sigue (demostrado: otro tenant atendido).

## 3. Severidad × probabilidad × reversibilidad
Bajo con los frenos actuales: lo que escribe es reversible (versiones de tableros; el índice FTS se reconstruye).

## 4. Mitigaciones
Modelo pineado por release (C8), contabilidad con `null` (nunca 0), al modelo solo sale texto sintético del catálogo y
la instrucción (C4), trazas sin contenido.

## 5. Decisión
Pendiente del laboratorio. Con datos reales, revisar qué del catálogo (nombres de tiendas, dominios) sale al proveedor.
