# Plan 025 — Calendario: el motor de agenda «un espejo, una pluma», con disponibilidad y reserva

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe `tools/calendario` 0.1.0
> tal como entró a `main` por el #267 (`26d944d`, 2026-10-15), con las decisiones y su porqué. Fuentes: el código,
> su README («Cómo está hecho»), los comentarios de cabecera de cada módulo y los mensajes de commit de
> `969554b` a `70fc1c5`. La fuente portada es `business-os-new` en el commit `749d89e` (MIT).

## Módulos

`tools/calendario/` → `@tu-scope/calendario` 0.1.0, con `zod` 4.6.1 como única dependencia y React `^19` como peer
opcional.

| Subpath | Contenido | Cubre |
|---|---|---|
| `.` | Núcleo puro: `tipos` (esquemas Zod), `tiempo` (zonas y cambio de horario), `recurrencia` e `instancias`, `pluma`, `sincroniza`, `salud`, `espejo` (el `Lector`), `disponibilidad`, `reserva`, `actividad`, `vista`, `errores` | RF-1 a RF-58, RF-80, RF-81 |
| `./simulador` | `SimuladorGoogle`: el contrato de Google (versiones, 409, 410, 412, 429, `invalid_grant`, páginas, excepciones) y su registro de notificaciones | RF-72 |
| `./gog`, `./gog/proceso` | `ProveedorGog` (no medido) y la ejecución real del binario por `execFile`, sin shell y con tiempo límite | RF-71, RF-73 a RF-75 |
| `./almacenes/memoria`, `./almacenes/archivo`, `./almacenes/supabase` | El espejo en memoria, en un JSON (el del CLI) o en Supabase por RPC | RF-76 a RF-80 |
| `./react` | `Agenda`, `EditorDeEvento`, `SelectorDeHuecos`, `IndicadorDeSalud`, `EstilosCalendario` (`'use client'`, CSS propio con prefijo `cal-`) | RF-59 a RF-64 |
| bin `calendario` | El CLI para agentes (`src/cli/index.ts`), sucesor de `agent-event.py` de la fuente | RF-65 a RF-70 |

`migraciones/0001_calendario.sql` y `LICENSE-FUENTE` viajan en el paquete (`files`), junto con `dist` (RF-82).

### Puertos del núcleo

```
Proveedor          calendarios · lista (token, página, ventana) · obtiene · crea · actualiza · modificaInstancia · borra
                   + medido + capacidades { idPropio, obtienePorId, etagAtomico }
Almacen            eventos y calendarios · estado de sync · diario de intenciones y resultados por clave · reservas
                   (reservaSiLibre es ATÓMICO: comprueba e inserta en un solo paso)
Reloj              ahora · espera
OrigenDeTrabajos   trabajos() → id, nombre, cron de 5 campos, zona, pausado, grupo, duración
```

Todo lo que habla con el mundo se inyecta: el núcleo se prueba entero con el simulador y el almacén en memoria, y
un reloj de prueba hace que las esperas por 429 avancen el tiempo en vez de dormir.

## Cómo escribe la pluma

1. Si la clave ya tiene resultado, lo devuelve (`repetida: true`). Si quedó una intención abierta con esa clave,
   intenta repararla primero.
2. Anota la **intención** (operación e ids afectados) en el almacén. Si no puede, falla `espejo` sin tocar el
   proveedor.
3. Escribe en el proveedor con reintentos ante `limite` (y ante `red` solo si el id lo propone la pluma). Con
   `idPropio`, el id se deriva de la clave: un reintento choca con 409 y se lee lo que ya existía.
4. Asienta en el espejo y cierra la intención guardando el resultado bajo la clave.
5. Si el proveedor rechazó (credencial, conflicto, validación…), cierra la intención sin efecto; si es la
   credencial, lo anota en el estado de sync. Si no se sabe qué aplicó, relee; si tampoco puede, queda pendiente.
6. Si el proveedor aceptó y el espejo falló al asentar, devuelve `espejo: 'pendiente'` y `repara()` relee del
   proveedor. Con un proveedor sin lectura por id (`gog`), lo cierra la siguiente sincronización completa.

