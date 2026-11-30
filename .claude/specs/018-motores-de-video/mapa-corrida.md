# Mapa de la corrida (TAR-13), validado por el laboratorio

2026-11-28. Desde la sonda fallida no se ha gastado nada más, y el gasto que cuenta para el tope sigue en
**0.7611 USD**. Lo escribí a pedido del laboratorio («analiza primero que tienes que adaptar para no equivocarte y
generar el mapeo del proceso para ser validado»).

**Validado** el mismo día («si, y puedes analizar alternativas que sean mejores o màs optimizados ?»), con sus cuatro
decisiones: H100 PCIe, el reloj desde el fin de la carga, el corte temprano y 8 h de vida. A, B, C y D1 están hechos
(TAR-13). Las alternativas están en la sección 7.

## 1. Lo que cambia este análisis

1. **No se puede correr en la A100 tal como está armada**, porque el primer clip de Wan no terminaría.
   - La tabla de eficiencia de Wan 2.2 da para I2V-A14B a 720p en **una A100: 2810.9 s (47 min)**, con 59.7 GB de pico,
     y en una H100: 1055.9 s. La medición usa la misma receta que la nuestra: `--offload_model True
     --convert_model_dtype`, 40 pasos y 81 cuadros. La fuente es `assets/comp_effic.png` de `Wan-AI/Wan2.2-I2V-A14B` en
     la revisión fijada (`206a9ee`). Su SHA-256 coincide con la de `config/pod.json`, así que es el archivo publicado.
   - Hay dos cortes a los 2700 s (45 min):
     - el servidor del pod corta la generación a los 2700 s (`plazos.genera_s`);
     - el vigilante apaga el pod si un clip lleva 2700 s «en curso». Ese reloj arranca cuando se encarga el clip, así
       que la carga del motor también cuenta.
   - Resultado: el vigilante apaga el pod a media generación del primer clip de Wan. Se perderían unos 4 USD: la
     preparación, 45 min de clip y una referencia.
2. **Aun subiendo esos cortes, la A100 no da recomendación.** Con el tope caben 8 o 9 escenas (sección 4), así que las
   10 horizontales no se completan y RF-35 deja la prueba sin recomendación, después de gastar unos 23 USD. Por hora es
   la GPU más barata; por clip de Wan es la más cara: 1.71 USD, contra unos 1.2 a 1.6 en la H100 PCIe.
3. **El conductor espera como mucho 1 h por toma**, y ese plazo incluye el reintento de RF-17. Un clip de Wan más su
   reintento pasa de 1 h en cualquier GPU del plan. Si pasa, la corrida se detiene, y la limpieza termina el pod con el
   reintento todavía corriendo. Es un error del armado, no una decisión, y se arregla sin gasto (B1).
4. **Corrección sobre la sonda fallida.** Dije que la URL no estaba donde el adaptador la buscaba. No es seguro: el
   adaptador de entonces daba el mismo error si no encontraba la URL y si la encontraba pero la descarga fallaba. Hay
   que separar los dos casos (A2), y guardar la respuesta para no volver a pagar a ciegas (A1).

## 2. El proceso, paso a paso

Estados: **real** = ya corrió contra el proveedor de verdad; **en seco** = probado con simulados, sin red;
**nunca** = no ha corrido.

### S · Sonda de la referencia (GPU apagada, unos 0.10 USD)

| # | Paso | Qué se comprueba | Estado | Si falla |
|---|---|---|---|---|
| S1 | Guardas locales | `--gasto`; firma del gate 1; lista `lista-e376cdf2` aprobada y con su huella; fotograma de e01-h; llave de Cloudflare 0600; cuenta | real | no llama a nada |
| S2 | `POST /ai/run` con `{model, input}` por AI Gateway | ruta, créditos de Unified Billing, fotograma como data URI | **real** (registro con 200, 33.8 s) | error con el motivo de la API |
| S3 | Leer la respuesta y sacar la URL del video | dónde viene la URL | **falló** | hoy da la forma de la respuesta; con A1, además la guarda |
| S4 | Bajar el video de esa URL | que la URL se pueda bajar sin credenciales | **nunca** (o falló: ver 1.4) | con A2 da el código HTTP y el dominio; con A3 reintenta |
| S5 | Costo del registro del gateway | `cost` del registro | real (0.10296) | queda desconocido, no estimado |
| S6 | Medir el clip con ffprobe | 5 s ± 10 % | nunca con un clip real | se dice |

### C · La corrida

