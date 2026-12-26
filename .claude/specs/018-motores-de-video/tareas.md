# Tareas 018 — Prueba comparativa de motores de video

> Plan: `plan.md` · PRP: `.claude/PRPs/PRP-019-prueba-de-motores-de-video.md` · goal: `docs/goals/motores-de-video.md`.
> Una tarea se marca solo con su evidencia pegada en la sesión de su tramo.
>
> **Al 2026-12-25**: los tramos A y B están cerrados (TAR-1 a TAR-12). El tramo C se detuvo el 2026-11-29 por RF-35
> con e01-h, y el D no ha empezado. Siguen abiertas TAR-13 a TAR-19. Desde el 2026-11-30 no hay nada registrado: el
> último commit de `prod_video_a2a` es `ecae8f28`, de ese día, y ningún archivo de `~/.banco-video/corrida/` cambió
> después del 2026-11-29. Lo que decide el laboratorio está en «Dudas abiertas» de `spec.md`.

## Tramo A · en seco (US$0) — 2026-11-21

- [x] **TAR-1** · La spec registrada como 018: la de entrada con «Spec 018» en la línea 1 y nada más,
  `sha256:e5cbffb1bdca224dff2b709b782ab02febe836ecf6b2c8341bdeff909eec43a0`, con la 017 ya en `main`.
- [x] **TAR-2** · Plan y PRP-019: las dudas de plan resueltas con su fuente, los cinco puntos del trío, el C3 y el costo
  por toma y por fotograma. **Propuesta, sin firmar**: la firma el laboratorio en el gate 1 (TAR-7).
- [x] **TAR-3** · La regla RF-32 a RF-35 en código, con casos que pasan y que no, y su sello
  (`sha256:54a7dc8292a6eb70705b5bd08f027616b3adb6ddcb5347036090b91daf32e043`).
- [x] **TAR-4** · Las 10 escenas sintéticas con su declaración RF-2 y las 3 verticales (e01, e02 y e05). Pendiente la
  revisión del laboratorio en el gate 1.
- [x] **TAR-5** · Trío 0.2.0: el tope que predice y el origen de cada costo, con sus pruebas.
- [x] **TAR-6** · El banco, probado contra simulados en tres procesos A2A, con las siembras cazadas y el comando de estado.

## Gates humanos

- [x] **TAR-7** · **Gate 1**: el laboratorio firma el plan (con D-1 a D-10 decididas), las descripciones de las escenas y
  el gasto de hasta 25 USD, y escribe las llaves por terminal.
  - **Firmado el 2026-11-26**, tal como lo escribió el laboratorio en la sesión: «Firmo el gate 1 de la spec 018: plan y
    PRP-019 con D-1 a D-10 según las propuestas, las 10 escenas (e06 revisada), hasta 25 USD para toda la prueba y la
    regla sha256:54a7…. — lisagomez, 26/11/2026». El prefijo es la regla sellada
    `sha256:54a7dc8292a6eb70705b5bd08f027616b3adb6ddcb5347036090b91daf32e043`: ese día coincidía con `src/regla.ts`.
  - **Faltan las llaves**: al firmar no había ninguna. `cloudflare` hace falta en el tramo B; `runpod` y `huggingface`,
    en el C. La tarea se marca cuando estén.
    - `cloudflare`, el 2026-11-26: 53 caracteres, 0600, vence el 2026-12-31. Permisos: Workers AI Read y Write, AI
      Gateway Read y Run, solo de esta cuenta.
    - `runpod`, el 2026-11-26: 50 caracteres, 0600, vence el 2026-12-31. La cuenta tiene un saldo de 30 USD, sin
      auto-pay y sin tarjeta guardada.
      - Permisos: Pods Read y Write; Volumes, Billing y Catalog solo Read; nada de GraphQL ni Serverless.
      - Comprobado en lectura: pods, volúmenes y facturación dan 200; plantillas, 403 («does not grant
        templates:read»); GraphQL, 401.
    - `huggingface`, el 2026-11-28: 37 caracteres, 0600.
      - Token fine-grained con un solo permiso, leer repositorios restringidos (`canReadGatedRepos`): sin escritura,
        sin facturación y sin los repositorios propios.
      - Con él, la API dio 403 `GatedRepo` («not in the authorized list») hasta que el laboratorio envió el formulario de
        la licencia de `Lightricks/LTX-2.5` (`gated: auto`).
      - Después, los cinco archivos del plan responden 302 en la revisión fijada, con la huella publicada igual a la del
        plan (66.2 GiB), comprobado solo con HEAD.
      - Conviene borrarlo en Hugging Face al terminar la corrida.
    - **Las tres llaves están**: TAR-7 se marca el 2026-11-28.

## Tramo B · fotogramas (dentro del tope)

