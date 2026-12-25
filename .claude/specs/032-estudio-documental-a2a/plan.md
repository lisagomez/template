# Plan 032 — Estudio documental por A2A

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que quedó construido en esta
> rama al 2026-12-25 (`tools/documental` 0.1.0, la superficie de la app y `scripts/documental/`), con las decisiones y
> su porqué tal como las cuentan el goal `docs/goals/documental-a2a.md`, las dos entradas del estudio en
> `.claude/gobernanza/BITACORA-CDC.md` (2026-11-20 y 2026-11-21) y el código. Donde el goal no deja escrito un porqué,
> se dice.

## Módulos

| Pieza | Dónde | Qué hace | Cubre |
| --- | --- | --- | --- |
| Núcleo, sin dependencias | `tools/documental/src/*.ts` (subpath `.`) | `hechos.ts` (expediente y guion), `cifras.ts` (cifras por valor entre idiomas), `tensiones.ts` (hechos en tensión), `estilo.ts` (enchufe del revisor de estilo), `escaleta.ts` y `escaleta-sin-modelo.ts`, `composicion.ts`, `rubrica.ts`, `paquete.ts`, `supervisor.ts` (14 reglas), `gobierno.ts` (tope y `decide`), `tareas.ts` (estados y estaciones), `tipos.ts` | RF-11, RF-14..RF-17, RF-21..RF-25, RF-40, RF-41, RF-52, RF-54..RF-56, RF-59..RF-60, RF-63, RF-64 |
| Estudio en Node | `tools/documental/src/node/` (subpath `./node`) | `estudio.ts` (`produce`, etapas retomables, `reabreDesde`), `estaciones.ts` (investigar, extraer hechos, escribir y corregir el guion, crítica, escaleta), `ciclo-guion.ts` (rondas, poda, persona al final), `fuentes.ts`, `llm.ts`, `voz.ts`, `imagenes.ts`, `sonido.ts`, `render.ts`, `master.ts`, `qa.ts`, `entrega.ts`, `almacen.ts`, `huella-paquete.ts`, `archivos.ts` | RF-12, RF-13, RF-18..RF-20, RF-26..RF-38, RF-42..RF-53, RF-57, RF-61, RF-65, RF-67 |
| Motor de animación | `tools/documental/motor/` | Página de canvas con el catálogo cerrado de planos (apertura tecleada, capítulo, titular, cifra que corre, gráfica, línea de tiempo, documento, cita, comparación, imagen con movimiento, cierre, miniatura), HUD de año, barra de capítulos y sello | RF-40, RF-48 |
| Marca, prompts y salida | `tools/documental/marca/`, `prompts/` (9), `externos.json` | Identidad «Expediente» por confirmar (`marca.json` la lee el motor); prompts de estación; modelo de imagen, tope y voz externa apagada | RF-39, RF-44, RF-47 |
| Superficie A2A | `src/features/documental/services/servidor/a2a.ts` y las rutas de `src/app/api/documental/` | Esquemas del encargo y de las ediciones, almacén del protocolo sobre el del estudio, ejecutor, Agent Card, `esLocal`, `atiendeDocumental`; aprobación en `aprobacion/route.ts` | RF-1..RF-10, RF-32..RF-34, RF-58..RF-61 |
| Lanzamiento | `src/features/documental/services/servidor/estudio.ts` | Almacén en `DOCUMENTAL_CARPETA` (por omisión `~/.documental`) y un trabajador `detached` por encargo; `DOCUMENTAL_SIN_TRABAJADOR=1` en pruebas | RF-5, RF-10, RF-67 |
| Trabajador y CLI | `scripts/documental/` | `trabajador.ts` (routing, contabilidad, voz, estilo, persona, vuelta al culpable), `credencial.ts`, `cliente-a2a.ts`, `aprueba.ts`, `edita-guion.ts`, `evidencia.ts`, `revisa-guion.ts`, `estilo.ts` (pin del conocimiento), `emula-guion.ts` (E1–E8), `borrador-tecnico.ts` | RF-4, RF-26, RF-31, RF-57, RF-63 |
| Cambio en plano-video | `tools/plano-video` | `MotorDeVoz.transcribeConTiempos?`, opcional, para el instante de cada palabra (CDC del 2026-11-20) | RF-37, RF-46 |

El núcleo no importa React, Next ni Supabase (constitución, principio 3); lo pesado (Chromium, ffmpeg, la voz) vive en
`./node` y en el trabajador. Playwright 1.63.0 es peer opcional, fijado en la raíz.

## Flujo

