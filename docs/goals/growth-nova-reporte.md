# Growth NOVA — reporte del goal

> Rama `growth/nova-marca-blanca` (worktree `.claude/worktrees/growth-nova`, desde `main` 127d0286). Construido el
> 2026-11-29. Sin push ni PR: los abre el laboratorio. Nada se envió, cobró ni publicó; el A2A solo escuchó en
> `127.0.0.1`; no se llamó a ningún modelo (gasto de modelo: US$0.00 de US$20).

## Dónde está cada evidencia

| Definición de hecho | Evidencia |
|---|---|
| 1. `validate` en verde tras el commit | la salida en la conversación del goal |
| 2. Los 26 lazos con contraprueba | `tools/growth-nova/pruebas/` (32 pruebas; cada lazo exige verde y su contraprueba en rojo) |
| 3. Calibración | `docs/goals/growth-nova-evidencia/calibracion.json` |
| 4–5. Estrategias de Turno 25 y de la pyme | `estrategias.json`, `productos.json`; capturas `estrategia-*.png` |
| 6. Automatización | `operacion.json` (bitácora de 103 pasos y su ratio) |
| 7. HIL | `hil.json` (colas, aprobación, rechazo, huella ajena, salida del CLI); captura `cola-hil.png` |
| 8–9. A2A y entrevista | `contrato.json` (Agent Card del contrato), `entrevista.json` (22 turnos en una tarea; Turno 25 abierta) |
| 10. Casos de uso antes y después | `entrevista.json` (`listaCasos` por turno); captura `casos-antes-despues.png` |
| 11. Un cliente, una captura | lazo L18; `productos.json` (caso derivado con sus supuestos) |
| 12. Escenarios y elección | `eleccion.json` (opciones, choques citados, falla plantada y su contraprueba); captura `opciones-eleccion.png` |
| 13. El Estratega como pieza | su suite 72/72 en este worktree; lazo L24 (el goal no toca `tools/estratega-360`) |
| 14. Supervisor | `supervisor.json` (13 casos-trampa rechazados) |
| 15. Capturas | `docs/goals/growth-nova-capturas/` (dos marcas, posterior antes/después, casos antes/después, opciones, cola) |
| 16. Reporte y grafo | este archivo y `growth-nova-grafo.json` (26 lazos verdes, post-mortem) |
| Firmas | la AISIA con su C3 y el CDC de las reglas del supervisor, firmados por el laboratorio (abajo) |

## Decisiones (qué y por qué)

1. **La entrevista es un `Departamento` del trío**, servida por su servicio A2A. `pide`/`responde` ya resuelven el `INPUT_REQUIRED` en la misma tarea; un servidor propio habría sido reimplementar.
2. **El contrato usa el tipo `Contrato` de la plataforma, y la Agent Card sale de `aSkills`**, servida por el trío: el A2A de la plataforma solo enruta `tools/call` y no sostiene una tarea de varios turnos. El alta en su registro queda propuesta (C3).
3. **Un solo catálogo de campos es a la vez el esquema del expediente y el banco de preguntas**, en el orden de The Mom Test y la entrevista de cambio de JTBD: hechos del pasado primero y pre-mortem al final.
4. **El kernel es conjugado y cerrado** (Beta-Binomial, Gamma-Poisson; cuantiles por bisección sobre las incompletas regularizadas), con Thompson por lotes y pérdida esperada con ε = 2 % del mejor (Stucchio). Con 2 a 4 canales y decenas de eventos, un MMM no se puede ajustar (Google Meridian: unos 4 datos por parámetro ya es «demasiado bajo»).
5. **La calibración usa 1,000 réplicas, no 200**: con 200, la banda binomial del 95 % de una cobertura del 90 % es de 86 a 94 %, y entre diez parámetros alguno caería fuera por azar. Con 1,000 va de 88.1 a 91.9 %. También se mide cuánto se estrecha el posterior frente al prior, porque un código que muestrea del prior también «cubre».
6. **Los casos de uso usan el verificador del analista tal cual**, con un `repo` inyectado que sirve las fuentes del expediente. Sus códigos de portafolio (`E-ONEPAGER`, `E-VETO`, `E-PUNTUACION`, `E-BORRADOR`, `E-INFORME`) no aplican a un cliente y se filtran, dicho.
7. **El caso del Estratega se deriva del expediente.** Lo que no viene de ahí (política fiscal, figura, salida, horizonte, mercado) va en una lista de supuestos con su origen. La plantilla de la política es el caso `taller-cocinas` del laboratorio del Estratega, citado con su huella.
8. **El supervisor es el motor del trío** con siete reglas de growth (`reglas/growth.json`). Su referencia se recalcula de cero desde el expediente: no lee los números del paquete.
9. **La pyme sintética tiene 90 restaurantes por la distribuidora.** Con 24, la salida del revendedor no movía los términos óptimos y la falla plantada no se podía ver. Con 90 sí: la recomendación pasa de «hoy» a «robusta», y sin el choque vuelve a «hoy».
10. **La cadencia del contenido es `marketing` (cinco días por semana)**, porque quien revende es una agencia de marketing. Con eso el ciclo tiene 103 pasos, 3 humanos por regla, y el ratio es 0.971.