Partir una serie («este y los siguientes») son dos escrituras en el proveedor: cortar la madre y crear la cola.
Si la cola no se puede crear, `deshaceCorte` devuelve la madre a su recurrencia original.

`preparaActualiza` y `preparaBorra` son la mitad que no escribe: las usan la pluma y los planes del CLI
(`planeaActualiza`, `planeaBorra`), así el dry-run y la escritura no pueden divergir.

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| Diario de intenciones antes de tocar el proveedor | La fuente tragaba el error del espejo («best effort») y quedaba rancio sin aviso; aquí queda `pendiente`, se ve en la salud y se repara |
| Solo se poda el espejo con un listado completo | La fuente cortaba el listado en 250 y luego podaba: borraba del espejo eventos que existían |
| Clave del espejo `(dueño, cuenta, calendario, id)` | La fuente usaba `(google_event_id, account_type)` y dos cuentas del mismo tipo chocaban |
| El espejo guarda el evento entero | La fuente guardaba un resumen; con recurrencia, invitados y vínculos las series se expanden sin red |
| Recurrencias propias, en hora local, con lo no soportado rechazado | «Una recurrencia mal pintada es peor que una que no se acepta» (cabecera de `recurrencia.ts`) |
| Vínculo genérico `tipo` + `id`, en propiedades privadas del evento | `task_calendar_links` tenía una FK a `tasks`, que aquí no existe; `mc_task_id` se sigue leyendo como `tarea` |
| El origen de trabajos programados se inyecta | La «Cron Lens» de la fuente leía el `GET /schedule` de un demonio que aquí no existe |
| `gog` por `GOG_BIN` o el `PATH` | La fuente lo buscaba en `/opt/homebrew/bin` (macOS) |
| `ProveedorGog` declara lo que `gog` no da (`idPropio`, `obtienePorId` y `etagAtomico` en falso) | Fingirlo daría idempotencia o concurrencia optimista que no existen: sin id propio no se reintenta un alta por `red`, y gana la última escritura |
| Una tentativa con plazo (10 min por defecto) y confirmar vuelve a mirar el espejo | La exclusión cubre reservas; un evento puesto en Google mientras el hueco estaba apartado solo se ve en el espejo |
| La reserva guarda una referencia de 1 a 200 caracteres, nunca datos de la persona | Qué datos salen hacia Google lo decide el producto consumidor con su AISIA (C4) |
| Componentes de React «tontos» (props y callbacks) | Quien consume decide si un movimiento pasa por la pluma y con qué clave |
| `node:child_process` solo en `./gog/proceso` | Que nada de Node llegue al navegador por el núcleo o el adaptador |

## La migración (`migraciones/0001_calendario.sql`)

Escrita y **sin aplicar**; la aplica quien opera el proyecto Supabase (gate humano). Cinco tablas:
`calendario_fuente`, `calendario_evento`, `calendario_estado_sync`, `calendario_intencion` y `calendario_reserva`,
todas con `dueno uuid default auth.uid()`.

- RLS habilitado en las cinco, con una política `for all to authenticated using (dueno = auth.uid()) with check
  (dueno = auth.uid())`. `anon` sin permisos sobre tablas ni funciones.
- Todo el acceso del almacén va por funciones `SECURITY INVOKER` con `search_path` fijo: corren con la sesión y el
  RLS de quien llama. Ninguna superficie usa `service_role` (C7). Un job de plataforma que lo necesitara se
  declararía aparte, y no se construyó ninguno.
- La doble reserva la impide la base: restricción de exclusión `gist` sobre `(dueno, recurso, bloque)` con
  `btree_gist`, para todo lo no liberado. `calendario_reserva_si_libre` libera antes las tentativas vencidas del
  recurso y devuelve `false` ante `exclusion_violation`.

Se prueba en PGlite con roles reales (`pruebas/supabase.ts`): idempotente, sin `USING (true)`, el caso malo (B no
ve, no lee, no borra ni pisa lo de A), `anon` sin acceso, 12 reservas simultáneas → 1 y el flujo de reservas.

## El CLI

