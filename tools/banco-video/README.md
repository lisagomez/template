# @tu-scope/banco-video

Genera las mismas escenas con dos motores de video de pesos abiertos (Wan 2.2 y LTX-2.5) en RunPod Secure Cloud y con
una referencia cerrada de Workers AI. Mide cuánto cuesta y cuánto tarda cada clip, se detiene antes de pasar de 25 USD,
deja la nube limpia y entrega un paquete ciego para que el laboratorio califique. Recomienda una regla sellada antes de
ver un clip.

## Qué hace

- **Topa antes de pasarse.** Antes de cada clip proyecta su costo con el clip anterior del mismo motor, y no lo genera si
  la suma pasaría de 25 USD (RF-22). Avisa a los 20 (RF-21). El tope es el del trío 0.2.0 y vale desde el primer centavo:
  fotogramas, GPU con y sin clip, almacenamiento y referencia.
- **Cuenta todo fallo.** Un error del proveedor, un clip sin salida o una duración fuera de ±10 % es un intento fallido
  con su costo, y lleva un solo reintento con semilla nueva (RF-16, RF-17). Lo juzga el Supervisor del trío con
  `ffprobe`, sin creerle al Ejecutor.
- **Enhebra cada clip.** El `task_id` del trío une el registro por clip, su asiento en el libro de gasto, la traza del
  Orquestador, el job del pod o el registro de AI Gateway y la correspondencia sellada. El cruce tiene que dar 0 clips
  sin hilo.
- **Se apaga solo.** Un vigilante dentro del pod apaga la GPU a los 10 minutos sin clip en curso, aunque esta máquina,
  el orquestador o la conexión se caigan (RF-23). Además apaga un clip colgado (45 min para cargar el motor y otros 45
  para generar) y cualquier pod encendido más de 8 h. Al arrancar se comprueba a sí mismo (`runpodctl` y el id del pod): si no podría apagar, el pod no baja ni un
  peso. Probado en dos pods de verdad (TAR-12).
- **No borra lo que no trajo.** Cada clip se trae al terminar, con su SHA-256 comparada con la de origen. Al limpiar
  (RF-24), un clip sin copia verificada aquí no se borra en RunPod: el pod se apaga sin terminarse y se dice cuál quedó.
- **Empaqueta a ciegas.** Quita el audio y los metadatos sin recodificar, pone códigos aleatorios y baraja el orden por
  escena. La correspondencia queda fuera del paquete (0600) y en la sesión solo aparece su huella (RF-25 a RF-28).
  Antes de entregarlo comprueba que no lleve audio ni ningún `task_id` o id de motor en ningún byte.
- **Revela solo completo.** Con una calificación de menos no revela nada (RF-31). Después aplica la regla **sellada**
  (`src/regla.ts`, cargada solo si su huella es la de `config/sello-regla.json`) y arma el informe RF-36. Cada cifra
  del informe se recalcula desde el registro y el libro.
- **Enseña su estado sin mirar.** `estado` lee del disco: tomas por escena, gasto contra el tope con su proyección,
  último latido del vigilante y últimos fallos. No enseña clips ni nombres de archivo y no llama a la red.

### Qué no hace

- **No es el generador de tomas** ni adopta, instala o configura ningún motor (RF-37): adoptar es un CDC con su plan.
- **No publica** ningún clip (RF-40) y no califica: califica el laboratorio.
- **No gasta por omisión.** Sin la bandera de gasto (`BANCO_VIDEO_GASTO`, que pone la corrida tras citar la firma del
  gate 1), ningún adaptador llama a RunPod ni a Workers AI, y tampoco lee una llave.
- **No sale de Secure Cloud** (RF-39) ni expone el trío fuera de `127.0.0.1`.

## Casos de uso

- **La prueba de la spec 018**: tramo B (los fotogramas para el gate 2), tramo C (la corrida, ≤ 25 USD) y tramo D
  (revelar e informar). Ver `docs/goals/motores-de-video.md`.
- **Otra corrida con otro motor o versión** (HunyuanVideo, una LTX nueva): un motor más en `config/motores.json` y
  la misma spec. Las escenas, la regla y el banco no cambian.
- **En seco, para ver el banco entero sin gastar**: `en-seco` corre las 39 tomas contra simulados en 127.0.0.1.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (la máquina usa 26.13.1), con el `tools/trio` construido (lo hace `npm run build`).
  Python 3 (solo biblioteca estándar) para el vigilante y el servidor del pod (`pod/`), que aquí corren en las pruebas.
