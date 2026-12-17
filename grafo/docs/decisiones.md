# Decisiones: por qué el grafo de Hermes vive aquí y cómo

Goal `docs/goals/grafo-servicio.md`, 2026-12-16. Las decisiones del laboratorio van literales en el spec. Aquí se
escribe qué significan para el código y cómo se reconcilian con lo que ya estaba firmado.

## Lo que decidió el laboratorio

1. Desarrollarlo en este repositorio, con el servicio Python de Hermes, el protocolo A2A, código limpio y claro, los
   CLI impresos y las verticales de Hermes. Guardar fuera de Supabase.
2. Partir del pin de `businessos/grafo/seed` (PR #325 de Hermes).
3. **«Las dos cosas»:**
   - traer el código y el seed completo de Hermes;
   - servir los 19 dominios de la fuente única en 0.4.0.
4. **«Usa postgress».** Sustituye a Cloudflare: el almacén es un Postgres propio, sin Supabase.

## Cómo se reconcilia con lo firmado

**Con la opción D** (`docs/SDD-grafo-hermes-a-template.md` §6 y §9, firmada el 2026-09-26). D descartó importar el
grafo para no tener dos fuentes de verdad. La doble fuente no vuelve: el seed de aquí **no es fuente**. Se genera del
recorte de `tools/conocimiento` (una versión registrada), y lo vigilan sus huellas. De D se mantiene:
- se siembra solo en la fuente única;
- el motor TS sigue siendo lo que instalan los derivados;
- toda divergencia entre motores se declara;
- Hermes sigue de solo lectura.

**Con el artículo 1 de la constitución** (un solo stack). El precedente es el ERP (PRP-004): un **sistema de la casa**,
importado con historial desde Hermes, en la raíz y no en `tools/`. Opera la casa y ningún derivado lo instala; Python
se queda en Python. La nota firmable está en `docs/goals/grafo-servicio-propuestas/nota-constitucion.md`.

**Con el artículo 8** (identificadores en inglés). Los nombres de campo de la API **se quedan**: `grafo-gate` y el
validador del copiloto los leen. Los identificadores internos también se quedan en español, por tres razones:
- son el vocabulario del dominio y de la base (`vigente_desde`, `veredicto_base`, `fuente_cita`);
- el motor TS de este repo, que ya está bajo la constitución, usa los mismos (`Regla`, `Motivo`, `evaluaConcepto`), y
  la paridad se lee mejor con nombres iguales a los dos lados;
- renombrarlos rompería `git log --follow` y `blame` sobre la historia importada.

Lo que sí va en inglés: lo que no es del dominio (`app`, `settings`, utilidades de prueba nuevas).

**Con la decisión 1 del pin de Hermes.** Hermes vendoriza solo sus 17 dominios porque es un repo público. Este repo es
privado y el servicio no escribe nada en Hermes, así que servir los 19 no publica nada.

## Dónde vive y cómo llegó

- **`grafo/` en la raíz**, como `erp/`. No va en `tools/`: no es un paquete npm instalable.
- **Importado con historial** con `git filter-repo` sobre un clon desechable de `hermes-os-a2a@e122f54`, y merge de
  historias no relacionadas, como el ERP.
- **Al llegar conserva la forma de Hermes bajo `grafo/`** (`grafo/businessos/grafo/…`, `grafo/scripts/…`). Dos pruebas
  leen la raíz con `parents[3]`, y `CONGELADO.sha256` nombra rutas `businessos/grafo/seed/…`. Así pasan tal como llegan.
  La reestructuración es el primer paso de la limpieza, con `git mv`, y va declarada.
- **`CONGELADO.sha256` no entra en la historia importada.** Sus dos versiones llevan huellas de 64 hex sin prefijo, la
  forma de un token sin prefijo para `audita:secretos`. Esa auditoría lee la historia alcanzable, así que un blob así
  no se arregla con otro commit. Se reintroduce en el commit de la importación, con el prefijo `sha256:`, y su lector
  (`test_congelado.py`) acepta el prefijo. Es el primer cambio de conducta declarado. «Tal como llegan» se midió antes
  sobre el árbol intacto de Hermes: 149, 17 y 10 en verde.

## La cita por dominio en el servicio

El motor da el resultado completo, igual que el motor TS, y la paridad lo compara así. Pero lo que **sale** del
servicio pasa por una sola función de publicación. En un dominio de cita `interna`:
- retira la fuente (`fuente` y `fuentes`);
- marca el concepto con `cita: "interna"`, para que «sin fuente por política» nunca se lea como «sin fuente por error».

Esa misma respuesta publicada es la que va a la bitácora, al A2A, al CLI y a `GET /reglas`. Ninguna ruta ve la fuente
interna.

## Identidad del conocimiento servido

`source_version = <nombre>@<versión> sha256:<huella del recorte>`, la de Hermes. El servicio la calcula **sobre las
reglas cargadas**:
- si todas dicen lo mismo, esa es la identidad;
- si dicen más de una cosa, es `mixta`.

Va en `POST /evaluaciones` y en `/health`. Para este pin es `@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c…`. No
coincide con la de Hermes ni aunque Hermes suba a 0.4.0, porque la huella depende del conjunto de dominios.

## Python y su cadena de suministro

- Python 3.12, el del Dockerfile de Hermes. Imagen base por digest.
- Dependencias fijadas con hashes (`requirements.lock`).
- La SDK de A2A en la versión exacta que trae `grafo-a2a` (`a2a-sdk==1.1.0`).

## Cambios de conducta frente a Hermes (e122f54), todos

Limpiar no es reescribir: lo que cambia de conducta se escribe aquí. La lista la completó el revisor fresco (hallazgo
13), que encontró cambios de campos que solo estaban en el código.

**El motor** (`evaluador.py`, medido con la paridad):
- fallo tipado: sin regla, conflicto o tope dan `veredicto: null` y un `motivo`, no `estado: dudoso`;
- empates explícitos en el orden de `localeCompare` (en Hermes decidía el orden del seed);
- el tope acota cualquier veredicto, no solo `deducible`, y su bandera no nombra moneda;
- régimen obligatorio (Hermes rellenaba `PM_TITULO_II`) y `fecha_supuesta` si falta la fecha;
- la categoría que propone un parser se contrasta (`clasificacion_dudosa`);
- `null` explícito en un opcional e importes infinitos se rechazan, como en Zod;
- el disclaimer es el genérico del motor TS, no el fiscal de Hermes;
- la fecha por defecto es la de hoy en UTC, no `date.today()` local.

**La API** (`schemas.py`):
- `POST /evaluaciones` pide el token de una vertical (401 sin él) y no hay contexto por defecto;
- respuesta: `estado` se sustituye por `veredicto_global` y, por concepto, `veredicto` y `motivo`. Se añaden
  `identidad`, `cita`, `corte`, `clasificacion` y `dominio`; `id` ya no puede ser `null`;
- sin bitácora no hay veredicto: 503 `bitacora_no_disponible` (en Hermes el guardado era de mejor esfuerzo);
- todo fallo es `{"tipo", "detalle"}` (en Hermes, `{"detail"}` de FastAPI);
- `GET /evaluaciones`: `created_at` pasa a `creada` y `salida` a `respuesta` (la publicada); se quita `contexto` y se
  añaden `vertical`, `identidad`, `pregunta` y `hoy`. Cada vertical ve solo lo suyo;
- nuevas: `GET /evaluaciones/{id}`, `POST /evaluaciones/{id}/reproduccion` y `GET /dominios`;
- `GET /reglas`: se quita `source_version` (la identidad es global, en `/health`) y se añade `cita`. Una regla de un
  dominio interno sale sin fuente, sin texto y sin impactos;
- `GET /dimensiones` devuelve también el `vocabulario`;
- `/health` dice el tipo de error de la base, no su mensaje, y añade `identidad`;
- `/salud-conocimiento` añade `cortes` y `alerta`; la cita y los parámetros de una regla interna no salen.

**A2A** (`grafo-a2a`): el contexto es obligatorio (el texto libre ya no supone MX/fiscal); viaja el token de la
vertical; una respuesta incoherente (veredicto sin fuente fuera de la cita interna, fuente en un concepto interno o
veredicto sin `motivo: regla`) no se entrega.

**La puerta** (`grafo-gate`): se presenta al grafo con el token de la vertical negocio (`GRAFO_TOKEN_GRAFO`, que el
compose toma de `GRAFO_TOKEN_NEGOCIO`: decisión del laboratorio del 2026-12-17) y sin él no
arranca. Va en su propio perfil del compose y no está publicada.

**La base**: la llave maestra solo en la instalación (`migra.py instala`, a mano y una vez), y la siembra de cada
despliegue solo como `grafo_migrador` (decisión del laboratorio del 2026-12-17); las claves de los roles viajan como
verificador SCRAM; conocimiento y bitácora en esquemas aparte; la bitácora es de solo añadir, por vertical, y su dueño es
un rol sin login; resembrar es una transacción que no borra reglas (en Hermes era recrear el volumen); `_bajas` ya
no existe.