`calendario consulta | sincroniza | crea | actualiza | borra`, con `--cuenta` (o `CALENDARIO_CUENTA`),
`--espejo` (por defecto `.calendario-espejo.json`), `--proveedor gog|simulador`, `--clave`, `--aplica`,
`--notificar nadie|externos|todos` y `--confirmo-notificar`. Sin `--aplica` imprime el plan en JSON; los de
`actualiza` y `borra` leen solo el espejo. Salidas: 0 bien, 2 entrada inválida o gate, 1 el proveedor falló. Las
opciones pasan por Zod (`b8ca0e8`) y los tres dry-runs siguen el camino de la escritura (`2774503`, `6d0c76b`,
`70fc1c5`). El simulador solo existe para probar el propio CLI: el CLI no reimplementa respuestas.

## El laboratorio

- Ruta `src/app/(main)/laboratorio-calendario/page.tsx`; feature `src/features/laboratorio-calendario/`. Corre sin
  Supabase: los laboratorios no pasan por el proxy de sesión.
- `services/motor.ts` monta en el navegador el simulador, el almacén en memoria, la pluma, el lector y las
  reservas del `dist` de la herramienta, con un reloj propio. `services/semilla.ts` trae dos calendarios, eventos,
  reglas y trabajos sintéticos.
- `components/panel-consumidor.tsx` es el «producto que agenda» simulado: pide huecos en tres zonas, aparta, y un
  segundo cliente sobre el mismo hueco es rechazado. El selector de calendarios y el filtro de grupos de
  actividad viven en `components/laboratorio-calendario.tsx`, no en el paquete.
- `scripts/calendario/recorrido.ts` hace cinco pasos con Playwright y guarda sus capturas; hoy viven en el release
  de evidencia (`evidencia.manifest.json`, desde `7a93836`).

## Modelo de amenazas (C3)

**No hay modelo de amenazas** de la herramienta: ni en `.claude/gobernanza/` ni junto al goal. El goal lo exige
al conectar cada canal (WhatsApp, voz), no para la herramienta. Lo que el código ya controla, sin que eso
sustituya un C3:

| Superficie | Control presente |
|---|---|
| El binario `gog` | `execFile` sin shell, tiempo límite de 30 s y salida acotada a 10 MiB |
| El llavero de `gog` | Solo se comprueba que `GOG_KEYRING_PASSWORD` existe; el valor no se lee ni se imprime |
| El espejo en archivo y en la base | Todo lo leído pasa por Zod; el archivo se escribe a un temporal y se renombra |
| La base compartida | RLS por dueño, funciones `SECURITY INVOKER`, sin `anon` |
| Notificar a terceros | Rechazado sin `confirmaNotificar`; el CLI lo marca irreversible |

Un C3 haría falta, como mínimo, antes de la prueba en vivo con una cuenta real de Google y antes de que un canal
externo escriba en la agenda.

## Pruebas

`tools/calendario/pruebas/`, `node --test` contra `dist/` (`npm run prueba` construye antes): 79 en verde el
2026-12-25, en unos 25 s. Reparto: `pluma` 15, `gog-y-cli` 14, `reservas` 13, `recurrencias` 12,
`sincronizacion` 8, `actividad-y-vista` 7, `supabase` 6, `nucleo-puro` 2. Al merge eran 79 también (nota de
memoria); el 22/11, `7650515` hizo que las suites borren lo que dejan en `/tmp`.

## Empaquetado e inventario

- `npm run empaqueta calendario`: contrato, build, tarball e instalación en un proyecto limpio; verde según la nota
  de memoria, también con React 19. En el consumidor la versión va exacta (`"0.1.0"`).
- Inventario: `TPL-calendario` y `TPL-feature-laboratorio-calendario` en `inventario/activos.json`, y la fila de
  `TPL-calendario` en el §2 de `BUSINESS_LOGIC.md`.
- Consumidores posteriores en el repo, por ruta relativa al `dist`: la Recepción (`src/features/recepcion`), el
  centro de mando (`src/features/centro-de-mando`) y la clínica dental (`src/features/clinica-dental`; su núcleo,
  `tools/clinica-dental`, solo recibe inyectada la forma de `Reservas`). Los `enchufe.json` de la herramienta y del laboratorio para la capa llegaron con `1f2c84b`.
