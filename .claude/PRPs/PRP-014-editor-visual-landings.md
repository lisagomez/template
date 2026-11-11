# PRP-014: Editor visual de landings

> **Estado**: **COMPLETADO EN EL LABORATORIO** (2026-11-10). Aprobado el 2026-11-08 (con bloques + ajustes de diseño + sección
> libre + guardar como bloque); las 10 fases están cerradas en la rama, **sin PR a `main`**. Abierto: el criterio de los
> 10 minutos con una persona, que mide el laboratorio. Captar contactos reales espera el aviso vigente; publicar en internet,
> el servidor, el dominio y `LANDINGS_PUBLICACION_REAL=1`.
> **Fecha**: 2026-11-08
> **Proyecto**: template · rama `landing/editor-visual` (sobre `landing/trio-nicho`)
> **Origen**: investigación de ClickFunnels (2026-11-08) + PRP-001 del repo `analisis`, aprobado allá y movido aquí.
> Decisión del laboratorio del mismo día: **una sola base con el generador de landings** (goal `docs/goals/landing-nicho.md`).

---

## Objetivo

Que una persona del equipo abra cualquier landing (generada por el trío o creada desde cero), la ajuste visualmente
viendo exactamente el paquete que se va a publicar, la mande revisar con los 27 chequeos, la apruebe por huella y, con
los gates humanos cerrados, la publique en un dominio propio con un formulario que capture contactos con consentimiento.

## Por Qué

| Problema | Solución |
|----------|----------|
| Las landings del trío solo se pueden aprobar o rechazar; corregir una frase obliga a regenerar | Editor sobre la misma especificación: se corrige lo puntual y el resto queda igual |
| Crear una landing a mano exige saber del formato interno | Editor visual con biblioteca de bloques, cuatro diseños y vista móvil/escritorio |
| Lo editado a mano podría colar promesas, cifras o patrones oscuros | Cada edición pasa por el mismo esquema, el mismo filtro y el mismo Supervisor que lo generado |
| Hoy nada se publica ni captura contactos | Publicación del paquete aprobado en dominio propio y formulario con consentimiento, tras C3 y AISIA firmadas |

**Valor de negocio**: Turno 25 (la casa) lanza y ajusta sus landings sin depender de regenerar ni de código, y el mismo
editor sirve después para los inquilinos de marca blanca.

## Qué

**CDC aplicable**: **no** en las fases 1 a 7. Se reusa la clase `redaccion-de-marketing` de
`.claude/routing-modelos.json`, ya asignada al departamento de landings. Si se pidiera una clase propia del editor, sería
un CDC aparte. Las fases 8 y 9 no son CDC: son **gates humanos C3 + C4**.

### Criterios de Éxito
- [x] El lienzo del editor muestra el paquete que produce el render (no una imitación). La huella del paquete publicado es idéntica a la de la versión aprobada en el editor ✅ (fases 3 y 9: el lienzo sirve el render byte por byte, y Caddy sirve por HTTPS la versión aprobada byte por byte)
- [x] Ninguna edición manual puede crear una promesa fuera de la lista aprobada del inquilino: las ranuras de promesa solo se eligen de la lista, y las libres pasan el mismo filtro léxico que el redactor (siembra por cada vía) ✅ (fases 1 y 4, con siembras juzgadas por el Supervisor)
- [x] Cada cambio es una versión: se puede deshacer, comparar con otra y volver. Editar después de aprobar revoca la aprobación ✅ (fases 1 y 5)
- [ ] Una persona sin conocimientos técnicos ajusta una landing de Turno 25 (texto, orden de bloques, diseño, acción) y la deja aprobada en menos de 10 minutos ⏳ **Sin medir con una persona.** El recorrido automático lo hace en minutos, pero el criterio es que lo haga alguien sin conocimientos técnicos: lo mide el laboratorio. La acción principal no se edita en la página: es dato del negocio (decisión de la fase 1)
- [x] Mejorar el diseño no exige código: cada bloque tiene ajustes (variante, fondo, espacio, alineación, tamaño de titular) y la sección libre permite componer filas, columnas y elementos, siempre con colores, tipografías y escalas de la marca; una sección lograda se guarda como bloque reutilizable ✅ (fases 1 y 4)
- [x] El Supervisor corre desde el editor y cada hallazgo apunta al bloque que lo causó ✅ (fase 5)
- [x] (Tras firma C3 + AISIA) Un envío del formulario publicado registra el contacto con su consentimiento y su origen, sin `service_role`; los contactos se exportan a CSV y se pueden borrar a petición ✅ **en el laboratorio** (fase 8): la vista de laboratorio hace de página publicada. Una página publicada con formulario espera el aviso vigente, y la captura real `LANDINGS_CAPTURA_REAL=1`
- [x] (Tras gate humano) La landing aprobada abre en el dominio propio con HTTPS, y un dominio no registrado no obtiene certificado ✅ **en el laboratorio** (fase 9): Caddy real con certificados de prueba. En internet espera servidor, dominio y `LANDINGS_PUBLICACION_REAL=1`

### Comportamiento Esperado (Happy Path)
1. En **Landing pages** la persona abre una landing de la galería, o pulsa **Nueva**: elige etapa y diseño (plantilla), duplica una existente o pide al trío que la genere.
2. El editor abre la página tal como se publicará. Al hacer clic en un bloque, el panel lateral muestra sus ranuras. Edita el texto libre, elige la promesa de la lista aprobada, reordena bloques arrastrándolos, agrega uno de la biblioteca, cambia el diseño o la acción principal y mira la vista celular.
3. Todo se guarda solo como versión. Lo que falta queda marcado **POR CONFIRMAR**.
4. Pulsa **Revisar**: el Supervisor juzga el paquete renderizado y los hallazgos aparecen sobre los bloques. Corrige, revisa de nuevo y **aprueba** la huella.
5. Con C3 y AISIA firmadas, **Publicar** sube ese paquete exacto a su dominio. Un visitante deja su correo aceptando el aviso: queda el contacto con su consentimiento y su origen, y el equipo lo ve en **Contactos**.

---

## Contexto

### Lo que ya existe (rama `landing/trio-nicho`, 7 commits, sin PR)
- `tools/landing-nicho`: contratos Zod (`esquemaEspecificacion`, `esquemaBloque` con `hero`, `casos`, `objeciones`, `respaldo`, `precio`, `oferta`, `indice` y `cierre`), resolutor de marca con reglas duras, lector de contexto, redactor atado a la lista de promesas, generador nicho × etapa, **render determinista a paquete estático** (sin JS, sin terceros, con CSP), **cuatro diseños** (mosaico, portada, video al lado, video al centro) y **27 chequeos** del Supervisor con su siembra. 144 pruebas en verde (2026-11-08).
- `tools/trio`: Orquestador, Ejecutor y Supervisor por A2A, con el estado protegido por RLS.
- `src/features/landing-pages` + `src/app/(main)/landing-pages` + `src/app/api/landing-pages/[inquilino]/[id]`: vista del panel con categorías, cards, nueva landing con boceto del diseño. Hoy guarda en archivos (`servicios/panel.ts`).
- Reúso disponible: `tools/pymes-marketing/aprobacion` (huella SHA-256, revoca al editar), `./visibilidad` (robots con rastreadores de IA, llms.txt, JSON-LD) y el patrón de `tools/estudio-dashboards` (especificación declarativa, parches validados contra el catálogo y versiones).
- **Pendiente del laboratorio**: el veredicto de la parada (`docs/goals/landing-nicho-parada.md`). Este PRP no depende de la corrida 2 ni la empieza.

