# PRP-019: La prueba de motores de video, medida y a ciegas

> **Estado**: APROBADO en el gate 1 por el laboratorio el 2026-11-26, con D-1 a D-10 según sus propuestas. La firma
> está citada en `.claude/specs/018-motores-de-video/tareas.md` (TAR-7); faltan las llaves. Tramo A del goal `docs/goals/motores-de-video.md`, ejecutado en
> seco el 2026-11-21 en la rama `prod_video_a2a`, sobre `main` @ db48ea3. US$0 gastados.
> **Fecha**: 2026-11-21
> **Proyecto**: template · `tools/banco-video` (nuevo, 0.1.0) y `tools/trio` (0.1.0 → 0.2.0)
> **Spec**: `.claude/specs/018-motores-de-video/spec.md`, que cierra el QUÉ y el fuera de alcance; este PRP no la reescribe.
> Plan técnico con sus fuentes: `.claude/specs/018-motores-de-video/plan.md`.
> **CDC aplicable**: **no**. No cambia modelo, skill, prompt, plantilla, `settings.json`, `.mcp.json`, `.claude/gates.json`
> ni la imagen de un agente: es una herramienta nueva, que `prueba:tools` ya descubre sola, y una versión nueva del trío.
> **Pasa a ser CDC**: adoptar un motor en el generador de tomas (RF-37), instalar `runpodctl` u otro CLI en esta máquina,
> registrar el banco en el padrón de gates o exponer el departamento fuera de `127.0.0.1`.

---

## Objetivo

La primera medición honesta del generador de tomas. Mide cuánto cuesta y cuánto tarda un minuto de video terminado con
Wan 2.2 y con LTX-2.5, en la misma GPU de RunPod Secure Cloud, frente a una referencia cerrada de Workers AI. Los clips los
califica el laboratorio a ciegas, y recomienda una regla sellada antes de ver ninguno.

## Por Qué

| Problema | Solución |
|----------|----------|
| No se sabe cuánta GPU cuesta un clip ni cuánto les falta a los abiertos frente a uno cerrado: hoy es «desconocido» | 39 tomas medidas en igualdad de condiciones, con cada cifra recalculable desde el registro y el libro |
| El tope del trío 0.1.0 solo miraba lo gastado: un clip caro lo cruzaba | Trío 0.2.0: el tope predice con el clip anterior del mismo motor (RF-22) |
| En el trío, un transitorio no gasta intento: la tasa de fallos saldría baja | El motor del banco cuenta todo error del proveedor como fallido (RF-16, RF-19) |
| Una GPU olvidada encendida es dinero que corre | Vigilante dentro del pod: apaga sin depender de esta máquina (RF-23) |
| Si el evaluador sabe qué motor hizo cada clip, la marca decide | Paquete ciego verificado y correspondencia sellada fuera de la vista (RF-25 a RF-28) |

**Valor de negocio**: las cifras para decidir si el generador de tomas usa un motor abierto, y después si rentar o comprar
GPU, sin volver a medir. El banco queda para la siguiente corrida: otro motor es una entrada en `config/motores.json`.

## Qué

Lo cierra la spec 018: RF-1 a RF-40, sus casos límite y su «Fuera de alcance» (no adopta, no publica, no decide entre
rentar y comprar).

### Criterios de Éxito

Los de la spec, en «Criterios de finalización», recorridos por tramos (ver Blueprint). Este tramo A deja:

- [x] La spec registrada como 018 y `verifica:specs` en verde.
- [x] La regla RF-32 a RF-35 en código, probada y sellada: `sha256:54a7dc8292a6eb70705b5bd08f027616b3adb6ddcb5347036090b91daf32e043`.
- [x] Las 10 escenas sintéticas con su declaración RF-2 y las 3 verticales (e01, e02 y e05).
- [x] El banco probado contra simulados en tres procesos A2A, con las siembras cazadas.
- [x] El gate 1 firmado por el laboratorio (2026-11-26; firma en `tareas.md`, TAR-7).

### Comportamiento Esperado

1. El laboratorio firma el gate 1.
2. **Tramo B.** El banco encarga la lista: 13 fotogramas de `@cf/leonardo/lucid-origin` vía AI Gateway. El Supervisor
   mide resoluciones y declaraciones, y la lista espera a una persona.
