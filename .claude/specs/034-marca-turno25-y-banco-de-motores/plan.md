# Plan 034 — Turno 25 como marca única y un banco de motores con la idea de Gradio

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que el goal
> `docs/goals/gradio-marca-turno25.md` dejó construido en `main` por el #294 (`741abd9c`, 2026-11-03), con las
> decisiones y su porqué tal como las cuentan el reporte del goal y la entrada del CDC del 2026-11-03 en
> `.claude/gobernanza/BITACORA-CDC.md`. Los commits de la rama que tocan el banco y la marca: `2b77e818`, `462d9be8` y `b58f0190` (2026-11-02).

## Módulos

| Pieza | Dónde | Cubre |
|---|---|---|
| Fuente de la marca | `.claude/design-systems/turno-25/tokens.json` (JSON propio, referencias `familia.tono` y `mezcla(a, b, t)`) | RF-1 |
| Doctrina del design system | `.claude/design-systems/turno-25/turno-25.md`, capturas en `images/`, fila en `.claude/design-systems/README.md` | RF-7, RF-10, RF-13, RF-14, RF-59, RF-60 |
| Generador | `scripts/marca/genera.mjs`, Node sin dependencias: escribe, `--comprueba` y `--contraste` (`npm run marca:genera`, `marca:comprueba`, `marca:contraste`) | RF-2 a RF-6 |
| Salidas generadas | `src/app/marca.generada.css` (variables de shadcn en `:root` y `.dark`, fuera de `@layer base`) y `src/shared/marca/tokens.generado.ts` (lo que lee `tailwind.config.ts`) | RF-2, RF-3, RF-4, RF-7 |
| Tema de la app | `src/app/layout.tsx` (fuentes con `next/font/local`, `lang="es"`), `src/app/fuentes/` (woff2 con su OFL), `src/app/globals.css` (sin tokens a mano; movimiento reducido), `tailwind.config.ts` (familias, curvas, duraciones, `hoverOnlyWhenSupported`) | RF-8, RF-12 |
| Bloque etiquetado y cifra | `src/shared/components/bloque-etiquetado.tsx` (`BloqueEtiquetado` neutro o `resultado`, `Cifra` mono y tabular) | RF-9, RF-10, RF-11 |
| Superficies migradas | acceso (`src/app/(auth)/login`, `signup`, `src/features/auth/components/formulario-cuenta.tsx`), capa del laboratorio (`src/shared/capa/marca-laboratorio.css`, acotada a `data-capa-ventana="laboratorio"`; acento de `productos/composiciones/laboratorio.json` a `#F26419`) | RF-15, RF-16 |
| Núcleo del banco | `tools/banco-motores/src/`: `esquema.ts` (esquema → bloques), `campos.ts` (imagen, audio y archivo en data URL), `ejecuta.ts` (dos barreras y cancelación), `api.ts` (`creaApi`, fail-closed), `casos.ts` (forma común de un caso), `peor-caso.ts` y `cli/peor-caso.ts` | RF-17 a RF-27, RF-29, RF-34, RF-43 a RF-45 |
| Pantalla del banco | `src/features/banco/components/` (`banco.tsx`, `bloques.tsx`, `tarjeta-caso.tsx`) | RF-28, RF-31, RF-33, RF-46 |
| Servidor del banco | `src/features/banco/services/servidor/`: `funciones.ts` (registro de los tres motores), `proceso.ts` (ejecutor que mata el grupo de procesos), `api.ts` (`bancoHabilitado`, `esDeEstaMaquina`) | RF-30, RF-32, RF-35 a RF-40 |
| Rutas | `src/app/(main)/laboratorio-banco/page.tsx`, `src/app/api/banco/route.ts` (GET), `src/app/api/banco/[id]/route.ts` (POST) | RF-18, RF-38 a RF-41 |
| Recorrido y ejemplos | `scripts/banco/recorrido.mjs` (navegador real, apunta toda petición fuera de localhost), `scripts/banco/genera-ejemplos.mjs` → `public/banco/ejemplos/` | RF-42 |
| Capturas y naranja | `scripts/marca/capturas.mjs` y `scripts/marca/proporcion-color.mjs` (este último se separó después, en `4272ca5a`, para `tools/landing-nicho`) | RF-13 |
| Revisores | `scripts/marca/revisa-interfaz.mjs` (línea base en `.claude/design-systems/turno-25/inventario-interfaz.json`) y `scripts/marca/revisa-voz.mjs` (`ALCANCE` de diez superficies) | RF-47 a RF-54 |
| Skills | `.claude/skills/humanizer/` y `.claude/skills/emil-design-eng/` (se cargan); `.claude/estante/emil-kowalski/` (diez, por ruta), cada uno con `LICENSE` y `ORIGEN.md` | RF-55 a RF-58 |