- [x] **TAR-8** · Verificar contra la API real, con la primera llamada de imagen (la más barata):
  - la ruta de Workers AI y la forma de la respuesta;
  - que AI Gateway devuelva `cf-aig-log-id` y el costo;
  - que `@cf/leonardo/lucid-origin` lo aloje Cloudflare.
  - **Hecho el 2026-11-26** con `banco-video sonda --gasto`: un fotograma de 512x512 de e01 (`sonda-ba83c8e2`), en
    4,8 s, por el mismo adaptador de los 13.
    - **La ruta**: `/accounts/{a}/ai/run/{modelo}` con `cf-aig-gateway-id` sí pasa por el gateway. La respuesta es JSON
      con la imagen en base64.
    - **El registro** `01a21af9-d82a-7169-b09b-24fa7d164bff`: costo **0.008976 USD**, 816 neuronas.
      - Sale de una tesela de 512² a 0.007 USD y 15 pasos a 0.000132 USD, la tarifa del catálogo.
      - Un fotograma de 1280x720 son 6 teselas: unos 0.044 USD, y los 13 unos 0.57.
      - El registro también dice `wholesale` (Unified billing), `authentication` y `collect_log_payload: false`.
      - El cuerpo de la petición y el de la respuesta dan 404: el gateway no guardó la descripción ni la imagen.
    - **El alojamiento**: el catálogo da `@cf/` con `partner: true` y los términos de Leonardo. La página del modelo
      dice «Cloudflare-hosted» y «Zero data retention», y el anuncio del 2025-08-27, «hosted on Cloudflare's
      infrastructure». Ninguna fuente oficial dice si la descripción llega a Leonardo.
    - Asentado en el libro de la corrida (`origen registro_pasarela`): cuenta para el tope.
- [x] **TAR-9** · Los 13 fotogramas, la lista completa entregada y su huella esperando el gate 2.
  - **Hecho el 2026-11-26** con `banco-video lista --gasto`, por el trío en tres procesos A2A. La lista
    `lista-79a80cb2` salió al primer intento: 13 fotogramas a 1280x720 y 720x1280 medidos, a 0.03155625 USD cada
    uno, con su registro de AI Gateway.
  - **Revisada a resolución completa antes del gate 2.** Cuatro no cumplían lo que pedía su descripción:
    - e06-h: pulseras y anillo;
    - e04-h: letras y números grabados;
    - e02-v: un texto inventado en la base del vaso;
    - e09-h: tablero de cuadros.
  - **El laboratorio pidió rehacer los cuatro.** `--rehace` (nuevo) rehace solo los nombrados, con otra semilla, y
    copia los demás con su huella y su registro, sin volver a pagarlos.
    - Vuelta 1 (`lista-2892cf4f`): arregló e04-h y e02-v; e06-h quedó con un anillo.
    - Vuelta 2 (`lista-e376cdf2`): solo e06-h, ya sin joyas.
  - **Lista para el gate 2**: `lista-e376cdf2`, huella
    `sha256:aa21e60efe9d5cd3fd8f98652ede35fe0414b3b527b35df7cbb4b871404cc784`.
  - **Gasto de los tramos A y B: 0.576989 USD**, todo del registro y sin asientos sin costo. Son la sonda, 13 fotogramas
    y 5 rehechos.
  - **Desviaciones que siguen**, para el gate 2:
    - e09-h, el tablero sigue de cuadros, porque «chessboard» los implica. Cumple RF-2 (sin letras ni números);
      dejarlo liso es cambiar la descripción firmada.
    - e02-v: la tinta ya se abre dentro del vaso, en vez de una gota que apenas toca la superficie.
- [x] **TAR-10** · **Gate 2**: el laboratorio aprueba la lista por escrito (RF-3).
  - **Aprobado el 2026-11-26**, tal como lo escribió el laboratorio en la sesión: «Apruebo para el gate 2 la lista
    lista-e376cdf2 (huella sha256:aa21e60e…), con e09-h y e02-v como están. — lisagomez, 26/11/2026». El prefijo es la
    huella `sha256:aa21e60efe9d5cd3fd8f98652ede35fe0414b3b527b35df7cbb4b871404cc784`.
  - Se registra en el trío con `banco-video aprueba-lista`: lee esta cita, exige que nombre la lista encargada y el
    prefijo de su huella, y aprueba con el nombre de quien firma. Aprobar no gasta ni publica.
  - **Registrado el 2026-11-26**: `lista-e376cdf2` aprobada por lisagomez y vigente en el trío, con la huella completa.

## Tramo C · la corrida (≤ 25 USD, contando B)

