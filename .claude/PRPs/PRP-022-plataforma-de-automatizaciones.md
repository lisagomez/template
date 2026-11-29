# PRP-022: Plataforma interna de automatizaciones (catálogo, motor, asistente y agentes en el flujo)

> **Estado**: PENDIENTE
> **Fecha**: 2026-11-28
> **Proyecto**: template
> **Spec**: no hay. El QUÉ se acuerda en este PRP (sección Qué). Si el laboratorio prefiere cerrar el QUÉ con
> `/spec-generator` antes de aprobar, la spec sería la 020 y este PRP pasaría a referenciarla sin reescribirla.
> **CDC aplicable**: **no** en este documento: es diseño y no toca código, modelo, skill, prompt, plantilla ni
> `.claude/gates.json`. **Sí** en las fases que lo marcan: la 1 (gate nuevo en el manifiesto), la 4 (skill, prompt y
> clase de routing del asistente), la 5 (prompt y clase de routing del revisor) y las bloqueadas 6 y 7. Cada una lleva
> su CDC (C1) propio, con diff, `npm run regresion`, firma y entrada en `BITACORA-CDC.md`. Ninguno se da por firmado
> al aprobar este PRP.

---

## Objetivo

Que el laboratorio tenga **un solo lugar** donde vive cada automatización de la fábrica (qué hace, sus pasos, quién la
aprueba, quién responde por ella), **un motor** que las corre con estado, pausa para personas, reintentos con tope y
auditoría, **un asistente** que contesta con la documentación del repo, encuentra la automatización que sirve y redacta
la solicitud, y **agentes dentro del flujo de trabajo** (el primero, un revisor de PR que propone cambios, se califica
y se aplica con un comando). Todo armado sobre lo que el repo ya tiene, sin LangChain, LangGraph ni LangSmith.

## Por Qué

| Problema | Solución |
|----------|----------|
| Hay automatizaciones regadas (departamentos del trío, el coordinador de Ágora, el vigía, el preflight de la plataforma, el lazo de trayectorias, y ahora AutoCover) y nadie sabe cuáles existen, quién las cuida ni qué aprueban | **Capa 1, catálogo**: un manifiesto por automatización, verificado por un gate |
| Cada una resolvió por su cuenta el estado, la espera humana y los reintentos: el trío con su máquina de estados, Ágora con `grafo_punto` e `interrupt()`, la plataforma con su aprobación sobre la huella del informe | **Capa 2, motor**: un solo motor de grafo con punto de control, encima del trío, que reusa los dos patrones ya probados |
| Para usar algo hay que saber que existe y leer su README | **Capa 3, asistente**: responde citando la ruta, encuentra la automatización y deja el borrador de la solicitud listo para que una persona lo lance |
| La revisión de PR depende de quien tenga tiempo; los hallazgos de `code-review` no se miden ni se aplican de forma trazable | **Capa 4, agentes en el flujo**: revisor que propone, persona que califica (correcto, parcial, incorrecto) y aplicación por comando sobre una huella |

**Valor de negocio**: no medido. No hay línea base de cuántas horas cuesta hoy revisar un PR, encontrar una herramienta
o lanzar un flujo a mano. La fase 3 deja esa medición en `trayectorias/` antes de que nadie afirme un ahorro. Lo que sí
se puede afirmar: el repo ya pagó cuatro veces el mismo problema (estado, espera humana, reintento, auditoría) y este
PRP lo paga una vez más, para que la quinta automatización no tenga que hacerlo.

### Referencia: lo que vio el laboratorio en Uber

La referencia es la descripción que trajo el laboratorio, **no verificada** contra una fuente primaria en este PRP:

- **Picasso**: plataforma interna de flujos de trabajo. Aquí corresponde a las capas 1 y 2.
- **Genie**: asistente que responde con la documentación, encuentra automatizaciones y redacta solicitudes. Capa 3.
- **uReview**: bot que propone cambios en la revisión de código, con calificación correcto, parcial o incorrecto, y
  aplicación con un comando. Capa 4.

La lámina «Learnings, Strategy Benefits» que compartió el laboratorio deja dos principios, y este diseño los toma como
restricciones, no como adorno:

1. **Encapsulación.** Cada nodo o agente se desarrolla y se prueba aislado, varios equipos trabajan en paralelo y se
   escala horizontal. Aquí: cada automatización es un **departamento del trío** con sus reglas, su motor y sus
   sabotajes, y se prueba sola (`npm run prueba:tools -- <nombre>`). El motor no sabe nada de ninguna.
2. **Los grafos mejoran el trabajo entre personas e IA.** El grafo es el razonamiento a la vista: deja ver cuellos de
   botella y dependencias, y lo que acelera a la IA también acelera la operación manual. Aquí: cada automatización
   **declara su grafo** (el formato de `docs/grafos/*.json`, el mismo que lee `goal-compiler`), el motor deja un punto
   por nodo, y las trayectorias miden tiempo por nodo **sin distinguir si lo hizo una persona o un agente**. Una espera
   humana de 3 días y un paso de modelo de 3 segundos salen en la misma tabla.

## Qué

### Criterios de Éxito

- [ ] Existe `automatizaciones/` con un manifiesto validado por esquema por cada automatización, y un gate
  `verifica:automatizaciones` que rechaza un manifiesto sin dueño, sin grafo, con un paso irreversible sin aprobación
  humana o con una regla activa sin runner (fase 1).
- [ ] El catálogo arranca con **al menos dos automatizaciones reales, no de juguete**: AutoCover (PRP-021, hilo
  paralelo) y el departamento de landings (`tools/landing-nicho`) (fase 1).
- [ ] El motor corre una automatización del catálogo de punta a punta con: estado por nodo en la base, pausa en
  aprobación, reanudación que **relee la base** (un «aprobado: true» falsificado no aplica nada), reintento con tope,
  escalamiento a persona y bitácora que solo crece. Cada propiedad con su prueba y su sabotaje en rojo (fase 2).
- [ ] Cada corrida deja trayectoria de forma (sin contenido) con tiempo por nodo y actor (persona o agente), y el
  informe marca el nodo más lento por automatización (fase 3).
- [ ] El asistente contesta solo con cita a una ruta del repo; sin cita dice que no lo encuentra. Encuentra la
  automatización correcta en un set de preguntas medido, y su borrador de solicitud pasa el esquema de entrada del
  manifiesto. **Nunca lanza nada**: lanzar es de una persona (fase 4).
- [ ] El revisor de PR corre en local contra un diff, cada sugerencia lleva su huella, la persona la califica
  (correcto, parcial, incorrecto) y `aplica <id>` aplica **exactamente** esa huella, re-ejecuta los gates y no toca
  `main`. La precisión por categoría sale del informe de trayectorias (fase 5).
- [ ] Nada de lo anterior importa LangChain, LangGraph ni LangSmith; un gate lo comprueba en el `package.json` de cada
  paquete nuevo (fase 1).

### Comportamiento Esperado (happy path)

1. Una persona del equipo pregunta al asistente: «¿hay algo que me suba la cobertura de `src/features/auth`?».
2. El asistente busca en el catálogo, responde «AutoCover» con la ruta de su manifiesto y su README, y deja un borrador
   de solicitud con la entrada que pide su esquema (`objetivo`, módulo, umbral). Lo marca como borrador.
3. La persona revisa el borrador y lo lanza. El motor crea la corrida y entra al grafo de AutoCover: andamio, generar,
   ejecutar y arreglar con tope, validar.
4. Cada nodo que produce un artefacto se encarga al **Ejecutor** del trío en su workspace aislado; el **Supervisor**
   re-ejecuta las reglas de cero. El motor anota un punto por nodo.
5. Al llegar a `aprobacion`, el motor se detiene con la huella del artefacto y avisa al dueño que pide la matriz del
   manifiesto. Quien pidió no aprueba.
6. El dueño aprueba esa huella. El motor reanuda, relee la aprobación en la base, aplica (abre la rama con las pruebas)
   y cierra la corrida. Cambiar un byte del artefacto revoca la aprobación.
7. La trayectoria registra cuánto tardó cada nodo y quién lo hizo. El informe semanal dice que el cuello de botella de
   AutoCover es la espera de aprobación, no el modelo.

### Fuera de alcance

