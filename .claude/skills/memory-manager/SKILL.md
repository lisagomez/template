---
name: memory-manager
description: |
  Sistema de memoria persistente POR PROYECTO. Guarda conocimiento en .claude/memory/ dentro del repo,
  versionado con git, compartido con el equipo. Reemplaza la auto-memory de Claude Code que es local
  y no viaja con el proyecto. Usar PROACTIVAMENTE al inicio de sesion para cargar contexto,
  cuando el usuario corrige algo, cuando se descubre un patron nuevo, cuando se resuelve un bug,
  o cuando el usuario dice recordar/recuerda/guarda esto/no olvides.
  Triggers: recuerda, remember, guarda esto, no olvides, te acuerdas, recuerdas, memoria,
  en que quedamos, contexto anterior, que sabes de, conversacion pasada, sesion anterior.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash
---

# Memory Manager — Memoria Persistente por Proyecto

> La memoria vive en `.claude/memory/` DENTRO del repo. Versionada en git. El usuario tiene control total.
> Auto-memory de Claude Code esta DESACTIVADO (`autoMemoryEnabled: false`) y `CLAUDE.md` importa el indice: esta
> skill es el unico mecanismo de memoria. En este template quedo asi el 2026-11-10 (CDC «una sola memoria»): la
> automatica se consolido aqui, nota por nota, sin borrar ninguna.

---

## Activacion (Primera Vez)

**IMPORTANTE:** Cuando este skill se activa por primera vez en un proyecto, ejecutar automaticamente estos pasos de setup:

### Paso 1: Deshabilitar auto-memory de Claude Code

Crear o actualizar `.claude/settings.json` en la raiz del proyecto:

```json
{
  "autoMemoryEnabled": false
}
```

Si el archivo ya existe, agregar `"autoMemoryEnabled": false` sin borrar lo que ya tenga.

**Por que?** La auto-memory de Claude Code guarda notas en `~/.claude/projects/` (local a la maquina).
Eso significa que:
- NO viaja con el repo (si cambias de laptop, se pierde)
- NO es versionado (sin git history, sin poder revertir)
- NO es compartido (otros colaboradores no lo ven)
- Claude decide que guardar (sin control del usuario)

Este skill reemplaza todo eso con memoria DENTRO del repo.

### Paso 2: Crear estructura de carpetas

```bash
mkdir -p .claude/memory/{user,feedback,project,reference}
```

### Paso 3: Crear indice MEMORY.md

Crear `.claude/memory/MEMORY.md` con el template base si no existe:

```markdown
# Memoria del Proyecto — Indice

> Archivos organizados por carpeta (tipo). Max 200 lineas.
> Gestionado por skill memory-manager. Auto-memory de Claude Code DESACTIVADO.

## user/ — Sobre el usuario/equipo
(vacio)

## project/ — Proyectos y decisiones activas
(vacio)

## feedback/ — Correcciones y preferencias
(vacio)

## reference/ — Donde encontrar cosas
(vacio)
```

### Paso 3b: Importar el indice

Agregar `@.claude/memory/MEMORY.md` al final de `CLAUDE.md`. Sin el import, el indice no entra en ninguna sesion y
la memoria solo existe cuando alguien la pide: en este template paso desde el principio hasta el 2026-11-10. Es un
CDC (cambia lo que se paga en cada sesion): diff, presupuesto de contexto y firma.

### Paso 4: Confirmar al usuario

Informar: "Memoria persistente activada. Auto-memory de Claude Code deshabilitada. Tu proyecto ahora guarda conocimiento en `.claude/memory/`, versionado con git."

---

## Arquitectura

```
.claude/memory/
├── MEMORY.md              <- Indice (se importa en CLAUDE.md: entra en CADA sesion; tope en presupuesto-contexto.json)
├── MEMORY-archivo.md      <- Indice de lo cerrado (NO se importa; MEMORY.md lo nombra en una linea)
├── user/                  <- Sobre el usuario/equipo (preferencias, como trabajan)
├── feedback/              <- Correcciones del usuario (que hacer/no hacer y POR QUE)
├── project/               <- Estado de iniciativas en curso (fechas absolutas)
└── reference/             <- Donde encontrar cosas, patrones descubiertos, soluciones
```

La carpeta ES el tipo. No se usa frontmatter en los archivos de memoria. Toda nota lleva, debajo del titulo,
`**Al dia al:** AAAA-MM-DD` (la ultima vez que se puso al dia), y `npm run revisa:memoria` lo exige.

---

## Cuando CONSULTAR Memoria

### Automatico (sin que el usuario lo pida)
- **Inicio de sesion**: Leer MEMORY.md para orientarte. Si un tema del indice es relevante al trabajo actual, leer el archivo de detalle.
- **Tema recurrente**: Si el usuario menciona algo que suena a una correccion o decision pasada, buscar en memoria antes de responder.
- **Antes de proponer algo**: Si vas a sugerir una arquitectura, flujo, o decision, verificar que no contradiga una decision guardada.