- [x] **TAR-11** · El servidor del banco dentro del pod, en Python:
  - habla el protocolo de `src/proveedores/pod.ts`;
  - escribe la actividad que lee el vigilante;
  - mide los segundos de GPU y la memoria máxima;
  - saca la SHA-256 de cada archivo de pesos (RF-10).

  Va sobre una imagen fijada por digest.
  - **Avance del 2026-11-27, sin gastar** (sin marcar: los motores no han corrido en un pod).
    - **Escrito y probado aquí**: `pod/servidor.py` (protocolo, fases, actividad, un clip a la vez), `pod/gpu.py`
      (`nvidia-smi`: segundos de GPU = utilización × intervalo; memoria = la mayor muestra), `pod/prepara.py` (pasos
      del plan, token de Hugging Face solo a la descarga de LTX) y el arranque del contenedor (`arranque.ts`: el código
      viaja con su huella y el vigilante arranca antes que el servidor).
      - Se probó contra el cliente real (`motorPod`) con un motor simulado y un `nvidia-smi` falso: 27 pruebas, con
        contrapruebas que tumban cada una. La suite del banco da 81 de 81.
    - **El plan del pod** (`config/pod.json`): la imagen `runpod/pytorch:1.0.2-cu1281-torch280-ubuntu2404` por digest
      (`sha256:0a36…be35`), 40 GB de disco y 260 GB de volumen.
      - Cada archivo de pesos va con la huella que publica Hugging Face en su revisión: SHA-256 de LFS, o el blob de
        git en los 12 archivos pequeños de Wan (configuraciones e índices). Uno que no coincide deja el pod en `error`.
      - Una prueba exige que revisiones, commits y fps sean los de `motores.json`.
    - **Escrito y no ejecutado**: `pod/motores/wan.py` y `ltx.py`, contra el código en su commit fijado. Lo que cambió
      al leerlo:
      - en `1ea34ff`, `import wan` arrastra los módulos de animación y de voz, que piden `decord` (sin ruedas para
        Python 3.12): ni `generate.py` arranca así. Se importan solo los módulos de imagen a video, sin tocarlos;
      - LTX-2 v1.6.2 fija **torch 2.13 con CUDA 13.2**: el host necesita un driver para 13.2;
      - Wan carga cada experto en fp32 en la RAM antes de pasarlo a bf16: se pide un host con **128 GB** o más;
      - `flash_attn` va por la rueda fijada 2.8.3.post2 (cu12, torch 2.8, cp312) con su SHA-256, no se compila;
      - LTX pide `--image RUTA 0 FUERZA`: va con fuerza 1.0, que el plan no fija;
      - D-1 se aplica con la propia comprobación del pipeline (`assert_resolution`): si rechaza 720, va a 704 y el
        rechazo queda en los parámetros del clip.
    - **Sigue abierto**: las dependencias de Wan van por rango y las de LTX sin `uv.lock` (el repositorio no lo trae);
      el pod registra lo que instaló (`uv pip freeze` y la huella del lock) en `preparacion.json`. Es la brecha O5 ya
      declarada en el PRP.
  - **Probado en un pod de verdad el 2026-11-29**, en la corrida de TAR-13 (pod `uub8pi7yn9ng91`, H100 PCIe):
    - **Preparación:** todos los pasos terminaron en 29 min, y los 38 archivos de pesos dieron la huella que publica
      Hugging Face.
    - **Entornos:** Wan con torch 2.8.0+cu128 y flash-attn; LTX con torch 2.13.0+cu132 y natten 0.21.7. Lo instalado
      quedó en `preparacion.json`.
    - **Protocolo:** el servidor habló el protocolo con el cliente real. Cada motor dio su clip, que el Supervisor
      juzgó válido; los motores quedaron residentes con 233.8 GB de RAM.
    - **Medidas:** segundos de GPU y memoria máxima por clip: Wan 2338 s y 66.9 GB; LTX 23 s y 45.0 GB.
    - **Vigilante:** latió durante toda la corrida con la actividad que escribe el servidor.
    - **Resolución de LTX:** el pipeline rechazó 1280x720 («not divisible by 64»), así que el clip salió a 1280x704,
      con el rechazo anotado en sus parámetros (D-1).
