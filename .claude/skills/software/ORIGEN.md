# Origen de `/software`

Viene del departamento de software de Hermes OS: la skill `trio-software` del orquestador, el Ejecutor, el Supervisor y
el coordinador del enjambre (`hermes-os-a2a@97d9f9e`, leídos el 2026-12-31). El laboratorio pidió tomar su lógica y
sus mejores prácticas, ver cómo encajan aquí e implementarlas en este repo, **sin puente con el otro**. Nada aquí
llama a Hermes ni lee de él, y se reconstruyó el comportamiento, no el código.

Después pidió que fuera lo más autónomo posible y que revisara y arreglara las debilidades del catálogo CWE
(cwe.mitre.org). De ahí salen el gate `sin_cwe`, el modo `--revisa-cwe` y `--auto`.

## Lo que se conservó

| Práctica de Hermes | Aquí |
|---|---|
| Tres fronteras: quien reparte no escribe ni aprueba, el Ejecutor no se aprueba, el Supervisor es otro proceso sin modelo | El trío de `tools/trio`: Orquestador, Ejecutor y Supervisor |
| Un gate que no corre no pasa (`no_ejecutable` es rechazo) | Igual, también sin aislamiento o con el plazo vencido |
| Reglas en config versionada; una regla activa sin runner impide arrancar | `reglas/software.json`, con su huella en cada veredicto |
| Toda tarea con un criterio de prueba (una feature con todo en verde se rechazó por no traer ninguna) | El departamento lo agrega siempre, y el gate `trae_prueba` lo exige |
| `sin_any`, `sin_secretos`, `archivos_max_500`, `rls_en_migraciones` | Los mismos, sobre lo que el parche agrega; RLS por tabla, no por archivo |
| Reintento con las observaciones, tope de intentos, escalar con una pregunta concreta | El ciclo del Orquestador, y la frase de escalado en la skill |
| Un fallo del proveedor no gasta intento | El Ejecutor del trío |
| El gasto se anota siempre, también si la corrida muere | El libro de gasto, llamada por llamada; sin dato es `null`, no cero |
| Integrar las ramas del enjambre con `git apply` en orden; un choque escala, ningún modelo lo resuelve | La tarea `integrar`, sin modelo, con `--3way` |
| Aprobado no es publicado; la rama no está en GitHub hasta que una persona lo decide | Aprobado no es concretado; concretar es una rama local, publicar es el flujo de siempre |
| Reglas de honestidad: un timeout no es «caído», no saber no es «falló» | En la skill |
| El modelo nunca se elige por tarea fuera de una lista permitida | No hay `modelo_pref`: el modelo sale de la clase del routing (C8) |

## Lo que se corrigió (los huecos de Hermes)

1. **El Ejecutor podía aprobarse solo.** El Supervisor corría los `scripts` del `package.json` del árbol que el Ejecutor
   acababa de escribir, con permisos totales: un `"lint": "true"` pasaba. Aquí:
   - el Supervisor llama él mismo a `tsc`, ESLint y las pruebas;
   - el agente no puede escribir `package.json` ni la configuración de verificación;
   - si un parche la toca igual, escala a una persona (`verificacion_intacta`).
2. **Un commit escondía el cambio.** El diff era contra HEAD: si el modelo hacía commit, los chequeos pasaban sobre cero
   archivos. Aquí el parche es contra la base, y el agente no tiene terminal.
3. **Las credenciales llegaban al modelo.** El contenedor del Ejecutor guardaba la llave de servicio en su entorno, con
   el modelo en `bypassPermissions`. Aquí no hay terminal para el agente, y lo que el modelo escribe solo corre en el
   Supervisor, con `bwrap`: sin red, sin la carpeta personal y con el entorno vacío.
4. **Lo aprobado no estaba atado a lo publicado.** Se colaban restos de reintentos y artefactos de los gates. Aquí lo
   aprobado es la huella del paquete (base y parche). Concretar la recalcula y hace el commit en un árbol nuevo, con
   ese parche y nada más.
5. **Bases distintas.** Las sub-tareas salían de `origin/master` y la integración del HEAD del clon. Aquí todo sale de
   un commit resuelto una vez.
6. **El contexto no llegaba al modelo.** Aquí las notas viajan en el encargo.
7. **Lo que el Supervisor no veía.** Silenciar un gate (`eslint-disable`, `@ts-ignore`, `.only`) y salirse del alcance
   pasaban. Aquí son gates (`sin_silenciar`, `alcance`), y el alcance lo lee el Supervisor del Orquestador, no del
   paquete.

## Lo que no se trajo, y por qué

- **El transporte A2A, la cola en Supabase, el snapshot y los avisos a Slack.** Todo eso servía a un orquestador que
  vivía en un bot y a servicios en otra máquina. Aquí el trío corre en un proceso, la cola es la del Ejecutor y el
  estado lo da el informe. Sin puente, a pedido del laboratorio.
- **`ssh`, el host y `publicar-rama.sh`.** Publicar es el flujo de siempre de este repo.
- **El Planner con modelo.** El plan lo arma quien conversa con el laboratorio, desde las fases del PRP, y el
  departamento lo valida. Un planner con modelo sería otro CDC.
- **`max_turns` y `modelo_pref` en la tarea.** El tope es de gasto por llamada y por plan, y el modelo sale de la clase.

## CWE

Las reglas salen del CWE Top 25 de 2026 (publicado el 2026-12-16) y de debilidades vecinas del catálogo que este stack
repite. Lo que un patrón no puede ver (autenticación, autorización, subida de archivos) quedó declarado, y la memoria no
aplica a TypeScript. El primer escaneo del repo dio 29 avisos:

- 13 eran falsos positivos: el `exec` de una expresión regular o de SQLite tomado por un comando, la definición de un
  Worker, las guardas que bloquean `__proto__`;
- 6 estaban en scripts de evidencia y de e2e, que la revisión ya no mira.

Las reglas se afinaron con esos casos, que quedaron como pruebas que deben callar. Una regla que avisa de más haría que
el Ejecutor «arreglara» código sano.

## Fuentes

- `hermes-os-a2a@97d9f9e`: la skill `trio-software`, `departamentos/desarrollo-software.md` y `SPEC-trio.md`, el
  Ejecutor, el Supervisor, el coordinador y `PENDIENTES-TRIO.md`.
- cwe.mitre.org: la portada y el Top 25 de 2026.
- Las mediciones de este CDC están en su entrada de la bitácora.