### Qué se toma de ClickFunnels y qué no (observado el 2026-11-08)
| Observado | Se toma | No se toma |
|---|---|---|
| Página = árbol JSON con tipos versionados y orden por fractional index | Especificación declarativa versionada (ya existe, con `version: 1`) y orden estable de bloques. El árbol Fila → Columna → Elemento entra **dentro** de un bloque `libre` | Estilos al píxel (hex, px y fuentes sueltas) y código personalizado: rompen las reglas duras de marca y abren la puerta a scripts y rastreadores (infirmable) |
| Bloques guardados y biblioteca de secciones | "Guardar como bloque" por inquilino | — |
| Guardar = publicar al instante | — | **Nunca.** Borrador, revisión, aprobación por huella y publicación son pasos distintos |
| Lienzo en iframe y CSS compilado por nodo | Lienzo en iframe con el paquete real del render | Un segundo render solo para el editor |
| Estilos por referencia a una guía (paleta, presets de botón) | Marca del inquilino y diseños: el editor no expone colores sueltos | — |
| Permisos de rastreadores por separado (buscadores, entrenamiento, búsqueda IA, asistentes) | Ajuste por landing, con `./visibilidad` | — |
| Formulario hacia la misma URL con UTM e id de visitante | UTM de la URL de llegada | Id de visitante persistente ni rastreadores: la regla `sin_rastreadores` es infirmable |

### Arquitectura Propuesta
```
tools/landing-nicho/src/editor/        # núcleo sin React/Next/Supabase (subpath ./editor)
├── parches.ts       # operaciones: mover/agregar/quitar bloque, editar ranura libre, elegir promesa,
│                    #   diseño, acción, imagen, ajustes de diseño por bloque — validadas con Zod
│                    #   y con procedencia actualizada
├── ajustes.ts       # catálogo de ajustes por tipo de bloque (variante, fondo, espacio, alineación,
│                    #   tamaño de titular): valores cerrados que el render traduce a tokens de marca
├── libre.ts         # (fase 4) bloque `libre`: filas → columnas → elementos, estilos solo por token
├── filtro.ts        # el filtro léxico del redactor aplicado a ranuras libres editadas a mano
├── versiones.ts     # puerto de versiones: deshacer, comparar, volver, fijar aprobada
└── marcas.ts        # opción del render para el lienzo (data-bloque/data-ranura); nunca en el paquete publicado
tools/landing-nicho/src/almacen/       # puerto + adaptador de archivo (laboratorio) + adaptador Supabase
src/features/landing-pages/
├── components/editor/   # lienzo (iframe srcdoc), panel de ranuras, biblioteca, arrastre, barra
├── store/               # Zustand: versión actual, selección, historial
└── services/            # acciones de servidor: guardar parche, revisar, aprobar, publicar
src/features/landing-pages/contactos/  # (fase 8) listado, export CSV, borrado a petición
```

**Decisiones clave**
1. **Un solo render.** El lienzo es el `srcdoc` del paquete que produce `render/paquete.ts`, más marcas de selección que solo existen en modo editor. La huella se calcula siempre sin marcas.
2. **El overlay vive en el documento padre.** La CSP del paquete bloquea scripts dentro del iframe; el editor escucha el DOM del `srcdoc` (mismo origen) desde fuera, sin inyectar código.
3. **Edición = parches**, como en estudio-dashboards. Un parche inválido para el esquema o el catálogo se rechaza entero, y cada parche aceptado es una versión.
4. **Las promesas se eligen, no se escriben.** Las ranuras de promesa muestran la lista aprobada del inquilino; el texto libre pasa el filtro y queda con procedencia `libre` y la persona que lo editó.
4b. **Libertad de composición, no de materiales.** Ajustes y sección libre eligen entre valores cerrados (paleta, escala tipográfica, escala de espacios, tonos) que el render resuelve con la marca del inquilino. Así una regla dura de marca y el contraste se siguen cumpliendo por construcción, y el Supervisor juzga igual lo compuesto a mano porque mide el paquete ya renderizado.
5. **Sin `service_role` en ninguna superficie** (C7): el panel usa la sesión del usuario y RLS por membresía al inquilino; el formulario público escribe con un rol dedicado sin bypass de RLS (precedente: propuesta de clínica dental), y las páginas publicadas son archivos estáticos que no leen la base.

### Modelo de Datos
```sql
-- Prefijo lp_. Idempotentes (prueba:migraciones las aplica dos veces), RLS en todas, ninguna política para anon,
-- helpers en esquema privado con search_path fijo (patrón sgi_privado).
create table if not exists public.lp_inquilino (
  slug text primary key, nombre text not null, creado_en timestamptz not null default now());
create table if not exists public.lp_membresia (
  inquilino text not null references public.lp_inquilino(slug) on delete cascade,
  usuario uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('dueno','editor')), primary key (inquilino, usuario));
create table if not exists public.lp_landing (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino(slug) on delete cascade,
  ruta text not null, version_actual int not null default 1,
  version_aprobada int, huella_aprobada text, aprobada_por uuid references auth.users(id), aprobada_en timestamptz,
  creado_en timestamptz not null default now(), unique (inquilino, ruta));
create table if not exists public.lp_version (               -- cada parche aceptado
  landing uuid not null references public.lp_landing(id) on delete cascade,
  numero int not null, especificacion jsonb not null, parche jsonb, autor uuid references auth.users(id),
  creado_en timestamptz not null default now(), primary key (landing, numero));
create table if not exists public.lp_bloque_guardado (     -- fase 4: "guardar como bloque"
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino(slug) on delete cascade,
  nombre text not null, bloque jsonb not null, autor uuid references auth.users(id),
  creado_en timestamptz not null default now());
-- Fase 8 (tras firma): lp_contacto, lp_envio (con utm), lp_consentimiento (append-only, revocable)
-- Fase 9 (tras gate): lp_dominio (hostname único, estado de verificación)
-- Políticas: using ((select lp_privado.lp_es_miembro(inquilino))) para authenticated; revoke all from anon.
```
Las tablas entran al inventario de respaldo del contrato del producto (§4) en la misma fase que las crea.

---

## Gobernanza

### Modelo de amenazas (C3) — *¿quién nos ataca?*
- **Activos**: la especificación aprobada (lo que se publica en nombre del inquilino), la lista de promesas, los contactos capturados.
- **Fronteras**: el panel (sesión), el redactor (salida de modelo), el formulario público (internet, sin sesión) y los dominios propios (TLS bajo demanda).
- **Atacantes relevantes**: O1 (inyección vía texto de la marca o del contexto hacia el redactor), O3 (fatiga de aprobación: aprobar sin mirar), O4 (bots contra el formulario y emisión de certificados para dominios ajenos), O6 (cuenta del panel comprometida que publica).
- **Controles**: la aprobación es por huella y se revoca al editar; publicar exige una aprobación vigente; el formulario tiene límite por IP y honeypot, y el TLS bajo demanda pregunta a una lista de dominios registrados. **Abierto a propósito hasta la fase 8**: el documento C3 formal, que se redacta y firma ahí.

### Evaluación de impacto / AISIA (C4) — *¿a quién dañamos sin atacante?*
- **Partes afectadas**: el visitante de la landing, que no firmó nada, y el inquilino, cuya marca habla.
- **Daño posible**: una promesa falsa o un patrón oscuro publicado; datos del visitante guardados sin aviso, sin propósito claro o sin forma de borrarlos.
- **Reversibilidad**: despublicar y volver a una versión es inmediato. Los contactos se borran a petición y el consentimiento se puede revocar.
- **Decisión**: **mitigar**. Los chequeos infirmables (promesas, patrones oscuros, privacidad) se aplican igual a lo editado a mano. Formulario y publicación quedan detrás de C3 + AISIA firmadas por el laboratorio, con aviso de privacidad real (no POR CONFIRMAR) y retención declarada en el manifiesto del producto.

---

## Blueprint (Assembly Line)

> Solo FASES. Las subtareas se generan al entrar a cada una (mapear contexto → generar subtareas → ejecutar).