- Publicar o desplegar cualquier cosa. Aprobar no es publicar (igual que en el trío).
- Exponer el motor o el asistente fuera de `127.0.0.1`, o conectarlos a un canal de chat externo (C3 + C4 + gate humano).
- Que el asistente o el revisor apliquen algo por su cuenta.
- Migrar los pares ejecutor-supervisor hechos a mano (`soporte-sap`, `agora`, `crecimiento-demostrado`) al motor. Se
  catalogan en solo lectura; migrarlos es decisión aparte, como ya dice el README del trío.
- Un editor visual de grafos. El grafo se declara en JSON y se dibuja con lo que ya existe.

---

## Contexto

### Qué se reutiliza, qué falta

| Capa | Ya existe en el repo | Qué aporta | Qué falta |
|------|----------------------|------------|-----------|
| 1 Catálogo | `tools/trio/src/supervisor/reglas.ts` (`cargaReglas`, regla activa sin runner no arranca) | Formato y validación de las reglas de cada automatización | El manifiesto de automatización y su esquema |
| 1 Catálogo | `.claude/gates.json` y su doctrina (inactivo con `motivo` y `falta`, nunca se borra) | El molde del padrón: lo que no corre se declara, no se esconde | Aplicar esa doctrina a las automatizaciones (`activa: false` con motivo) |
| 1 Catálogo | `docs/grafos/*.json` + `grafo2plan.py` (goal-compiler, diagnóstico loop o grafo) | El formato del grafo de cada automatización | Que el manifiesto lo referencie y el gate lo valide |
| 1 Catálogo | Matriz de aprobación de Ágora (dato de la organización, segregación de funciones) | Quién aprueba qué | Llevarla al manifiesto como campo, no como código |
| 2 Motor | `tools/agora/src/coordinador.ts` + `agora.grafo_punto` (migración 012): patrón `interrupt()` sin LangGraph; reanudar relee la base; lo previo al interrupt es idempotente | Punto de control por nodo y espera humana a prueba de falsificación | Sacarlo del esquema `agora` y hacerlo genérico: hoy sus nodos están escritos a mano |
| 2 Motor | `tools/trio` (Orquestador, Ejecutor, Supervisor): estado, intentos con tope, escalamiento, aprobación sobre huella que se revoca con un byte, `relanza`, `cancela`, `traza`, libro de gasto | Ejecutar cada nodo que produce un artefacto, en aislado y juzgado de cero | Que un nodo del grafo pueda «encargar al departamento X» y esperar su veredicto |
| 2 Motor | Bitácora encadenada append-only (Ágora, `tools/plataforma`) | Auditoría que no se reescribe | Una bitácora por corrida en el motor |
| 2 Motor | `src/lib/ai/contabilidad.ts` + `routing-modelos.json` (C8) | Costo por llamada (`null` sin uso), modelo pineado por clase | Clases nuevas para asistente y revisor (CDC) |
| 3 Asistente | `tools/conocimiento` + `tools/grafo-conocimiento`: sin regla, sin veredicto | La postura «sin cita, sin respuesta» | El índice de documentación del repo (README, docs, PRPs, catálogo) |
| 3 Asistente | Enrutador determinista de `tools/bucle-voz`: al modelo solo llega lo que el enrutador no resolvió | Buscar en el catálogo sin modelo primero | La búsqueda léxica sobre manifiestos |
| 3 Asistente | `comoDato()` de `tools/agora/src/modelo.ts`: el mensaje del usuario va delimitado como dato | Defensa contra inyección (O1) | Nada: se reusa |
| 3 Asistente | Skill `knowledge-search` (`.claude/knowledge/`) | Contexto de sesiones pasadas | Decidir si entra al índice (ver Preguntas abiertas) |
| 4 Agentes | Skill `code-review` del arnés y `npm run validate` | Detección de hallazgos y re-ejecución de gates | Hallazgo con huella, calificación y comando de aplicar |
| 4 Agentes | AutoCover (PRP-021, `tools/autocobertura`, rama `autocobertura/motor-trio`, hilo paralelo) | El primer agente que trabaja dentro del flujo, construido sobre el trío | Su manifiesto en el catálogo; lo demás es suyo |
| 4 Agentes | Propuesta con huella de Ágora (JCS + sha256; aprobar es una fila humana sobre ESA huella) | El modelo exacto de «aplicar con un comando» | Llevarlo a parches de código |
| Todas | `trayectorias/` (spec 011): forma sin contenido, evaluador que no es el ejecutor, informe por periodos, propuestas que no se aplican solas | Observabilidad, la parte que haría LangSmith | Una trayectoria por corrida con tiempo por nodo y actor; criterios de las automatizaciones |

