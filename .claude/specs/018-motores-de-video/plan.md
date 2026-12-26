# Plan 018 — Prueba comparativa de motores de video para el generador de tomas

> **Estado: APROBADO en el gate 1** por el laboratorio el 2026-11-26, con D-1 a D-10 según sus propuestas (firma en
> `tareas.md`, TAR-7). La escribió el tramo A del goal `docs/goals/motores-de-video.md`
> el 2026-11-21, en seco y sin gastar. El laboratorio lo firmó junto con las descripciones de las escenas y la
> autorización de gasto. La spec manda: este plan no cambia ningún requisito, y donde la spec y la realidad chocan lo dice
> (D-1). El C3, el costo y el paquete del gate están en `.claude/PRPs/PRP-019-prueba-de-motores-de-video.md`.
>
> Fuentes consultadas el 2026-11-21. Los precios y el catálogo cambian: el tramo C los vuelve a leer antes de gastar.
>
> **Al día el 2026-12-25.** El tramo C corrió del 2026-11-28 al 2026-11-29 y se detuvo por el corte temprano (RF-35)
> al cerrar e01-h, con 4.9643 de 25 USD gastados (cabecera de `spec.md` y TAR-13). Lo que el plan dejó para la primera
> escena ya está medido (D-4, abajo). Los módulos de la tabla «Módulos y requisitos» existen solo en la rama
> `prod_video_a2a`, que no está en `main`.

## Las dudas de la spec que se deciden en el plan

| Duda (spec, «Dudas abiertas») | Propuesta | Fuente |
|---|---|---|
| **Modelo de referencia** | `bytedance/seedance-1-pro-fast` en Workers AI. Es de ByteDance, no es Wan ni LTX y admite imagen inicial, 5 s y 720p. Cuesta 0.020592 USD/s, unos 0.103 USD por clip de 5 s. Workers AI pasa la petición a ByteDance, el tercero que la spec ya nombra en sus actores. RF-9 queda solo para el caso de que rechace el fotograma. | developers.cloudflare.com/ai/models/bytedance/seedance-1-pro-fast/ |
| **GPU y región** | NVIDIA H100 NVL de 94 GB en Secure Cloud, a 3.19 USD/h publicados. Alternativas, en orden: H100 PCIe 80 GB (2.89) y A100 SXM 80 GB (2.19); las dos obligan a Wan a descargar parte a la CPU. La región es la que tenga existencias Secure al crear el pod (`dataCenterIds` vacío deja decidir al planificador); se registra la que salió. | runpod.io/pricing · docs.runpod.io/api-reference-v2/pods/create-a-pod.md |
| **Cómo se ejecutan los motores** | Un solo pod con los dos motores, cada uno en su propio entorno de Python, y el servidor del banco llamando al código de referencia de cada proyecto, fijado por commit (detalle abajo). No se usa ComfyUI: sería una capa más con su versión y sus nodos. Un solo pod significa la misma GPU física para los dos, más estricto que RF-7. | github.com/Wan-Video/Wan2.2 · github.com/Lightricks/LTX-2 |
| **Fotogramas clave** | `@cf/leonardo/lucid-origin`, que acepta `width` y `height` hasta 2500, así que da 1280×720 y 720×1280 exactos. Cuesta 0.006996 USD por tesela de 512² más 0.000132 por paso: cota alta de unos 0.05 USD por fotograma. Se generan después del gate 1, dentro del tope (decisión del laboratorio, 2026-11-19). | developers.cloudflare.com/workers-ai/models/ (Lucid Origin) |
| **Cuentas y llaves** | Sin verificar: van en el gate 1 (PRP-019, «Paquete del gate 1»). | — |
| **¿Alcanzan 25 USD para 39 tomas?** | Depende de cuánto tarde un clip de Wan, que nadie publica en cifras legibles. Con 22 min o menos por clip, sí. Con más de unos 30 min, ni siquiera alcanzan las 10 horizontales, y RF-35 deja la prueba sin recomendación. El cálculo está en el PRP-019. La primera escena da la cifra real. | PRP-019, «Costo estimado» |