### Fase 1: Núcleo de edición
**Objetivo**: parches validados sobre la especificación (bloques, ranuras libres, promesas de la lista, diseño, acción, imágenes y **ajustes de diseño por bloque** con valores cerrados que el render traduce a tokens de marca), con procedencia actualizada, filtro léxico en lo editado a mano, versiones y marcas del lienzo fuera del paquete publicado.
**Validación**: pruebas y siembras en `tools/landing-nicho`: una promesa escrita a mano se rechaza, una cifra en una ranura libre se rechaza, un ajuste fuera del catálogo se rechaza, y la misma especificación da la misma huella con y sin pasar por el editor (una especificación sin ajustes se renderiza igual que antes).
**✅ Cerrada el 2026-11-09.** `tools/landing-nicho/src/editor/` (subpath `./editor`): 12 parches, ranuras por clase, catálogo de ajustes, contenido de bloques nuevos, versiones con deshacer/rehacer/volver/comparar y puerto en memoria. Render: clases de ajuste solo si existen (`render/ajustes.ts` emite solo el CSS usado) y marcas `data-bloque` solo con `{ marcas: true }`. Pruebas: 158/158 (14 nuevas en `pruebas/editor.ts`, con siembras juzgadas por el Supervisor real). Navegador: `evidencia/ajustes-navegador.ts`, 40/40 páginas aprobadas en Chromium con ajustes extremos y compactos. `npm run typecheck`, inventario, READMEs y gobernanza en verde.
Decisiones tomadas al mapear: la acción principal (texto y destino) sigue siendo dato del negocio y no se edita en la página, porque el formulario repite su etiqueta; "imagen" en esta fase es la figura del catálogo (las imágenes del cliente con licencia necesitan render propio y entran con el lienzo); `acento` no es fondo de sección; los textos de un bloque nuevo nacen POR CONFIRMAR con su pendiente.

### Fase 2: Almacén de landings
**Objetivo**: puerto de almacén con adaptador de archivo (laboratorio, lo de hoy) y adaptador Supabase (`lp_*` con RLS por membresía y sin `service_role`); el panel actual pasa a usarlo sin cambiar lo que muestra.
**Validación**: `npm run prueba:migraciones` en verde (idempotencia, RLS, sin SECURITY DEFINER expuesto); un usuario de otro inquilino no ve ni edita la landing; inventario y contrato del producto al día.
**✅ Cerrada el 2026-11-09.** `tools/landing-nicho/src/almacen/` (subpath `./almacen`): puerto `PuertoAlmacen` (`lista`, `lee`, `crea` idempotente por `origen`, `versiones(negocio)` con el contrato `PuertoVersiones` del editor), adaptador de archivo (versión nueva en exclusiva con `wx`, landing nueva armada en carpeta temporal y renombrada) y adaptador Supabase por RPC sin importar `@supabase/supabase-js` (patrón de `tools/calendario`). Migración `supabase/migrations/20261109100000_lp_landings.sql`: `lp_inquilino`, `lp_membresia`, `lp_landing`, `lp_version`; ayudantes de pertenencia y disparadores en `lp_privado`; la base pone autor y hora, exige versión = última + 1 sobre la landing bloqueada (LP409 con el número actual en `detail`) y rechaza la especificación de otro negocio (LP422); sin `update` ni `delete` para `authenticated`; funciones públicas SECURITY INVOKER y sin `execute` para `anon`. Panel: cada página terminada entra al almacén (`origen = trio:<task_id>`) y su card trae `landing`; lo demás de la vista no cambió. Pruebas: 170/170 (11 en `pruebas/almacen.ts`, el mismo contrato en los dos adaptadores y el RLS actuando como cada rol en PGlite; 1 nueva en `pruebas/panel.ts`). Siembras a mano sobre la migración (política abierta, sin control de versión, autor sin forzar): las tres en rojo. `prueba:migraciones` 13 migraciones en verde y 5/5 siembras; inventario 322 unidades; READMEs conformes. En vivo: 43 de 43 páginas del laboratorio con su landing, y la segunda lectura devuelve las mismas.
Decisiones tomadas al mapear: la ruta **no** es única por negocio (dos borradores de la misma página conviven; el choque de rutas se revisa al publicar, fase 9); la aprobación (fase 5) y `lp_bloque_guardado` (fase 4) entran con su fase; sin `force row level security`, porque en Supabase el dueño de las funciones SECURITY DEFINER quedaría sujeto a políticas que son solo para `authenticated` y los ayudantes devolverían falso (PGlite corre como superusuario y no lo vería); la landing de la galería se registra al leer el panel, no al terminar la tarea, para cubrir también las páginas de la matriz. **Respaldo**: el contrato del producto (`src/features/landing-pages/BUSINESS_LOGIC.md`, firmado como hipótesis por el laboratorio el 2026-11-09) trae la tabla de respaldo de las `lp_*` (landings e historial: Crítica, en la fila de Supabase del servidor) y lo que tiene que entrar antes de las fases 8 y 9; su fila está en el §1 del índice. La app todavía no usa el adaptador Supabase: lo conecta la fase 3 con la sesión del usuario.

### Fase 3: Editor visual
**Objetivo**: pantalla del editor en el panel: lienzo con el paquete real, selección por clic, panel de ranuras, biblioteca de bloques, arrastrar para reordenar, selector de diseño y acción, vista móvil/escritorio, deshacer/rehacer y autoguardado con control de versión.
**Validación**: E2E con Playwright: abrir una landing de Turno 25 → cambiar un titular → mover un bloque → recargar (persiste) → deshacer; capturas móvil y escritorio.
**✅ Cerrada el 2026-11-09.** Pantalla `/landing-pages/editor/[inquilino]/[id]` (declarada en el enchufe del módulo) con barra (volver, estado de guardado, deshacer, rehacer, diseño, escritorio/celular), lista de secciones (clic, arrastrar, flechas, agregar de la biblioteca), lienzo y panel de la sección (texto libre, promesa de la lista, elementos con su figura y ajustes del catálogo). Estado en Zustand con una cola: cada cambio sale en orden con su `base`. Núcleo puro en `tools/landing-nicho/src/editor/sesion.ts` (`vistaEditor`, `guarda`); rutas de la galería en `servicios/editor.ts`; la app reenvía (`/api/landing-pages/editor/…`, declaradas en `prueba:a2a` y en `docs/REVISION-rutas-publicas.md`). Pruebas: 175/175 (5 nuevas de las rutas con un servidor HTTP real). Navegador (`evidencia/editor-navegador.ts`, sobre una copia de prueba): 17/17, con «Editar» desde la card, titular, arrastre, recarga que persiste, dos deshacer, cifra rechazada, liga que no navega, celular a 390 px por dentro, teléfono sin desborde, conflicto de dos pestañas y consola limpia. Capturas en `.datos/salida/editor/`. Typecheck, lint, inventario, READMEs, gobernanza, enchufes y migraciones en verde.
Decisiones tomadas al construir: **(1) el lienzo no es `srcdoc`**: la CSP del paquete (`style-src 'self'`, `base-uri 'none'`) resuelve `estilos.css` contra la URL del documento, así que el lienzo se sirve desde una ruta del mismo origen con el HTML byte por byte del render con marcas (lo prueba `editor-laboratorio.ts`); **(2) el marco va con `sandbox="allow-same-origin"`**: sin scripts ni envío de formulario, y el documento padre escucha los clics y pinta la selección por CSSOM; **(3) pantalla completa sobre la capa** (z-50, bajo su velo de z-60): con los paneles de la capa el lienzo quedaba en ~260 px; **(4) la página se dibuja a su ancho real** (1280 o 390) y se escala; **(5) autoguardado = cada cambio es una versión al momento**, el texto al salir del campo; **(6) sin selector de acción**: sigue siendo dato del negocio (fase 1); **(7) solo modo laboratorio**: la app reenvía a la galería y en producción da 503. Conectar el adaptador Supabase con la sesión del usuario queda para cuando haya base con las `lp_*` aplicadas (fase 9 o 10), con el mismo `guarda` puro.