3. El laboratorio aprueba la lista por escrito (gate 2), y su huella queda aprobada en el trío.
4. **Tramo C.** El conductor:
   - comprueba la lista vigente;
   - enciende la H100 NVL en Secure Cloud y exige el latido del vigilante;
   - hace un simulacro del apagado;
   - monta los motores y corre las 39 tomas en orden (RF-12), cada una con su `task_id`;
   - trae cada clip con su huella y se detiene antes de pasar de 25 USD;
   - limpia lo verificado y entrega el paquete ciego.
5. El laboratorio califica.
6. **Tramo D.** El banco revela solo si todo está calificado, aplica la regla sellada, concilia con la facturación,
   escribe el informe RF-36 y lo recalcula.

---

## Contexto

### Referencias

- `.claude/specs/018-motores-de-video/spec.md` (el QUÉ) y `plan.md` (las elecciones, con sus fuentes).
- `docs/goals/motores-de-video.md` y su grafo: los tramos, las decisiones del laboratorio del 2026-11-19 y los lazos.
- `tools/trio/README.md`: el trío y su 0.2.0. `tools/banco-video/README.md`: el banco.
- `BUSINESS_LOGIC.md`: el producto de medios no tiene contrato de negocio propio todavía. Esta prueba no toca tablas ni
  datos de clientes (§4) y no agrega una feature al producto (§7).

### Arquitectura

```
tools/banco-video/
├── config/      escenas.json · motores.json · sello-regla.json
├── reglas/      las del Supervisor: prueba-video.json · prueba-video-lista.json
├── src/
│   ├── trio/          departamentos de prueba, motor del Ejecutor y chequeos del Supervisor
│   ├── proveedores/   RunPod, Workers AI, pod (reales, con candado) · simulados (127.0.0.1)
│   ├── corrida.ts     el conductor, FUERA del trío: lista vigente → GPU → tomas → limpieza → ciego
│   ├── regla.ts       LA regla, sellada; no importa nada
│   └── registro · tope · medicion · ciego · revela · informe · hilo · estado · limpieza
├── servicios/   los tres procesos A2A del trío
├── pod/         vigilante.py (corre dentro del pod)
└── bin/         banco-video: estado · sello · escenas · en-seco
```

### Modelo de datos

Sin base de datos de producto. El estado del trío va en PGlite local, el de la corrida en archivos de solo anexar
(`registro.jsonl`, `gasto.jsonl`, `encargos.jsonl`) y los clips en disco, todo fuera del repo en `~/.banco-video/<corrida>`.
No entra al inventario de respaldo: los clips son material de prueba sintético, y el registro y la trayectoria (tramo D)
son lo que se conserva.

---

## Gobernanza

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

- **Activos que toca**:
  - **la llave de RunPod**: quien la tenga renta GPU a cuenta del laboratorio;
  - **el token de Cloudflare**: gasto en Workers AI y lectura de los registros de AI Gateway;
  - **el token de Hugging Face**: lectura del repo restringido de LTX-2.5;
  - **el token del servidor del pod**: lanzar clips (gasto de GPU) y listar o borrar archivos del pod;
  - **la correspondencia sellada**: si se ve, la ceguera ya no vale;
  - **la regla sellada**: si cambia, la recomendación se acomoda;
  - **los clips locales**.
- **Fronteras que cruza**:
  1. esta máquina → API de RunPod (HTTPS);
  2. esta máquina → servidor del pod, por el proxy público de RunPod (HTTPS, token *bearer*);
  3. esta máquina → Cloudflare (Workers AI y AI Gateway);
  4. Cloudflare → ByteDance, por la referencia;
  5. el pod → Hugging Face, GitHub y PyPI, para bajar pesos y código;
  6. el trío, dentro de `127.0.0.1`.

  Lo que entra de fuera y no es de confianza: los videos y las respuestas de los proveedores, con sus costos y tiempos.