### Decisiones de arquitectura

1. **Sin LangChain, LangGraph ni LangSmith.** Siguen descartados como en el PRP-013 (decisión 1). No hace falta
   ninguno: el `interrupt()` de LangGraph ya está reimplementado en `tools/agora/src/coordinador.ts` sin la dependencia,
   la orquestación de agentes ya la hace el trío y la observabilidad ya la hace `trayectorias/`. Añadirlos sería un
   segundo runtime para resolver lo que ya está resuelto. El gate de la fase 1 lo vigila.
2. **El motor va encima del trío, no al lado.** El trío ya decide cómo se ejecuta y se juzga **una tarea**. Lo que
   falta es el **grafo de varias tareas con esperas humanas entre ellas**. El motor solo sabe recorrer nodos, anotar
   puntos y detenerse; cada nodo que produce algo lo encarga a un departamento del trío. Así la encapsulación de la
   lámina sale gratis: cada automatización se prueba sola, como cualquier departamento.
3. **Punto de control en la base, al estilo Ágora, generalizado.** Tabla de puntos por (corrida, paso), clave única,
   lo previo al interrupt idempotente, y reanudar relee la aprobación en la base en vez de creerle al que reanuda. Se
   copia el patrón, **no se importa `tools/agora`**: su coordinador está atado al esquema `agora`. Si una tercera
   herramienta lo necesita, se extrae a un paquete (regla de `docs/CREAR-UNA-HERRAMIENTA.md`: sin reuso real 3 veces,
   empaquetar solo añade una versión que mantener).
4. **Un paquete nuevo, `tools/automatizaciones`**, con el catálogo, el motor y el asistente como entry points separados.
   El núcleo no importa React, Next ni Supabase (contrato de `docs/EMPAQUETAR-HERRAMIENTA.md`); el almacén se inyecta
   (PGlite con RLS forzada en laboratorio, Postgres después), como en el trío. No se publica en npm.
5. **Los manifiestos viven en la raíz, `automatizaciones/<nombre>/`**, no dentro del paquete. Son dato del repo, igual
   que `.claude/gates.json` o `tools/conocimiento/dominios`. El paquete los lee; no los contiene.
6. **El asistente, primero como skill del arnés, no como MCP ni como web.** CLI-first: un MCP se paga en cada sesión se
   use o no (`docs/SDD-imprenta-de-clis.md`), un skill solo al invocarlo. La búsqueda va sin modelo; el modelo solo
   estructura la respuesta y el borrador, con una llamada estructurada validada con Zod (decisión 2 del PRP-013). La
   web en `src/features/` sobre `tools/capa` es fase bloqueada.
7. **Dentro de la fábrica, en proceso; A2A solo hacia fuera.** Como en el PRP-013 (decisión 4): entre agentes internos
   A2A solo añade red y superficie. Cada automatización declara una descripción con forma de Agent Card para que
   exponerla sea mecánico el día que se firme.
8. **El revisor propone; aplicar es de una persona.** Un hallazgo es una propuesta con huella. `aplica <id>` aplica esa
   huella exacta en la rama del PR, re-ejecuta los gates y nunca toca `main`. Lo que el revisor diga de sí mismo no
   cuenta: el Supervisor juzga de cero, como en todo el repo.

### Arquitectura propuesta

```
automatizaciones/                     # el catálogo: dato del repo, revisado en PR
├── autocobertura/
│   ├── automatizacion.json           # manifiesto (esquema abajo)
│   └── grafo.json                    # formato de docs/grafos
├── landing-nicho/
└── revisor-pr/

tools/automatizaciones/               # el paquete (sin React, Next ni Supabase en el núcleo)
├── src/
│   ├── catalogo/    esquema.ts · carga.ts · verifica.ts
│   ├── motor/       grafo.ts · punto.ts · reanuda.ts · bitacora.ts · trayectoria.ts
│   ├── asistente/   indice.ts · busca.ts · borrador.ts      (entry point ./asistente)
│   └── revisor/     hallazgo.ts · calificacion.ts · aplica.ts (entry point ./revisor)
├── migraciones/propuesta-automatizaciones.sql   # propuesta sin aplicar, como la del trío
└── pruebas/        _suite-*.ts + sabotajes

.claude/skills/automatizaciones/SKILL.md          # el asistente en el arnés (fase 4, CDC)
```