### Fase 4: Sección libre y "guardar como bloque"
**Objetivo**: bloque `libre` con filas → columnas → elementos (titular, texto, imagen, botón, lista, espacio), estilos solo por token de marca, editable en el lienzo; los textos llevan procedencia y filtro como cualquier ranura, y un botón cuenta como acción para el chequeo de conversión. Además, guardar cualquier bloque en la biblioteca del inquilino y reusarlo.
**Validación**: siembras: un color o tamaño fuera de escala se rechaza, una promesa escrita a mano dentro de la sección libre se rechaza, un segundo CTA principal compuesto a mano queda en rojo en el Supervisor; un bloque guardado se inserta en otra landing con la misma huella de sección.
**✅ Cerrada el 2026-11-09.**
- **Sección libre.** Bloque `libre` en el contrato: filas de 1 a 3 columnas, hasta 6 filas y hasta 6 elementos por columna. Los elementos son titular (m/l/xl), texto (s/m/l, tono normal o suave), lista (hasta 8 renglones), promesa de la lista, imagen (figura del catálogo), botón y espacio (s/m/l). La sección admite fondo, espacio y alineación.
- **Render.** HTML en `render/html.ts` y CSS solo si la página tiene una (`render/libre.ts`): sin sección libre, la hoja sale idéntica.
- **Editor.** Un parche `libre` con 10 acciones (`editor/libre.ts`); los textos van por el parche `texto` y las promesas por `promesa`, como en cualquier ranura.
- **Biblioteca.** `editor/biblioteca.ts`: se guardan casos, objeciones, respaldo, oferta y libre. `inserta-bloque` revisa todo contra la página de destino: esquema, filtro, promesa de la lista de ese nicho, respaldo recalculado y etiquetas declaradas. La procedencia se rehace.
- **Almacén.** Nueva migración `20261109200000_lp_bloques.sql` (`lp_bloque_guardado`, RLS por membresía, autor y hora de la base, solo tipos guardables). El puerto `biblioteca(negocio)` funciona en archivo y en Supabase.
- **Pantalla.** Panel de la sección libre, «Guardar en la biblioteca» y «De la biblioteca del negocio» en «Agregar sección». Ruta `…/biblioteca` declarada.
- **Pruebas.** 186/186: 7 en `pruebas/libre.ts`, con las cuatro siembras del plan juzgadas por el Supervisor; 3 de la biblioteca en el almacén, con su siembra de política abierta en rojo; 1 de la ruta.
- **Navegador.** `evidencia/libre-navegador.ts`: 40/40 páginas con sección libre aprobadas con Chromium (5 páginas × 4 diseños × fondo claro u oscuro). `evidencia/editor-navegador.ts`: 22/22, con componer, rechazo, guardar e insertar en otra landing igual byte por byte.
- **Revisiones.** Typecheck, lint, inventario (323), READMEs, gobernanza, enchufes, migraciones (14) y `prueba:a2a` en verde.

Decisiones tomadas al construir:
- **El botón de la sección libre es la acción principal del negocio**, sin texto ni destino propios. Así cuenta para la conversión y un segundo CTA distinto no se puede componer en el editor; si se cuela en el paquete, `una_accion_principal` lo pone en rojo.
- **No se tocaron las reglas ni los chequeos del Supervisor.** Lo libre lleva procedencia `libre` y pasa los chequeos de siempre. Sin CDC.
- **«Editable en el lienzo» es elegir la sección con un clic.** Lo editable va en el panel; editar el texto dentro de la página queda fuera.
- **Lo que se guarda en la biblioteca.** La primera pantalla, el índice, el precio y el cierre no se guardan: son de cada página o datos del negocio.
- **Borrar de la biblioteca** entra cuando haga falta.
- **Respaldo.** La fila de `lp_bloque_guardado` entró a la tabla de respaldo del contrato antes de construirla (Media).

### Fase 5: Revisión y aprobación en el editor
**Objetivo**: correr el Supervisor sobre la versión actual desde el editor, ubicar cada hallazgo en su bloque, mostrar lo POR CONFIRMAR, aprobar la huella y revocarla al editar.
**Validación**: una siembra por familia de chequeo, hecha desde el editor, queda en rojo y señalada en su bloque; aprobar y luego editar deja la aprobación revocada.
**✅ Cerrada el 2026-11-09.**
- **Revisión.** `servicios/revision.ts` arma el mismo Supervisor del trío (reglas, `CHEQUEOS` y medidor con Chromium) sobre el paquete exacto de la versión, en un volumen y un expediente aparte (`.datos/revisiones/`): revisar desde el editor no toca las tareas del trío. Una revisión a la vez.
- **Hallazgos en su sección.** `editor/revision.ts` (puro) ubica cada hallazgo por el texto que cita (de la última cita a la primera: la primera puede ser la regla misma) y, si no cita, por su regla (acción en la primera pantalla, botón, dato personal). Lo que no se puede ubicar queda en «Toda la página». También arma lo que falta confirmar.
- **Aprobación.** Nueva migración `20261109300000_lp_aprobaciones.sql` (`lp_aprobacion`): una por versión, solo de la versión actual (LP409), sin reescribirse, y quién y cuándo los pone la base. El puerto `aprobaciones(negocio)` funciona en archivo y en Supabase con la misma semántica: una versión ya aprobada devuelve su constancia; si no, solo se aprueba la actual. La galería aprueba solo con la revisión aprobada de esa versión y la huella revisada todavía en disco. La huella es `huellaDe` del trío.
- **Vista y pantalla.** La vista trae `revision` (solo si es de la versión actual), `porConfirmar` y `aprobacion` con `vigente`. En la pantalla, el panel «Revisión y aprobación» agrupa los hallazgos por sección (un clic la elige) y el lienzo marca en rojo punteado las secciones con hallazgos. Rutas `…/revision` y `…/aprobacion` declaradas; revisar espera hasta 3 minutos.
- **Pruebas.** 192/192. En `pruebas/revision.ts`, seis familias sembradas en una versión (claims, texto libre, prueba, patrones oscuros, privacidad, marca) quedan en rojo y en los casos; conversión queda en la primera pantalla y rendimiento en la página entera; más el ciclo completo por las rutas. En `pruebas/almacen.ts`, 3 pruebas nuevas de aprobaciones, con RLS.
- **Navegador.** `evidencia/editor-navegador.ts`: 27/27, con revisar (27 de 27 chequeos con Chromium), aprobar, editar y ver la aprobación revocada, y una versión sembrada con urgencia falsa en rojo, señalada en «Preguntas» y sin poder aprobarse.
- **Revisiones.** Typecheck, lint, inventario (324), READMEs, gobernanza, enchufes, migraciones (15) y `prueba:a2a` en verde. La fila de respaldo de `lp_aprobacion` (Crítica) entró al contrato antes de construirla.

Decisiones tomadas al construir:
- **El límite de la base.** Con la sesión del usuario, la base no puede saber si el Supervisor aprobó una huella: un miembro podría insertar una aprobación por la API sin revisión. Lo cierra la fase 9: publicar vuelve a juzgar el paquete exacto antes de subirlo, y sin ese veredicto no se publica. Queda como gotcha.
- **Cualquier miembro aprueba** (dueño o editor). Si publicar debe quedar solo para el dueño, es una política de la fase 9.
- **Desde el editor el pedido va sin anuncio.** Si una landing vino de un anuncio, `promesa_del_anuncio` no se juzga aquí. Leer el pedido original del trío queda pendiente.
- **Se aprueba con pendientes a la vista.** Si se publica con algo POR CONFIRMAR se decide en la fase 9, como dice el contrato.

### Fase 6: IA desde el editor
**Objetivo**: pedir al trío una landing (nicho × etapa) y "reescribir este bloque" solo en ranuras libres, atado a la lista de promesas, con gasto registrado y tope (clase `redaccion-de-marketing`).
**Validación**: generar y reescribir con modelo real o, sin saldo, con el motor determinista; una salida con promesa inventada se rechaza; el gasto queda en la contabilidad, con coste `null` si falta el uso.
**✅ Cerrada el 2026-11-09.**
- **Reescribir con IA.** `servicios/reescritura.ts` le pide al trío, por el flujo de siempre, una página del mismo negocio, nicho, etapa y diseño. Acota el mapa con «quita …» hasta dejar ese nicho, dice «sí» y espera la tarea. El pedido no se registra en el panel.
- **Propuesta.** `editor/reescritura.ts` (puro) toma de la sección del mismo tipo solo los textos libres. Las promesas no se tocan. Cada texto pasa el filtro del editor y lo que no pasa se descarta con su motivo.
- **Aceptar.** Es el parche `reescritura`: todos los cambios de una sección, el mismo filtro, una versión «Reescribió una sección con IA» y procedencia «reescritura con IA (tarea), aceptada por …».
- **Pantalla.** Junto a cada sección reescribible: el avance, la propuesta con antes y después, lo descartado y el gasto, y los botones «Usar estos textos» y «Descartar». Ruta `…/reescritura` declarada.
- **Gasto y llave.** La llave sigue solo en el Ejecutor, con `TOPES_CORRIDA`. El gasto sale del libro del Ejecutor por la tarea; una llamada sin uso queda en `null` y se dice. El laboratorio enciende el modelo solo con `--modelo`.
- **Pruebas.** 197/197: 5 en `pruebas/reescritura.ts`, con la promesa inventada descartada y rechazada al aceptar, y un Orquestador de prueba que verifica las respuestas exactas al mapa y el gasto con una fila `null`.
- **Navegador.** `evidencia/editor-navegador.ts`: 30/30 con plantillas, y otra vez con el modelo real: una llamada de `anthropic/claude-sonnet-5` por la clase `redaccion-de-marketing`, US$0.0083 con su uso (1508 de entrada y 527 de salida), las preguntas reescritas y las respuestas (promesas) intactas.
- **Revisiones.** Typecheck, lint, inventario, READMEs, gobernanza, enchufes, migraciones y `prueba:a2a` en verde.

