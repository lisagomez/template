# Origen (material propio, en el estante)

- **Autor**: el laboratorio. Material propio, así que no lleva licencia aparte.
- **De dónde llegó**: `god-animation.zip`, en Descargas, con los archivos fechados el 2026-09-26
  (`sha256:9f320eba102e954ac9e92fcea22b3b71ec5a5924f1bc1b56ccd8459d08a18781`).
- **Entró al estante**: 2026-11-15, por decisión del laboratorio en vez de `.claude/skills/`.
- **Revisado antes de entrar**: se leyeron los diez archivos del zip. No traen instrucciones para el agente ajenas al
  oficio, no usan red ni credenciales, y los dos scripts solo llaman a `ffmpeg`, `ffprobe` y `librosa` sobre el video
  que se les pasa.

ESTANTE: fuera de `.claude/skills/`, así que no cuesta contexto por sesión, no se dispara sola y `/god-animation` no
existe como comando. Se lee por ruta cuando el laboratorio la nombra («usa god-animation»). Pasarla a `.claude/skills/`
es un CDC (C1) y tiene que caber en el presupuesto de contexto. Medido el 2026-11-15: la `description` son unos
148 tokens, y lo fijo de cada sesión pasaría de 12033 a unos 12181 de 12500 (del 96 % al 97,5 %).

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

## Lo que queda abierto

- **La skill nombra `edicion-de-video`**, que no existe en este repo: el límite que marca sigue valiendo, pero
  la referencia no lleva a ninguna parte.
- **La carpeta de trabajo `practicas/<fecha>-<slug>/`** caería en la raíz del repo, y `.gitignore` no excluye los MP4.
  Antes de la primera práctica conviene decidir dónde va y que los videos no entren a git.

## Archivos como quedaron

| Archivo | sha256 |
|---|---|
| `SKILL.md` | `sha256:e29b28551d5b9da2c3c82c54cca89197fce1e061e28105adcca307c132ec88a1` |
| `estilos/cinematico.md` | `sha256:6b22c90f59b333e4ae52e20fb93e8aec107434e03d62fdb7f7a4994f61aa6324` |
| `estilos/motion.md` | `sha256:6569b1452285d79f6373462929dc3d88de0f6139a163e5756befb8498bee7e63` |
| `references/galeria.md` | `sha256:ad5bab9f6760674d62e7a77fbd49bf1224aa9dfa694295146d0aa3f2e6f07628` |
| `references/invocacion.md` | `sha256:fbdc3420bdbb4eb3f5f0aa89b3accf1270dac3a2993327854d7f7f354c2fcf8e` |
| `references/oficio.md` | `sha256:21337de7323f8cbad59ee8c400fdfca36e7e94edf1ff9f0afd9edbb989a729dc` |
| `scripts/hoja.sh` | `sha256:1af8952d70aaa05d7a26bdb2926e62448a983aa822407f1dc4bf6df0733d5390` |
| `scripts/sincronia.py` | `sha256:22c224f02b1c1b06daef05926f3a0295c03e204cfc265c0fb348a012e050c818` |

Los siete archivos que no cambiaron son idénticos, byte a byte, a los del zip.