### Manifiesto de una automatización (borrador del esquema)

```jsonc
{
  "nombre": "autocobertura",
  "version": "0.1.0",
  "descripcion": "Genera pruebas para un módulo hasta su umbral de cobertura",
  "dueno": "el laboratorio",                    // obligatorio: quien responde por ella
  "estado": "laboratorio",                       // laboratorio | activa | inactiva (con motivo y falta)
  "disparadores": ["solicitud", "pr"],           // cómo se lanza; nunca «solo»
  "entrada": "esquemas/entrada.json",            // JSON Schema generado desde Zod: lo llena el asistente
  "grafo": "grafo.json",                         // nodos y aristas tipadas
  "departamentos": ["autocobertura"],            // del trío; cada uno con sus reglas
  "aprobaciones": [                              // matriz: la evalúa el motor, no la pantalla
    { "nodo": "aprobacion", "rol": "dueno", "segregacion": true }
  ],
  "irreversibles": [],                           // todo paso aquí exige aprobación humana
  "topes": { "intentos": 3, "usd_por_corrida": 2 },
  "cdc": "PRP-021",                              // dónde está su CDC o «sin firmar»
  "trayectoria": { "criterios": ["termina", "pasa_supervisor", "sin_contenido"] }
}
```

### Modelo de datos (propuesta, sin aplicar)

> Las tablas entran al inventario de `BUSINESS_LOGIC.md` §4 al aplicarse, no antes. Mientras sean de laboratorio
> (PGlite), no hay nada que respaldar.

```sql
-- Una corrida de una automatización
CREATE TABLE automatizacion.corrida (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquilino TEXT NOT NULL,
  automatizacion TEXT NOT NULL,
  version TEXT NOT NULL,
  solicitada_por TEXT NOT NULL,          -- persona; segregación: no aprueba lo suyo
  estado TEXT NOT NULL,                  -- corriendo | esperando | aplicada | rechazada | escalada | cancelada
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- El punto de control por nodo (el grafo_punto de Ágora, generalizado)
CREATE TABLE automatizacion.punto (
  corrida_id UUID REFERENCES automatizacion.corrida(id),
  paso INT NOT NULL,
  nodo TEXT NOT NULL,
  actor TEXT NOT NULL,                   -- persona | agente | sistema: el tiempo por nodo se mide igual
  estado JSONB NOT NULL,                 -- solo forma
  huella TEXT,                           -- del artefacto que espera aprobación
  inicio TIMESTAMPTZ, fin TIMESTAMPTZ,
  PRIMARY KEY (corrida_id, paso)
);
-- Calificación de un hallazgo del revisor
CREATE TABLE automatizacion.calificacion (
  hallazgo_huella TEXT NOT NULL,
  persona TEXT NOT NULL,
  veredicto TEXT NOT NULL CHECK (veredicto IN ('correcto', 'parcial', 'incorrecto')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (hallazgo_huella, persona)
);
ALTER TABLE automatizacion.corrida ENABLE ROW LEVEL SECURITY;      -- y FORCE, como el trío y Ágora
ALTER TABLE automatizacion.punto ENABLE ROW LEVEL SECURITY;
ALTER TABLE automatizacion.calificacion ENABLE ROW LEVEL SECURITY;
```

### Las cuatro capas, en detalle

**Capa 1, catálogo.** Un manifiesto por automatización, en git, revisado en PR como cualquier código. El gate
`verifica:automatizaciones` corre en `validate` y rechaza: manifiesto sin dueño, grafo que no carga o con nodos sin
salida, paso irreversible sin aprobación humana, departamento que no existe, regla activa sin runner (la doctrina de
`gates.json`), y cualquier dependencia de LangChain, LangGraph o LangSmith en los paquetes de la plataforma. Una
automatización que no corre se declara `inactiva` con `motivo` y `falta`; nunca se borra ni cuenta como activa.