- **Atacante relevante**:
  - **O4 · denial-of-wallet** (el principal: una llave filtrada, un pod olvidado, un bucle de reintentos). Controles:
    - tope de 25 USD que predice, desde el primer centavo;
    - un solo reintento por toma;
    - vigilante en el pod (10 min sin clip, 45 min de clip colgado, 8 h de vida);
    - limpieza con inventario 0 y 0, y comprobación a las 24 h;
    - **saldo de RunPod de unos 30 USD como tope fuera del software** (D-9);
    - llaves con **alcance mínimo**: RunPod con `pods:write`, `billing:read` y `volumes:write`, y la de Cloudflare solo
      para Workers AI y AI Gateway de esa cuenta;
      - **Lo creado el 2026-11-26 es más estrecho.** RunPod: Pods Read/Write; Volumes, Billing y Catalog solo Read.
        Volumes queda en lectura porque el banco solo lista volúmenes. Catalog es metadato público. GraphQL, nada:
        la consulta de disponibilidad de `gpuTypes` pasa a la API REST en el tramo C.
      - El alcance se comprobó en lectura: plantillas da 403 y GraphQL 401. El detalle está en `tareas.md`, TAR-7.
    - el laboratorio las revoca al cerrar el tramo D.
  - **O5 · cadena de suministro**. Controles:
    - el código de los motores, fijado por commit;
    - los pesos, por revisión de Hugging Face y con la SHA-256 de cada archivo medida en el pod (RF-10);
    - la imagen del pod, por digest;
    - el SDK de A2A, fijado.

    **Brecha abierta a propósito**: las dependencias transitivas de PyPI en el pod se fijan por versión, no por hash.
    Afectaría a clips sintéticos en un pod desechable, sin llave del laboratorio adentro.
  - **O2 · evidencia falsa**. Controles:
    - el Supervisor mide cada clip él mismo, con `ffprobe`;
    - cada clip se trae con su huella;
    - el costo por clip se concilia con la facturación del pod;
    - el costo de la referencia sale del registro de AI Gateway o queda desconocido, nunca una estimación con cara de
      cobro.
  - **O6 · compromiso de un proveedor**: vería escenas sintéticas del laboratorio, sin datos de terceros. Impacto bajo, y
    aceptado por la spec al declararlo en C4.
  - **O1 · inyección**: las descripciones son del laboratorio; las salidas son videos, que no se leen como instrucciones;
    el trío no escucha fuera de `127.0.0.1`. El servidor del pod es público por el proxy: exige un token de un solo uso
    por corrida (32 bytes al azar) y no tiene otras rutas.
- **Las llaves, en concreto**:
  - **RunPod**: la usa solo el conductor en esta máquina. **No viaja al pod**: el vigilante usa la llave acotada al pod que
    RunPod inyecta (`RUNPOD_API_KEY`, `RUNPOD_POD_ID`).
  - **Hugging Face (D-3)**: **sí viaja al pod**, en su entorno, para bajar LTX-2.5. Es de solo lectura y se revoca al
    terminar.
  - **El token del pod**: se genera por corrida y va en el entorno del pod.
  - **Cloudflare**: no sale de esta máquina.
  - Todas se guardan con `read -rsp` en archivos 0600 que solo se nombran por ruta, nunca en el chat, en un registro ni en
    un commit.
- **La ceguera**: la correspondencia va en un directorio aparte, en un archivo 0600; en la sesión solo su huella. Ningún
  comando la lee antes de que la plantilla esté completa. **Brecha declarada**: el agente tiene el disco a su alcance; lo
  que lo impide es que ningún comando la lea y la regla de no abrirla, no un permiso del sistema.
- **AI Gateway** no guarda el cuerpo de las llamadas (`cf-aig-collect-log-payload: false`): conserva tiempo, estado y
  costo.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

La resuelve la spec («Impacto sobre terceros»): con la prueba funcionando bien no daña a nadie fuera del laboratorio.
Las escenas son sintéticas, sin personas, marcas, lugares ni voces de terceros (RF-2), se aprueban antes de salir (RF-3)
y no se publica nada (RF-40). Lo que sale del perímetro está declarado allí.

Este PRP añade dos cosas:

- el token de Hugging Face viaja a RunPod;
- e06 lleva manos genéricas sintéticas, sin rostro ni rasgos, para medir deformaciones. El laboratorio la revisa en el
  gate 1.

---

## Costo estimado y si alcanzan 25 USD