| # | Paso | Qué se comprueba | Estado | Si falla | Costo |
|---|---|---|---|---|---|
| C0 | Guardas locales | firma; lista; las tres llaves (0600, sin imprimirlas); cuenta de Cloudflare; token del pod en archivo 0600 | en seco | no crea nada | 0 |
| C1 | RF-3 | la lista aprobada y vigente por su huella | en seco | no enciende | 0 |
| C2 | Crear el pod | Secure; la GPU; la imagen por digest; 40 + 260 GB; CUDA 13.2 o más; RAM de 128 GB o más | **real** (dos simulacros) | sin existencias, no se crea | 0 |
| C3 | El pod responde | la huella del código mandado; el vigilante late; su sonda (`runpodctl` y el id del pod) | real, salvo la sonda nueva (en seco) | se apaga y se termina | segundos |
| C4 | Preparación | herramientas → código de Wan y de LTX en su commit → entorno de Wan (torch 2.8 cu128, rueda de flash-attn con su huella, requisitos) → **comprueba Wan** (importa y ve la GPU) → entorno de LTX (`uv sync --extra natten`) → **comprueba LTX** → pesos de Wan (126.2 GB) → pesos de LTX (66.2 GiB, con el token) → SHA-256 de cada archivo contra la publicada | **nunca** | `fase: error`: se detiene, concilia y termina el pod | 45 a 75 min de pod (estimado) |
| C5 | Escena por escena: las 10 horizontales y después las 3 verticales. Wan y LTX alternan el orden, y la referencia va al final | por clip: se encarga al pod → carga el motor si cambió → genera → huella → se trae y se compara la huella → el Supervisor juzga (legible, 5 s ± 10 %) → si falla, un solo reintento con otra semilla (RF-17). Al cerrar la escena: el pod entra al libro a tarifa, el latido se refresca y se pega el estado | en seco con simulados; **Wan y LTX nunca** | un clip fallido queda con su costo; si el pod no responde, se detiene | sección 4 |
| C6 | Topes | aviso a 20 USD (RF-21); se detiene antes del clip que pasaría de 25 (RF-22), proyectando con el último clip medido de ese motor | en seco | se detiene y limpia | — |
| C7 | Cierre | conciliar con la facturación (o queda a tarifa); borrar pesos y clips del pod con su huella; terminar el pod; inventario 0 y 0 | en seco; terminar, real | un clip sin traer detiene la limpieza (D-6) | — |
| C8 | Paquete ciego | solo escenas completas, verificado antes de entregarlo | en seco | no se entrega | 0 |

### Lo que ya se verificó sin gastar (en este análisis o antes)

- **LTX no baja nada al generar**: el tokenizador y la configuración de Gemma van dentro del archivo de pesos
  (`gemma_assets.py`, `from_single_file`, en `f0f2f86`). El trabajador no recibe el token de Hugging Face, y no le hace
  falta.
- **La rueda de natten existe** para torch 2.13, CUDA 13.2 y Python 3.12 en su índice (`whl.natten.org`), así que no se
  compila en el pod.
- **LTX-2 no publica `uv.lock`** en ese commit: `uv sync` resuelve al instalar. Lo instalado queda en el inventario de
  la preparación (RF-10), pero otra corrida podría resolver otras versiones.
- **El acceso a los cinco archivos de LTX** con el token: 302 en la revisión fijada (TAR-7).
- **Los clips no se juzgan por resolución**, solo por legibilidad y duración: el 1280x704 de LTX (D-1) no falla.

## 3. Los límites de tiempo, y dónde muerden

| Límite | Valor | Cuenta desde | Al vencer |
|---|---|---|---|
| Vigilante, sin clip | 600 s | la última actividad real (en la preparación, solo si hay progreso) | apaga el pod |
| Vigilante, clip colgado | 2700 s | **el encargo del clip, con la carga del motor dentro** | apaga el pod |
| Vigilante, vida | 10.5 h en la A100, 8 h en las demás | el primer arranque | apaga el pod |
| Servidor, carga del motor | 1800 s | el cambio de motor | intento fallido |
| Servidor, generación | 2700 s | el pedido al motor | intento fallido |
| Conductor, un intento en el pod | 3600 s | el encargo | intento fallido |
| Conductor, una toma | **3600 s, con el reintento dentro** | el encargo de la toma | **se detiene la corrida** |
| Conductor, preparación | 2 h | la creación | se detiene |

## 4. Cuánto cabe en el tope

Los supuestos, todos a la vista:

- El tope después de una segunda sonda: 25 − 0.7611 − 0.103 = **24.14 USD**.
- Almacenamiento: 300 GB a 0.10 USD/GB/mes.
- Preparación: de 45 a 75 min.
- Por escena, además de los clips: 6 min de cambio de motor y de espera a la referencia, y 0.103 USD de la referencia.
- **Sin reintentos.** Cada uno de Wan cuesta un clip más.
- Wan: en la A100, lo que publica Wan; en las H100, **estimado** desde la cifra de la H100 SXM:
  - la PCIe rinde entre un 65 y un 75 % de la SXM;
  - si la tabla de Wan usó FlashAttention 3, nuestra rueda es la 2, y puede sumar hasta un 25 %.