Decisiones tomadas al construir:
- **Sin CDC.** No hay prompt, clase, regla ni skill nuevos: se reusa la generación de página completa y se toma lo de una sección. Cuesta una página por reescritura, alrededor de un centavo, a cambio de no tocar la superficie firmada.
- **«Pedir al trío una landing (nicho × etapa)» ya existe.** Es «Nueva landing», donde el mapa se corrige con «quita …»; la página queda en el panel con «Editar» (fase 2). No se agregó otra pantalla.
- **La página madre no se pide sola:** el mapa no se queda sin nichos, así que el trío escribe también un nicho, y la pantalla lo dice.
- **El contexto va declarado y mínimo** (sin las objeciones del pedido original). La cantidad de preguntas puede cambiar; solo se toman los campos que existen en las dos.
- **Una propuesta de otra versión no se aplica:** si la página cambió mientras el trío escribía, la pantalla pide otra.

### Fase 7: Plantillas
**Objetivo**: crear desde etapa + diseño (anatomía por etapa), duplicar una landing y usar las páginas de Turno 25 como set inicial.
**Validación**: crear desde cada etapa y diseño da una especificación válida que el Supervisor puede juzgar.
**✅ Cerrada el 2026-11-09.**
- **Plantilla.** `editor/plantillas.ts` (puro): `especificacionDePlantilla` corre el mismo generador con cada ranura del redactor en POR CONFIRMAR. La anatomía de la etapa (secciones, orden, promesas de la lista, acción, formulario, SEO) sale idéntica a la del trío. La procedencia de esos textos queda como «lo que falta confirmar», no como del redactor, y lleva el pendiente de textos del editor. La madre solo va en Descubre, y sin marca confirmada no hay plantilla.
- **Duplicar.** Copia la versión actual de una landing del mismo negocio, con «Copia de …». Empieza en la versión 1 y no hereda la aprobación.
- **Galería.** `servicios/plantillas.ts` con `POST /api/landings/plantilla` y `POST /api/landings/<negocio>/<id>/copia`. El origen lleva un `pedido` (UUID del formulario): `plantilla:<pedido>` y `copia:<id>@<versión>:<pedido>`, así un doble envío cae en la misma landing. `propias()` alimenta el panel. La marca sale del expediente del Orquestador (`resuelveMarca`).
- **Panel.** Las cards de plantilla y copia van junto a las del trío, con `origen`, «Desde plantilla» o «Copia», y «Borrador» o «Aprobada». Abren el editor en la misma pestaña, y su foto se toma en segundo plano, una por versión. Los negocios llegan con sus nichos y con `casa`, y Turno 25 va primero.
- **Pantalla.** «Nueva landing» tiene tres caminos: pedirla al trío (lo de antes), desde una plantilla (negocio, página, etapa con la foto de una página real del trío y diseño) y duplicar una página (las de Turno 25 primero). Rutas `…/plantilla` y `…/copia` declaradas en `prueba:a2a` y en la revisión de rutas públicas.
- **Pruebas.** 204/204. `pruebas/plantillas.ts` cubre:
  - los 4 negocios × (madre + nichos × 3 etapas) × 4 diseños: anatomía igual a la del trío, textos POR CONFIRMAR, promesas en su lugar y render;
  - el Supervisor juzga la plantilla entera (27 gates, ninguno sin ejecutar) y, escrita por parches de texto, la aprueba;
  - lo que no se arma;
  - las rutas, con idempotencia y negocio ajeno;
  - aprobar con textos por escribir: 422.
- **Navegador.** `evidencia/plantillas-navegador.ts`: 17/17 en Chromium con el Supervisor real. Al terminar borra lo que creó. `evidencia/editor-navegador.ts` sigue en 30/30.
- **Revisiones.** Typecheck, lint (sin avisos nuevos), inventario, READMEs, gobernanza 172/172, enchufes 32/32 y `prueba:a2a` 15/15. Sin migraciones nuevas.

Decisiones tomadas al construir:
- **«Las páginas de Turno 25 como set inicial».** Turno 25 va primero en los tres caminos. Sus páginas del trío son las fotos de ejemplo de cada etapa y diseño, y las primeras que se ofrecen para duplicar. Usar una página de Turno 25 como molde de **otro** negocio (su estructura con las promesas del otro) no entró: las promesas son de cada negocio y no cruzan. Entra el día que haya un inquilino de marca blanca real.
- **No se aprueba con textos POR CONFIRMAR.** El Supervisor aprueba una plantilla con todos sus textos en POR CONFIRMAR: no tiene un chequeo para eso, y agregarlo es un CDC. El editor (la galería y el botón) ya no aprueba mientras quede un texto por escribir. Lo que falta del negocio (dominio, logo, video, precio) sigue sin frenar y a la vista, como se decidió en la fase 5.
- **Sin relleno.** Los textos de la plantilla nacen POR CONFIRMAR, no con las frases del redactor de plantillas: una frase neutra podría aprobarse y publicarse sin que nadie la leyera. Para escribirlos están el editor y «Reescribir con IA».
- **El panel no lista las copias de prueba** (`prueba:…`): solo plantillas, copias y las del trío.