> **Lo que pasó con estas propuestas (2026-11-26 a 2026-11-29)**:
> - **GPU**: la H100 NVL no tuvo existencias en Secure. El laboratorio eligió la A100 SXM el 2026-11-28 (simulacros
>   de TAR-12) y, al validar el mapa ese mismo día, la H100 PCIe (C-GPU), que es donde corrió;
> - **Lucid Origin**: el catálogo lo da con `partner: true`, y su página dice «Cloudflare-hosted». Ninguna fuente
>   oficial dice si la descripción llega a Leonardo (TAR-8);
> - **25 USD**: no alcanzaron ni para las 10 horizontales (D-4).

Lo descartado y por qué:

- **Para la referencia**:
  - `google/veo-3.1` y `veo-3.1-fast` no tienen duración de 5 s.
  - `lightricks/ltx-2-5-fast` es de la familia LTX.
  - `pruna/p-video`: su página no dice de qué pesos parte, y una vara de la familia Wan invalidaría la prueba.
  - Las más caras, que servirían de vara más exigente, van a la duda D-2:
    - `bytedance/seedance-2.0-mini` (≈ 0.45 USD por clip);
    - `vidu/q3-turbo` (≈ 0.30);
    - `runwayml/gen-4.5` (0.60);
    - `klingai/kling-v3` (≈ 0.56).
- **Para los fotogramas**:
  - `@cf/bytedance/stable-diffusion-xl-lightning` está marcado en desuso desde el 2026-11-20.
  - `@cf/black-forest-labs/flux-1-schnell` no acepta tamaño.
  - El esquema de FLUX.2 no se pudo leer.
- **GPU de 48 GB** (L40S, RTX 6000 Ada, A6000): Wan 2.2 I2V-A14B pide al menos 80 GB a 720p.

Lo que la investigación dio por hecho y no lo es:

- Que la referencia sea **cerrada** se infiere del proveedor; la página no lo declara.
- Que Cloudflare **aloje** Lucid Origin: la página lo lista con Leonardo como *partner*. Se confirma en el tramo B,
  antes del primer fotograma.

## Los motores, fijados (RF-6, RF-10)

| | Wan 2.2 | LTX-2.5 |
|---|---|---|
| Pesos | `Wan-AI/Wan2.2-I2V-A14B@206a9ee1b7bfaaf8f7e4d81335650533490646a3` | `Lightricks/LTX-2.5@49b093a39c19169a8a81721dcc541e07e945232f` (acceso restringido: D-3) |
| Código | `Wan-Video/Wan2.2@1ea34ff48f87168174e12956e200b1d908b1c5ff` (`generate.py --task i2v-A14B`) | `Lightricks/LTX-2@v1.6.2` (`f0f2f8607189c78a72420b2b63cb1975b5eca179`), `ltx_pipelines.distilled` |
| Licencia (RF-6) | Apache 2.0: sin umbral de ingresos | LTX-2.x Community License (enmendada el 2026-11-11): de pago desde 10 M USD de ingresos al año, así que una empresa por debajo la usa sin costo. Trae un Anexo A de usos restringidos que el laboratorio tiene que leer (D-3) |
| Fotograma clave | sí (`--image`) | sí (`--image PATH 0 STRENGTH`) |
| Resolución | admite `1280*720` y `720*1280` | **ancho y alto divisibles por 32: 720 no lo es** (D-1) |
| Cuadros | 81 a 16 fps = 5.06 s (`frame_num` 4n+1) | 121 a 24 fps = 5.04 s (`num_frames` 8n+1) |
| Ajustes de los autores | 40 pasos, `shift` 5.0, `guidance` 3.5 (`wan/configs/wan_i2v_A14B.py`) | destilado: 8 pasos, CFG 1 (ficha de `LTX-2.5-Diffusers`) |
| Memoria | «al menos 80 GB» en una GPU, con descarga a CPU | 32 GB mínimo; recomienda A100 80 GB o H100 |
| Audio | no genera | genera audio a 48 kHz: se quita al empaquetar (RF-25) |
| Marca de agua | no mencionada | el modelo local no pone ninguna por defecto |