- **El pod** (`config/pod.json`): la imagen `runpod/pytorch` fijada por digest, 40 GB de disco y 260 GB de volumen en
  `/workspace` (unos 184 GiB de pesos más los dos entornos), un host con driver para CUDA 13.2 o más (LTX-2 fija torch
  2.13 con CUDA 13.2) y 128 GB de RAM o más (Wan carga cada experto en fp32 antes de pasarlo a bf16).
- **Dependencias del sistema**: `zod` 4.6.1; `ffmpeg` y `ffprobe` (libx264 y aac en los simulados); para los tres
  procesos, `@a2a-js/sdk` 1.3.0 y `@electric-sql/pglite` 0.5.8, que trae la raíz del repo.
- **CPU, GPU y memoria**: aquí, ninguna GPU; `en-seco` tarda unos 40 s en esta máquina. La corrida real usa una
  H100 PCIe de RunPod Secure Cloud, a 2.89 USD/h según el catálogo del 2026-11-28. La eligió el laboratorio entre las
  tres firmadas (`config/motores.json`, `decision`), al validar el mapa de la corrida: en la A100 un clip de Wan tarda
  2810.9 s según la tabla de Wan 2.2, y con el tope no se completarían las 10 horizontales.
- **Servicios externos**: RunPod (pod y facturación, API REST v2), Cloudflare Workers AI a través de AI Gateway (la
  referencia `bytedance/seedance-1-pro-fast`, que Workers AI pasa a ByteDance, y los fotogramas con
  `@cf/leonardo/lucid-origin`) y, desde el pod, Hugging Face y GitHub para bajar pesos y código fijados por revisión.
- **Variables de entorno**: `BANCO_VIDEO_RAIZ` (datos de la corrida; por omisión `~/.banco-video/<corrida>`),
  `BANCO_VIDEO_PROVEEDORES` (`simulados` o `reales`), `BANCO_VIDEO_GASTO`, `BANCO_VIDEO_LLAVE_CF` y
  `BANCO_VIDEO_TOKEN_POD`, `BANCO_VIDEO_LLAVE_RUNPOD` y `BANCO_VIDEO_LLAVE_HF` (RUTAS a archivos 0600, nunca valores),
  `BANCO_VIDEO_CF_CUENTA`, `BANCO_VIDEO_CF_GATEWAY`.
  Las `TRIO_*` las genera `levantaLaboratorio`, de un solo uso.
- **Almacenamiento**: todo fuera del repo, en la raíz de la corrida: registro, libro, encargos, el volumen del trío con
  los clips, el paquete ciego y, aparte, la correspondencia sellada. 39 clips de 5 s caben en disco local.
- **Salida del perímetro (C4)**: solo las escenas aprobadas y sus fotogramas, a RunPod Secure Cloud y a Cloudflare (y a
  ByteDance por la referencia). AI Gateway no guarda el cuerpo de las llamadas (`cf-aig-collect-log-payload: false`).

## Estado

Spec: `.claude/specs/018-motores-de-video/` · plan y C3: `.claude/PRPs/PRP-019-prueba-de-motores-de-video.md`.

> **Estado: construido y probado en seco, contra simulados (tramo A del goal `motores-de-video`, 2026-11-21).** Los
> fotogramas de Cloudflare ya corrieron contra la API real (`sonda`, 2026-11-26: ruta, registro y costo comprobados).
> El adaptador de RunPod está verificado contra el esquema publicado de su API v2 (2026-11-27), en lecturas que no
> cobran (2026-11-26) y con **un pod de verdad**: el simulacro del vigilante (2026-11-28, A100 SXM, 0.04 USD) creó el
> pod con el cuerpo real, el servidor respondió por el proxy y el pod se apagó solo. La referencia de video va por el
> punto universal `/ai/run` que Cloudflare documenta para modelos de terceros (corregido el 2026-11-28; antes usaba la
> ruta de los modelos `@cf/`). La primera `sonda-referencia` pagó un video que no se trajo; ahora el adaptador distingue
> si faltó la URL o falló la descarga, reintenta y guarda la respuesta. El servidor
> del pod (`pod/servidor.py`, TAR-11) habla el protocolo de `src/proveedores/pod.ts` y está probado contra el cliente
> real con un motor simulado. Los trabajadores de Wan y LTX (`pod/motores/wan.py` y `ltx.py`) están escritos contra
> el código de cada motor en su commit fijado y **no se han ejecutado**: lo hace el simulacro del tramo C, antes del
> primer clip.

## Uso

