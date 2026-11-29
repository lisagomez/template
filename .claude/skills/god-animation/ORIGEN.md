# Origen (material propio)

- **Autor**: el laboratorio. Material propio, así que no lleva licencia aparte.
- **De dónde llegó**: `god-animation.zip`, en Descargas, con los archivos fechados el 2026-09-26
  (`sha256:9f320eba102e954ac9e92fcea22b3b71ec5a5924f1bc1b56ccd8459d08a18781`).
- **Entró al estante**: 2026-11-15, por decisión del laboratorio en vez de `.claude/skills/`.
- **Pasó a `.claude/skills/`**: propuesta del 2026-11-29, por CDC (C1); la firma está en la bitácora.
- **Revisado antes de entrar**: se leyeron los diez archivos del zip. No traen instrucciones para el agente ajenas al
  oficio, no usan red ni credenciales, y los dos scripts solo llaman a `ffmpeg`, `ffprobe` y `librosa` sobre el video
  que se les pasa.

Del 2026-11-15 al 2026-11-29 vivió en `.claude/estante/`: sin coste por sesión, sin dispararse sola y sin
`/god-animation`. Desde el CDC que la instala carga como las demás. Medido el 2026-11-29 sobre `eb3271a4`: lo fijo de
cada sesión pasa de 11838 a 11993 tokens de 12500 (del 95 % al 96 %); las descripciones, de 4331 a 4486.

## Lo que cambió respecto al zip

El laboratorio decidió sacar la bitácora de la skill. Como venía, el ciclo de trabajo le pedía al agente escribir en
sus propios archivos después de cada práctica, y aquí editar una skill es un CDC.

1. **`references/practicas.md` → `docs/animacion/practicas.md`.** Se registra sin CDC. Sus rutas a `scripts/` se
   ajustaron a la nueva ubicación, y su regla de promoción ahora dice «se propone» en vez de «sube».
2. **`SKILL.md`, dos pasajes**: el enlace de «Memoria viva» y el paso 5 («Registrar»). Las lecciones y los prompts que
   suban a `oficio.md` o `invocacion.md` se proponen y entran juntos por CDC.
3. **`README-PAQUETE.md` no se copió.** Era la nota de instalación del paquete y mandaba descomprimir dentro de
   `.claude/skills/`. Un agente que la leyera aquí se saltaría el CDC.

Originales del zip, para comparar:

| Archivo del zip | sha256 |
|---|---|
| `SKILL.md` | `sha256:2584b5cd0cf990d2a47d1f3a2678e5d6bd4a30384ef7645acff0604866f2736d` |
| `README-PAQUETE.md` | `sha256:5aa84a00f00967547a03ebf7d34a529bdc2094cd797f70706c12e20c5a389483` |
| `references/practicas.md` | `sha256:2cc785e3854f0ede32c446a04dff2de1fd22d0db2e2e603c9b52a304209554c8` |

## Para correr los scripts en esta máquina

`hoja.sh` solo pide `ffmpeg`. `sincronia.py` pide además `numpy` y `librosa`, y como el Python del sistema no admite
paquetes globales viven en un entorno virtual fuera del repo: `~/.venvs/god-animation` (numpy 2.5.4, librosa 1.0.1; las
versiones exactas de los 26 paquetes, en `requisitos-fijados.txt` a su lado). Se lanza con
`~/.venvs/god-animation/bin/python sincronia.py <video>`; con `python3` a secas falla. Los dos scripts se probaron el
2026-11-15 con un video sintético de cortes cada segundo y un golpe en cada uno: 11 cortes, golpe a +34 ms del corte.

## Lo que cambió al instalarla (2026-11-29)

Cerró los dos puntos que quedaban abiertos en el estante:

- **`edicion-de-video` ya no se nombra.** No existe en este repo, y una `description` que carga en cada sesión no
  puede mandar a una skill que no está. Queda el límite: «NO: editar grabaciones reales».
- **Las prácticas y las referencias van fuera del repo**: `~/animacion/practicas/<fecha>-<slug>/` y
  `~/animacion/referencias/` (como `~/.documental` del estudio documental). En la raíz, los MP4 entrarían a git.
  `.gitignore` no se tocó. La bitácora sigue en `docs/animacion/practicas.md`.
- **El paso 3 nombra el entorno virtual**: con `python3` a secas `sincronia.py` falla, y eso solo lo decía este archivo.
- **Contrato de capa A** en `contratos.json`: la bitácora fuera de la skill, «se propone», «editar la skill es un CDC»,
  las prácticas fuera del repo, y prohibido volver a la nota de descomprimir.

## Archivos como quedaron

| Archivo | sha256 |
|---|---|
| `SKILL.md` | `sha256:0e518c4f4ece4176384ed47d1b6a13909c9bdafc765b69062c7c992889e23f92` |
| `estilos/cinematico.md` | `sha256:6b22c90f59b333e4ae52e20fb93e8aec107434e03d62fdb7f7a4994f61aa6324` |
| `estilos/motion.md` | `sha256:6569b1452285d79f6373462929dc3d88de0f6139a163e5756befb8498bee7e63` |
| `references/galeria.md` | `sha256:4bc5bc9603c11303a59ee6d2edc0ce2e6fffbed63ceec6cbe19114bf9e99d93e` |
| `references/invocacion.md` | `sha256:fbdc3420bdbb4eb3f5f0aa89b3accf1270dac3a2993327854d7f7f354c2fcf8e` |
| `references/oficio.md` | `sha256:21337de7323f8cbad59ee8c400fdfca36e7e94edf1ff9f0afd9edbb989a729dc` |
| `scripts/hoja.sh` | `sha256:1af8952d70aaa05d7a26bdb2926e62448a983aa822407f1dc4bf6df0733d5390` |
| `scripts/sincronia.py` | `sha256:22c224f02b1c1b06daef05926f3a0295c03e204cfc265c0fb348a012e050c818` |

Al instalarla cambiaron `SKILL.md` y `references/galeria.md`; los seis que no se tocaron siguen idénticos, byte a byte,
a los del zip (los del estante, en el historial de git).