- [x] **TAR-12** · Verificar RunPod REST v2 campo por campo con lecturas que no cobran. Después, el simulacro del vigilante:
  con un umbral de 60 s, el pod pasa solo a `EXITED`.
  - **Avance del 2026-11-26** (en pausa por decisión del laboratorio). La fuente es la especificación publicada
    (`GET https://api.runpod.io/v2/openapi.json`, «Runpod REST API 2.0.0») más lecturas con la llave.
    - `POST /v2/pods`:
      - **no tiene `volumeInGb`**: el disco es `disk` (temporal) o `mounts.persistent {size, path}`;
      - el arranque va en `cmd` o `entrypoint`;
      - `gpu` acepta `minRamPerGpu` y `minCudaVersion`; `cloud` vale `SECURE` por omisión.
      - `runpod.ts` hay que corregirlo.
    - Las acciones del pod son `start`, `stop`, `restart` y `terminate`, y también está `DELETE /v2/pods/{id}`.
    - Disponibilidad: `GET /v2/catalog/gpus?include=AVAILABILITY&product=POD&cloud=SECURE` da `secure`, el precio por
      nube, `minRam` y la disponibilidad por centro de datos. **Sustituye a la consulta GraphQL**, que esta llave no
      tiene (401).
    - Facturación: `GET /v2/billing/pods?podId=…&bucketSize=…` devuelve registros con `totalAmount`, `gpuAmount` y
      `diskAmount`.
    - Hay `POST /v2/pods/{id}/exec` (argv, como mucho 25 s) y `GET /v2/pods/{id}/logs`.
    - **La GPU firmada (H100 NVL) no tenía capacidad en Secure** ese día (`availability: NONE`, con CUDA 12.8 o 13.2);
      la H100 PCIe tampoco. Sí había:
      - H100 80GB HBM3 (SXM), 4.39 USD/h, HIGH;
      - RTX PRO 6000 Blackwell Server, 96 GB, 2.69 USD/h, HIGH;
      - A100-SXM4-80GB, 2.19 USD/h, MEDIUM.
      - **Decide el laboratorio** (la GPU va firmada). Pidió pausar y seguir otro día.
  - **Avance del 2026-11-27, sin gastar**: `runpod.ts` corregido contra la especificación v2, sin llamar a la API.
    - Cambios:
      - la disponibilidad sale del catálogo REST, con `minCudaVersion` 13.2 y `minRamPerGpu` 128 (los mismos filtros
        que la creación);
      - con `availability: NONE` no se crea nada (`SinExistencias`) y no se encola;
      - el cuerpo lleva `disk`, `mounts.persistent {size, path}`, `entrypoint` y `cmd`, y nada que el esquema no
        admita;
      - la tarifa sale de `cost`; las listas, de `pods` y `networkVolumes`; y `ERROR` es un estado propio.
    - Una prueba compara el cuerpo con los 19 campos del esquema.
    - El conductor espera a que el pod esté listo antes del primer clip (`espera-pod.ts`), con cuatro condiciones:
      que el vigilante lata, que corra el código mandado, que no se pase del tope mientras se prepara y que no se pase
      del plazo.
    - **Para decidir la GPU** hay que volver a consultar la disponibilidad con esos filtros. La A100 SXM es la segunda
      alternativa firmada; la RTX PRO 6000 y la H100 SXM no están en el plan.
  - **Consulta del 2026-11-27, sin gastar**: el catálogo de Secure con los filtros de la creación (`minCudaVersion` 13.2
    y `minRamPerGpu` 128), solo con `minCudaVersion` y sin filtros. Son tres lecturas que no cobran, y la llave solo
    aparece como presente y con su largo.
    - Con los dos filtros:
      - **H100 NVL** (la firmada), 3.19 USD/h: `NONE`. Sin filtros da `LOW`, pero en ningún centro de datos;
      - **H100 PCIe** (primera alternativa), 2.89 USD/h: `NONE` en las tres;
      - **A100-SXM4-80GB** (segunda alternativa), 2.19 USD/h: **`MEDIUM`**, en US-MD-1 (`MEDIUM`), US-KS-2 y US-WA-1
        (`LOW`). El filtro de RAM le quita un cuarto centro;
      - fuera del plan: RTX PRO 6000 Blackwell Server (96 GB, 2.69 USD/h), H100 80GB HBM3 (4.39 USD/h) y H200
        (141 GB, 5.29 USD/h) dan `HIGH`; A100 80GB PCIe (2.09 USD/h) da `LOW` en un centro.
    - Unos 23 USD dan unas 10,5 h de A100 SXM, 8,5 h de RTX PRO 6000, 5 h de H100 SXM o 4,3 h de H200. Cuántos clips
      caben depende de lo que tarde Wan por clip (D-4), que está sin medir.
    - **Lo que queda abierto con la A100 SXM**:
      - es la más lenta;
      - con 80 GB, LTX carga unos 66 GiB de pesos sin bajar nada a la CPU, y puede no caber a 1280x704. Si no cabe, el
        informe lo dice («no cabe»); `--offload` o `--quantization` cambiarían la receta. **Corregido el 2026-11-28** (ver
        «Memoria de LTX en 80 GB»): LTX no tiene los 66 GiB en la GPU a la vez.
      - El simulacro lo muestra antes del primer clip.
    - **Decide el laboratorio**: la A100 SXM está en el plan firmado; cualquier otra GPU con existencias exige
      cambiar el plan.
  - **Decidido el 2026-11-28**, tal como lo escribió el laboratorio en la sesión: «usa la A100 SXM y lanza el
    simulacro». La A100-SXM4-80GB es la segunda alternativa firmada en el gate 1 (`config/motores.json`), así que no
    cambia el plan.
    - El simulacro es `banco-video simulacro --gasto --gpu "NVIDIA A100-SXM4-80GB"`. Solo acepta la GPU firmada o sus
      alternativas, cita la firma del gate 1 y lleva un tope propio de 1 USD estimado.
    - Para la corrida, `motores.json` sigue nombrando la H100 NVL como principal. Cambiarlo a la A100 se hace al armar
      la corrida, con esta cita (RF-7: la misma GPU para los dos motores abiertos).
    - **Hecho el 2026-11-28**, a pedido del laboratorio en la sesión: «pasa la configuración de la corrida a la A100».
      - `config/motores.json` nombra ahora la A100-SXM4-80GB (80 GB) como la GPU de la corrida. Las otras dos firmadas
        quedan de alternativas, y la decisión va citada en el campo `decision`.
      - Los estimados del primer clip no cambian: solo cuentan para el primero de cada motor (RF-22).
  - **Simulacro del 2026-11-28: PASÓ.** Pod `kuotbyvl8pp1jg`, A100-SXM4-80GB en `SECURE`, a 2.19 USD/h (`cost` de la
    respuesta).
    - Arrancó con el cuerpo real de `POST /v2/pods`: la imagen por digest, 40 GB de disco, 260 GB en `/workspace`, CUDA
      13.2 o más y 128 GB de RAM. La API lo aceptó sin rechazar ningún campo.
    - A los **33 s** de crearse, el servidor respondió por el proxy con el token y con la huella del código mandado
      (`sha256:d68a80ac…11bd`), en `en_espera`, y el vigilante latía.
    - **33 s después estaba `EXITED`** sin que el conductor llamara a `stop`. El último latido leído decía «sin clip en
      curso hace 50 s» (umbral de 60 s, vuelta cada 10 s): el apagado cae en la vuelta siguiente.
    - Después se terminó: el pod da 404, la lista de pods queda vacía y los volúmenes en 0 (RF-24).
    - El costo a tarifa es **0.040466 USD** (66 s). Está en el libro como `gpu_sin_clip`, y el gasto para el tope queda
      en **0.617455 USD**. La facturación del pod aún no lo trae (0 registros a las 11:00 UTC); se concilia en el tramo D.
    - **Lo que no queda probado del todo**: que el apagado lo hizo `runpodctl` con la llave del pod, y no una caída del
      contenedor. Lo dice el tiempo, no el registro del vigilante, que se fue con el pod al terminarlo. Para tenerlo
      escrito, el simulacro tendría que leer el registro del contenedor (`GET /v2/pods/{id}/logs`) antes de terminarlo.
    - Sin marcar por eso. Evidencia: `~/.banco-video/corrida/simulacro/banco-simulacro-*/simulacro.json`.
  - **Segundo simulacro, el mismo día, para leer quién apagó**:
    - El vigilante ya escribe «apagando» antes de llamar a `runpodctl`. Su salida va también al registro del
      contenedor, y el simulacro lee ese registro (`GET /v2/pods/{id}/logs`) antes de terminar el pod.
    - Pod `s7x7hwwwcsa0l9`, A100-SXM4-80GB en `SECURE`: respondió a los **23 s** y estaba `EXITED` **44 s después**
      sin que el conductor lo apagara. Se terminó, y el inventario quedó en 0 y 0.
    - El costo a tarifa es **0.040707 USD**, y el gasto para el tope queda en **0.658162 USD**.
    - **El registro dio 403**, y el motivo no quedó guardado; ahora el adaptador lo guarda. Con el pod terminado, la
      API responde 404 antes de mirar permisos, así que el motivo solo se lee con un pod vivo.
    - La llave tiene Pods Read, y la especificación dice que `/logs` pide `pods:read`. O la consola separa ese permiso,
      o el registro no se sirve con el pod apagado.
    - Sigue sin marcar: quién apagó lo dice otra vez solo el tiempo, ahora en dos pods.
  - **Análisis del 2026-11-28, sin gastar** (lecturas que no cobran):
    - **Lo cobrado de verdad**: el saldo de RunPod pasó de 30 a **29.9121 USD** (`GET /v2/billing/balance`), así que los
      dos simulacros costaron **0.0879 USD**, unos 0.044 cada uno.
      - El libro anota 0.0812 a tarifa: subestima un 8 %, por el almacenamiento y los segundos alrededor de la creación.
      - La facturación por pod sigue sin registros. Se concilia en el tramo D.
    - **La auditoría** (`GET /v2/audit-logs`, que dice quién hizo cada acción) da 403 con «this API key does not grant
      audit:read». Así responde RunPod cuando falta un permiso. `/logs` pide `pods:read`, el mismo que `GET /pods`, que
      sí funciona: el 403 de `/logs` apunta a que el pod estaba apagado, no a la llave.
    - **El tiempo, en los dos pods**: `EXITED` a los 66 y 67 s de crearlo. El último latido iba en 50 y 49 s, el
      umbral es de 60 s y el vigilante da una vuelta cada 10 s, así que el apagado cae en su vuelta.
    - Las otras explicaciones no encajan:
      - nadie más llamó a `stop`: el conductor solo crea, consulta y termina;
      - el servidor no tiene ningún temporizador;
      - si faltaran `runpodctl` o el permiso de la llave, el pod seguiría encendido y el conductor lo habría apagado a
        los 300 s.
  - **Memoria de LTX en 80 GB (2026-11-28, sin gastar)**. Fuentes: el código de LTX-2 en `f0f2f86` y los tamaños en la
    API de Hugging Face, en la revisión fijada.
    - Los archivos: el transformador de 22B en bf16, **39.13 GiB**; Gemma 4 12B, **24.46 GiB**; los VAE de video y audio
      y el escalador, 2.64 GiB.
    - `ltx_pipelines/utils/blocks/__init__.py`: «each block owns its model lifecycle. Blocks build a model on each
      `__call__`, use it, then free GPU memory». `DiffusionStage`: «Builds on each call, frees on exit». `PromptEncoder`:
      «Loads Gemma, … encodes prompts, frees Gemma».
    - Así que Gemma y el transformador nunca coinciden en la GPU. El pico es el transformador, unos 39 GiB, más las
      activaciones de la etapa 2 a 1280x704: menos de 50 GiB estimados de 80.
    - El decodificador (`ltx-2.5-video-vae-bf16`, DiffVAE en `chunked_eager`) reparte en teselas según la memoria libre.
    - **Conclusión**: la receta firmada cabe en la A100 de 80 GB sin `--offload` ni `--quantization`, y no cambia.
    - **Lo que cuesta, en cambio, es tiempo**: cada clip vuelve a cargar el transformador dos veces (una por etapa) y
      Gemma una vez, unos 100 GiB hacia la GPU. Desde la RAM son segundos; desde el disco, decenas por carga. Lo mide el
      primer clip de LTX, y entra en el tope por su costo, como todo.
  - **Marcada el 2026-11-28**, cuando el laboratorio aprobó esta evidencia en la sesión («si», a la propuesta de marcarla
    sin un tercer simulacro).
    - Lo verificado: el esquema v2 campo por campo; un pod real creado con el cuerpo de la corrida; y dos pods que se
      apagaron solos a la hora del vigilante, sin una llamada a `stop` del conductor.
    - Lo que no quedó escrito es la línea del propio vigilante. Se comprueba en la corrida sin gasto aparte: el
      vigilante revisa al arrancar `runpodctl` y la llave del pod, y el servidor no prepara nada si fallan.
  - **Lo que la investigación cambia para TAR-11** (fuentes: los repositorios en sus commits fijados y la API de
    Hugging Face):
    - **Wan 2.2** (`generate.py`):
      - exige `flash_attn`, porque `model.py` llama a `flash_attention` sin alternativa SDPA;
      - el README pide al menos 80 GB con `--offload_model True --convert_model_dtype`;
      - `--prompt` e `--image` se pasan siempre, porque si faltan usa los ejemplos;
      - pesos en `206a9ee`: **126.2 GB**.
    - **LTX-2.5** (`ltx_pipelines.distilled`, que se instala con `uv sync --extra natten`):
      - **alto y ancho divisibles por 64**, no por 32. 1280x704 sigue sirviendo (D-1);
      - `--num-frames` 8k+1 (121) e `--image PATH FRAME_IDX STRENGTH`;
      - el componente de texto es `--text-encoder-path` (Gemma 4 12B);
      - el modelo es de 22B, no de 19B. Los cinco archivos que usa suman **66.2 GiB** (el repositorio entero, 200 GB).
    - El disco del pod tiene que pasar de unos 210 GB, y Wan baja parte del modelo a la RAM de la máquina.
