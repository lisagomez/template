# Propuesta: la copia N0 del reel, cifrada y fuera del servidor (Cloudflare R2)

> Redactada el 2026-11-21 **fuera del contrato**; el laboratorio decidió el mismo día (§9). Los cambios de la §5 ya
> están escritos en `src/features/reel/BUSINESS_LOGIC.md` tal cual, y esta propuesta se firma junto con el contrato,
> que la cita en su firma. Resuelve el paso 3 de sus «Próximos pasos»: «que la copia N0 viva fuera del servidor».
> **Sin GATE 3 cerrado no se declaran RPO ni RTO: siguen «desconocidos».**

## 1. En una línea

Cada día, el servidor arma la copia N0 del almacén del reel con lo que el contrato permite respaldar y nada más, la
cifra con una llave cuya mitad privada **nunca está en el servidor ni en Cloudflare**, la guarda 7 días en local y
sube la misma copia a un bucket de R2 que la borra a los 7 días. Cloudflare guarda bytes que no puede leer.

## 2. Lo que encontré al prepararla

- **La N0 del reel no existe todavía.** El contrato dice «solo N0», pero ningún script la hace: el único respaldo
  escrito (`docs/FASE0-INFRAESTRUCTURA.md` §9.5) es el de los agentes, y `REEL_DATOS` no aparece en ningún compose.
  Así que no se trata de mover la N0 a R2, sino de **construirla por primera vez**, ya con su destino de fuera.
- **El reel no está desplegado**: el render en producción es la fase 16, bloqueada hasta firma. Hasta que exista el
  servidor del reel no hay nada que respaldar en él; los clips del estreno (fase 17) viven en la máquina del laboratorio.
- **La cuenta de Cloudflare ya tiene R2 activo** (bucket `mesa-del-experto`, creado con jurisdicción `us` el
  2026-10-21 para la mesa del experto SAP). No hay que contratar nada nuevo.
- **La lista de lo que se conserva ya está en el código**: `SE_CONSERVA` de `tools/reel/src/retencion.ts`
  (`master.mp4`, `master.json`, `registro.json`, `consentimientos`). La copia la reusa: una sola fuente.

## 3. El cambio (se construye solo si se firma)

| Pieza | Qué hace |
|---|---|
| `npm run reel:respaldo` | Job de plataforma, diario, como root en el host (igual que §9.5: la app no lo corre ni ve la llave). Toma **solo** `SE_CONSERVA` de cada proyecto, y el máster solo si el proyecto está aprobado (lista blanca: un bruto nunca entra, aunque alguien lo deje en la carpeta). Empaqueta, escribe el SHA-256 de cada archivo en un manifiesto **dentro** del paquete, cifra con `age` hacia la llave pública y lo guarda como `reel-AAAA-MM-DD.tar.age`. Borra las copias locales de más de 7 días. |
| Espejo fuera del servidor | Si están las variables `RESPALDO_N0_S3_*` (URL https, bucket, llave, secreto), sube la misma copia con `rclone` por protocolo S3, sin código de proveedor, como N2 en `DEPLOY-HETZNER.md`. **El nombre del objeto solo lleva la fecha**: ni dueños, ni proyectos, ni títulos. |
| `npm run reel:restaura <copia>` | Descifra con la llave privada que trae el laboratorio, verifica cada SHA-256 **antes** de tocar el almacén, restaura y corre `reel:tras-restaurar` y luego `reel:retencion`, en ese orden (§4 del contrato). Es la pieza del almacén que le falta a GATE 3. |
| `configura:deploy` | Si hay `RESPALDO_N0_S3_*`: sin https no pasa. **Control negativo al revés que N2, a mano y una vez:** con esas llaves, borrar lo recién subido **tiene que funcionar**. Si falla, el bucket tiene un bloqueo y un retiro de consentimiento ya no se podría cumplir. |
| Bucket | Lo crea una persona en el panel: `reel-n0`, jurisdicción `us`, **sin bucket locks**, con una regla de ciclo de vida que borra a los 7 días, y un token de API solo para ese bucket. |
| Pruebas | Un bruto sembrado no entra a la copia; un consentimiento retirado no aparece en la copia siguiente; sin la llave privada la copia no se lee; restaurar deja los mismos bytes (por huella); las copias locales caducan a los 7 días. |

Sin dependencias npm nuevas: `age` y `rclone` son los que §9.4 de FASE0 ya instala en el host.

## 4. Costo

R2 cobra solo lo guardado: **10 GB al mes gratis**, después **US$0,015 por GB al mes**, y bajar los datos no se cobra.
Las operaciones (una subida al día) caben de sobra en el plan gratuito.

Lo guardado son **7 copias diarias completas** del almacén respaldable. Lo que pesa es el máster: el sintético del
laboratorio pesa 1,3 MB por 21 s, pero un video real de celular a la misma calidad (CRF 20, 1080×1920) se espera del
orden de 40 a 100 MB por reel. **No está medido**: sale del estreno con clips reales.

| Reels aprobados vivos | Almacén respaldable (~70 MB c/u) | 7 copias | Costo al mes |
|---|---|---|---|
| 20 | 1,4 GB | ~10 GB | ~US$0 (cabe en lo gratis) |
| 100 | 7 GB | ~49 GB | ~US$0,60 |
| 500 | 35 GB | ~245 GB | ~US$3,50 |

## 5. AISIA (C4): lo que cambia en el contrato

Siete cambios en `src/features/reel/BUSINESS_LOGIC.md`, escritos ahí tal cual. El resto de la AISIA no se toca.

1. **§4, Storage, `REEL_DATOS`.** Antes: «**Nunca van a Supabase ni salen del servidor.**» Después: «**Nunca van a
   Supabase ni salen del servidor en claro.** La única salida es la copia N0 cifrada (Respaldo, abajo).»