Inventario inicial (cuáles ya existen y en qué estado):

| Automatización | Dónde vive hoy | Entra como |
|----------------|----------------|------------|
| AutoCover | `tools/autocobertura` (PRP-021, hilo paralelo, en construcción) | Primera entrada **activa en laboratorio**; es la que prueba el motor |
| Departamento de landings | `tools/landing-nicho` sobre el trío | Activa en laboratorio |
| Revisor de PR | No existe | Se crea en la fase 5 |
| Coordinador y vigía de Ágora | `tools/agora` | Solo lectura (fuera de alcance migrarlos) |
| Preflight y sync de releases | `tools/plataforma` | Solo lectura |
| Lazo de trayectorias (evalúa, informa, propone) | `scripts/trayectorias/` | Solo lectura |

**Capa 2, motor.** Recorre el grafo del manifiesto. Por cada nodo: anota el punto (idempotente por corrida y paso),
ejecuta, anota el fin. Tipos de nodo, y nada más al principio:

- `tarea`: encarga al departamento del trío y espera su veredicto. Reintento con tope y escalamiento los pone el trío.
- `aprobacion`: se detiene con la huella. Reanudar relee la aprobación en la base y la matriz del manifiesto.
- `decision`: ramifica por una condición determinista sobre el estado (sin modelo).
- `aplicar`: el único que cambia algo fuera del motor, y solo si el nodo anterior es una aprobación vigente.

Al reanudar no se cree en el dato de reanudación (el caso «resume falsificado» de Ágora tiene su prueba aquí también).
La bitácora es append-only y encadenada. El gasto lo anota el libro del trío; el motor solo suma.

**Capa 3, asistente.** Tres funciones, en este orden de costo:

1. *Encontrar la automatización*: búsqueda léxica sobre `descripcion` y `disparadores` del catálogo, sin modelo. Si
   empata o no encuentra, recién ahí el modelo, que solo puede elegir entre entradas que existen.
2. *Responder con la documentación*: índice de READMEs, `docs/`, `.claude/PRPs/` y el catálogo, con la ruta como
   cita. Sin cita no hay respuesta: «no lo encuentro en el repo», como el motor de reglas sin regla.
3. *Redactar la solicitud*: llena el esquema de `entrada` del manifiesto. El borrador se valida con Zod y se marca como
   borrador. Lanzar es de la persona.

La pregunta del usuario entra delimitada con `comoDato()`. El modelo sale de una clase nueva de
`routing-modelos.json`, pineado (CDC).

**Capa 4, agentes en el flujo.** El revisor de PR es una automatización más del catálogo, con este grafo:
`lee_diff → analiza (departamento revisor) → supervisor → publica_hallazgos → califica (persona) → aplicar (persona)`.

- Cada hallazgo lleva su parche y su huella (texto canónico + sha256, como la propuesta de Ágora).
- La persona lo califica: **correcto** (el parche está bien), **parcial** (el problema es real, el parche no),
  **incorrecto** (no hay problema). La calificación va a `automatizacion.calificacion` y a trayectorias.
- `aplica <id>` aplica esa huella exacta en la rama del PR, re-ejecuta los gates del perfil `validate` que tocan los
  archivos cambiados y hace commit. Si la rama cambió desde el hallazgo, la huella ya no calza y no aplica.
- El informe de trayectorias da la precisión por categoría de hallazgo. Las categorías que caen bajo un umbral (que
  se mide, no se pone a ojo) generan una propuesta de CDC para el prompt del revisor. Automejorado no es autoaprobado.

AutoCover es el otro agente en el flujo y lo construye el hilo paralelo. Este PRP solo le pide su manifiesto.

---

## Gobernanza

### Modelo de amenazas (control C3), ¿quién nos ataca?

- **Activos que toca**: el código del repo (el revisor y AutoCover escriben en ramas), las llaves del modelo, el
  presupuesto de tokens, la bitácora de aprobaciones y la confianza en que «aprobado» significa lo que dice.
- **Fronteras que cruza**: la pregunta al asistente (texto libre), el diff de un PR (código y comentarios de quien
  sea), los comentarios del PR donde llega `aplica <id>`, y lo que el modelo devuelve.
