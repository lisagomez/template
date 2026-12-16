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