```
SendMessage (agente) ─► tarea working ─► trabajador (proceso aparte)
  investigación ─► expediente ─► guion ⇄ código + estilo ⇄ crítico (≤ 6) ─┬─► poda final ─► crítico una vez más
                                                                         └─► persona al final (input-required, ≤ 2 vueltas)
  voz (Piper es_MX + Parakeet, ≤ 3 tomas) ─► escaleta ─► visuales (≤ 14 imágenes con revisión) ─► montaje + sonido
  ─► render (4 tramos) ─► máster ─► QA ─► paquete (huella) ─► Supervisor (14 reglas + modelo)
  rechazo ─► vuelta única a guion, escaleta o render ─► si vuelve a rechazar, failed
  aprobado ─► input-required ─► /api/documental/aprobacion (persona, huella exacta) ─► completed | rejected
```

Cada estación guarda su artefacto en la carpeta de la producción y el siguiente intento lo retoma del disco (RF-12).
`reabreDesde` borra el artefacto de la estación culpable y los que dependen de él.

## Modelos (en esta rama)

| Clase | Nivel | Modelo | Nota |
| --- | --- | --- | --- |
| `investigacion-de-hechos` | capaz | `anthropic/claude-sonnet-5` | nueva (CDC 2026-11-20) |
| `guion-de-video` | capaz | `anthropic/claude-sonnet-5` | reusada |
| `critica-de-guion` | razonamiento | `anthropic/claude-opus-5` | reusada; razonamiento 2500, salida 12 000 |
| `escaleta-de-documental` | capaz | `anthropic/claude-sonnet-5` | nueva |
| `revision-de-imagen` | capaz | `anthropic/claude-sonnet-5` | nueva |
| `supervision-de-documental` | razonamiento | `anthropic/claude-opus-5` | nueva |
| imagen | fuera del catálogo | `google/gemini-3.1-flash-image` | en `externos.json`; un nivel `imagen` en el catálogo queda para su propio CDC |

El crítico y el Supervisor son otro modelo que el guionista: es el anti auto-sello. Sus clases no están en
`no_se_abaratan` (duda abierta de la spec).

## Decisiones de diseño

| Decisión | Por qué |
| --- | --- |
| Motor propio de canvas en Chromium sin ventana, cada cuadro como función pura del tiempo, en vez de HyperFrames | El goal dejaba el motor libre y no deja escrito el porqué de la elección. Lo medido: ≈ 30 cuadros/s con 4 tramos y sin GPU (README); 8,0 min para 8,48 min de video según `docs/animacion/practicas.md` |
| Render sin red por lista cerrada de rutas servidas, no por `unshare -rn` | La página solo pide motor, tipografías e imágenes registradas; cualquier otra petición se aborta (`render.ts`) |
| Un trabajador por encargo, `detached`, fuera de la petición | Un render de minutos no puede vivir dentro de una petición HTTP; el progreso se escribe en el almacén y GetTask lo lee |
| Almacén en archivos, no una base con RLS | Basta en una máquina de laboratorio (C3, R1); para un socio hay que migrar, como `tools/sala-a2a` |
| Hecho = fragmento literal comprobado en código | La salida del modelo no se confía: si el fragmento no está tal cual, el hecho no existe |
| Una llamada por fuente y por capítulo, razonamiento apagado salvo crítico y Supervisor | Medido el 2026-11-18: respuestas largas cortadas y vacías por razonamiento oculto (~0,40 USD perdidos dos veces) |
| Wikipedia entera por tramos de 14 000 con solape de 400 | La crisis del primer tema empezaba en el carácter 16 425; con el recorte, el guionista la rellenó (45 → 73 hechos verificados al leer entero) |
| Un enlace por dominio raíz, intercalados, y dos Wikipedias cuentan como una | Las fuentes candidatas eran casi todas del sitio de la empresa |
| Crítico de 6 rondas, con las reparaciones de código aparte y su propio tope | Medido: el 71 % de las vueltas se iban en código y el crítico veía menos de 2 versiones de 4 |
| Hechos en tensión al guionista, no al crítico | El crítico no cambia de vara; el par en tensión salió en las 6 críticas de la primera tanda |
| Hechos de reserva por año al acto más cercano, `PALABRAS_POR_HECHO` 25,4–30,7, `HOLGURA_DE_RESERVA` 0 | El guion de cero salía corto (≈ 0,63 de lo pedido); E5 de la emulación vigila la calibración |
| Caché del proveedor con hechos y esqueleto primero | El 53 % del gasto era escribir el guion; medido en la corrida `33e576f3`: el guionista leyó de la caché el 60 % de su entrada |
| Poda final de ≤ 3 frases y revisión extra del crítico | Corrida `33e576f3`: tras 6 críticas quedaban 2 bloqueantes en frases |
| Corrección por frase (prompt `guion-correccion.md`) | Al rehacer el capítulo, el guionista cambiaba frases sin hallazgo (51 de 80 y 7 de 13) y esas frases traían bloqueantes nuevos |
| Reglas de estilo en el grafo de conocimiento (`mx-guion-documental`, conocimiento 0.4.0 fijado en `scripts/documental/estilo.ts`) | El veredicto lo da un motor determinista antes del crítico, que es lo que se paga. E8: atrapa el 29 % de 129 bloqueantes reales |
| Persona al final con ≤ 3 bloqueantes, ≤ 2 vueltas, apagada salvo `DOCUMENTAL_PERSONA=1` | Emulado: una pasada limpia del crítico sale el ~1 % de las veces; con revisor y persona, el guion aprueba el 93–96 % (proyección, no medida) |
| Tolerancia de la voz: un error por nombre propio, más uno; cifras exactas | Una frase con nombres daneses tumbaba el encargo. Cambia la referencia del grafo (duda abierta) |
| Limitador a 0,68 tras `loudnorm` | El AAC rebasaba el pico tras normalizar (post-mortem del grafo) |
| Expediente reusado si el encargo es igual y tiene < 7 días | Entre dos encargos iguales con 40 min de diferencia cambió una fuente, y nada de lo pagado en la caché servía |
| Aprobación = huella del manifiesto recalculada del disco | Un byte cambiado da otra huella y la aprobación no vale (RF-60) |