- [ ] **TAR-13** · Las 39 tomas en orden, con el hilo por `task_id` y el estado pegado al cerrar cada escena.
  - **Decidido el 2026-11-28**: el laboratorio respondió «a» a la opción A: «Subir el límite a unas 10.5 h solo para la
    A100. Es lo que pagan los 25 USD a 2.19 USD/h, así que conserva la idea del plan. El tope de 25 USD sigue mandando».
    - El motivo: el C3 del PRP-019 limita a 8 h la vida del pod. Con la H100 NVL, 8 h a 3.19 USD/h eran más o menos el
      tope.
    - En la A100, si Wan pasa de unos 23 min por clip, el corte de las 8 h llega antes que el del dinero. Además, el pod
      reiniciado no sirve: el vigilante cuenta desde el primer arranque.
    - 10.5 h salen de (25 − 0.66 gastados − 1.34 de la referencia) / 2.19.
  - **Armado el 2026-11-28, sin gastar**:
    - `config/motores.json` lleva `gpu.vida_max_h` con 10.5 h para la A100. Cualquier otra GPU vuelve a las 8 h.
    - `corrida --gasto`:
      - antes de crear nada cita la firma, exige la lista encargada y las tres llaves (0600, sin imprimirlas) y la
        cuenta de Cloudflare;
      - el token del pod va en un archivo 0600 que se borra al terminar.
    - El vigilante arranca sin `BANCO_TOKEN` ni `HF_TOKEN`; una prueba lo lee en `/proc/<pid>/environ`.
    - **La referencia no habría funcionado**:
      - El adaptador llamaba a `/ai/run/{modelo}`, la ruta de los modelos `@cf/` que se verificó con los fotogramas.
        La documentación (`ai-gateway/usage/rest-api`, leída hoy) da para los de terceros `POST /ai/run` con
        `{model, input}`.
      - La respuesta es `{state, result: {video: URL}}`, y la llamada es síncrona. El plazo de 90 s de la red podía
        cortar un video ya pagado, así que ahora tiene 10 min propios.
      - El esquema del modelo coincide con lo que manda el banco: `prompt`; `image` como data URI; `duration` entero de
        4 a 12; `resolution` 720p; `seed`. `aspect_ratio` se ignora con imagen, así que lo vertical sale del fotograma.
      - Cobro: Unified Billing, con créditos cargados en AI Gateway.
      - El simulador de Cloudflare responde ahora como la API documentada.
    - `sonda-referencia --gasto`: un clip real de e01-h con lo mismo que pedirá la corrida, con la GPU apagada (~0.10
      USD). Sin referencia no hay escena completa ni paquete ciego, y toda la GPU se pagaría para nada.
      - Comprobado sin gastar hasta la llamada: la lista aprobada `lista-e376cdf2` con su huella y el fotograma de
        e01-h.
    - Pruebas: 99 de 99, con contrapruebas que tumban cada guarda nueva. De cuatro corridas completas, una dio 3 fallos
      que no se repitieron; no quedó cuáles fueron.
  - **Sonda de la referencia del 2026-11-28 (aprobada por el laboratorio: «si»): FALLÓ, y se cobró 0.10296 USD.**
    - `sonda-ref-32bfd4e2`, registro de AI Gateway `01a2224e-feb6-72eb-abb6-d28f4235dd8a`, leído gratis:
      - `status_code` 200, `success: true`, `provider: bytedance`, `wholesale: true` (Unified Billing con créditos);
      - 33.8 s de latencia;
      - `output_video_seconds` 5, `output_video_resolution` 720p, `input_image_count` 1.
    - Lo que funciona: la ruta universal `/ai/run`, los créditos, el fotograma y el costo publicado (0.020592 × 5).
    - Lo que falló: la URL del video no estaba en `result.video`, donde la buscaba el adaptador. El cuerpo no se guardó
      (`collect_log_payload: false`, a propósito), así que ese video se perdió.
    - Arreglado sin gastar:
      - el adaptador busca la salida de afuera hacia adentro, también dentro del sobre v4 (`{success, result: {state,
        result: {video}}}`);
      - si no encuentra el video, el error da la forma de la respuesta (claves y tipos, sin valores), para no volver a
        pagar a ciegas.
    - Gasto para el tope: **0.7611 USD**.
  - **Análisis antes de volver a gastar (2026-11-28)**, a pedido del laboratorio: «analiza primero que tienes que
    adaptar para no equivocarte y generar el mapeo del proceso para ser validado». El mapa está en `mapa-corrida.md` y
    espera la validación.
    - La tabla de eficiencia de Wan 2.2 (`assets/comp_effic.png`, en la revisión fijada y con su huella) da **2810.9 s
      por clip en una A100**. Los cortes del servidor y del vigilante están en 2700 s, así que el primer clip de Wan no
      terminaría.
    - Aun subiéndolos, el tope alcanza para 8 o 9 escenas en la A100: sin las 10 horizontales no hay recomendación
      (RF-35).
    - El plazo del conductor por toma (1 h) no cubre un clip de Wan con su reintento.
    - No se gasta nada hasta que el laboratorio valide el mapa.
  - **Mapa validado el 2026-11-28**: el laboratorio respondió «si, y puedes analizar alternativas que sean mejores o
    màs optimizados ?» a la pregunta por el mapa y por sus cuatro decisiones.
    - **C-GPU**: la H100 PCIe, primera alternativa firmada, en `config/motores.json`.
    - **C-Vida**: 8 h.
    - **C-Reloj**: el servidor marca actividad también al terminar de cargar el motor.
    - **C-Corte**: al cerrar la primera escena, la corrida proyecta con lo medido.
  - **Hecho sin gastar**, con pruebas (109 de 109) y contrapruebas que tumban cada guarda nueva:
    - **A1 a A4**: la referencia distingue «no vino la URL» de «falló la descarga» (código y dominio, sin ruta ni
      firma); reintenta la descarga 3 veces; si aun así no la trae, guarda la respuesta junto al clip (0600). En una
      sonda buena, la forma de la respuesta queda en `sonda/<task_id>.json`.
    - **B1 y B2**: los plazos del conductor salen de los del pod: 80 min por intento y 170 min por toma.
    - **C-Corte**: cuando la proyección da que no caben, la toma siguiente se cierra «tope» con el motivo del corte, y
      no llega al trío. La regla sellada solo da «incompleta» si una toma cerró por el tope (RF-35); sin ese cierre
      habría dado «sin veredicto». La regla no se tocó.
    - **D1**: el comando `limpieza --gasto`. Con el pod encendido, limpia como la corrida. Apagado, solo lo termina con
      `--terminar`, porque así se borran los clips que hubieran quedado allá.
  - **Alternativas 1 y 2 del mapa, aprobadas el 2026-11-28** («1 y 2»), y hechas sin gastar, con pruebas (112 de 112) y
    contrapruebas:
    - **Motores residentes**: con 160 GB de RAM o más en el pod (`config/pod.json`, `residentes`), Wan y LTX se
      quedan cargados a la vez. Con menos RAM, un motor a la vez, como antes. Si un clip no cabe, los otros motores se
      cierran antes del reintento. `/salud` dice `residentes`, `cargados` y `ram_gb`, y el corte temprano descuenta
      entonces todas las cargas de la primera escena.
    - **Pesos en paralelo**: `pesos-wan` y `pesos-ltx` van justo después de las herramientas, con `en_paralelo`. Bajan
      mientras se instalan los entornos, y las huellas se miden cuando todos terminaron. Si una descarga falla, la
      preparación se detiene en el paso siguiente.
  - **D3 confirmado el 2026-11-28** con una captura del panel de AI Gateway que mandó el laboratorio:
    - el gateway es `banco-video`, con Workers AI en Unified billing;
    - quedan **9.32 USD de créditos**, de los que hacen falta unos 1.5;
    - en las últimas 24 h, 1 petición y 0.10 USD, que es la sonda fallida.
  - **Segunda sonda de la referencia, aprobada por el laboratorio («si, lanza la sonda»): PASÓ el 2026-11-28.**
    - `sonda-ref-9108264b`, 50.1 s, registro de AI Gateway `01a2247f-cf98-7602-bc4d-1dfeb6161d8c`, costo **0.10296
      USD** (`registro_pasarela`).
    - La forma de la respuesta es `{result:{state,result:{video}},success,errors,messages}`. Es el sobre v4 alrededor
      de la salida del modelo, así que la primera sonda falló porque la URL venía un nivel más adentro, no por la
      descarga. La evidencia está en `sonda/sonda-ref-9108264b.json`.
    - Medido con ffprobe: **1248x704**, 5.042 s, 24 fps, sin audio. La duración pasa el chequeo (5 s ± 10 %).
    - **Seedance «720p» no da 1280x720**: con el fotograma de 16:9 da 1248x704. Es otra desviación de RF-8 (la misma
      resolución de salida), como la de LTX (D-1). El informe ya registra la resolución medida de cada motor, y escalar
      queda fuera de alcance. Si se declara como D-1, lo decide el laboratorio.
    - Gasto para el tope: **0.864081 USD**.
    - Existencias en Secure con los filtros de la creación, leídas el mismo día sin costo: H100 PCIe `LOW` en
      US-KS-2, a 2.89 USD/h; H100 NVL `NONE`.
  - **Decidido el 2026-11-28** por el laboratorio: «si, lanza la corrida y declara el 1248x704 como D-1».
    - El 1248x704 de Seedance se declara como D-1: «no igual resolución», sin recortar ni escalar.
    - Con eso queda aprobada la corrida, hasta el tope de 25 USD.
  - **La corrida, del 2026-11-28 23:39Z al 2026-11-29 01:02Z: detenida por el corte temprano (RF-35) al cerrar e01-h.**
    - Pod `uub8pi7yn9ng91`, H100 PCIe en Secure a 2.89 USD/h. Listo en 29 min, con los 38 pesos verificados y
      `residentes` encendido (233.8 GB de RAM). El vigilante latió todo el tiempo, y no hubo ningún fallo.
    - **e01-h, las tres válidas para el Supervisor:**

      | Motor | Salida medida | Pared | Generación | VRAM máx. | Costo |
      |---|---|---|---|---|---|
      | Wan 2.2 | 1280x720, 16 fps, 5.06 s, sin audio | 46.0 min | 2338 s | 66.9 GB | 1.9450 USD (tarifa) |
      | LTX-2.5 | 1280x704, 24 fps, 5.04 s, con audio | 7.6 min (con su primera carga) | 23 s | 45.0 GB | 0.1824 USD (tarifa) |
      | Seedance | 1248x704, 24 fps, 5.04 s, sin audio | 39 s | — | — | 0.10296 USD (`registro_pasarela`) |

    - **Wan tardó 2338 s en generar, 2.2 veces los 1055.9 s que publica para H100.** Lo estimado eran 25 a 33 min.
      Lo más probable es la suma de dos cosas: una H100 PCIe frente a la SXM, y FA2 en vez de FA3 (FA3 es
      incompatible con Wan@1ea34ff). Ninguna de las dos se midió por separado.
    - El corte, tal como lo escribió el conductor: «a lo que costó la primera escena (US$2.27 y 45 min por escena), las
      9 horizontales que faltan no caben: el gasto llegaría a US$25.37 (tope US$25); el pod llegaría a 8.1 h encendido
      (vida máxima 8 h)». La toma siguiente (e02-h, ltx-2.5) quedó cerrada como `tope`. Por la regla sellada, la
      prueba queda **incompleta**, sin recomendación.
    - **Gasto para el tope: 4.9643 USD de 25.** De eso, la corrida fueron unos 4.10 USD: el pod, 3.9973 USD a
      tarifa, y la referencia, 0.10296 USD.
    - **Error encontrado y corregido el mismo día:** la conciliación tomó por definitiva la facturación de RunPod.
      - Pedida dos minutos antes de terminar el pod, decía 1.2212 USD: la hora de 00:00 a 01:00 traía solo 0.24 USD, con
        el pod encendido toda esa hora. El conductor anotó un ajuste de −2.776094 USD, y el libro quedó 2.78 USD por
        debajo de lo gastado.
      - Ahora la regla vive en `src/conciliacion.ts`. Si lo cobrado queda más de un 5 % por debajo de la tarifa, se
        toma como atraso: el pod sigue en tarifa, y un ajuste anterior a la baja se revierte. Además, a un pod ya no
        se le cuentan los clips de otro pod.
      - El comando `concilia --gasto` repite la conciliación cuando la facturación se pone al día; solo lee la API de
        RunPod.
      - Lleva 5 pruebas, con las cifras de esta corrida (117 de 117 en total) y dos contrapruebas que fallan cuando se
        rompe la regla.
      - Corrido sobre el libro real a las 01:12Z, RunPod ya decía 1.7130 USD y seguía subiendo. Revirtió el ajuste con
        +2.776094 USD (`origen: tarifa`): el libro volvió a 4.9643 USD.
    - Precios en Secure, leídos el 2026-11-29 sin costo:

      | GPU | USD/h | Existencias |
      |---|---|---|
      | H100 SXM (80GB HBM3) | 4.39 | `HIGH` |
      | A100-SXM4-80GB | 2.19 | `HIGH` |
      | H100 PCIe | 2.89 | `LOW` |
      | H100 NVL | 3.19 | `LOW` |
      | RTX PRO 6000 Server (96 GB) | 2.69 | `HIGH` |

  - **Sin marcar al 2026-12-25**: la corrida terminó, pero detenida por RF-35, con 3 de las 39 tomas. Lo que pide
    «Hecho cuando» no se cumplió. Si se cierra como «detenida por el tope», como permite el primer criterio de
    finalización de la spec, lo decide el laboratorio.