Las huellas SHA-256 de **cada archivo de pesos** (RF-10) las mide el servidor del pod al montar, en el tramo C, y van al
registro: no se copian de la ficha. La imagen base del pod se fija por digest (C1) en el tramo C: tiene que traer
CUDA ≥ 12.7 y Python ≥ 3.12, que pide LTX-2.

## Cómo cubre el trío el banco: los cinco puntos

El banco es un **departamento de prueba del trío**: `prueba-video` para los clips y `prueba-video-lista` para la lista
del gate 2, inquilino `laboratorio`, en tres procesos A2A en `127.0.0.1` con Agent Cards firmadas que el cliente verifica
antes de delegar, y el SDK fijado por `main` (`@a2a-js/sdk` 1.3.0, CDC #334). Del trío se usa el libro de gasto, los topes
que fallan cerrado, el Supervisor que mide sin creerle al Ejecutor, el reintento con tope, la aprobación por huella
(gate 2), la traza por `task_id` y la corrida que sobrevive a un cliente que cuelga.

1. **El tope predice (RF-22).** Cambia el trío a la **0.2.0**: `medidor.antes({ usd })`. La llamada no se hace si lo
   gastado más lo que sigue pasaría un tope; sin proyección, el trío se porta como la 0.1.0. El banco proyecta con el
   clip anterior del mismo motor (`tope.ts`). Probado: con 24 USD gastados, el clip de Wan (1.60) no se genera y el de LTX
   (0.27) sí; en tres procesos, la corrida se detuvo con 22.32 gastados ante un clip de 3.00.
2. **Todo error del proveedor cuenta como fallido (RF-16, RF-17, RF-19). Sin cambiar el trío**, y esto se aparta del
   goal: el motor del banco atrapa todo error del proveedor, lo anota como intento fallido con su costo y devuelve un
   resultado sin clip. El Supervisor lo rechaza y el Orquestador da el único reintento (`intentos_max` 2) con otra
   semilla. Lo único que sube es el tope, una copia que no coincide y el dry-run, porque esos detienen la corrida. Por
   qué no en el trío: para sus otros departamentos, que un transitorio no gaste intento sigue siendo lo correcto, y el
   trío ya pone esa política en el motor del departamento. Probado: un 503 sembrado cuenta como fallido, con 2 de 15 en
   Wan.
3. **La GPU queda fuera del trío.** El conductor (`corrida.ts`) enciende solo en Secure Cloud y exige el latido del
   vigilante antes del primer clip. También sincroniza y limpia. El trío nunca ve la llave de RunPod.
4. **La evaluación a ciegas queda fuera del trío** (`ciego.ts`, `revela.ts`). La aprobación por huella del trío se usa
   para la lista del gate 2, que es un sí a una huella, no para calificar.
5. **Es un departamento de prueba, no el generador de tomas (RF-37).** Lo dicen su nombre, su inquilino y la
   descripción de cada Agent Card. Adoptar un motor sería otro departamento y un CDC.

## Módulos y requisitos

| Módulo (`tools/banco-video/`) | RF | Prueba |
|---|---|---|
| `config/escenas.json`, `src/escenas.ts` | RF-1, RF-2, RF-4, RF-5, RF-12 | `pruebas/escenas.ts` |
| `config/motores.json` | RF-6, RF-7, RF-10 | `pruebas/escenas.ts` |
| `src/trio/` (departamentos, motor, chequeos), `reglas/*.json` | RF-3, RF-8, RF-9, RF-11, RF-16, RF-17, RF-38 | `pruebas/banco.ts` |
| `src/registro.ts`, `src/medicion.ts` | RF-11, RF-13, RF-14, RF-15, RF-18, RF-19 | `pruebas/informe.ts`, `pruebas/banco.ts` |
| `src/tope.ts` + trío 0.2.0 | RF-20, RF-21, RF-22 | `pruebas/tope.ts`, `pruebas/banco-tope.ts`, `tools/trio/pruebas/ejecutor.ts` |
| `pod/vigilante.py` | RF-23 | `pruebas/vigilante.ts`, `pruebas/banco-tope.ts` |
| `src/limpieza.ts` | RF-24 | `pruebas/limpieza.ts`, `pruebas/banco.ts` |
| `src/ciego.ts`, `src/revela.ts` | RF-25 a RF-32 | `pruebas/ciego.ts`, `pruebas/banco.ts` |
| `src/regla.ts`, `src/sello.ts`, `config/sello-regla.json` | RF-32 a RF-35 | `pruebas/regla.ts` |
| `src/informe.ts` | RF-36 | `pruebas/informe.ts` |
| `src/proveedores/` | RF-38, RF-39 y el dry-run | `pruebas/red.ts`, `pruebas/banco-tope.ts` |
| — | RF-37, RF-40 | no hay código que adopte, configure ni publique; el README y este plan lo dicen |

## Requisitos no funcionales

- **Secretos.** El laboratorio escribe las llaves en archivos 0600 desde su terminal. El código recibe rutas, nunca
  valores, y la presencia se confirma con `enmascara` (presente y largo). Sin la bandera de gasto no se lee ninguna llave
  (`pruebas/red.ts`).
- **Repetible.** El registro guarda por intento la semilla, los parámetros y la huella del fotograma. Por motor quedan la
  revisión del código y de los pesos (`config/motores.json`) y, desde el tramo C, la SHA-256 de cada archivo de pesos.
- **Honesto sobre su alcance.** El informe dice que califica una sola persona y que los clips se presentan como salieron.
  También nombra las escenas no ciegas por marca de agua.
- **Idioma.** Plantilla, instrucciones e informe, en español.

## Casos límite

- **No cabe**: queda como intento fallido con su motivo y su memoria, y el informe cuenta los «no cabe». No se cambia de
  GPU a media prueba.
- **Moderación de la referencia**: intento fallido con el motivo del proveedor; un reintento. Probado con dos rechazos
  seguidos, que dan la toma fallida.
- **Marca de agua**: la plantilla tiene una columna para marcarla, y el informe nombra esas escenas como no ciegas.
- **Caída a medio clip**:
  - el intento cuenta con los segundos hasta el corte, y la facturación ajusta el resto (`ajuste_facturacion`);
  - la corrida reanuda desde el último clip cerrado;
  - si el pod terminó ese clip pero no se trajo, **no se borra** y la limpieza se detiene para que decida el
    laboratorio (D-6).
- **Cuadros por segundo distintos**: se presentan sin convertir, y el informe lista los fps de cada motor.
- **Tope a media escena**: esa escena no entra al paquete ciego, porque `clipsParaCiego` solo toma escenas completas.
- **Precio que cambia**: el costo por clip es la tarifa del pod por sus segundos, y el total se concilia con la
  facturación del pod (`GET /v2/billing/pods`, por hora). La diferencia queda como asiento con origen «cobrado».

## Evaluación a ciegas

Se sigue el método de calificación absoluta por categorías de la Rec. UIT-T P.910: un estímulo a la vez, escala de 1 a
5, orden aleatorio y sin pistas del origen. Del marco de la Rec. UIT-R BT.500 se toma lo demás: sin audio, presentación
sin alterar y correspondencia fuera de la vista. La UIT recomienda varios evaluadores y aquí hay uno solo, por decisión
del laboratorio; el informe lo dice.

- itu.int/rec/T-REC-P.910
- itu.int/rec/R-REC-BT.500

## Lo que este plan no ejecutó todavía

- **Los adaptadores reales**: `runpod.ts` (REST v2) y `cloudflare.ts` (Workers AI y AI Gateway) están escritos según la
  documentación y probados contra un `fetch` falso, pero **ninguno llamó todavía a su API**. Los campos sin verificar
  van marcados en el código.
- **El servidor del banco dentro del pod**: su protocolo está escrito y el pod simulado lo habla entero; la versión real,
  en Python, se escribe en el tramo C (TAR-11).
- **La comprobación de limpieza a las 24 horas** (tramo C) y la conciliación final (tramo D).

> **2026-12-25.** Las dos primeras eran ciertas el 2026-11-21 y ya no lo son:
> - `cloudflare.ts` llamó a Workers AI y a AI Gateway desde el 2026-11-26 (TAR-8 y TAR-9, y las sondas de la
>   referencia de TAR-13);
> - `runpod.ts` creó pods reales el 2026-11-28 (TAR-12);
> - el servidor en Python corrió los dos motores en un pod el 2026-11-29 (TAR-11).
>
> La tercera sigue sin hacerse: no consta la comprobación de las 24 h (TAR-14), y la conciliación final es del tramo
> D, sin empezar.

## Dudas para el gate 1

Las decide el laboratorio. Cada una lleva una propuesta.

- **D-1 · LTX-2.5 no puede dar 720 exacto**: su pipeline pide dimensiones divisibles por 32. RF-8 pide la misma
  resolución, y escalar o editar está fuera de alcance. Propuesta: se le pide 1280×720; si su pipeline lo rechaza, se usa
  su tamaño nativo más cercano (1280×704 y 704×1280) **sin recortar ni escalar**, y el informe lo declara como «no igual
  resolución». Alternativa: generar a 736 y recortar 8 px arriba y abajo, que es una edición. La spec manda: elegir la
  alternativa es cambiar la spec.
  **Ampliada el 2026-11-28** por el laboratorio («declara el 1248x704 como D-1»): la referencia, Seedance a «720p»,
  entrega 1248x704 con el fotograma de 16:9 (lo midió su sonda, TAR-13). Va igual, sin recortar ni escalar y declarada
  como «no igual resolución».
- **D-2 · Qué tan exigente es la vara**: Seedance 1.0 Pro Fast cuesta 1.34 USD por 13 clips. Una vara más fuerte, como
  Seedance 2.0 mini (≈ 5.9 USD) o Runway Gen-4.5 (7.8 USD), endurece RF-33 y resta GPU del tope.
- **D-3 · LTX-2.5 tiene acceso restringido**: el laboratorio acepta en Hugging Face la LTX-2.x Community License, con su
  Anexo A y enmendada el 2026-11-11, y pasa un token de **solo lectura**. Ese token viaja al pod (C3).
- **D-4 · El presupuesto**: si un clip de Wan tarda más de unos 22 min en la H100 NVL, no alcanza para las 39 tomas; con
  más de unos 30, ni para las 10 horizontales. No hay cifra hasta la primera escena.
  **Medida el 2026-11-29** en la H100 PCIe: Wan tardó 2338 s en generar (46.0 min de pared), 2.2 veces los 1055.9 s
  que publica para H100. Ni las 10 horizontales caben: la prueba quedó incompleta (RF-35, TAR-13).
- **D-5 · La lectura de la regla, ya sellada**:
  - RF-33 al pie de la letra: se mira solo el mejor abierto;
  - con empate gana el que cumple;
  - con una cifra que falta, «sin veredicto».
- **D-6 · Clips huérfanos**: un clip que el pod terminó y no se trajo detiene la limpieza. Propuesta: una orden aparte
  que lo traiga con su huella y entonces lo borre; o el laboratorio decide cada caso.
- **D-7 · La licencia de la referencia (RF-6)**: la página del modelo solo enlaza los términos del proveedor.
- **D-8 · Sin CLI local**: el banco llama a la API REST de RunPod directamente; instalar `runpodctl` aquí sería un CDC y
  no hace falta. El del pod lo trae RunPod.
- **D-9 · Un tope fuera del software**: que el saldo de la cuenta de RunPod no pase de unos 30 USD. Con saldo cero,
  RunPod detiene los pods (docs pods/pricing).
- **D-10 · El costo de la referencia puede quedar desconocido, y entonces la regla no decide.** AI Gateway calcula el
  costo por tokens, y para video puede no informarlo. Por decisión del laboratorio del 2026-11-19, eso es «desconocido»,
  no una estimación. Con un solo clip de la referencia sin costo, su costo por minuto es desconocido y la regla sellada
  da «sin veredicto»: lo enseñó la corrida en seco. Propuesta: pagar la referencia con los créditos de Unified Billing
  de AI Gateway, que según su documentación registra el costo siempre. Si aun así falta, se concilia con la facturación
  de Cloudflare en el tramo D, como prorrateo de lo cobrado, antes de aplicar la regla. Alternativa: aceptar como costo
  el precio publicado por los segundos pedidos, con origen «tarifa», como se hace con la tarifa del pod.