- LTX: sin cifra publicada. De 6 a 10 min por clip en la A100, y de 3 a 5 en las H100.

| GPU | En el plan | Hoy | Wan por clip | Escenas que caben | ¿10 horizontales? |
|---|---|---|---|---|---|
| A100 SXM, 2.19 USD/h | 2.ª alternativa | `MEDIUM` | 47 min, 1.71 USD (publicado) | 8 a 9 | **no**: sin recomendación (RF-35) |
| H100 PCIe, 2.89 USD/h | 1.ª alternativa | `LOW`, un centro (US-KS-2) | 25 a 33 min, 1.20 a 1.59 USD (estimado) | 9 a 12 | depende de Wan: con 25 min sí, con 33 no |
| H100 NVL, 3.19 USD/h | principal | `NONE` | 20 a 26 min, 1.06 a 1.38 USD (estimado) | 9 a 13 | depende de Wan |

Las existencias vienen del catálogo de RunPod en Secure con los filtros de la creación, leído hoy sin costo. Fuera del
plan hay H100 SXM (4.39 USD/h, `HIGH`), H200 (5.29, `MEDIUM`), H200 NVL (3.79, `LOW`) y RTX PRO 6000 Server
(2.69, `HIGH`). Las cuentas están en `cuentas-corrida.mjs`, en el scratchpad de la sesión.

## 5. Adaptaciones propuestas, sin gasto

**A · La referencia** (arregla la sonda y la corrida a la vez):

- **A1** Si no sale el video, guardar la respuesta tal como llegó en un archivo 0600 junto al clip, sin imprimirla. Así
  el video pagado se baja después sin volver a pagarlo.
- **A2** Separar «no vino la URL» (con la forma de la respuesta) de «la descarga falló» (con el código HTTP y el
  dominio, sin la ruta ni la firma de la URL).
- **A3** Reintentar la descarga hasta 3 veces.
- **A4** Si la sonda sale bien, guardar la forma de la respuesta como evidencia de TAR-13.

**B · Plazos coherentes** (errores del armado):

- **B1** El plazo de una toma tiene que cubrir los dos intentos: 2 × (carga + generación) + 10 min, sacados de
  `config/pod.json`. Hoy es 1 h fija.
- **B2** El plazo de un intento en el pod: carga + generación + 5 min. Hoy es 1 h, menos que los 75 min que el
  servidor del pod le permite.

**C · Decisiones del laboratorio** (cambian el plan o un parámetro del C3):

- **C-GPU** No correr en la A100. Hoy la única GPU firmada con existencias que podría completar las 10 horizontales es
  la H100 PCIe, y en un solo centro. La H100 NVL no tiene existencias.
- **C-Reloj** Que el reloj de «clip colgado» del vigilante empiece cuando el motor termina de cargar. La carga ya tiene
  su propio límite de 30 min en el servidor, y si la carga se cuelga el reloj sigue contando desde el encargo. Hoy, con
  Wan de unos 33 min en la H100 PCIe más unos 10 de carga, el margen sería de unos 2 min.
- **C-Corte** Un corte temprano. Al cerrar la primera escena, con Wan y LTX ya medidos, se proyecta si las 10
  horizontales caben en el tope y en la vida del pod. Si no caben, la corrida se detiene ahí y entrega las cifras como
  incompletas (RF-35): se gastan unos 5 USD en vez de unos 23. Es una regla nueva, que protege lo mismo que RF-22.
- **C-Vida** En la H100 PCIe vale la vida de 8 h. Las cuentas dan entre 7.5 y 7.8 h hasta donde llega el tope.

**D · Operación**:

- **D1** Un comando de limpieza aparte, que termine los pods del banco y deje el inventario en 0 y 0. Es para el caso
  en que el conductor muera: hoy no hay ninguno, y un pod apagado sin terminar sigue cobrando su volumen de 260 GB.
- **D2** La corrida corre desacoplada de la sesión, con su registro, y se vigila escena por escena con `estado`.
- **D3** El laboratorio confirma que quedan al menos 1.5 USD de créditos en AI Gateway: 13 referencias y la sonda.

## 6. Orden propuesto

1. El laboratorio valida este mapa y decide C-GPU, C-Reloj, C-Corte y C-Vida.
2. Implemento A, B y D1, y lo que se apruebe de C, con pruebas y contrapruebas. Sin gasto.
3. Se consultan las existencias de la GPU elegida, gratis.
4. La sonda de la referencia (unos 0.10 USD) y, si pasa, la corrida, cada una con su «sí».