Las tarifas son las publicadas el 2026-11-21. **Ninguna cifra de tiempo está medida**: los autores de Wan publican su
tabla de eficiencia como imagen, sin cifras legibles, y LTX no da tiempos en H100 a 720p. Lo que va «supuesto» es eso,
un supuesto.

| Partida | Cálculo | USD |
|---|---|---|
| Fotogramas (13, tramo B) | ≤ 6 teselas × 0.006996 + 40 pasos × 0.000132 ≈ 0.047 cada uno | ≤ 0.65 |
| Referencia (13 clips) | 5 s × 0.020592 = 0.103 cada uno | 1.34 |
| Pod sin clip | arranque, ~140 GB de pesos, entornos, simulacro, 13 cambios de motor y esperas a la referencia: **supuesto 1.25 h** × 3.19 | ≈ 4.00 |
| Almacenamiento | volumen de ~250 GB unas 10 h (0.10 USD/GB/mes encendido) | ≈ 0.35 |
| LTX-2.5 destilado (13 + 1 reintento) | **supuesto 3 min por clip** × 3.19/60 = 0.16 cada uno | ≈ 2.23 |
| **Subtotal sin Wan** | | **≈ 8.57** |
| Wan 2.2 I2V-A14B (13 + 1 reintento) | lo que quede: (25 − 8.57) / 14 | ≤ 1.17 cada uno |

**Lo que cuesta un clip de Wan, por cada minuto que tarde en la H100 NVL: 0.053 USD.**

| Si un clip de Wan tarda… | Por clip | Total de la prueba | ¿Las 39 tomas? |
|---|---|---|---|
| 10 min | 0.53 | ≈ 16.0 | sí |
| 20 min | 1.06 | ≈ 23.4 | sí, justo |
| 22 min | 1.17 | ≈ 25.0 | el límite |
| 30 min | 1.60 | > 25 | no: RF-22 se detiene en las verticales |
| 45 min | 2.39 | > 25 | no: tampoco completa las 10 horizontales, y RF-35 deja la prueba **sin recomendación** |

Para completar las 10 horizontales con sus 11 clips de Wan (10 más un reintento), el límite está cerca de 30 min por clip.
La primera escena da la cifra real. El tope se detiene antes del clip que lo cruzaría, y así lo probó la corrida en seco.

---

## Blueprint (Assembly Line)

### Fase 1 (tramo A): en seco — **hecha**
**Objetivo**: la spec 018, el plan, la regla sellada, las escenas y el banco probado contra simulados.
**Validación**: `verifica:specs`, `npm run prueba:tools -- banco-video trio` y `taskset -c 0-3 npm run validate` después
del commit.

### Fase 2 (tramo B): fotogramas
**Objetivo**: los 13 fotogramas, la lista completa y su huella esperando el gate 2.
**Validación**:
- verificar contra la API real la ruta de Workers AI, la forma de la respuesta y que `@cf/leonardo/lucid-origin` lo aloja
  Cloudflare (TAR-8);
- cada llamada, en el registro de AI Gateway;
- el libro abierto con su total.

### Fase 3 (tramo C): la corrida
**Objetivo**: las 39 tomas medidas, traídas con su huella, RunPod limpio y el paquete ciego entregado.
**Validación**:
- verificar RunPod REST v2 campo por campo con lecturas que no cobran;
- el servidor del banco en el pod (TAR-11), sobre una imagen fijada por digest;
- simulacro del vigilante: con un umbral de 60 s, el pod pasa solo a `EXITED` antes de bajar pesos;
- comprobación de limpieza a las 24 h, de solo lectura, que se borra sola.

### Fase 4 (tramo D): revelar
**Objetivo**: el informe RF-36, recalculado, con la recomendación de la regla sellada o la marca de incompleto, y la
trayectoria de la corrida.
**Validación**: `recalcula()` vacío, `verifica:trayectorias` y `validate` en verde.

---

## Paquete del gate 1 (lo que firma el laboratorio)

1. **El plan**: este PRP y `.claude/specs/018-motores-de-video/plan.md`, con las dudas D-1 a D-10 decididas.
2. **Las escenas**: las 10 de `tools/banco-video/config/escenas.json`, con su declaración RF-2. Verticales: e01, e02 y
   e05. Se pueden leer con `node tools/banco-video/bin/banco-video.ts escenas`.
