# Plan 029 — Capa Arbrain

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que construyó el goal
> `docs/goals/capa-arbrain.md` el 2026-10-25 (commit `1f2c84b`, PR #283) y los cambios posteriores que lo tocan
> (`25617249` del 2026-10-28 y la skill del #302), con las decisiones y su porqué tal como las cuenta
> `docs/goals/capa-arbrain-evidencia/decisiones.md` (D1 a D17). Nada de aquí se decidió al redactar.

## Módulos

### La capa: `tools/capa/` → `@tu-scope/capa` 0.1.0 (activo `TPL-capa`)

| Subpath | Contenido | Dependencias | Cubre |
|---|---|---|---|
| `.` | Núcleo puro: `ranuras.ts`, `composicion.ts` (`compone`, `resuelveComposicion`), `enchufe.ts` (esquema del contrato), `intencion.ts` (`creaEnrutador`, umbral 0,5), `freno.ts` (`creaFreno`, vigencia 15 min, un uso), `memoria.ts` (`creaMemoria`, tope 64 KB), `primer-arranque.ts`, `conversacion.ts`, `voz.ts` (`decideRanuraVoz`, `ADAPTADORES_NUBE`), `resumen.ts` (`validaResumen`, `lineaDeAgenda`) | `zod` 4.6.1 exacto | RF-2 a RF-5, RF-16 a RF-30, RF-32 a RF-36, RF-64, RF-65 |
| `./almacenes/archivo` | Almacén de memoria en un JSON escrito por temporal y renombre | — | RF-26 |
| `./react` | `CapaProveedor`, `Ventana`, hilo, guía, ranura de voz (botón Modo conversación con `aria-pressed` y atajo `Alt+C`), almacén del navegador con prefijo `capa:<producto>:`, estilos propios con prefijo `capa-` | `react ^19` peer opcional | RF-1, RF-6, RF-31, RF-37 a RF-45 |

Procedencia: `upstream.lock.json` (etiqueta v0.2.10, commit, objeto de etiqueta, principal y llave, ruta y huella del
ancla con prefijo `sha256:`), `mapa.json` y `MAPA.md` (186 piezas: 21 adoptadas, 72 reimplementadas y 93 excluidas, 24
por ser solo personales y 8 por marca; 1918 de 1918 archivos de código de Arbrain cubiertos), `NOTICE` y
`LICENSE-FUENTE`. Cada archivo adoptado lleva en su cabecera de qué archivo y commit sale y qué se cambió.

### Herramientas del laboratorio: `scripts/capa/`

| Script | Qué hace | Cubre |
|---|---|---|
| `firma.mjs`, `pinea.mjs` | Verifica la etiqueta contra el ancla (`~/.config/arbrain/firmas-permitidas`) y escribe o comprueba el lock; todo consumidor del lock lo lee por aquí | RF-68 |
| `actualiza.mjs` + `lib/` | Trae las etiquetas a una cuarentena, promueve al espejo (`~/.cache/capa-arbrain/fuente`) solo las que verifican, diffea lo adoptado por nivel y sale con 0 `AL_DIA`, 1 `FALLA`, 2 `ENTORNO` o 3 `PARADO_EN_CDC` | RF-71 a RF-73 |
| `lee-cerebro.mjs` | Lee un espejo del cerebro en solo lectura (exit 1 si la lectura lo cambiara; 4 si no está) | RF-74 |
| `verifica-enchufes.mjs` | El gate del contrato de módulo: seis comprobaciones y diez siembras | RF-8 a RF-15 |
| `registra-enchufes.mjs` | Genera `src/shared/capa/enchufes.ts`, el registro que importa la app | RF-14 |
| `recorrido.ts`, `siembra-recorrido.ts` | Recorrido con Playwright de toda ruta dentro de la capa (`--solo <prefijo>`) | RF-5 |

### El montaje en la app

- `src/shared/capa/`: `capa-app.tsx`, `laboratorio.tsx`, `mesa.tsx`, `marca-laboratorio.css`, el registro generado
  `enchufes.ts` y los módulos que llenan ranuras (`modulos/calendario.tsx`, `modulos/voz.ts`).
- Grupos dentro de la capa: `src/app/(main)/`, `src/app/mesa/` y `src/app/(productos)/` (hoy `recepcion` y `agora`),
  cada uno con su `layout.tsx`. Fuera, con su motivo en `verifica-enchufes.mjs` (`FUERA`): `(auth)`, `(paciente)`,
  `vitrina` y la portada.
- Contratos: `src/features/*/enchufe.json` y `tools/{calendario,ejemplo-herramienta,extractor-documental}/enchufe.json`
  (23 al cerrar el goal, 34 el 2026-12-25).
- Composiciones: `productos/composiciones/*.json` (hoy `recepcion`, `soporte-sap`, `laboratorio`, `agora` y
  `estratega-360`), con funciones, módulos, dueños de ranura, memoria, modelo (`sin-llm`), motores de voz, marca,
  `datosSensibles` y el resumen permitido.

### Recepción (el producto de prueba)

`productos/recepcion.json` (plantilla v4), `productos/composiciones/recepcion.json`, `src/features/recepcion/`, la ruta
`/recepcion` y `/api/recepcion/resumen` (solo conteos `citas-hoy` y `citas-manana` y el enlace `mostrador`). Compone la
capa, `tools/calendario`, la voz local y `estudio-pymes` (entró en la recomposición, en lugar de
`crecimiento-demostrado`). Barbería ficticia con asistente propio; datos sintéticos.

### Voz

- `tools/dictado/servicio/openai.mjs`: `/v1/audio/transcriptions`, `/v1/audio/speech` y `GET /v1/models`, en
  `127.0.0.1` con Bearer; el motor local va primero y un adaptador apagado responde 400.
- Adaptadores de nube (Groq, LemonFox, ElevenLabs) apagados, probados contra un proveedor simulado y declarados «no
  medidos».
- El acuse lo elige el enrutador sin LLM de `tools/bucle-voz`; `src/shared/capa/modulos/voz.ts` monta la ranura.
- Medición: `scripts/centro-de-mando/mide.ts` con `CEREBRO_SIMULADO_MS` (se niega a medir un turno no simulado).

### La mesa del experto

Su contrato declara `soporte-sap.prueba-caso`, `explica-paso` y `ensenado`; la conversación va por la misma API de la
mesa (`/api/mesa/soporte-sap`), detrás de la misma identidad de Access, y guarda en su almacén. Probada con
`docker run`, identidad de prueba y red sin salida (`src/features/soporte-sap/mesa/pruebas/mesa-sin-salida.mjs`).

### El cerebro personal en contenedores: `infra/cerebro-personal/`

`Dockerfile`, `compose.yml`, `imagen/`, `job/` (sincronización, unión por registro, política del centro, regeneración
de la vista del día, resúmenes y su lista `resumenes-permitidos.json`), `cloudflared/` y `prueba.mjs`. El detalle y la
tabla de superficies están en `docs/CEREBRO-PERSONAL.md`.

### La skill

`.claude/skills/actualizar-capa/SKILL.md`: corre `actualiza.mjs`, lee su código de salida, enseña el diff de lo
adoptado y se detiene en el CDC. Tiene contrato de capa A en `golden-sets/contratos.json`.

## Decisiones de diseño (y su porqué)

| Decisión | Por qué |
|---|---|
| Activo base con núcleo sin React, Next ni Supabase y la interfaz en `./react` (D1) | El contrato de herramienta y la constitución |
| Estilos propios con prefijo `capa-`, no un sexto design system ni Tailwind 4 (D2) | La capa no puede depender del Tailwind del consumidor; Tailwind 4 es un CDC |
| Reimplementar patrones, no copiar código (D3) | Arbrain saca versiones a diario: copiar tal cual garantiza divergir en días |
| El contrato de módulo es un dato junto a cada activo, con verificador y registro generado (D4, D5) | Lo que intercambia módulos es un dato; un control solo escrito no dispara |
| Intención léxica sin LLM, que dice «no sé» o pregunta entre dos (D6) | El HECHO no lleva LLM; un modelo se inyecta por C8 |
| El freno de Arbrain tal cual: cita y clic humano (D7) | Relajarlo para el teclado abriría la confirmación por voz |
| Memoria por inquilino con almacén inyectado (D8) | Cada producto decide dónde vive; la mesa ya tenía su almacén gobernado |
| Instancias en contenedores: relevo simulado, unión con `merge-tree` fuera del árbol, centro bare con hook de política y un validador propio de Access (D9) | Sin VPS, Tailscale ni Cloudflare; `cloudflared` da `OK` a una regla sin Access |
| Resumen como esquema cerrado y lista de productos permitidos en el VPS (D10) | Cerebro personal ≠ cerebro de producto, no firmable |
| Actualizar con un script determinista más una skill (D11) | El precedente de `update-sf`: un agente no decide subir de versión |
| `lee-cerebro` en `scripts/`, no en el paquete (D12) | Así ningún producto puede importarlo |
| Voz: acuse propio, enchufe de OpenAI, nube apagada, voz del dispositivo solo si es local (D13) | El audio no sale por defecto; Chrome manda el audio a Google |
| La mesa sin voz, conversación sin modelo (D14) | 1 GiB no cabe Parakeet y la nube no se enciende con datos sensibles |
| El producto de prueba es Recepción (D15) | Dos módulos reales, locales y sin LLM, con pantalla dentro de la capa |
| `/buzon/[pyme]` como brecha (D16, decidida por el laboratorio) | Recorrerla pide migraciones aplicadas, y el goal las prohíbe |
| `prueba:instancias` en el padrón, inactivo con motivo (D17) | Necesita Docker y ~350 MB; su ausencia tiene que verse |
| La ventana pinta la pieza del módulo dueño de explorador y conversación (`25617249`) | Ágora la necesitó; con eso la capa queda sin diff al intercambiar el plan |

## Gates

- `verifica:enchufes`: activo en `validate`, menos de un segundo, sin red.
- `prueba:instancias`: inactivo, con `motivo` (Docker, ~350 MB) y lo que falta (un perfil con Docker).
- `capa-registro-de-enchufes` en `generados`, comparado por `verifica:enchufes`.
- `/api/recepcion/resumen` declarada en `RUTAS_FUERA_DEL_BRIDGE` (`scripts/prueba-a2a.ts`).

## Modelo de amenazas (C3)

Hay uno, **firmado el 2026-10-26 con alcance solo para los contenedores**:
`docs/goals/capa-arbrain-propuestas/c3-instancias.md`, con su tabla de superficies en `docs/CEREBRO-PERSONAL.md`
§Superficies. Cubre siete activos y doce amenazas: la web del VPS expuesta, un nodo ajeno en el centro, un lado que
pisa al otro, versiones mezcladas, el job que toca lo que no es cerebro, datos de terceros en el cerebro (no firmable),
texto colado en el resumen, un resumen falso, el VPS de un tercero, una versión no firmada, las rutas nuevas de la app
(la amenaza 11: el servicio de dictado gana `/v1/audio/*` y `/v1/models`) y la voz en la nube sin gobierno. Brechas que
declara: el relevo de la demo no cifra ni da identidad por nodo; el validador mira el YAML, no la política del panel;
la lectura de conteos no lleva autenticación en local. **Encender lo real pide otra revisión.** La mesa alojada la
cubre su propio C3 (revisión 11 de la AISIA de Soporte SAP). La capa como librería no abre superficies propias.

## Pruebas

- `tools/capa/pruebas/` (`nucleo`, `interfaz`, `conversacion-y-memoria`, `actualiza-capa`, `lee-cerebro`): 33 al
  cerrar el goal y 36 el 2026-12-25, contra `dist/`.
- `npm run empaqueta capa`: tres subpaths en un proyecto limpio; `./react` sin probar ahí por falta del peer (R20).
- `node scripts/capa/verifica-enchufes.mjs`: N/N y diez siembras.
- `node infra/cerebro-personal/prueba.mjs` (con Docker) y `node --test infra/cerebro-personal/job/resumenes.test.mjs`.
- `node scripts/recepcion/capturas.ts` (11 pasos y la recomposición) y `node scripts/capa/recorrido.ts`.
- Voz: `npm run prueba:tools -- voz dictado bucle-voz` (362 pruebas al cerrar) y `mide.ts`.