## 7. Alternativas para gastar menos o llegar más lejos (análisis sin gasto, 2026-11-28)

El laboratorio aprobó la 1 y la 2 («1 y 2»), y están hechas (TAR-13).

Las cuentas son las de la sección 4, con cada optimización (`cuentas-optimizadas.mjs`, en el scratchpad de la sesión):

| H100 PCIe | Wan a 25 min (optimista) | Wan a 33 min (pesimista) |
|---|---|---|
| Como está | 12 escenas | 9 escenas: **sin las 10 horizontales** |
| Con los motores residentes | 13 | 9 |
| Con los residentes y la descarga en paralelo | 13 | **10** |

1. **Motores residentes (recomendada).** Wan y LTX se quedan cargados a la vez, en vez de cambiar de motor en cada
   escena.
   - Cabe sin tocar la receta. Lo dice el código de Wan fijado (`wan/image2video.py` en `1ea34ff`): con
     `offload_model=True`, al terminar cada clip pasa sus dos expertos y el codificador de texto (umT5) a la CPU y vacía la caché de la GPU,
     así que en la GPU solo queda el VAE. LTX construye y libera sus modelos en cada llamada.
   - Lo que cuesta es RAM: Wan retiene unos 68 GB (los expertos en bf16 y el codificador de texto). Lleva una guarda: si el pod tiene
     poca RAM, vuelve a un motor a la vez.
   - Ahorra 6 de las 7 cargas de Wan. La carga no está medida; a unos 3 a 6 min cada una, son de 0.9 a 1.8 USD.
   - Cambia solo el servidor del pod.
2. **Bajar los pesos mientras se instalan los entornos (recomendada).** Hoy la preparación va en serie: primero los
   entornos, unos 15 a 25 min, y después 192 GB de pesos.
   - En paralelo ahorra unos 10 a 15 min de pod, de 0.5 a 0.7 USD.
   - Se pierde el «falla antes de bajar», pero no cuesta más: el pod se paga por tiempo, no por bytes, y si un entorno
     falla se termina igual.
   - Cambia `pod/prepara.py`.
3. **FlashAttention 3 (no, en esta corrida).** Es la palanca más grande.
   - A 720p, la atención es cerca del 70 % del cómputo de Wan (estimado por FLOPs). FA3 la acelera de 1.5 a 2 veces en
     Hopper, así que Wan iría un 25 % más rápido: de 3 a 4 USD en 10 escenas. Es probable que la cifra de Wan para la
     H100 se haya medido con ella.
   - Pero la FA3 publicada (`v2.8.3`, `hopper/flash_attn_interface.py`) devuelve solo `out` desde
     `flash_attn_varlen_func`, y el Wan fijado toma `[0]` de una tupla (`wan/modules/attention.py`): con esa versión,
     Wan se rompería.
   - Habría que fijar un commit viejo de FA3 o parchear Wan, que cambia la receta y es un CDC, y compilarla en el pod,
     porque no hay rueda oficial. Queda para una prueba futura.
4. **Preparar un volumen de red en una máquina barata (no, por ahora).** Ahorraría de 2 a 2.5 USD de preparación con
   GPU, pero tiene cuatro costos:
   - ata la corrida a un centro de datos, y la H100 PCIe hoy solo está en US-KS-2 (`LOW`);
   - Wan carga más lento desde la red;
   - las comprobaciones de los entornos necesitan GPU;
   - es código nuevo, el de los volúmenes.
5. **Otra GPU.** Dentro del plan, ninguna da un clip de Wan más barato que la H100 PCIe. Fuera del plan, por clip de
   Wan:
   - **H200 NVL** (3.79 USD/h, `LOW`): de 1.1 a 1.4 USD, con la preparación más cara;
   - **H100 SXM** (4.39, `HIGH`): de 1.3 a 1.6;
   - **H200** (5.29): de 1.4 a 1.8;
   - **RTX PRO 6000** (2.69): sin cifra de Wan, y es Blackwell `sm_120`, con soporte incierto en flash-attn 2.8.3.
6. **Descartadas**, porque cambian lo que se mide o rompen la spec:
   - menos pasos, menor resolución o el Wan destilado: es otra calidad, no Wan con su receta;
   - Wan por una API alojada: mide el precio de otro, no lo que cuesta alojarlo, y el dato sale a otro tercero (C4);
   - la nube Community o spot: RF-39 exige Secure;
   - la referencia en paralelo con la GPU: ahorra unos 0.3 USD y complica el trío.