- **Atacante relevante**:
  - **O1 inyección**: instrucciones escondidas en un diff, un comentario o un README que el asistente indexa. El
    revisor y el asistente tratan todo eso como dato (`comoDato()`), el modelo solo devuelve JSON validado, y ninguna
    salida del modelo dispara una acción: solo una persona.
  - **O2 evidencia falsa**: el agente dice que los gates pasan. El Supervisor los re-ejecuta de cero.
  - **O3 fatiga de aprobación**: muchos hallazgos triviales para que se apruebe sin leer. Tope de hallazgos por PR,
    aplicación de a uno, y la tasa de «incorrecto» visible en el informe.
  - **O4 denial-of-wallet**: un PR enorme o un bucle de reanudaciones. Topes por corrida en el manifiesto y guardia de
    gasto antes de cada llamada (patrón Ágora).
  - **O5 cadena de suministro**: dependencias nuevas. Versiones exactas, sin LangChain ni similares, gate que lo vigila.
  - **O6 compromiso del servicio**: todo en loopback; en GitHub (fase 6) el token con el mínimo alcance y solo en la
    rama del PR.
- **Controles y brecha abierta a propósito**: en local (fases 1 a 5) la persona que aprueba se identifica por un token
  con `persona`, como en el trío: **no autentica personas**. Quién emite ese token es una decisión del proyecto y queda
  abierta hasta la fase 6.

### Evaluación de impacto / AISIA (control C4), ¿a quién dañamos sin atacante?

- **Partes afectadas**: el equipo que recibe revisiones y pruebas generadas; quien depende del código que se mezcle
  (incluidos clientes de los productos que salen de este repo, que no son usuarios de la plataforma).
- **Daño posible con el sistema operando bien**: un hallazgo «correcto» que introduce un error sutil; pruebas
  generadas que suben la cobertura sin probar nada; una respuesta del asistente con cita real pero leída fuera de
  contexto; y la persona que deja de revisar porque «ya lo revisó el bot».
- **Reversibilidad**: alta mientras no se mezcle: todo queda en ramas y commits propios. Mezclar sigue siendo de una
  persona y fuera de esta plataforma.
- **Decisión**: **mitigar**. El revisor no aprueba PRs ni bloquea merges; la calificación es obligatoria para aplicar;
  el informe muestra la tasa de «incorrecto» junto a la de «correcto». Ninguna superficie toca datos de terceros en
  las fases 1 a 5: el asistente indexa solo el repo, nada de `.claude/memory/` ni corpus de casos-trampa (la capa B
  se corre en frío y no se nombra desde el árbol).

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar a cada una con `/bucle-agentico`.

### Fase 1: Catálogo y su gate (empezar aquí)
**Objetivo**: esquema del manifiesto, carga y verificador en `tools/automatizaciones/src/catalogo`; manifiestos de
AutoCover y landing-nicho; gate `verifica:automatizaciones` en `.claude/gates.json` (perfil `validate`). **CDC**: sí,
por el manifiesto de gates.
**Validación**: el gate en verde con las dos entradas; cada regla de rechazo con su sabotaje en rojo (manifiesto sin
dueño, irreversible sin aprobación, departamento inexistente, LangChain en un `package.json`).
**Por qué primero**: no necesita modelo ni base, ordena lo que ya existe y da al motor algo real que correr.

### Fase 2: Motor de grafo con punto de control
**Objetivo**: `motor/` sobre PGlite con RLS forzada: puntos idempotentes, `aprobacion` con interrupt, reanudar que
relee la base, nodos `tarea` que encargan al Orquestador del trío, bitácora encadenada. AutoCover corre por el motor.
**Validación**: suite y sabotajes: resume falsificado no aplica, cambiar un byte revoca, segregación (quien pide no
aprueba), reintento con tope y escalamiento, un fallo del proveedor no gasta intento.

### Fase 3: Trayectorias de las automatizaciones
**Objetivo**: cada corrida emite su trayectoria de forma (tiempo por nodo, actor, intentos, costo con `null` donde no
hay dato) y el informe marca el nodo más lento por automatización. Criterios en `trayectorias/criterios.json`.
**Validación**: `verifica:trayectorias` en verde; un sabotaje que mete contenido en una trayectoria lo pone en rojo.
Primera línea base medida de cuánto tarda cada automatización y dónde espera.

