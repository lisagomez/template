# Propuesta de CDC: el chequeo `lo_prohibido` entra al Supervisor de landings

> Redactada por el agente el 2026-11-12, en la fase 3 del PRP-015 (Plano), en el worktree `.claude/worktrees/plano-spec`,
> rama `landing/plano-spec`. Va **fuera** de la bitácora: al firmar, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y este archivo se borra.

### 2026-11-12 — landing-nicho: el chequeo `lo_prohibido` busca lo que la marca no usa en toda la página, con la lista de su ficha — radio: herramienta (una regla nueva del Supervisor de `tools/landing-nicho`, rama `landing/plano-spec`), sin modelo, prompt, skill ni `gates.json`

- **Cambio** (rama `landing/plano-spec`, desde `main` `c02a210`):
  1. **`tools/landing-nicho/src/chequeos/prohibido.ts`** (nuevo): `lo_prohibido` busca cada entrada de lo que la marca
     no usa en todo texto que lee una persona o un buscador: los visibles, el título, la descripción y los textos
     alternativos. Compara sin mayúsculas, sin acentos, sin plural y, en palabras de más de cinco letras, sin la vocal de
     género; palabra por palabra y en orden. El hallazgo dice qué encontró y dónde: «"soluciones", que Turno 25 no usa,
     en "Una solución a la medida"».
  2. **La lista** es `voz.nuncaUsa` del corpus más lo que agrega la **ficha** del negocio, que edita una persona del
     negocio (pantalla «Marca»; `lp_ficha`, migración `20261112300000_lp_plano_ficha.sql`). La del corpus no se quita
     desde la ficha. La ficha llega al Supervisor del editor y al de la publicación (`servicios/marca.ts`,
     `revisorConFicha`): antes de cada revisión se lee y el negocio que ve el Supervisor lleva las dos listas.
  3. **`tools/landing-nicho/reglas/landing.json`**: la regla `lo_prohibido`, después de `reglas_duras_de_marca`, con la
     familia «Marca». **No es infirmable**: protege al negocio, que es quien firma. Las reglas pasan de 28 a 29 (28 de
     código y `tono_de_marca`, inactiva), y su huella cambia con ellas.
  4. **`src/chequeos/index.ts`**: la registra y exporta `vetadasEn` y `formas`.
  5. **Tres siembras nuevas** en `pruebas/_siembras.ts` (abajo).
- **Por qué**: la spec 016 (RF-33) pide que un borrador con algo de lo prohibido de la marca se rechace diciendo qué se
  encontró. Hoy ningún chequeo lee `prohibido`, y `voz.nuncaUsa` solo se busca en los textos **libres**
  (`libres_sin_promesa`): una promesa, un texto fijo o el título podían decir «soluciones» en Turno 25 y pasar.
- **Lo que este chequeo NO juzga**: las entradas de `prohibido` del corpus son **categorías**, no palabras («Clientes,
  logos, casos de éxito o testimonios», «Resultados de tratamiento, fotos de antes y después», «Cualquier cifra de
  resultado…»). Un chequeo sin modelo no puede juzgarlas; siguen como guía del generador y las cubren en parte sus reglas
  (`prueba_con_fuente`, `sin_cifras_de_ejemplo`) y la persona que aprueba. Las imágenes («imágenes que no quiere ver») las
  verá la fase 5, cuando haya imágenes del cliente.
- **Demostrado** (2026-11-12, en el worktree):
  - **Siembras**, cada una en rojo en `lo_prohibido`:
    - «transformación digital» de Turno 25 en el `<title>` de la página;
    - «Una solución a la medida» (variante de «soluciones») en un texto **fijo**, que el filtro de lo libre no mira;
    - «Pide los menús del día» con «menú del día» agregado en la ficha de Nogal y Sal (plural y lista de la ficha).
  - **Las 60 siembras** de la suite, en rojo cada una en su regla, y los cinco controles sin sembrar (tres de Turno 25,
    Faro Textil y Nogal y Sal) pasan los 28 chequeos de código.
  - **Variantes y falsos positivos** (`pruebas/marca.ts`): «soluciones» caza «solución» y «SOLUCIÓN»; «disruptivo» caza
    «disruptivas»; «cliente» caza «clientes»; «potencia» **no** caza «potenciar»; «de punta» **no** caza «al punto»;
    «soluciones» **no** caza «resoluciones»; «experiencia gastronómica» no caza «la experiencia y lo gastronómico».
  - **Las páginas que ya existen no cambian de veredicto**: `evidencia/lo-prohibido-paginas.ts` sobre los datos del
    laboratorio (worktree `landing-nicho`): **102 páginas** (69 del trío con texto de modelo y 33 revisadas desde el
    editor), **0** con un hallazgo de `lo_prohibido`.
  - **De punta a punta** (`pruebas/ficha.ts`): una página aprobada por el Supervisor; se agrega una palabra de su título
    en la ficha; la siguiente revisión la rechaza con `lo_prohibido` y la evidencia nombra la palabra.
  - La suite de `tools/landing-nicho` y `npm run validate` completo: ver «Gate aplicado».
- **Lo que cuesta o queda abierto**:
  - **Falsos positivos posibles**: quitar la vocal de género junta palabras que solo difieren en ella («puntos» y
    «puntas» comparten «punt»). Por eso solo se quita en palabras de más de cinco letras. Un hallazgo así lo ve la persona
    en la revisión, con la palabra a la vista, y se corrige la página o la ficha.
  - **El trío genera con la lista del corpus**: corre en otros procesos y no lee la ficha. Lo que agregó la ficha lo
    caza la revisión del editor antes de aprobar, y la de la publicación.
  - Un hallazgo repetido: una palabra del corpus en un texto **libre** la reportan `libres_sin_promesa` y `lo_prohibido`.
- **Salida del perímetro (C4)**: ninguna. No cambia qué datos salen ni adónde; la ficha no lleva datos personales.
- **Lo que decide el laboratorio al firmar**: si el Supervisor gana esta regla, con lo literal como alcance (las
  categorías quedan fuera) y la ficha como fuente de la lista. Sin la firma se revierten la regla, el chequeo y sus
  siembras; la ficha y su pantalla pueden quedarse, pero nada las juzgaría.
- **Gate aplicado**:
  - diff revisado ☐ (va en el chat al pedir la firma);
  - regresión: la suite de `tools/landing-nicho` ☑, con las tres siembras nuevas en rojo y las 102 páginas del
    laboratorio sin cambio de veredicto; `npm run validate` completo ☑ — 37/37 gates activos en verde, 2 912 pruebas, sobre `ae7015f`;
  - capa B no aplica: sin modelo, prompt ni skill;
  - aprobación humana ☐.
- **Aprobado por**: pendiente