## Modelo de amenazas (C3)

Existe y está firmado: `docs/goals/documental-a2a-propuestas/C3.md` (2026-11-20, con su adenda del mismo día para la
persona que edita el guion). Alcance: solo `localhost`, una máquina de laboratorio, credenciales emitidas a mano. Sus
fronteras: F1 la superficie A2A, F2 la aprobación, F3 las páginas públicas, F4 las salidas de los modelos, F5 las
imágenes generadas y F6 las ediciones de la persona.

Residuales que siguen abiertos:

- **R1**: el almacén en archivos no tiene la garantía de una base con RLS.
- **R2**: no hay límite de encargos simultáneos; cada uno lanza un trabajador.
- **R3**: la espera de la persona no caduca.
- La revisión visual de imágenes es un modelo y puede equivocarse; la segunda barrera es la vista humana.
- **No está en el C3**: `esLocal` decide por las cabeceras `Host` y `X-Forwarded-For`, no por la dirección de la
  conexión. El texto de la frontera F1 dice «sin X-Forwarded-For» y el código acepta esa cabecera si todas sus
  direcciones son de loopback.

## AISIA (C4)

`docs/goals/documental-a2a-propuestas/C4-AISIA.md`, firmada el 2026-11-20 con adenda. Su flujo de datos: a OpenRouter
(Anthropic para texto, Google para imagen) salen el tema, el texto de fuentes públicas, el guion y las indicaciones de
imagen en inglés; la voz y el render no salen de la máquina.

## Pruebas y evidencia

- `tools/documental/pruebas/` (`composicion`, `estilo`, `gobierno`, `guion`, `hechos`, `node`): **68/68 en verde el
  2026-12-25**, sin red ni modelos; los sabotajes van marcados `SABOTAJE` en el nombre de la prueba. Corre dentro de
  `prueba:tools`.
- `scripts/prueba-a2a.ts`: tres casos «estudio documental» (403 fuera de localhost y 401 sin credencial; el revisor de
  estilo con el pin; solo una persona edita, y solo lo pendiente), en verde el 2026-12-25. Corre dentro de `prueba:a2a`.
- `scripts/documental/emula-guion.ts` reproduce el ciclo del guion con las corridas grabadas, sin gastar (E1–E8).
  Según el goal, E3, E5 y E7 fallaban el 2026-11-21 por los datos de la corrida `77404c5f`.
- Las corridas reales viven en `~/.documental`, fuera del repo. El borrador técnico (`28c25f60…`) es la única evidencia
  de punta a punta y no es entregable: escaleta sin modelo, sin imágenes y sin Supervisor con modelo.
- `sincronia.py` de god-animation detectó 18 cortes en 107 escenas del borrador: su medida de sincronía vale, la de
  cortes por minuto no describe estos planos (`docs/animacion/practicas.md`).

## Gobernanza

- **CDC del 2026-11-20** (firmado, «capa A basta»): ocho prompts, cuatro clases de routing, el modelo de imagen, la
  superficie A2A local, `transcribeConTiempos`, el dominio de estilo propuesto y la persona al final.
- **CDC del 2026-11-21** (firmado el mismo día, «capa A basta»): el prompt de corrección por frase, el dominio propio
  `mx-guion-documental` en el conocimiento 0.4.0 y el estilo encendido por defecto.
- **CDC del 2026-11-29** (firmado el 2026-11-30): `god-animation` pasa del estante a `.claude/skills/`; el trabajador y
  el borrador leen sus scripts de la ruta nueva.
- Lo que ningún CDC aprueba: exponer la superficie fuera de localhost, encender la voz premium o el avatar, publicar en
  YouTube, cambiar la regla con la que aprueba el crítico, que el crítico revise solo lo que cambió.