### Fase 4: Asistente como skill
**Objetivo**: índice, búsqueda sin modelo, respuesta con cita y borrador de solicitud; skill
`.claude/skills/automatizaciones/`; clase nueva en `routing-modelos.json`. **CDC**: sí (skill, prompt, routing).
**Validación**: set de preguntas medido (cuántas encuentra la automatización correcta, cuántas responden sin cita: debe
ser cero); regresión de skills (capa A) y casos-trampa (capa B, en frío, por el laboratorio).

### Fase 5: Revisor de PR en local
**Objetivo**: departamento revisor sobre el trío, hallazgo con huella, calificación, `aplica <id>` en la rama, y la
precisión por categoría en el informe. Corre contra un diff local, sin GitHub. **CDC**: sí (prompt y routing).
**Validación**: aplicar una huella vieja falla; aplicar en `main` falla; cada hallazgo aplicado pasa los gates o se
revierte; la precisión sale del informe, no de un conteo a mano.

### Fase 6 (bloqueada por firma): Revisor y AutoCover en GitHub
**Condición para desbloquear**: C3 de la superficie de comentarios de PR (quién puede escribir `aplica`), AISIA del
revisor sobre código de terceros, CDC del workflow y del token. Costo medido primero: los runners del repo privado
son de 2 núcleos y cada PR ya cuesta unos 40 minutos de runner (PR #378, abierto).

### Fase 7 (bloqueada por firma): Superficie web y exposición
**Condición para desbloquear**: módulo en `src/features/` sobre `tools/capa`, IdP real (el mismo pendiente que la
plataforma t25), C3 y C4 de la superficie, y CDC si se expone por MCP remoto o A2A.

### Fase N: Validación final
**Objetivo**: AutoCover y el revisor corren por el motor de punta a punta en laboratorio.
**Validación**:
- [ ] `npm run validate` en verde (incluye `verifica:automatizaciones` y `verifica:trayectorias`)
- [ ] `npm run prueba:tools -- automatizaciones` con sus sabotajes en rojo
- [ ] Criterios de éxito cumplidos, cada uno con su evidencia en `tools/automatizaciones/evidencia/`

---

## Preguntas abiertas para el laboratorio

1. ¿Spec 020 antes de aprobar, o este PRP basta como acuerdo del QUÉ?
2. ¿El asistente indexa `.claude/knowledge/` (sesiones pasadas) o solo lo versionado y revisado? La recomendación es
   solo lo versionado: lo compilado de conversaciones no pasó por revisión.
3. ¿La trayectoria de una automatización es una cuarta línea en `trayectorias/` o un actor dentro de `herramientas`?
   La recomendación es un actor dentro de `herramientas`, para no tocar el formato.
4. ¿Qué umbral de precisión por categoría dispara un CDC del revisor? Se propone medirlo en la fase 5 antes de fijarlo.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección crece durante la implementación.

---

## Gotchas

- [ ] El coordinador de Ágora está atado al esquema `agora` y a su token de tarea: se copia el patrón, no se importa.
- [ ] El trío no autentica personas: un token con `persona` abre aprobar. No confundir «aprobado en laboratorio» con
  identidad verificada.
- [ ] El número 021 es del PRP de AutoCover (hilo paralelo). Si cambia, corregir las referencias de este PRP.
- [ ] `verifica:specs` no admite saltos: si se escribe la spec 020, debe entrar a `main` después de la 019.
- [ ] Tocar `.claude/gates.json` es CDC aunque el gate sea nuevo y solo agregue.

## Anti-Patrones

- NO crear nuevos patrones si los existentes funcionan (el trío, el punto de control de Ágora, trayectorias)
- NO añadir LangChain, LangGraph ni LangSmith, ni «solo para probar»
- NO dejar que el asistente o el revisor lancen o apliquen algo sin una persona
- NO servir el asistente por MCP antes de medir que el skill no alcanza
- NO usar `service_role` en superficies de negocio (control C7: tiene BYPASSRLS)
- NO editar un skill, un prompt o el routing sin CDC (control C1)

---

*PRP pendiente de aprobación. No se ha modificado código.*