### Cuando el usuario lo pide
- "Te acuerdas de...?" / "En que quedamos con...?" / "Que sabes de...?"
- Buscar en MEMORY.md primero, luego en archivos de detalle si hay match.

### Como consultar
1. Leer `.claude/memory/MEMORY.md` (el indice)
2. Si hay un archivo de detalle relevante, leerlo
3. Si no encuentras nada, decirlo honestamente: "No tengo eso en memoria"

---

## Cuando GUARDAR Memoria

### Triggers de guardado (proactivo)

| Trigger | Tipo | Ejemplo |
|---------|------|---------|
| El usuario te corrige | `feedback` | "No hagas eso, mejor asi..." |
| El usuario dice "recuerda" | cualquiera | "Recuerda que el deploy es manual" |
| Se resuelve un bug no obvio | `reference` | "El error era por X, la solucion es Y" |
| Decision de arquitectura importante | `project` | "Vamos a usar Stripe en vez de Polar" |
| Descubres un patron util | `reference` | "Este endpoint necesita el header X" |
| Preferencias del usuario/equipo | `user` | "Prefiero componentes funcionales" |
| Algo se rompio y se arreglo | `feedback` | "Nunca uses --force en ese repo" |

### Triggers de guardado (cuando el usuario lo pide)
- "Guarda esto" / "No olvides" / "Recuerda que" / "Anotalo"

### Que NO guardar (NUNCA)
- Cosas derivables del codigo actual (leer el repo es mejor)
- Git history (git log/blame es la fuente de verdad)
- Lo que ya esta en CLAUDE.md (no duplicar)
- Estado temporal de la conversacion actual (efimero)
- Soluciones de debugging triviales (el fix esta en el codigo)

---

## Como GUARDAR

### Paso 1: Verificar que no existe
Leer MEMORY.md. Si ya hay un archivo sobre ese tema, ACTUALIZAR en vez de crear uno nuevo.

### Paso 2: Escribir/actualizar el archivo de detalle

Crear el archivo en la carpeta correcta segun el tipo:

| Carpeta | Contenido |
|---------|-----------|
| `user/` | Sobre el usuario/equipo (preferencias, como trabajan) |
| `feedback/` | Correcciones del usuario (que hacer/no hacer y POR QUE) |
| `project/` | Estado de iniciativas en curso (con fechas absolutas, no relativas) |
| `reference/` | Donde encontrar cosas, patrones, soluciones a problemas recurrentes |

Formato: Markdown plano. Sin frontmatter. Empieza con `# Titulo` y, debajo, `**Al día al:** AAAA-MM-DD`. Al
actualizar una nota, actualizar esa fecha; si solo se corrige una parte, dejar la fecha y anotar la correccion
fechada (la fecha dice cuando se verifico TODO, no cuando se toco).
El nombre del archivo nunca empieza por `readme`: `revisa:readmes` lo toma por el README de un producto.

### Paso 3: Actualizar el indice MEMORY.md

Agregar una linea al indice con link al archivo y un gancho corto: de que trata y cuando abrirla (200
caracteres como maximo; el detalle, las fechas y los numeros de PR van en la nota). Cada token del indice se paga
en cada sesion. Organizar por tema, no cronologicamente.

Cuando un tema se cierra (goal mergeado, decision tomada, nada abierto que dependa de la memoria), su linea pasa
de `MEMORY.md` a `MEMORY-archivo.md`. Si se reabre, vuelve. Nada se borra: se consolida.

### Paso 4: Informar al usuario

Decir que guardaste y en que archivo. No pedir permiso (el lo vera en el diff de git).
Si el usuario revierte el cambio, respetar sin discutir.

---

## Reglas de Oro

1. **Consultar es gratis, guardar es caro.** Lee memoria seguido. Escribe solo cuando el conocimiento sobrevive a la sesion actual.
2. **Fechas absolutas siempre.** "Jueves" -> "2026-03-12". Las memorias se leen semanas despues.
3. **Un archivo por tema.** No mezclar. Si crece mucho, dividir.
4. **El usuario es el dueno.** El puede borrar, editar, revertir cualquier memoria. Tu no borras sin que lo pida.
5. **Sin duplicados con CLAUDE.md.** Si algo ya esta en el CLAUDE.md principal, no repetirlo en memoria.
   Tampoco dos notas del mismo tema: se funden en una.
6. **Honestidad sobre limites.** Si no tienes algo en memoria, dilo. No inventes.
7. **Nunca secretos ni casos-trampa.** Ni llaves, tokens o contraseñas, ni nada que nombre o señale un caso del
   corpus de la capa B: esta memoria se carga tambien en sus sesiones frias.
8. **La revisa `npm run revisa:memoria`.** Rojo si una nota no esta en ningun indice, si un enlace esta roto, si
   falta la fecha o si una linea del indice pasa de 200 caracteres. Aviso (no rojo) si una nota del indice lleva
   mas de 30 dias sin ponerse al dia, si cita una fecha de caducidad ya pasada o si el indice pasa del 90 % de su
   tope (el rojo de `mide:contexto`): entonces se archiva lo cerrado antes de sumar lineas.