```bash
node tools/banco-video/bin/banco-video.ts escenas            # las 10 escenas con su declaración RF-2 (gate 1)
node tools/banco-video/bin/banco-video.ts sello              # la huella de la regla y si es la sellada
node tools/banco-video/bin/banco-video.ts en-seco --raiz /tmp/x   # la corrida entera contra simulados, US$0
node tools/banco-video/bin/banco-video.ts estado --raiz /tmp/x    # solo lectura, sin red

# Real: cobra. Cita la firma del gate 1 (TAR-7) y asienta en el libro de la corrida (~/.banco-video/corrida).
# En el entorno: BANCO_VIDEO_CF_CUENTA y BANCO_VIDEO_LLAVE_CF (la RUTA al archivo 0600, nunca la llave).
node tools/banco-video/bin/banco-video.ts sonda --gasto       # 1 fotograma de 512x512, ~0.009 USD
# los 13 fotogramas por el trío, que esperan el gate 2; con --rehace, solo los nombrados
node tools/banco-video/bin/banco-video.ts lista --gasto [--rehace e02-v,e06-h]   # ~0.032 USD por fotograma
node tools/banco-video/bin/banco-video.ts aprueba-lista       # el gate 2 por huella, con la aprobación citada en TAR-10
# TAR-12: un pod de verdad, sin prepararse y con el vigilante a 60 s; pasa si se apaga SOLO. Después lo termina.
# Solo la GPU firmada o sus alternativas; BANCO_VIDEO_LLAVE_RUNPOD es la RUTA al archivo 0600. ~0.1 a 1 USD
node tools/banco-video/bin/banco-video.ts simulacro --gasto --gpu "NVIDIA A100-SXM4-80GB"
# La referencia contra la API real con la GPU apagada: un clip de e01-h, ~0.10 USD. Antes de la corrida.
node tools/banco-video/bin/banco-video.ts sonda-referencia --gasto
# TAR-13: la corrida real, hasta 25 USD y varias horas. Antes de crear nada: la firma, la lista y las tres llaves.
# El pod vive como mucho lo que diga gpu.vida_max_h (10.5 h en la A100; 8 h en las demás) y se apaga solo.
# Al cerrar la primera escena proyecta con lo medido: si no caben las 10 horizontales, se detiene ahí (RF-35).
node tools/banco-video/bin/banco-video.ts corrida --gasto
# Si el conductor se cayó: limpia el pod anotado. Apagado, terminarlo (--terminar) lo decide el laboratorio.
node tools/banco-video/bin/banco-video.ts limpieza --gasto
# La facturación de RunPod llega atrasada: vuelve a conciliar el pod cuando se ponga al día (solo lee; ver src/conciliacion.ts).
node tools/banco-video/bin/banco-video.ts concilia --gasto
```

En código: `corre()` lleva la corrida (lista vigente → GPU Secure → vigilante → 39 tomas → limpieza → paquete ciego),
`revela()` y `armaInforme()` cierran, y `recalcula()` comprueba el informe.

## Pruebas

```bash
npm run prueba:tools -- banco-video
```

117 pruebas: la regla con casos que pasan y que no, y su sello; la conciliación con la facturación atrasada; rehacer fotogramas antes del gate 2; el candado de red; RF-39; el tope predictivo; la ceguera;
la revelación; el hilo; el informe recalculable; la limpieza con su sincronización y el vigilante en Python con un
`runpodctl` falso. El adaptador de RunPod contra las formas de la API v2; el servidor del pod contra el cliente real
(huella de cada archivo de pesos, fotograma aprobado, segundos de GPU con un `nvidia-smi` falso, «no cabe», un motor
que muere, lo que se puede borrar); el arranque del contenedor con el paquete real; la espera del conductor hasta
el pod listo; y el simulacro del vigilante con el arranque real y un `runpodctl` falso (que apague solo, y si no
apaga, que falle y el conductor lo apague y lo termine); y la corrida real sin encender nada (la vida del pod por GPU,
el vigilante sin los tokens, los plazos del conductor, y nada creado si falta una llave); la referencia que reintenta la
descarga y guarda la respuesta; el reloj del vigilante que vuelve a empezar al terminar la carga; los motores residentes
cuando la RAM alcanza (y uno a la vez cuando no); los pesos que bajan en paralelo con los entornos; y el corte temprano.
Tres de punta a punta, en tres procesos A2A: la corrida completa con fallos sembrados, lo que la
detiene (el tope, el orquestador muerto y los proveedores reales sin bandera) y el corte temprano tras la primera escena.