2. **§4, fila del máster.** Se suma: «**N0 son dos lugares con la misma regla**: la copia local rotada de 7 días y su
   espejo cifrado en Cloudflare R2 (`us`), que también se borra a los 7 días. La llave privada nunca está en el
   servidor ni en Cloudflare: la custodia el laboratorio.» Y «Si arde el servidor, nuestra copia se pierde» pasa a
   «Si arde el servidor, se restaura desde el espejo con la llave del laboratorio».
3. **§4, fila de los documentos de consentimiento.** Antes: «Solo la copia local rotada de 7 días (N0)». Después:
   «Solo N0: la copia local rotada de 7 días y su espejo cifrado en R2, que también se borra a los 7 días», y el
   bucket del espejo va **sin bloqueos**. La fila de la transcripción conservada dice «igual que los documentos» y
   no cambia.
4. **§6, riesgo 3 de los que ninguna firma autoriza.** Antes: «la voz de terceros nunca va a un servicio remoto».
   Después: «… nunca va a un servicio remoto que pueda oírla o procesarla; la copia N0 cifrada, con la llave fuera del
   servicio, no cuenta (lectura del laboratorio, 2026-11-21)». Faltaba en la primera versión de esta propuesta, y sin
   él el contrato se contradecía con la fila siguiente.
5. **§6, fila «Salida del perímetro».** Antes: «Nada sale del servidor.» Después: «**Nada sale del servidor en
   claro.** La copia N0 sale cifrada a Cloudflare R2 (jurisdicción `us`): Cloudflare guarda bytes que no puede leer,
   con nombres que solo dicen la fecha, y los borra a los 7 días. Un retiro de consentimiento llega a esa copia en 7
   días como máximo, igual que a la local.» Lo de las fases 11 a 13 se queda igual.
6. **§7, «Próximos pasos», paso 3.** Dice la vía, dónde vive la llave y que se construye con la fase 16. Queda hecho
   cuando el job corra en el servidor y se haya probado una restauración desde el espejo.
7. **§7, paso 4.** La revisión legal incluye la copia cifrada guardada en Estados Unidos.

### Lo que el laboratorio tiene que leer antes de firmar

- **El riesgo 3 de los que ninguna firma autoriza** dice: «la voz de terceros nunca va a un servicio remoto». La
  propuesta lo lee así: una copia cifrada que el servicio no puede oír ni procesar no es «ir a un servicio remoto».
  **Esa lectura la decide el laboratorio.** Si concluye que sí entra en el riesgo 3, no hay firma que lo cubra, y la
  copia de fuera va por una de las vías de la §7.
- **Transferencia fuera de México**: R2 no tiene jurisdicción en México (las que hay son `eu`, `fedramp` y `us`). Son
  datos personales de terceros, cifrados, guardados por un encargado en Estados Unidos. Entra en la revisión legal que
  el contrato ya tiene pendiente (LFPDPPP), paso 4.
- **Si la llave privada se filtra junto con una copia**, se exponen másters y documentos de consentimiento de hasta 7
  días. Por eso la llave vive con el laboratorio, fuera del servidor y fuera de Cloudflare, y se rota si hay duda.

## 6. C3: lo que cambia en la superficie

- **Una credencial nueva en el host**: el token de R2, solo para el bucket `reel-n0`. R2 no tiene un permiso de
  «escribir sin borrar», así que quien tome el servidor puede borrar el espejo. **La N0 protege contra incendio o
  disco perdido, no contra un atacante en el servidor**; la constancia de qué se aprobó sigue en Supabase (la huella).
- **No toca C7**: el job no usa `service_role` ni Supabase; solo lee el almacén local.
- **Nada nuevo expuesto**: es una salida del host, no una ruta de la app.

## 7. Las otras vías, para comparar

| Vía | Costo | Qué cambia en C4 | Contra |
|---|---|---|---|
| **R2, cifrado** (esta propuesta) | ~US$0 al principio | Un encargado nuevo (Cloudflare) y transferencia a EE. UU., con datos cifrados | La lectura del riesgo 3 |
| Storage Box de Hetzner, cifrado, subcuenta **sin** append-only | ~€4 al mes (BX11, compartible con N1) | Ninguno nuevo si el servidor ya es de Hetzner | Mismo proveedor que el servidor; el centro de datos lo elige Hetzner |
| Disco o máquina propia del laboratorio (por Tailscale) | $0 | Ninguno: no sale a terceros | Depende de que esa máquina esté prendida; nada vigila que la copia llegue |

## 8. Lo que no se midió

- El peso real del máster (sale del estreno, fase 17).
- Una subida a R2 desde esta máquina: no hay token para ese bucket, y crearlo es decisión del laboratorio.
- La restauración de punta a punta: es GATE 3 y necesita el servidor del reel, que no existe todavía.

## 9. Lo que decidió el laboratorio (2026-11-21)

1. **Riesgo 3**: una copia cifrada, con la llave fuera del servicio, no es «ir a un servicio remoto». La fila del
   riesgo 3 se precisa en el contrato (§5, cambio 4).
2. **Vía**: Cloudflare R2, jurisdicción `us`. Las otras dos de la §7 quedan descartadas.
3. **Llave privada**: la custodia el laboratorio, en su gestor de contraseñas y en una copia impresa guardada fuera
   de la oficina. Una persona, dos lugares; nunca en el servidor ni en Cloudflare.
4. **Cuándo**: se construye junto con la fase 16, cuando exista el servidor del reel.

**Firma:** lisagomez (responsable del proyecto) · Fecha: 2026-11-21