### Fase 8: Formularios y contactos — GATE HUMANO (C3 + AISIA)
**Objetivo**: redactar C3, AISIA, el aviso de privacidad y la retención del manifiesto para que el laboratorio los firme. Después: endpoint público del formulario con rol dedicado sin bypass de RLS, consentimiento append-only, límite anti-bots, UTM, y en el panel la lista de contactos con export CSV y borrado a petición.
**Validación**: sin firma la fase no pasa de los borradores. Con firma: un envío crea contacto y consentimiento, un envío masivo se corta, el borrado elimina el contacto, y no hay `service_role` en la ruta (verificable en código).
**✍ Firmada el 2026-11-10** por el laboratorio (lisagomez): C3, AISIA y el aviso **como borrador**, con las recomendaciones del agente tal cual (Turno 25 capta con formulario: nombre, correo, empresa y teléfono opcional; una sola finalidad; casilla sin marcar; 12 meses de retención, 20 + 15 días hábiles a petición, copias de 365 días y fuera del archivo legal; sin doble confirmación ni CAPTCHA; 5 por IP por hora y 200 por landing al día; sin guardar la IP). La firma abrió construir y probar en el laboratorio, no captar personas reales.
**✅ Cerrada el 2026-11-10**, con el CDC de dos chequeos del Supervisor firmado el mismo día (entrada en `.claude/gobernanza/BITACORA-CDC.md`). Solo laboratorio: la captura real espera el aviso vigente, la fase 9 y `LANDINGS_CAPTURA_REAL=1`.
- **Contrato y render.** `destino.opcionales` (campos que se pueden dejar vacíos) y `privacidad.version` (la versión del aviso; sin ella no hay formulario). Todo formulario lleva la casilla del aviso (`acepto_aviso`, sin marcar y `required`) y un campo trampa (`pagina_web`, fuera de la vista, `aria-hidden` y `tabindex="-1"`), con su procedencia. Un destino de la misma página (`/formulario`) no suma orígenes a la CSP. Turno 25 pasa de una liga de agenda POR CONFIRMAR al formulario firmado, con el aviso en `/aviso-de-privacidad/`. Faro Textil (ficticia) declara la versión de su aviso.
- **`src/contactos/`** (subpath `./contactos`): puerto con dos mitades (la recepción solo guarda; el panel lista, exporta y borra), lectura del envío (`leeEnvio`: 4 KB, solo las llaves de la página, trampa, casilla, largos, forma de correo y teléfono, el motivo no repite lo escrito), UTM del `Referer`, límite por IP con la IP en hash salado en memoria, CSV neutralizado, retención, adaptador de archivo y los de la base. El gate de la captura real (`LANDINGS_CAPTURA_REAL=1`) lo pone una persona.
- **Base.** `supabase/migrations/20261110100000_lp_contactos.sql`: `lp_contacto`, `lp_envio`, `lp_consentimiento` (no se edita), `lp_borrado` (constancia sin datos personales) y `lp_bitacora_contactos`; rol `lp_formulario` sin privilegios de tabla que solo ejecuta `lp_recepcion.recibe_envio` (SECURITY DEFINER en un esquema propio: valida la landing y su aprobación, el tope diario con la landing bloqueada, junta repetidos); `purga_contactos` y `reaplica_borrados` solo para el dueño; RLS por membresía y las funciones del panel SECURITY INVOKER.
- **Laboratorio.** `servicios/contactos.ts`: la **vista de laboratorio** (`http://<negocio>--<landing>.localhost:4780/`) sirve la última versión aprobada en la raíz de su propio origen, como un dominio, sin publicar; recibe `/formulario` y sirve el aviso borrador. Rutas del panel `/api/contactos/<negocio>` (lista), `/exporta` (CSV, a la bitácora) y `/<contacto>` (borrar).
- **App.** Pantalla «Contactos» por negocio, enlace a la vista de laboratorio en la card aprobada y rutas que reenvían a la galería (en producción, 503).
- **Pruebas.** 227/227 en la herramienta: 8 en `pruebas/formulario.ts` (render, lectura, UTM, límite, CSV, archivo, retención, vista por HTTP real y `service_role` ausente), 11 en `pruebas/contactos-base.ts` (PGlite actuando como cada rol, con 4 siembras a mano sobre la migración, las cuatro en rojo) y 4 siembras nuevas del Supervisor.
- **Navegador.** `evidencia/formulario-navegador.ts`: 18/18 con el Supervisor real (plantilla de Turno 25 escrita, revisada y aprobada → vista de laboratorio → sin casilla no se envía, con ella sí y sin repetir lo escrito → «Contactos» → CSV con la fórmula neutralizada → el sexto envío de la hora cortado → borrar a petición y la bitácora). Las de antes, con el formulario nuevo en Turno 25: editor 30/30, plantillas 17/17, ajustes 40/40 y sección libre 40/40.
- **Revisiones.** Typecheck, lint (64 avisos, los de antes), inventario (325), READMEs, gobernanza 172/172, enchufes 32/32, `prueba:a2a` 15/15 y `prueba:migraciones` (16 migraciones) en verde.

Decisiones tomadas al construir:
- **La vista de laboratorio por origen propio** (`*.localhost`), no por carpeta: el formulario y el aviso son rutas de la raíz, igual que en el dominio de la fase 9, y la misma página sirve en los dos sin reescribir ligas.
- **La landing la dice el origen, no un campo oculto**: el envío no trae ids que se puedan cambiar. La versión que recibe es la última aprobada, la que se sirvió.
- **La constancia del borrado guarda el id del contacto**, no la landing: un contacto puede venir de varias landings, y el id (que fuera de la copia no identifica a nadie) es lo que deja volver a aplicar el borrado al restaurar una copia.
- **El cambio de dos chequeos del Supervisor es CDC** (`docs/goals/landing-nicho-propuestas/cdc-formulario-supervisor.md`): `formulario_con_aviso` exige la casilla obligatoria y `campos_minimos` exime solo la casilla y la trampa con su forma exacta. Sin él, `campos_minimos` rechaza toda página con formulario. Firmado por el laboratorio con el cierre de la fase.
- **Brecha que queda en la base**: Postgres le da a todo rol las funciones de `public` que no revocan `execute` a `public`. Las `lp_` lo revocan; `lp_formulario` no tiene privilegios de tabla, así que una función SECURITY INVOKER ajena no le lee nada, y `prueba:migraciones` ya exige que ninguna SECURITY DEFINER de `public` la ejecute `anon`.

### Fase 9: Publicación y dominio propio — GATE HUMANO
**Objetivo**: publicar el paquete aprobado (huella verificada al copiarlo) como archivos estáticos servidos por Caddy, dominios propios con TLS bajo demanda que pregunta a la lista registrada, robots y sitemap por dominio, despublicar y volver a la versión anterior.
**Validación**: en un dominio de prueba la página abre con HTTPS y su huella coincide con la aprobada; un dominio no registrado no obtiene certificado; despublicar la retira.
**✍ Firmada el 2026-11-10** por el laboratorio (lisagomez): la revisión 2 del C3 y la AISIA de la publicación. La firma abrió construir y probar en el laboratorio, no publicar en internet.
- **Decisiones del laboratorio** (2026-11-10, antes de redactar): se prueba primero **en el laboratorio** (un Caddy local con certificados de prueba, dominios `.test` y `.localhost`, sin gasto y sin nada en internet); una página **con formulario no se publica** mientras el aviso no esté vigente; **nada se publica con algo POR CONFIRMAR**.
- **C3, revisión 2** (`docs/goals/landing-nicho-c3.md`): T-17 a T-27 (certificados solo para dominios registrados y verificados, re-juicio y huella al publicar, que cierra T-5, dominio ajeno, ruta pisada, escribir fuera de la carpeta, los tres bloqueos decididos, marca ficticia en dominio real, promesa vieja, despublicar, administración de Caddy).
- **AISIA de la publicación** (`docs/goals/landing-nicho-aisia-publicacion.md`): quien lee, el negocio, quien publica, dominios ajenos y exclusión. Decisión: mitigar.
- **Firmar abre** construir y probar en el laboratorio. **No abre** internet: eso pide un servidor contratado, el dominio del negocio apuntado y `LANDINGS_PUBLICACION_REAL=1`, que pone una persona.
**✅ Cerrada el 2026-11-10 en el laboratorio.** Internet espera un servidor contratado, el dominio del negocio apuntado a él y `LANDINGS_PUBLICACION_REAL=1`; una página con formulario, además, el aviso vigente.
- **`src/publicacion/`** (subpath `./publicacion`): puerto de dominios y publicaciones; `revisaPublicacion` con cada motivo por el que no se publica (dominio ajeno o sin verificar, la dirección que declara la página, aprobación, re-juicio y huella, nada POR CONFIRMAR, formulario sin aviso vigente, marca ficticia fuera de `.test`/`.localhost`, internet sin `LANDINGS_PUBLICACION_REAL=1`, promesas sin confirmar, ruta ocupada); `armaSitio` y `activaFoto` (la foto entera del dominio y el enlace `actual` cambiado de un golpe, tres fotos guardadas); adaptador de archivo y el de la base.
- **Contrato y datos.** `privacidad.vigente` (lo declara una persona tras el abogado; sin él no se publica un formulario). Las marcas ficticias pasan de `.invalid` a `.test`, para poder publicarse en el laboratorio.
- **Base.** `supabase/migrations/20261110200000_lp_publicacion.sql`: `lp_dominio` y `lp_publicacion` (una activa por ruta, nada se borra); rol `lp_publicador` sin privilegios de tabla y su esquema `lp_publicador_api` (registrar, verificar, publicar con aprobación, huella y dirección comprobadas en la base, retirar, `permitido`); los miembros solo leen.
- **Laboratorio.** `servicios/publicacion.ts`: dominios (alta, verificación por persona en los de prueba y por TXT en los reales), `previa`, publicar (lo barato primero y después el Supervisor real, sin gastar un juicio en lo bloqueado), despublicar y `/caddy/permitido`. `caddy/Caddyfile.laboratorio`: autoridad local, `on_demand` con `ask`, `strict_sni_host`, Host validado, raíz en la foto montada solo para leer, HTML sin caché larga y sin administración.
- **App.** Pantalla «Publicación» por negocio (dominios con alta y verificación, publicadas con despublicar en dos pasos, historia), panel «Publicar» en el editor cuando la versión actual está aprobada (dominio, motivos por dominio, promesas a confirmar, reemplazar cuando la ruta está ocupada) y rutas que reenvían a la galería (en producción, 503).
- **Pruebas.** 239/239 en la herramienta: 6 en `pruebas/publicacion.ts` (cada motivo, el sitio y la foto, el registro, la galería por HTTP real con una página sin su versión que no traba el dominio, y Turno 25 bloqueado sin gastar un juicio) y 6 en `pruebas/publicacion-base.ts` (PGlite actuando como cada rol, con 5 siembras a mano sobre la migración, las cinco en rojo).
- **Navegador.** `evidencia/publicacion-caddy.ts`: 17/17 con un Caddy real en Docker y certificados de prueba (HTTPS byte por byte, sin certificado para un dominio ajeno o sin verificar, Host cruzado con 421, reemplazar, volver a la versión 1, despublicar). `evidencia/publicacion-navegador.ts`: 8/8 desde la pantalla con el Supervisor real. Las de antes: editor 30/30, plantillas 17/17, formulario 18/18, ajustes 40/40 y sección libre 40/40.
- **Revisiones.** Typecheck, lint (64 avisos, los de antes), inventario (326), READMEs, gobernanza 172/172, enchufes 32/32, `prueba:a2a` 15/15 y `prueba:migraciones` (17 migraciones) en verde.