## Motores registrados

| Función | Motor | Adaptador |
|---|---|---|
| `ocr-tesseract` | Tesseract 5 con `spa` (Python) | `motorPorProceso` de `tools/extractor-documental`, con el `ejecuta` del banco inyectado |
| `codigo-gs1` | `leeCodigoDeProducto` de `tools/etiquetas-gs1` | TS puro, lo mismo que usa `/etiquetas` |
| `peor-caso` | `peorCaso` del propio banco | TS puro |

RapidOCR y faster-whisper no estaban instalados en la máquina y no se fingieron (reporte). Sin `TESSERACT_CMD` el
OCR responde «no medido».

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| Herramienta propia y Gradio fuera (RF-61) | Gradio apaga la analítica por configuración y un update puede volver a encenderla; su pantalla llama al `.py` directo y se salta las guardas del adaptador; suma un segundo runtime web y otro sistema de temas (goal §2, ronda 2) |
| Tokens en JSON propio, sin Style Dictionary | Un archivo legible que proyecta a dos runtimes; Style Dictionary sumaba una dependencia para dos salidas |
| Generador sin dependencias, con `--comprueba` | El patrón de la casa (`GEMINI.md`, diccionario GS1): fuente, proyección y comparación. Registrado en `generados` como `marca-turno25`, con banner explícito porque el CSS lo lleva en `/* */` |
| Las variables van fuera de `@layer base` | Tailwind v3 purga de ahí `.dark` sin error (`aprendizajes-stack`) |
| Fuentes del paquete de la guía con `next/font/local` | Cero peticiones a Google al construir y al servir |
| Núcleo en `tools/banco-motores`, pantalla en `src/features/banco` | La pantalla depende del design system de la app; un entry `./react` con un solo consumidor era YAGNI. Se declaró en el primer checkpoint y el laboratorio lo firmó |
| Esquema → bloques por `z.toJSONSchema` y `.meta({ bloque, unidad, title })` | El JSON Schema es estándar y es el mismo que publica la API |
| Ida y vuelta por JSON del esquema | Los objetos internos de Zod no son datos planos para React Server Components: daban 6 errores de consola |
| Fail-closed: `BANCO_LABORATORIO=1`, fuera de producción y Host local | El criterio con que se cerró el puente A2A (#210). El chequeo de Host se sumó porque `next dev` escucha en la red |
| Cancelar con un `ejecuta` propio que mata el grupo | El adaptador del extractor no recibe señal y el script de Python lanza a su vez a Tesseract: matar al padre dejaba vivo al nieto. Se inyecta por el punto que el extractor documenta; llevar la señal al extractor toca una herramienta empaquetada y va aparte |
| Las dos tarjetas de caso (etiquetas y pymes) a una | Eran la misma (54 y 52 líneas, goal §2); migrar solo una dejaba la duplicación a medias. Hoy es una de 60 líneas. La de `laboratorio-voz` tiene otra forma (paneles y veredicto) y no entró |
| Revisores con trinquete sobre lo heredado | Un rojo de 4000 hallazgos el primer día no lo arregla nadie: lo heredado (4276 colores literales) va al inventario con su motivo por módulo y no puede subir; lo nuevo, a cero |
| Lo comprobable de los skills a CLI, el juicio en el skill | Un CLI no cuesta contexto por sesión y un gate dispara siempre; un skill solo si el modelo se acuerda (goal §2, ronda 5) |
| Dos skills cargados, diez al estante, cinco fuera | Presupuesto de contexto: con todos, el `validate` quedaba en rojo. Los dos cargados suman 169 tokens |
| Huellas como `sha256:<hex>` en los `ORIGEN.md` | `audita:secretos` tomaba los 64 hex sueltos por un token; con el prefijo los reconoce como ancla pública |
| Marca blanca intacta | Soporte SAP está desplegado y los demás tienen identidad propia; migrarlos es decisión del laboratorio |

## Registros y gates que tocó

- `.claude/gates.json`: `revisa:interfaz` y `revisa:voz` en el perfil `validate`; artefacto `marca-turno25` en
  `generados`; `public/banco/ejemplos/**` en el grupo `fuera` (render de Chromium, no reproducible byte a byte).
- `inventario/activos.json`: `TPL-banco-motores`, `TPL-feature-banco` y `TPL-marca-turno25` (este cubre el generador y
  lo generado; el design system sigue en `TPL-design-systems`).
- `scripts/prueba-a2a.ts`: `/api/banco` y `/api/banco/[id]` en `RUTAS_FUERA_DEL_BRIDGE`.
- `src/features/banco/enchufe.json`: el módulo `banco` en la composición del laboratorio, efecto `lee`, sin freno.
- La proyección del CI (`.github/workflows/gates.yml`), regenerada con `npm run proyecta:gates -- --ci github`.

## Modelo de amenazas (C3)

No hay un documento de amenazas propio. Lo que existe es la **nota C3 de la superficie del banco**, dentro de la
entrada del CDC del 2026-11-03 en `.claude/gobernanza/BITACORA-CDC.md`, firmada con ella. Resumen:

| Pregunta | Respuesta de la nota |
|---|---|
| Qué expone | `GET /api/banco`, `POST /api/banco/<id>` y `/laboratorio-banco` |
| Quién llega | Solo una petición hecha en esta máquina con `BANCO_LABORATORIO=1`. Medido con curl: `localhost` y `127.0.0.1` dan 200; la IP de eth0, `10.255.255.254` y un `X-Forwarded-For` ajeno dan 404 |
| Qué entra | JSON validado por Zod; imágenes en data URL con MIME en lista cerrada y tope de 4 MB; cuerpo con tope de 8 MB |
| Qué ejecuta | Tesseract por `motorPorProceso` (temporal 0700 borrado siempre, errores sin stdout), el parser GS1 y el generador. Ningún comando lo elige quien llama |
| Lo que queda | Quien falsea el Host y `x-forwarded-for` desde la red pasa (medido: 200); la barrera es la red (WSL2 en NAT). Sin límite de peticiones por minuto. Sin sesión de la app |
| Para exponerlo | Auth de la app, límite de peticiones, revisión C3 completa y C4 |

La nota basta para un banco que solo vive en esta máquina. No es un C3 completo: exponerlo exige escribir uno.

## Pruebas y mediciones

- `tools/banco-motores/pruebas/banco.test.ts`: 12 pruebas, dentro de `npm run prueba:tools`. Dos siembras: un motor
  que devuelve basura no llega a la pantalla, y el `dist` del núcleo no importa React, Next ni Node. En verde el
  2026-12-25 en este worktree.
- `node scripts/marca/revisa-interfaz.mjs --prueba` (11 de 11 reglas) y `node scripts/marca/revisa-voz.mjs --prueba`
  (ocho familias y la columna «Sí» sin falsos positivos), corridos el 2026-12-25.
- `npm run marca:comprueba` (0 el 2026-12-25) y `npm run marca:contraste` (la tabla del RNF de contraste).
- `scripts/banco/recorrido.mjs` y `scripts/marca/capturas.mjs`: las capturas del goal salieron del árbol al release
  del repo en `7a938362` (2026-11-24); en `docs/goals/gradio-marca-turno25-capturas/` quedan los `medicion.json` de
  antes y después.