## Referencias (investigadas el 2026-11-29, abiertas y leídas)

| Bloque | Referencia | Decisión que dio |
|---|---|---|
| Experimentación | Stucchio, «Bayesian A/B Testing at VWO» (2015); Evan Miller, «Formulas for Bayesian A/B Testing» (2015) | parar cuando E[pérdida] < ε en valor; fórmulas cerradas |
| Presupuesto | Russo et al., «A Tutorial on Thompson Sampling» (2018); Google Meridian (priors de ROI) | Thompson por lotes sobre 2–4 canales; sin MMM |
| Calibración | Cook, Gelman y Rubin (2006); Talts et al. (2018) | cobertura en réplicas y contracción del posterior |
| GTM | Dunford, «Obviously Awesome» (2019); Stark (2020); Dunn | posicionar desde la alternativa del cliente; precios por opciones, pendiente de medir valor |
| Descubrimiento | Fitzpatrick, «The Mom Test» (2013); Moesta y Spiek, entrevista de cambio; Torres (2024) | preguntar por la última vez; no preguntar lo que ya se sabe |
| Robustez | Klein, «Performing a Project Premortem», HBR (2007); RAND RDM (Lempert et al.); Laffont y Martimort (2002) | pre-mortem por escrito; el plan que aguanta; el piso es la restricción de participación |

## Lo que podría estar mal

| # | Riesgo | Estado |
|---|---|---|
| 1 | El estructurador del pre-mortem es léxico: una frase con otra redacción («se nos fue el distribuidor») podría no estructurarse | declarado: lo que no estructura se dice («falta el eslabón / el mes») y quien decide corrige en la misma tarea |
| 2 | La detección de dolores usa el léxico es-MX del asesor: un dolor sin sus palabras no sale (pasó con P1 hasta que la reunión lo dijo con «tenemos problemas») | declarado: ausente no es cero; un dolor que no se detecta no se inventa |
| 3 | El Estratega solo acepta casos ficticios (`ficticio: true`) | declarado en la AISIA: un cliente real necesita la spec 017 |
| 4 | Las tareas A2A viven en memoria (TaskStore del SDK y `AlmacenMemoria` del trío) | declarado en el C3 (mismo riesgo 4 de la plataforma) |
| 5 | Los casos de uso llevan citas de los clientes del inquilino y viajan por el A2A local a la agencia | declarado en la AISIA firmada: queda para su revisión antes de un cliente real |
| 6 | La política COD-02 de la pyme choca con su propia promesa (tostado de menos de 7 días) y la estrategia no lo cruza | abierto: lo destapó el Oráculo; propuesta en el post-mortem del grafo |
| 7 | La meta y el reparto suponen que el mundo no cambia en el mes (sin decaimiento) | declarado: Russo et al. §6.3 recomiendan ventana o decaimiento; queda como mejora |
| 8 | Los supuestos de la plantilla del Estratega (ISR, PTU, múltiplo de salida) son de otro giro | declarado: cada uno va en la lista de supuestos con su origen |
| 9 | Una cobertura dentro de la banda no prueba un modelo bien especificado: el mundo plantado es del mismo modelo que el kernel | declarado: la calibración prueba el código, no la realidad de un cliente |

## Firmas del laboratorio (2026-11-29)

El agente redactó las propuestas fuera de los registros; la firma la escribió el laboratorio con `!` en su terminal.

- **AISIA con su C3 dentro (C4)**: firmada, solo para el laboratorio (sintéticos y la casa, loopback, dry-run).
  Vive en `.claude/gobernanza/AISIA-growth-nova.md`. Un cliente real o salir de loopback exige revisarla.
- **CDC de las siete reglas del supervisor (C1, radio herramienta)**: firmado, «capa A basta». Entrada del
  2026-11-29 en `.claude/gobernanza/BITACORA-CDC.md`.
- **Lo que queda por proponer** (cablear el redactor o el narrador con modelo, y la revisión para un cliente real):
  `docs/goals/growth-nova-propuestas/INDICE.md`.

## Turno 25: lo que contesta el laboratorio

La entrevista quedó abierta en su primera pregunta (`identidad.giro`), con 22 campos pendientes, entre ellos `finanzas.ingresosMensuales`, `escenarios.pesos` y `escenarios.topeCaja`. Sus ingresos están **ausentes, no en cero**: los CFDI de «Grupo Industrial Turno 25» en `tools/oraculo-empresarial/demo-empresa` son la demo ficticia del Oráculo y no se cuentan. Su cola HIL tiene tres pasos pendientes y nada ejecutado.