3. **El gasto**: autorización de hasta **25 USD para toda la prueba**, fotogramas incluidos. El tope no se negocia en
   caliente.
4. **La regla sellada**: `sha256:54a7dc8292a6eb70705b5bd08f027616b3adb6ddcb5347036090b91daf32e043`, con la lectura de D-5.
5. **Las llaves**, que el laboratorio escribe en una terminal WSL aparte. El agente solo confirma presencia y largo:

   ```bash
   read -rsp 'Pega la llave y pulsa Enter: ' T && umask 077 && mkdir -p ~/.banco-video/llaves && printf '%s' "$T" > ~/.banco-video/llaves/<archivo>; unset T
   ```

   - `runpod`: llave de RunPod con el alcance mínimo de arriba. Se necesita en el tramo C.
   - `cloudflare`: token de Workers AI y AI Gateway. Se necesita en el tramo B, junto con el `account_id` y el nombre del
     gateway, que no son secretos.
   - `huggingface`: token de solo lectura, después de aceptar la licencia de LTX-2.5. Se necesita en el tramo C.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

### 2026-11-26: el modelo de imagen no respeta todos los «no» de la descripción
- **Error**: tres fotogramas de 13 salieron con lo que su descripción excluía (joyas, grabados y un texto que parecía
  una marca), aunque el `prompt` lo decía. El Supervisor mide resolución y huella, no el contenido, y los dio por
  buenos.
- **Fix**: revisar cada fotograma a resolución completa antes de pedir el gate 2. Para rehacer, `--rehace` cambia la
  semilla, porque con la misma semilla el banco volvería a pedir la misma imagen, y copia los demás con su huella.
- **Aplicar en**: toda lista que vaya a una persona. Que el Supervisor la apruebe no significa que se pueda aprobar.

### 2026-11-21: una prueba que esperaba «limpio» cuando lo correcto era «conservado»
- **Error**: en la corrida en seco con la caída sembrada, la limpieza no quedó limpia y la prueba lo marcó en rojo. El
  pod había terminado ese clip, pero nunca se trajo.
- **Fix**: el banco estaba bien: conservó el clip, apagó el pod sin terminarlo y lo nombró. Se cambió la prueba para que
  exija eso, y quedó como duda D-6.
- **Aplicar en**: toda limpieza de nube. Que algo «no quede limpio» puede ser la protección funcionando.

### 2026-11-21: un dry-run no es un fallo del proveedor
- **Error**: el motor atrapaba todo error como intento fallido, y un `SinPermisoDeGasto` se habría contado como fallo.
  Además, el adaptador leía la llave antes de toparse con el candado.
- **Fix**: `red.exige()` al principio de cada operación, antes de leer una llave. El dry-run sube y detiene la corrida.
- **Aplicar en**: todo candado de gasto. Tiene que ir antes de leer el secreto, no solo antes de llamar.

---

## Gotchas

- [ ] El proxy de RunPod corta a los 100 s: el servidor del pod es asíncrono (lanzar, sondear, traer).
- [ ] Terminar un pod borra su volumen con los clips: el vigilante **apaga**, y solo se termina con todo verificado aquí.
- [ ] LTX-2.5: acceso restringido en Hugging Face, dimensiones divisibles por 32 y audio en la salida.
- [ ] AI Gateway calcula el costo por tokens: para video puede no informarlo, y entonces es desconocido. La conciliación
  con la facturación de Cloudflare va en el tramo D.
- [ ] `@cf/bytedance/stable-diffusion-xl-lightning` quedó en desuso el 2026-11-20.
- [ ] Los permisos de la llave acotada que RunPod inyecta al pod no están documentados: por eso el simulacro.
- [ ] La licencia LTX-2.x se enmendó el 2026-11-11: hay que releerla el día de la corrida.

## Anti-Patrones

- Estimar un costo y presentarlo como cobrado. El libro dice el origen de cada costo.
- Ver un clip o la correspondencia antes de que el laboratorio califique.
- Cambiar `src/regla.ts` después del sello: su prueba se pone en rojo.
- Un cron que lance un tramo o gaste.