Decisiones tomadas al construir:
- **La página declara su dirección y solo se publica ahí**: el dominio elegido tiene que ser el de su URL canónica (que entra en la huella). Una landing de un negocio que cambia de dominio se rehace; Turno 25, con el dominio por confirmar, no se publica.
- **«POR CONFIRMAR» es lo que se ve**: bloquea lo que la página dice (precio, video) y los textos por escribir. El logo que falta no bloquea: la página muestra el nombre y no un hueco.
- **Volver a la versión anterior = publicarla otra vez** con todos los controles (T-26), no un atajo.
- **Fotos, no archivos sueltos**: la raíz de un dominio contiene las carpetas de sus otras páginas, así que renombrar la carpeta de una ruta no es atómico; la foto entera sí.

### Fase 10: Validación Final
**Objetivo**: sistema funcionando de punta a punta.
**Validación**:
- [x] `npm run validate` pasa (typecheck + build + verificador de gobernanza): **36/36 gates activos y sellado** el 2026-11-10 (árbol `7d643869df2b`), con 12 inactivos declarados
- [x] `npm --prefix tools/landing-nicho run prueba` en verde, con las siembras nuevas: 239/239 (dentro de `prueba:tools`)
- [x] Playwright: generar → editar → revisar → aprobar → (con gates) publicar → enviar formulario → ver contacto: `evidencia/recorrido-final.ts`, 12/12. La cadena va en dos caminos, porque una página con formulario no se publica sin aviso vigente (C3 T-22): Nogal y Sal se genera, se edita, se revisa, se aprueba, se publica y Caddy la sirve por HTTPS; Turno 25 recibe el contacto en su vista de laboratorio
- [ ] Criterios de éxito cumplidos: 7 de 8. Falta el de una persona sin conocimientos técnicos en menos de 10 minutos, que mide el laboratorio

**✅ Cerrada el 2026-11-10** en el laboratorio. El `validate` completo cazó dos cosas que los gates sueltos no veían (los colores fuera de la marca en el editor y un nombre que el verificador lee como identificador de caso), ya corregidas; ver Aprendizajes.

---

## Fuera de alcance
Estilos sueltos al píxel (hex, px, fuentes fuera de la marca) y código personalizado, medición de conversión y pruebas A/B (corrida 2 del goal), cobros/checkout, embudos de varios pasos, popups, colaboración en tiempo real y videos de plataformas con rastreadores.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-11-09: el typecheck de la raíz también compila las pruebas y la evidencia de `tools/`
- **Error**: `npm --prefix tools/landing-nicho run prueba` pasaba, pero `npm run typecheck` de la raíz falló en `pruebas/editor.ts` (estrechar el tipo de `s.bloques[i]` repitiendo el índice no funciona) y en `evidencia/` (el hallazgo trae `evidencia`, no `detalle`).
- **Fix**: guardar el bloque en una variable antes de estrechar por `tipo`; usar los campos del tipo `Hallazgo` del trío.
- **Aplicar en**: toda prueba o script nuevo de `tools/*`: correr también el typecheck de la raíz, no solo la suite de la herramienta.

### 2026-11-09: un PRP nuevo cambia el inventario
- **Error**: `verifica:inventario` marcó `INVENTARIO.md` divergente tras crear este PRP (TPL-especificaciones pasa de 78 a 79 unidades).
- **Fix**: `npm run inventario:vista` y versionar el `INVENTARIO.md` regenerado junto con el PRP.
- **Aplicar en**: cualquier archivo nuevo bajo una fuente del inventario (PRPs, specs, goals, migraciones).

### 2026-11-09: una migración nueva necesita dueño en el inventario
- **Error**: `verifica:inventario` marcó `supabase/migrations/20261109100000_lp_landings.sql` como NUEVO: el patrón `supabase/migrations/*.sql` es fuente del inventario y cada archivo tiene que caer en el `cubre` de un activo.
- **Fix**: agregarla al `cubre` de `TPL-feature-landing-pages` (la vista que usa las tablas) y `npm run inventario:vista`.
- **Aplicar en**: toda migración nueva: se da de alta en el activo que la usa en la misma entrega.

### 2026-11-09: dos adaptadores, la misma semántica también en los bordes
- **Error**: aprobar otra vez una versión ya aprobada que ya no es la actual devolvía su constancia en Supabase y daba conflicto en archivo; la prueba pasaba en los dos por cómo estaba escrita.
- **Fix**: el adaptador de archivo busca primero la constancia, como la función de la base, y la prueba lo afirma de forma explícita.
- **Aplicar en**: cada operación del puerto: probar el caso borde con una aserción por resultado, no con una cadena que acepta dos caminos.

### 2026-11-09: una tabla nueva entra al contrato del producto antes de construirse
- **Error evitado**: `lp_bloque_guardado` estaba en el contrato como «con su fase», pero fuera de su tabla de respaldo.
- **Fix**: la fila se agregó (Media, en la fila de Supabase del servidor) en la misma fase que crea la tabla, con su fecha.
- **Aplicar en**: las fases 5, 8 y 9 (aprobación, contactos y consentimientos, dominios): cada tabla nueva lleva su fila de respaldo antes del código.

### 2026-11-09: el velo de bienvenida de la capa tapa cualquier recorrido nuevo
- **Error**: el primer recorrido del editor se colgó: el velo «Hola, soy Brújula» (`data-capa-ranura="primer-arranque"`) interceptaba los clics.
- **Fix**: sembrar en `localStorage` la guía ya vista (`capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque`) con `addInitScript`, como `scripts/banco/recorrido.mjs`.
- **Aplicar en**: todo recorrido de Playwright sobre una pantalla de `(main)`.

### 2026-11-09: un marco con `sandbox` llena la consola de avisos que no son errores
- **Error**: «Blocked script execution … frame is sandboxed» salía como error de consola en cada carga del lienzo (el JSON-LD es un `<script>`).
- **Fix**: el recorrido los cuenta aparte como prueba de que el sandbox actúa, y también separa los 422/409 que provoca a propósito.
- **Aplicar en**: recorridos que vigilan la consola y cargan un marco con `sandbox`.

### 2026-11-09: `dragover` llega antes del siguiente render de React
- **Error de diseño evitado**: con el índice arrastrado solo en el estado, el primer `dragover` todavía ve `null`, no llama a `preventDefault` y el `drop` no ocurre.
- **Fix**: el índice va en un `useRef`; el estado solo pinta la opacidad.
- **Aplicar en**: cualquier arrastrar y soltar con HTML5 en React.