- [ ] **TAR-14** · La limpieza con inventario 0 y 0, y la comprobación a las 24 h, de solo lectura y que se borra sola.
  - 2026-11-29 01:02Z: el conductor terminó el pod, y el inventario dio `{"pods":0,"volumenes":0}`. Falta la comprobación a las 24 h.
  - 2026-12-25: no consta que la comprobación de las 24 h corriera. No hay registro en esta carpeta, en el goal ni en la
    rama.
- [ ] **TAR-15** · El paquete ciego entregado y la huella de la correspondencia pegada.
  - 2026-11-29: el paquete ciego tiene 3 clips, los de e01-h, la única escena completa. La correspondencia quedó sellada (0700), con huella
    `sha256:05b4d275bd6407ec1b1572fbc03307604c7d62e991517fcf74ebe9309a3914cf`. Con una sola escena, el paquete no da veredicto, y entregarlo lo decide el laboratorio.
  - 2026-12-25: según la nota `project/banco-de-video.md` de la rama `prod_video_a2a`, el laboratorio vio los tres clips
    y no los calificó. Las tres filas de `paquete-ciego/plantilla.csv` siguen vacías.

## Tramo D · revelar (US$0)

> **Sin empezar al 2026-12-25.** Depende de TAR-15 y de lo que decida el laboratorio sobre la 018 («Dudas abiertas» de
> `spec.md`). Con una sola escena, la regla sellada da «incompleta» (RF-35): no hay recomendación que revelar.

- [ ] **TAR-16** · Las calificaciones del laboratorio: N clips por 5 respuestas.
- [ ] **TAR-17** · Revelar, conciliar con la facturación, el informe RF-36 y su recálculo.
- [ ] **TAR-18** · La trayectoria de la corrida en la línea `herramientas`, solo forma y sin la correspondencia.
- [ ] **TAR-19** · La spec cerrada: estas tareas marcadas, `verifica:specs` y `validate` en verde.