### 2026-11-09: PGlite no ve lo que `force row level security` le haría a Supabase
- **Error evitado**: con RLS forzada, el dueño de las tablas también pasa por las políticas. En PGlite el dueño es superusuario y las salta siempre, así que las pruebas pasarían; en Supabase los ayudantes SECURITY DEFINER correrían como un dueño sin política propia y devolverían falso para todos.
- **Fix**: RLS sin `force`, como el buzón; las invariantes que importan (autor, versión, negocio) las ponen disparadores, no las políticas.
- **Aplicar en**: cualquier migración con ayudantes SECURITY DEFINER que lean tablas con RLS.

### 2026-11-09: el Supervisor aprueba una página llena de POR CONFIRMAR
- **Error evitado**: una plantilla recién creada pasó los 27 chequeos con todos sus textos en POR CONFIRMAR, y el editor la dejaba aprobar.
- **Fix**: aprobar en el editor exige cero ranuras en POR CONFIRMAR (galería con 422 y botón deshabilitado con el motivo). El Supervisor no se tocó: un chequeo nuevo es CDC.
- **Aplicar en**: la fase 9. Publicar debe exigir lo mismo o más, y decidir ahí si el Supervisor gana ese chequeo.

### 2026-11-09: en la madre, el titular puede ser el lema de la marca
- **Error**: la prueba esperaba POR CONFIRMAR en todo texto `libre-o-promesa` que no fuera promesa, y la madre de Nogal y Sal trae su lema.
- **Fix**: el lema es dato del negocio; la plantilla lo deja y la prueba lo excluye como a las promesas.
- **Aplicar en**: cualquier recorrido de «lo que escribe una persona»: promesas y lema no cuentan.

---

### 2026-11-10: el chequeo móvil exige 44 px de alto en todo `input` visible
- **Error**: la casilla del aviso, nativa y de 22 px, pasó las pruebas con medición sana y el Supervisor real la rechazó en Chromium (`movil_sin_desborde`: «objetivo táctil chico: input de 22 px»).
- **Fix**: la casilla se dibuja de 24 px y su caja mide 44 de alto; la etiqueta también la marca. Lo cazó la evidencia con navegador, no la suite.
- **Aplicar en**: todo control nuevo del render: correr la evidencia con el Supervisor real, no solo la suite con medidor inyectado.

### 2026-11-10: con Next en desarrollo, el recorrido abre `localhost`, no `127.0.0.1`
- **Error**: en `127.0.0.1` Next bloquea `/_next/hmr` por origen cruzado de desarrollo, la pantalla no se hidrata y se queda en «Cargando…».
- **Fix**: los recorridos de Playwright usan `http://localhost:<puerto>`.
- **Aplicar en**: toda evidencia contra la app en desarrollo.

### 2026-11-10: un campo fijo del render es un campo para el Supervisor
- **Error evitado**: la casilla del aviso y el campo trampa son `input` que el negocio no declara: `campos_minimos` habría rechazado toda página con formulario, y relajarlo sin más habría sido un cambio de reglas sin firma.
- **Fix**: la excepción es exacta (nombre, tipo y `tabindex`), `formulario_con_aviso` gana la exigencia de la casilla, cada lado lleva su siembra y el cambio va como CDC aparte.
- **Aplicar en**: la fase 9 y todo lo que el render agregue a la página: si toca lo que mide un chequeo, es CDC.

### 2026-11-10: con Caddy, el `Host` puede no ser el dominio del certificado
- **Error evitado**: con `root * /srv/sitios/{host}/actual`, una conexión TLS válida para un dominio podía pedir otro con la cabecera `Host`, y un `Host` raro llegaría a la ruta de la carpeta.
- **Fix**: `strict_sni_host on` (un `Host` distinto del SNI recibe 421) y un `Host` que no es un nombre de dominio bien formado recibe 400 antes de tocar la carpeta. La evidencia prueba los dos.
- **Aplicar en**: el Caddyfile del servidor real de la fase 9 y todo sitio servido por `{host}`.

### 2026-11-10: la URL canónica entra en la huella
- **Error evitado**: publicar en un dominio distinto del que declara la página habría servido un canónico y un sitemap que apuntan a otro lado, y reescribirlos habría roto la huella aprobada.
- **Fix**: solo se publica en el dominio de la URL canónica; las marcas ficticias pasan a `.test` para poder probarse.
- **Aplicar en**: cambiar el dominio de un negocio pide rehacer sus landings (un parche de dirección es trabajo futuro).

### 2026-11-10: `verify:gobernanza` solo lee lo versionado
- **Error**: `verify:gobernanza` pasó 172/172 antes del commit de la fase 9 y `validate` lo puso en rojo después: la comprobación de identificadores de caso (`T` seguida de dígitos) lee `git ls-files`, y una prueba nueva tenía una constante con ese nombre (la letra y el número de Turno).
- **Fix**: la constante se llama `DOMINIO_TURNO`.
- **Aplicar en**: correr `verify:gobernanza` después de `git add` (o el `validate` completo antes de cerrar), y no nombrar nada `T` + número.

### 2026-11-10: las fases cerraron con gates sueltos, no con `validate`
- **Error**: de la fase 3 a la 9 se cerró corriendo typecheck, lint, inventario, READMEs, gobernanza y enchufes uno por uno. `revisa:interfaz` (el trinquete de color de la marca) no estaba en esa lista, y los componentes del editor acumularon 45 colores sueltos (`bg-red-50`, `text-amber-900`, dos hex en el lienzo) hasta que lo cazó el `validate` de la fase 10.
- **Fix**: los estados van con sus tokens (`peligro`, `aviso`, `exito`, `info`, `-suave` y `-texto`), `bg-white` pasa a `bg-card`, y el lienzo lee el color de los tokens del panel (es otro documento y no tiene las clases).
- **Aplicar en**: cerrar cada fase con `npm run validate` completo, no con una lista de gates escogida a mano.

## Gotchas

- [x] Las marcas del lienzo (`data-bloque`) jamás llegan al paquete publicado: la huella se calcula sin ellas, con una prueba que lo demuestre (fase 1)
- [x] La CSP del paquete bloquea scripts dentro del iframe; el overlay va en el documento padre (marco del mismo origen con `sandbox="allow-same-origin"`)
- [x] Caddy manda `X-Frame-Options SAMEORIGIN`; el lienzo es una URL del mismo origen (no `srcdoc`: con `base-uri 'none'` la hoja no cargaría)
- [x] Las migraciones se aplican a mano y dos veces: `if not exists`, sin datos destructivos, `search_path` fijo en cada función
- [x] `prueba:migraciones` rechaza un SECURITY DEFINER en `public` ejecutable por anon o authenticated: los helpers van en `lp_privado`
- [ ] El Supervisor mide en Chromium: sin navegador, sus gates quedan `no_ejecutable`, que es rechazo y no "pasó"
- [ ] OpenRouter tenía US$0.21 de saldo el 2026-11-05: sin recarga, la fase 6 se valida con el motor determinista y lo dice
- [ ] `NEXT_PUBLIC_*` se inlinea en build; Tailwind 3.4 con `@tailwind` y `tailwind-merge@^2` (aprendizajes-stack)
- [x] Un hallazgo que pide a una persona (giro regulado) no se puede cerrar desde el editor: escala (se marca «lo decide una persona»)
- [x] Fase 9: publicar vuelve a juzgar el paquete exacto. La aprobación en `lp_aprobacion` no prueba por sí sola que el Supervisor la aprobó (hecho el 2026-11-10: re-juicio y huella antes de registrar)
- [x] Fase 9: el Supervisor no reprueba POR CONFIRMAR; publicar tiene que exigir que no quede ninguno (hecho el 2026-11-10 en `revisaPublicacion`, sin tocar el Supervisor)

## Anti-Patrones

- NO crear nuevos patrones si los existentes funcionan
- NO ignorar errores de TypeScript
- NO hardcodear valores (usar constantes)
- NO omitir validación Zod en inputs de usuario
- NO tener un render del editor distinto del de publicación
- NO ofrecer un interruptor para saltarse un chequeo infirmable "porque lo editó una persona"

---

*PRP pendiente aprobación. No se ha modificado código.*
