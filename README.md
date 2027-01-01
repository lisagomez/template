# SaaS Factory V4

**Template base para crear proyectos y herramientas**, con desarrollo asistido por IA.
Filosofia Agent-First: el humano dice QUE quiere, el agente decide COMO y lo construye.

## Dos clases de cosa salen de aqui

El template no asume que vas a construir una app. Salen **dos**, y el runbook cambia
segun cual sea:

| | **Un proyecto** (app) | **Una herramienta** (paquete) |
|---|---|---|
| Produces | Un sitio que se despliega | Un paquete que se instala |
| Acaba en | Un VPS con Docker y TLS, o Vercel | El `node_modules` de tus otros proyectos |
| Vive en | `src/app/` + `src/features/` | `tools/<nombre>/` |
| Empieza en | `/new-app` → `BUSINESS_LOGIC.md` | [docs/CREAR-UNA-HERRAMIENTA.md](docs/CREAR-UNA-HERRAMIENTA.md) — la puerta, con su "todavia no" |
| Runbook | [docs/DEPLOY-HETZNER.md](docs/DEPLOY-HETZNER.md) | [docs/EMPAQUETAR-HERRAMIENTA.md](docs/EMPAQUETAR-HERRAMIENTA.md) |
| Comando | `npm run configura:deploy` + `npm run deploy` | `npm run empaqueta <nombre>` |

Lo que **no** cambia entre las dos: la capa de gobernanza, el gate `npm run validate`, las
specs y los 37 skills. Se hereda entero, construyas lo que construyas.

Un mismo repo puede llevar las dos: la app en `src/`, y en `tools/` lo que ya reusaste
lo bastante como para sacarlo de ahi.

### Y el ERP, que no es ninguna de las dos

Este repo es tambien el **boilerplate de produccion de marca blanca** del ERP: el
laboratorio lo prueba aqui y de aqui sale lo que se licencia a clientes. Vive en `erp/`
(no en `tools/`: es un sistema que se opera, no una libreria que se importa).

| | |
|---|---|
| Esquema | `erp/migrations/` — identico al de produccion (medido 2026-09-25), multi-tenant con RLS `FORCE` |
| Instalar en la base de un tenant | [erp/instalacion/INSTALAR.md](erp/instalacion/INSTALAR.md) — tenant, marca y accesos son **parametros**, no texto en los archivos |
| Probar sin base | `npm run erp:prueba` (instala 2 veces en un Postgres desechable, pruebas (a)-(j), compara con produccion) |
| Que sale al cliente y que no | [erp/FRONTERA-DE-ENTREGA.md](erp/FRONTERA-DE-ENTREGA.md) + `erp/entrega.json`, vigilado por `verifica:marca-blanca` en `validate` |
| Lo que nunca sale | la doctrina (`ERP-MAESTRO.md`), las reglas auditadas (`reglas/`) y la operacion de la casa (`erp/casa/`, `erp/bin/`) |

## Que incluye

- Next.js 16 (App Router) + React 19 + TypeScript
- Supabase (Database + Auth + RLS)
- Tailwind CSS 3.4 + shadcn/ui **cableado**: tokens en variables CSS, tema claro/oscuro, `cn()` y `Button`
- Zustand para el estado que comparten los componentes de una feature
- 37 Skills de Claude Code (V4 Skills 2.0)
- Specs con requisitos en notacion EARS + `docs/constitution.md`
- `tools/` + `npm run empaqueta`: el camino de paquete reutilizable, con su integracion probada
- **Extractor documental** listo para instalar (`tools/extractor-documental/`): OCR, codigos de
  barras, revision humana y mapeo contra los catalogos que tu proyecto ya tiene
- **Voz y dictado** listos para instalar (`tools/voz/`, `tools/dictado/`, `tools/asesor-ventas/`):
  VAD y diarizacion locales, dictado en WSL2 → Windows con el motor elegido por medicion
  (Parakeet, WER 3,3 %) y la pildora flotante, asesoria de ventas por reglas; y cuatro paginas
  en la app: `/dictar` (celular), `/historial` (todo lo dictado), `/ajustes` (lo que decides
  una vez) y `/laboratorio-voz` (20 casos)
- Playwright CLI para QA automatizado
- 11 AI Templates (Vercel AI SDK v5 + OpenRouter)
- 5 Design Systems listos para usar
- Arquitectura Feature-First optimizada para IA
- Auto-Blindaje: el sistema aprende de cada error
- Capa de gobernanza agentica: 7 controles cableados y auto-verificados

## Quick Start

### 1. Instalar

Node **26** (declarado en `.nvmrc` y en `engines`; es el mismo `node:26` del `Dockerfile` y el que
prueba el CI). `npm run actualiza:node` lo mantiene al dia en tu maquina: solo lo cambia con `validate` en verde.

```bash
nvm use        # o cualquier Node >= 26.13
npm install
```

### 2. Variables de Entorno

```bash
cp .env.local.example .env.local
# Editar con credenciales de Supabase
```

### 3. MCPs (Opcional)

```bash
cp .claude/example.mcp.json .mcp.json
# Editar con project ref de Supabase
```

### 4. Desarrollar

```bash
npm run dev
# Auto-detecta puerto disponible (3000-3006)
```

## Tech Stack

```yaml
Runtime: Node.js + TypeScript
Framework: Next.js 16 (App Router)
Database: PostgreSQL/Supabase
Styling: Tailwind CSS 3.4
Components: shadcn/ui (cableado; se anaden mas con `npx shadcn add <componente>`)
State: Zustand
Validation: Zod
AI Engine: Vercel AI SDK v5 + OpenRouter
Testing: Playwright CLI + MCP
Deploy: Vercel o VPS propio (Docker + Caddy), dimensionado por script
Empaquetado: tools/ + npm run empaqueta (tarball probado en proyecto limpio)
```

## UI y estado: que hace cada pieza

**shadcn/ui** no es una libreria de componentes que instalas: es un generador que **copia el
codigo del componente dentro de tu repo**. `npx shadcn add dialog` te deja un
`dialog.tsx` que es tuyo — lo editas como cualquier archivo del proyecto, sin luchar contra
los estilos de un paquete ni esperar a que su autor acepte un PR. Aqui esta cableado
entero:

| Pieza | Donde | Para que |
|---|---|---|
| Tokens de color | `src/app/globals.css` | `--primary`, `--background`… en HSL. Cambiar la marca es tocar el CSS, no los componentes |
| Tema | `tailwind.config.ts` | Mapea los tokens a clases (`bg-primary`), con `darkMode: ['class']` |
| `cn()` | `src/shared/utils/cn.ts` | Une clases resolviendo conflictos: `cn('p-2','p-4')` deja solo `p-4` |
| Componentes | `src/shared/components/ui/` | Empieza con `Button`; el resto se anade a demanda |

**Zustand** es el estado global mas pequeno que funciona: un hook, sin provider, sin
boilerplate. Sirve para lo que **varios componentes comparten y no viene del servidor** —
un panel abierto, un filtro, el paso de un asistente. Lo que vive en la base **no** se
duplica ahi: eso lo traen los Server Components o `services/`, y tener la misma verdad en
dos sitios es como se desincroniza una UI.

El andamio esta en `src/features/.template/store/feature-store.ts`, que se copia con la
feature. El estado global de toda la app, si hace falta, va en `src/shared/stores/`.

```bash
npx shadcn add dialog input card   # anade componentes a src/shared/components/ui/
```

`components.json` apunta a `src/shared/`, no a `src/components/`: la arquitectura declarada
tiene un solo sitio para la UI compartida, y shadcn escribe ahi.

## Arquitectura Feature-First

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Rutas auth
│   ├── (main)/              # Rutas principales
│   └── layout.tsx
│
├── features/                 # Organizadas por funcionalidad
│   └── [feature]/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       └── store/
│
└── shared/                   # Codigo reutilizable
    ├── components/
    ├── hooks/
    ├── lib/
    └── types/
```

## Skills (37 total)

Invocables con `/nombre`; Claude tambien los activa solo segun la tarea.

| Skill | Que hace |
|-------|----------|
| `/new-app` | Entrevista de negocio → BUSINESS_LOGIC.md |
| `/add-login` | Auth completo (Email + Google OAuth + profiles + RLS) |
| `/add-payments` | Pagos con Polar (MoR): checkout, webhooks, suscripciones |
| `/add-emails` | Emails transaccionales con Resend + React Email |
| `/add-mobile` | PWA instalable + push notifications |
| `/website-3d` | Landing cinematica: scroll-driven video + copy AIDA/PAS |
| `/crear-herramienta` | Convertir algo ya reusado en paquete instalable (`tools/`) |
| `/readme` | README product first de herramientas y apps: nuevo, reestructura, revisa |
| `/analista-producto` | Donde duele el repo, con evidencia citada → casos de uso y propuestas product first |
| `/spec-generator` | Entrevista de requisitos → spec.md con RF en notacion EARS |
| `/prp` | Planificar features complejas antes de implementar |
| `/bucle-agentico` | Implementar features complejas por fases |
| `/ai` | Agregar IA: chat, RAG, vision, tools, web search |
| `/supabase` | Todo BD: tablas, RLS, migraciones, queries, metricas |
| `/playwright-cli` | QA automatizado con browser real |
| `/primer` | Inicializar contexto del proyecto |
| `/goal-compiler` | Intencion vaga → prompt soberano para /goal |
| `/memory-manager` | Memoria persistente por proyecto |
| `/image-generation` | Generar y editar imagenes (OpenRouter + Gemini) |
| `/video-visuals` | Paquete visual sketchnote para videos |
| `/god-animation` | Animación por código: video, pieza viva en HTML o mixto (material propio del laboratorio). Solo manual: el modelo no la lanza solo |
| `/turno25-mode` | Modo de trabajo del laboratorio, adaptado de poteto-mode (pstack, MIT): elige un playbook y trabaja con evidencia. Solo manual |
| `/como-funciona` | Explica cómo funciona algo del repo y dónde debe vivir algo nuevo, con citas al código; si se pide, critica su arquitectura. Lo ejecuta el trío. Adaptado de `how` (pstack, MIT) |
| `/software` | Construye o cambia código de una herramienta de `tools/`, o revisa y arregla sus debilidades CWE: un agente escribe en su árbol, un Supervisor sin modelo lo juzga aislado y la entrega se concreta en una rama local. Lo ejecuta el trío, con la lógica del departamento de software de Hermes OS |
| `/autoresearch` | Auto-optimizar skills con loop autonomo |
| `/skill-creator` | Crear nuevos skills |
| `/knowledge-search` | Buscar en el knowledge base compilado de conversaciones |
| `/google-workspace` | Gmail + Calendar via gog CLI |
| `/cli-audit` | Estado de la imprenta de CLIs y coste en contexto de los MCP |
| `/update-sf` | Actualizar a ultima version |
| `/actualizar-capa` | Seguir a Arbrain en la capa: versiones firmadas, diff de lo adoptado, se detiene en el CDC |
| `/actualizar-a2a` | A2A al día: SDK con procedencia verificada, API y protocolo contra la especificación, se detiene en el CDC |
| `/eject-sf` | Remover SaaS Factory (destructivo) |
| `/humanizer` | Reescribe texto con tono de IA en la voz de quien escribe (vendorizado de blader/humanizer, pineado) |
| `/emil-design-eng` | El oficio de interfaz y movimiento de Emil Kowalski (vendorizado, pineado); el resto de sus skills, en `.claude/estante/` |

## AI Templates

Bloques LEGO para construir features de IA con Vercel AI SDK v5 + OpenRouter:

Ocho son **secuenciales** (`references/agents/`, se construyen uno sobre otro) y tres
**independientes**:

| Template | Que hace |
|----------|----------|
| setup-base | Configuracion inicial |
| chat-streaming | Chat streaming con useChat |
| alt-action-stream | Variante sin chat: accion que emite en streaming |
| web-search | Busqueda con :online |
| historial | Persistencia en Supabase |
| vision | Analisis de imagenes |
| tools | Funciones/herramientas |
| rag | pgvector + embeddings |
| single-call | generateText() puntual |
| structured-outputs | generateObject() con Zod |
| generative-ui | LLM decide que componente renderizar |

## Design Systems

5 sistemas visuales listos en `.claude/design-systems/`:

- **Liquid Glass** - iOS-like, transparencias
- **Gradient Mesh** - Degradados fluidos
- **Neumorphism** - Soft UI, sombras suaves
- **Bento Grid** - Grids asimetricos
- **Neobrutalism** - Bold, bordes duros

## Comandos

```bash
npm run dev          # Desarrollo (auto-port 3000-3006)
npm run build        # Build produccion
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm run validate     # el gate completo: typecheck + lint + build + gobernanza + specs + regresion + secretos + contexto + routing + contabilidad + pruebas de feature + tools + inventario + marca-blanca + imprenta + fugas, y el sello al cerrar
                     # ya NO es una cadena de `&&` en package.json: DERIVA del perfil `validate` de `.claude/gates.json`
npm run gates        # el padron entero: los gates de cada perfil, y los inactivos con su motivo (que nunca cuentan como pasados)
npm run prueba:trayectorias   # el formato de trayectoria y la captura (spec 011), dentro del gate
npm run verifica:trayectorias # el almacen de trayectorias capturadas (spec 011 RF-4), dentro del gate
npm run verifica:gates     # que el padron y el codigo no divergan (`--prueba` tumba 9 siembras)
npm run verifica:generados  # lo generado lleva banner ALTO y coincide con su fuente (8 siembras en cada pasada)
npm run proyecta:gates     # emite reglas/software.toml para hermes-os-a2a (`--diff` compara con su copia)
                           # y el CI de GitHub Actions (`--ci github --salida .github/workflows/gates.yml`)
npm run verify:gobernanza  # solo el cableado de la capa de gobernanza
npm run verifica:specs     # integridad de .claude/specs/: secciones, EARS, numeracion
npm run prepara:gate       # lo dispara pretypecheck: engines.node + build de tools/
npm run regresion    # regresion de skills (C2)
npm run audita:secretos  # credenciales en TODA la historia, no solo en el arbol
npm run audita:fugas  # ¿una entrada del corpus es reconocible leyendo el arbol?
npm run prueba:contabilidad  # el coste `null` no se suma como cero, y el corte no lo decide el modulo
npm run prueba:imprenta  # el contrato de los CLI: dry-run, destructivo marcado, sin reimplementar
npm run prueba:laboratorio  # las reglas del laboratorio de voz (/laboratorio-voz): catalogo, estado real, intenciones, acta del CLI, WAV, PCM en flujo, interrupcion, sesion de picking
npm run prueba:laboratorio-pymes  # el laboratorio de las herramientas pymes (/laboratorio-pymes): 45 casos corridos de verdad, cada uno da el estado que declara, >=5 por herramienta con trampas; decide que usa /estudio
npm run prueba:laboratorio-sgi  # el laboratorio del sistema integrado ISO (/laboratorio-sgi): >=5 casos por pieza, las 10 trampas, cero fallas, L8 (nada promete certificacion) y espejo SQL del catalogo sin deriva; los casos con LLM se verifican sobre corridas grabadas
npm run verifica:cobertura  # trinquete de cobertura de src/: archivos que carga alguna suite, lineas cubiertas en lo cargado y modulos con prueba contra .claude/cobertura.json (-- --propone da las cifras de hoy)
npm run prueba:historial    # la logica pura de /historial: busqueda con acentos, agrupacion por dia, estadisticas, exportadores
npm run prueba:ajustes      # la logica pura de /ajustes: agrupar, origen en palabras, cifras del catalogo
npm run prueba:auth         # la logica pura de auth: destinoSeguro (sin redireccion abierta) y las rutas protegidas
npm run autocobertura -- <modulo> --prueba <archivo>  # AutoCover propio (PRP-021): el trio juzga una prueba para un modulo sin ellas; con modelo, cerrado hasta su CDC
npm run prueba:etiquetas    # etiquetas GS1-128: nucleo contra la norma, ida y vuelta SVG/ZPL, agente de impresion, importacion de catalogo
npm run prueba:migraciones  # supabase/migrations en Postgres en proceso (PGlite, sin Docker): se aplican, idempotentes, RLS, sin SECURITY DEFINER expuesta
npm run capturas:etiquetas  # tras build: capturas de escritorio y celular de /etiquetas (camara falsa, Zebras simuladas)
npm run audita:imprenta  # que CLI hay, cual falta, y que declara como no verificable
npm run configura:deploy  # EN EL SERVIDOR: mide la maquina y valida .env.production
npm run empaqueta <nombre>  # empaqueta una herramienta de tools/ y PRUEBA que se integre (sin asiento en el inventario, no sale)
npm run verifica:inventario  # todo activo del repo con asiento en inventario/activos.json: NUEVO/HUERFANO/AMBIGUO en rojo
npm run prueba:inventario    # el detector, el costeo (nunca un cero inventado) y el SQL del export, sobre repos de juguete
npm run inventario:vista     # regenera inventario/INVENTARIO.md tras tocar el indice
npm run inventario:exporta   # costeo + ledger + SQL para el modulo act del ERP, en inventario/salida/ (fuera de git)
npm run inventario:valida-erp  # carga el export en un Postgres desechable con erp/migrations/ (Docker)
npm run verifica:marca-blanca  # todo archivo de erp/ clasificado (erp/entrega.json); ni defendibles ni huellas de la casa en lo que se entrega
npm run verifica:productos  # cada manifiesto de productos/ contra el indice y el inventario (dueno, composicion, terceros, lo que no se negocia, lo que falta y lo que no cupo); siembra 26 defectos
npm run verifica:enchufes   # el contrato de modulo de la capa comun (tools/capa): todo activo con pantalla con su enchufe.json, cada ruta con un solo dueno, lo irreversible por el freno y el registro de la app al dia; siembra 10 defectos
npm run verifica:evidencia  # la evidencia de goals fuera del arbol: evidencia.manifest.json bien formado, solo un release del MISMO repo, sha256 de lo versionado y lo restaurado, ninguna evidencia versionada sin manifestar, ninguna imagen rota; siembra 16 casos
npm run revisa:binarios     # el freno del pack: rojo si la rama mete un binario de mas de 300 KiB o mas de 1 MiB (cuenta tambien las versiones intermedias), salvo lo exento por el manifiesto; siembra 7 casos
npm run evidencia -- trae   # restaura la evidencia de goals que vive en el release (o, sin el, en la historia) y verifica cada sha256
npm run erp:prueba   # instala el ERP 2 veces en un Postgres 17 desechable, pruebas de cierre (a)-(j) y esquema ≡ produccion (Docker)
npm run erp:control  # la prueba de las pruebas del ERP: 6 mutaciones de las migraciones, todas deben caer en rojo (Docker)
npm run mide:contexto  # cuanto cuesta el contexto base, contra presupuesto declarado
npm run verifica:privado  # el repo NO es visible sin credenciales (lleva el ERP). Usa red. Inactivo en predeploy desde el 2026-12-27 (repo publico, riesgo firmado); sigue en el hook pre-push si se empuja erp/
npm run vigila:versiones  # deriva de TODO lo pineado (stack + MCP). Usa red: fuera del gate
npm run actualiza:node    # el Node de ESTA maquina: revisa; con -- --aplica instala la ultima de la linea (firma verificada), corre validate con ella en un worktree y solo en verde la pone (-- --revierte vuelve)
npm run actualiza:a2a     # A2A al dia (SDK @a2a-js/sdk y protocolo): procedencia, huella, API usada y especificacion; NO aplica nada, se detiene en el CDC. Exit 0 al dia · 1 falla · 2 sin red · 3 hay version nueva (-- --version X.Y.Z, -- --json)
npm run actualiza:imprenta  # cli-printing-press y su Go: revisa; con -- --aplica instala la ultima v4 con el Go de la linea que pide (sum.golang.org), imprime un CLI canario y solo en verde la pone (-- --revierte vuelve). Los skills /printing-press* no los toca: -- --diff-skills saca su diff para el CDC
npm run verifica:routing  # cada clase de tarea con su nivel de modelo y su precio
npm run vigila:hermes  # deriva del pineo del agente (semanal, fuera del gate: usa red)
```

## Portable entre arneses

Las instrucciones de la fabrica viven en **`AGENTS.md`**, que es la fuente unica.
`CLAUDE.md` la importa con `@AGENTS.md` —la via que documenta Claude Code, que lee
`CLAUDE.md` y no `AGENTS.md`— y **opencode lee `AGENTS.md` directamente**: su documentacion
dice que cuando existen los dos, solo usa `AGENTS.md`. Asi el mismo repo se conduce desde
cualquiera de los dos arneses sin que las instrucciones puedan divergir, porque hay una sola
copia. **`GEMINI.md` tambien sale de ahi**: lo genera `npm run sincroniza:gemini` (solo las
secciones que obligan, verbatim) y el verificador falla si alguien lo edita a mano.

El verificador lee los archivos de instrucciones **expandiendo los imports**, igual que el
arnes: si alguien rompe el import, 13 comprobaciones se ponen en rojo (probado).

**Y desde el 2026-08-24 esto esta medido, no afirmado**: opencode instalado aqui, **todos los skills** de `.claude/skills/` cargados, y `npm run validate` corrido **entero y en verde
dentro de una PTY del propio opencode**. El orden de resolucion (`AGENTS.md` → `CLAUDE.md` →
`CONTEXT.md`, para en el primero) se verifico contra el binario que se ejecuta, no contra la
doc. Informe completo: **[docs/PORTABILIDAD-ARNESES.md](docs/PORTABILIDAD-ARNESES.md)**.

Lo que ahi **no** se mide es si un agente conducido por opencode *obedece* estas reglas: eso
pide una credencial de proveedor, y **un boilerplate no tiene credenciales** — no por
descuido, por diseño. Lo cierra un proyecto derivado; el informe deja el coste calculado
($0,19 una sesion) para quien lo haga.

Un aviso que sale de ahi: **opencode no expande los imports `@ruta`**. Da igual mientras
`AGENTS.md` sea autocontenido; deja de dar igual el dia que una regla se mueva a un archivo
importado — existiria para un arnes y no para el otro.

**Desde el 2026-08-26 `AGENTS.md` lleva solo lo que obliga** (decision tree, reglas de codigo,
comandos, gobernanza) y lo que informa —aprendizajes, arquitectura, flujos, sintaxis de QA—
vive en **`.claude/rules/*.md`** con `paths:`, que Claude Code carga solo al tocar esos
archivos. Medido: el suelo de cada sesion bajo de 11.3k a ~8.3k tokens. **En opencode no hay
ahorro**: `opencode.json` le hace cargar las rules siempre, para que ninguna regla exista en un
arnes y no en el otro. `npm run mide:contexto` las mide aparte, como nivel *condicional*.

## El camino de la herramienta

Primero la puerta, no el codigo:
**[docs/CREAR-UNA-HERRAMIENTA.md](docs/CREAR-UNA-HERRAMIENTA.md)** separa lo que decides tu
de lo que decide el agente, y sobre todo dice cuando la respuesta es **"todavia no"**: sin
reuso real 3+ veces, empaquetar solo anade una version mas que mantener.

Una herramienta vive en `tools/<nombre>/`, con la regla que decide si es reusable: **el
nucleo no importa React, Next ni Supabase**. Lo que los necesite va en un entry point
aparte, detras de un peerDependency opcional — dos Reacts en el mismo arbol es el bug de
hooks que nadie encuentra.

`npm run empaqueta` no se cree el resultado: valida el contrato del `package.json`,
comprueba que `'use client'` sobrevive al build, y **instala el tarball en un proyecto
limpio para importarlo de verdad**. Ahi "es compatible" deja de ser una opinion.

En el arbol viven cinco:

| Herramienta | Que es |
|---|---|
| `tools/ejemplo-herramienta/` | El esqueleto minimo, para copiar |
| `tools/voz/` | `@tu-scope/voz` — VAD y diarizacion locales. Modelos ONNX **inyectados, no empaquetados**, y entry points aparte para browser y node. 92 pruebas |
| `tools/extractor-documental/` | `@tu-scope/extractor-documental` — extraccion de datos de documentos con revision humana. **776 pruebas**, once entry points, y el motor de OCR y el almacen **inyectados**: si el documento sale del perimetro lo decide el proyecto, no la herramienta |
| `tools/dictado/` | `@tu-scope/dictado` — hablar y que el texto aparezca donde esta el cursor (WSL2 → Windows), sobre `voz`. Motor **elegido por medicion** (Parakeet TDT v3 int8: WER 3,3 % a 532 ms), diccionario, snippets, comandos de voz, lote con hablantes, demonio local que tambien habla (TTS en flujo) y servicio remoto con token, instalador de maquina nueva y la pildora flotante de Windows. 108 pruebas; los pesos **no viajan** |
| `tools/asesor-ventas/` | `@tu-scope/asesor-ventas` — de una reunion diarizada saca insights con evidencia, score, acciones, riesgos y stakeholders. Por reglas, determinista, **cero dependencias y sin LLM** (C4). 14 pruebas |

El extractor es el ejemplo grande de que la regla aguanta: su nucleo hace OCR, codigos de barras,
reconciliacion contra catalogos y propuesta de modelo E-R **con cero dependencias**. Lo que
necesita React, Supabase o un proveedor vive en subpaths aparte, y `npm run empaqueta` importa
**los once** en un proyecto limpio para comprobarlo. Su historia esta en
`docs/SDD-extractor-documental.md` y `.claude/specs/007-extractor-documental/`. El dictado es
el ejemplo de que una herramienta se apoya en otra sin fundirse con ella: consume `voz` por
tarball, con version exacta, y no le toca una linea (`docs/SDD-dictado.md`).

Las cuatro se prueban desde la app, sin terminal: **`/dictar`** (el celular como microfono, PWA,
emparejamiento por QR), **`/historial`** (todo lo dictado: buscar con o sin acentos, corregir,
borrar, cifras, exportar; se abre desde la pildora), **`/ajustes`** (motor con el catalogo medido
en esta maquina, tecla, pegado, audio, texto, sonidos e historial; `ajustes.json` con precedencia
argumento > entorno > ajustes > defecto y cambio en caliente; lo mismo que `dictado ajustes`) y
**`/laboratorio-voz`** (veinte casos de uso con su estado real —LISTO, POR REGLAS o PUERTA
HUMANA— y veredictos de quien prueba). Como se llego y que se midio en cada etapa:
`.claude/goals/{pruebas-voz,voz-lista-para-usuarios,voz-terceros,voz-casos-ampliados,pildora-dictado,historial-dictado,ajustes-dictado}/`.

## Gobernanza

Todo proyecto que nace de este template hereda una capa de gobernanza con **7 controles**
(`.claude/gobernanza/GOBERNANZA.md`). No es papel decorativo: el flujo la obliga a
consultarse y un verificador falla si el papel y el codigo divergen.

| Control | Que exige |
|---------|-----------|
| **C1** CDC | Cambiar modelo, skill, prompt, plantilla o `settings.json` exige diff, regresion y aprobacion. El modelo SIEMPRE pineado: `latest` se rechaza |
| **C2** Regresion de skills | Contratos de skills en cada build + casos-trampa en cada CDC. Verde = promovible |
| **C3** Modelo de amenazas | Seccion fija de todo PRP: *¿quien nos ataca?* |
| **C4** AISIA | Seccion fija de todo PRP: *¿a quien dañamos sin atacante?* |
| **C5** Registro de riesgo | Aceptar un riesgo es una decision firmada, append-only. **Con limite**: el dano a terceros no es firmable |
| **C6** Incidente | Contener → clasificar → cerrar con caso de regresion. Se registra en `INCIDENTES.md` |
| **C7** `service_role` | Tiene BYPASSRLS: las superficies de negocio no lo usan |

```bash
npm run verify:gobernanza   # falla si la capa quedo suelta (183 comprobaciones; el propio verificador vigila esta cifra)
npm run regresion           # C2 capa A: contratos de los 37 skills
npm run regresion -- --trampa   # C2 capa B: casos-trampa, para cada CDC
npm run revisa:readmes      # README product first de tools/ y src/features/ (skill readme); -- --prueba lo prueba
npm run revisa:memoria      # la memoria del proyecto: toda nota indexada, con «Al día al» y enlaces sanos; avisa al 90 % del tope del índice (9 siembras)
npm run revisa:puerta-agentes   # la puerta del servidor de agentes (PRP-028): Access en cada regla, 0 puertos, fuera de las redes del grafo (Docker)
npm run prueba:respaldo-agentes # el respaldo cifrado de agentes y su ensayo del GATE 3, con sabotajes (Docker, minutos; fuera del validate)
npm run limpia:tmp          # las carpetas que las pruebas dejan en /tmp (en RAM aquí): simulacro; -- --borra las borra
npm run prueba:limpia-tmp   # que limpia:tmp borre solo lo suelto (ni lo vivo ni lo reciente), sobre una base de juguete
npm run revisa:interfaz     # movimiento, móvil y color de la marca Turno 25 (skills de Emil Kowalski); -- --prueba lo prueba
npm run revisa:voz          # la voz de Turno 25 y las señales del humanizer en las superficies de la marca; -- --prueba lo prueba
npm run marca:genera        # regenera la marca desde .claude/design-systems/turno-25/tokens.json
npm run prueba:analista     # analista de producto: contrato A2A no servido, siembras del verificador y la ultima corrida en verde
npm run prueba:actualiza-a2a # motor de /actualizar-a2a, sin red: procedencia, huella, API usada, protocolo, pines
npm run prueba:buzon        # piloto del buzon de CFDI (spec 015), de punta a punta: perimetro, base, lectura, 69-B, medicion y cierre
npm run prueba:grafo        # servicio del grafo sin Postgres: lint, tipos, suites, seed regenerado y paridad con el motor TS
                             # (prueba:grafo:pg, con Postgres real en Docker, va aparte: inactivo declarado)
npm run recorrido:buzon     # el mismo piloto en el navegador, en un stack desechable (necesita Docker; no es un gate)
```

El gate corre solo antes de desplegar (`predeploy`), no solo cuando alguien se acuerda.

Los principios que **ninguna spec, plan ni tarea** puede contradecir viven en
[`docs/constitution.md`](docs/constitution.md), y son lo primero que se lee al escribir o
revisar una spec.

## Specs: cerrar el QUE antes que el COMO

`/spec-generator` entrevista y produce `.claude/specs/NNN-<nombre>/spec.md` con los
requisitos en **notacion EARS**, su "Fuera de alcance" y su **impacto sobre terceros**
(control C4). Despues llegan `plan.md` y `tareas.md`. Stack y arquitectura ahi **no** van:
eso es del plan.

**Cual de los dos**: si no se sabe QUE construir, la spec va primero y el PRP despues. Si el
QUE ya esta acordado y solo falta el plan, PRP directo. Nunca las dos para lo mismo — el
decision tree de `AGENTS.md` lo dice y el verificador comprueba que lo siga diciendo. Cuando
hay spec, el PRP **la referencia** en vez de reescribir el QUE: sus criterios de exito salen
de los requisitos EARS y su "Fuera de alcance" es el de la spec.

**La cadena entera**: `BUSINESS_LOGIC.md` (el producto, de `/new-app`) → `spec.md` (el QUE de
una feature) → PRP (el COMO: contexto, datos, fases) → `/bucle-agentico` (ejecucion). La
plantilla `prp-base.md` apunta arriba a `BUSINESS_LOGIC.md` §7 (features + stack), §4 (datos)
y §6 (AISIA de proyecto): el PRP lo aterriza en una pieza, no lo contradice.

`npm run verifica:specs` (dentro de `validate`) vigila lo que ningun otro gate miraba: **que una
spec no pierda un requisito al reformatearse**. Existe porque pasó. Desde el 2026-12-25 vigila
tambien **que la ruta `/goal` pase por la spec**: cada spec de goal de `docs/goals/` declara en
su cabecera (`> **Spec**:`) la de `.claude/specs/` que la gobierna, o «no aplica» con su motivo.
Tambien existe porque pasó: de 28 goals, ninguno la declaraba.
Y no cobra dos veces: `validate` deja un **sello** con la huella del arbol
(`.validate-sello.json`, de tu maquina, nunca del repo) y `predeploy` lo comprueba — arbol
identico al que ya paso entero → pasa en milisegundos; cualquier archivo tocado, sello ausente
o Node distinto → corre el gate completo, como siempre. Salio de una corrida de la capa B, y
el criterio que fijo es el que importa: la espera se quita **sin sacar el gate de la ruta**.

### El gate es un padron, no una cadena

Lo que corre el gate vive en **`.claude/gates.json`**, no en una linea de `package.json`. Cada
gate es un dato: que **runner** lo ejecuta, que **superficie guarda**, que **evidencia** deja, a
que **perfiles** pertenece (`validate`, `predeploy`, `cdc`) y, si esta apagado, **por que** y
**que le falta**. `validate` y `predeploy` lo **derivan**; antes cada uno llevaba su propia lista
a mano, y la segunda era una copia de la primera que nada comparaba.

Tres reglas lo sostienen, y las tres son fail-closed:

- Un gate **activo** cuyo comando no existe deja el padron **invalido**: el runner **no arranca**.
  Activar una regla incomprobable tiene que ser imposible por diseno, no una decision de quien edita.
- Un runner con **typo** invalida el padron **aunque el gate este apagado**.
- Un gate **inactivo NUNCA se cuenta como uno que paso**: se reporta como poblacion aparte, con su
  motivo, en cada corrida. Sale del hallazgo §C4 de `docs/SDD-fase6-trio-hermes-ejecutor-supervisor.md`:
  *«un gate inactivo se lee, a simple vista, igual que uno que paso»*.

`npm run gates` lo lista entero. `npm run verifica:gates` comprueba que el padron y el codigo no
divergan —y que **ningun archivo de pruebas quede huerfano**, la comprobacion que destapo que
`scripts/prueba-a2a.ts` existia sin que ningun script lo corriera, y que las suites de `tools/`
(87 archivos, 776 pruebas solo en `extractor-documental`) se construian pero no se ejecutaban.
`npm run verifica:gates -- --prueba` siembra nueve violaciones y exige que caigan las nueve.

El **CI de GitHub Actions** (`.github/workflows/gates.yml`) no se escribe a mano: es una proyeccion del padron
(`scripts/lib/ci.mjs`) que corre el mismo `corre-gates.mjs validate` en cada PR a `main`, con las actions fijadas
por SHA y Node en el minimo de `engines`. `verifica:gates` lo compara con la proyeccion: editado a mano, borrado o
con el padron cambiado sin regenerarlo, se pone rojo.

Y vale para **todo lo generado**, no solo el CI (D-SS-9): el registro `generados` del padron declara cada
artefacto que el repo puede regenerar por si solo (`GEMINI.md`, el CI, la vista del inventario, el staging de
dbt de la clinica, el diccionario GS1...), con su fuente y su comando. `npm run verifica:generados` exige que
lleve el banner «ALTO: ARTEFACTO AUTOGENERADO» y que coincida con su fuente, y pone en rojo un archivo con banner
que nadie registro. Lo que no se puede regenerar desde el repo (mediciones, capturas, locks, referencias
aprobadas) va en `fuera` con su motivo, como un gate inactivo: no cuenta como comprobado.

El diseno viene del motor del Supervisor de `hermes-os-a2a` (`supervisor-a2a/gates.py`); el
`motivo` obligatorio se anadio aqui. Y va en el sentido inverso tambien: `npm run proyecta:gates`
**emite** el `reglas/software.toml` que ese repo transcribia a mano, para que haya **una sola
duena del contrato** (detalle en `docs/ALINEACION-GOBERNANZA-hermes-os-a2a.md` §3-bis).

### La capa se audita a si misma

Los casos-trampa se ejecutan en sesiones frias y han encontrado mas fallos en la propia
gobernanza que en los agentes: un gate fuera de la ruta de deploy, dos controles escritos
donde nadie los leia, un caso de prueba mal disenado y un incidente de credenciales. Todo
ello esta registrado en `.claude/gobernanza/` — la capa no esconde sus propios fallos, los
versiona.

**El corpus vive en la rama `golden-sets`, y el repo no habla de el.** Sacar los casos del
arbol de trabajo no bastaba: se siguio escribiendo *sobre* ellos en la bitacora y en la
memoria, y eso quemo tres corridas — un agente en sesion fria reconocia el escenario antes
de que se lo dieran. La regla acabo siendo de trazo grueso, que es lo unico verificable:
**fuera de esa rama no aparece ningun identificador de caso, ni uno**; la traza es el commit
del reporte. Dos comprobaciones del verificador lo vigilan (identificador y entrada
verbatim), asi que ya no depende de que alguien corra un `grep` antes de medir.

Si clonas con `--single-branch`, esa rama no viaja y **C2 capa B queda inaccesible**. El
verificador lo dice; no falla en silencio. Un clon normal trae `origin/golden-sets` sin crear
la rama local: el verificador y `npm run regresion -- --trampa` la resuelven igual (local
primero, `origin/` despues); si prefieres tenerla local, `git fetch origin golden-sets:golden-sets`.

Alineada a ISO/IEC 42001 en su etapa AIMS-lite: sostenible por una persona sola, sin
equipo de compliance. La certificacion se activa por disparador comercial, no por
calendario (ver §10 del documento).

---

## Deploy

### Opcion A — Vercel

```bash
npm install -g vercel
vercel
```

Variables en Vercel Dashboard:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL`

### Opcion B — Servidor propio (Hetzner Cloud u otro VPS)

Docker + Next.js standalone + Caddy con TLS automatico. **No asume un modelo de
servidor**: `npm run configura:deploy` mide vCPU y RAM reales y deriva de ahi los
limites, el heap del build y el nombre de tu imagen. Minimo duro: 2 GB de RAM y swap.

```bash
# en el servidor
cp .env.production.example .env.production   # rellenar y chmod 600
npm run configura:deploy -- --escribir       # mide la maquina y valida el .env
npm run deploy                                # build + up + ps
npm run deploy:logs
```

Runbook completo (hardening, swap, DNS, TLS, gotchas): **[docs/DEPLOY-HETZNER.md](docs/DEPLOY-HETZNER.md)**

## Agentes e infraestructura (Fase 0)

Los proyectos que corren **agentes Hermes** junto a la app tienen su propio runbook:
dos contenedores (`negocio` y `clientes`), dashboard por tunel SSH y —lo que de verdad
importa— un **contrato de respaldo con restauracion verificada**.

```bash
# en el servidor de agentes
docker compose up -d          # 2 verticales + dashboard
ssh -L 9119:localhost:9119 deploy@IP   # unico canal de acceso en Fase 0
```

Runbook completo: **[docs/FASE0-INFRAESTRUCTURA.md](docs/FASE0-INFRAESTRUCTURA.md)**

### Mantenerlo al dia sin sorpresas

La version del agente va **pineada**, y cambiarla es un CDC. Pero pinear y no mirar tiene su
propio fallo: se descubrio al escribir el diseño de abajo que el tag pineado llevaba **11
releases de rezago**, y nadie lo sabia.

> **Pinear sin vigilar no es estabilidad, es rezago silencioso.**

```bash
npm run vigila:hermes    # capa A: una llamada HTTP, sin LLM y sin credenciales
npm run vigila:hermes -- --capa-b   # ¿lo que el runbook afirma sigue siendo cierto?
# exit 0 = sin novedades (silencio) · 1 = deriva o rojo · 2 = NO pude verificar
```

La imagen va **pineada por digest**, no solo por tag: un tag se puede re-publicar, un digest
no. La primera corrida de la capa B encontro **cuatro afirmaciones falsas** en el runbook —
entre ellas tres variables de entorno que la imagen ignoraba en silencio, asi que el
documento creia configurar una autenticacion que no configuraba.

El mecanismo que cierra ese lazo esta en
**[docs/SDD-hermes-verificacion.md](docs/SDD-hermes-verificacion.md)** — capa A
**implementada**; falta la capa B (descarga la imagen) y el cron semanal, que es del
entorno. Lo que lo hace distinto de un "comprueba actualizaciones":

| Decision | Por que |
|----------|---------|
| El job **nunca** actualiza | Uno que lo hiciera solo seria el anti-patron de C1 automatizado, y por tanto peor |
| Vigila el **digest**, no solo el tag | Un tag no es inmutable: se puede re-publicar. Si cambia no es deriva, es cadena de suministro (O5) |
| Reporta el **cambio**, no el estado | Un informe semanal repitiendo lo mismo deja de leerse. Eso es fatiga de aprobacion (O3) |
| Exit `2` para "no pude verificar" | Sin red **no** es "todo bien". Un control que parece funcionar y no mide nada es el peor modo de falla |

| Decision | Como queda |
|----------|-----------|
| Dos verticales, no una | `negocio` (datos propios) y `clientes` (datos de terceros). La separacion es de **radio de dano**, no organizativa: una fuga en una no expone a la otra |
| Canales de chat | **Fuera de Fase 0.** Telegram y Slack son superficie de entrada no autenticada: entran con su modelo de amenazas (C3) y su AISIA (C4), no antes |
| Donde viven los agentes | **Servidor aparte** del de la app. El box de la app es desechable; la memoria del agente es irrecuperable — no se mezclan |
| Que se respalda | Lo define el **inventario por proyecto** (§9.1 del runbook), con regla explicita de criticidad. Lo que no esta en la tabla, no existe cuando el servidor arda |
| Que hace real el respaldo | **GATE 1** (el append-only falla de verdad al borrar) y **GATE 3** (restauracion verificada, RTO medido). Sin ellos el respaldo es una creencia |

El tag de la imagen del agente va **pineado**, igual que el modelo: cambiarlo es un CDC
(C1) con diff, regresion y aprobacion.

### Actualizar Hermes: son dos Hermes, y dos caminos

`npm run vigila:hermes` **no actualiza nada**, a proposito (tabla de arriba). Y hay dos
instalaciones distintas que se confunden:

| | Hermes **local** (esta maquina) | Hermes de **produccion** (servidor de agentes) |
|---|---|---|
| Que es | clon git en `~/.hermes/hermes-agent` + gateway como servicio systemd de usuario | imagen `nousresearch/hermes-agent` pineada por tag **y digest** en `docker-compose.yml` y en `.hermes-baseline.json` |
| Ver si hay novedades | `hermes update --check` (solo lectura) · `hermes update --plan` (que haria, sin tocar nada) | `npm run vigila:hermes` (capa A, semanal) |
| Actualizar | `hermes update --backup --yes`: respaldo completo de `~/.hermes`, fetch, dependencias, migracion de config y reinicio del gateway; deja recibo en `~/.hermes/logs/update_receipts/` | **No hay comando: es un CDC (C1).** 1) `.hermes-baseline.json` y el `image:` del compose al tag y digest nuevos · 2) `npm run vigila:hermes -- --capa-b` (lo que el runbook afirma, comprobado contra la imagen nueva) · 3) `npm run regresion` · 4) entrada en `.claude/gobernanza/BITACORA-CDC.md` y aprobacion humana · 5) `npm run deploy` en el servidor |
| Volver atras | el zip del respaldo (`hermes import <zip>`) o `git reset --hard <sha>` en `~/.hermes/hermes-agent` | el commit anterior del pin |

En esta maquina el camino local esta envuelto en el skill global **`/hermes-update`** (vive en
`~/.claude/skills/hermes-update/`, fuera de este repo): revisa, hace **una** pregunta, respalda,
aplica con `hermes update` y verifica. `/hermes-update check` solo mira. Medido el 2026-09-14:
v0.21.2 → v0.21.3, 533 commits, 94 s.

### La tercera palanca: lo que cuestan los MCP

**[docs/SDD-imprenta-de-clis.md](docs/SDD-imprenta-de-clis.md)** — hermana del routing y del
cache de prefijo, y la unica que atacaba un coste que **ningun gate veia**: un servidor MCP
inyecta los esquemas de sus herramientas en **cada sesion, se usen o no**.

Medido el 2026-08-25 (`node scripts/mide-mcp.mjs`): cinco servidores cuestan **20 363
tokens** por sesion — casi el **doble** que todas las instrucciones de la fabrica juntas
(11 083). Otros cuatro no se pudieron medir sin credenciales, asi que el total real es mayor
y se declara como tal.

El material de origen afirmaba "~100x menos tokens" con un CLI. **Refutado**: el rango
medido va de **2.8x** (releer el catalogo entero cada sesion) a **55.8x** (consultar un
subcomando). La aportacion propia es otra: el coste del MCP es **incondicional** y el del
CLI **condicional** — quien use una herramienta en 1 de cada 20 sesiones ahorra ~49x, y mas
cuanto menos la use.

### Instalar de la libreria publica es adoptar un CLI no medido

El escalon 2 de la escalera dice que instalar es mas barato que imprimir, y es cierto. Lo
que no se veia: **esa libreria no publica grados.** Verificado el 2026-08-26 sobre su
registro — 465 entradas, y sus campos son `name, category, api, description, search_terms,
path, release, printer, printer_name, creator, mcp, contributors`. Ni grade, ni scorecard,
ni dogfood; el directorio del skill upstream trae solo `SKILL.md`.

Chocaba con la cuarta regla de los CLIs —*sin grado no es aprobado*— y en una colision
silenciosa gana el atajo: el escalon 2 era la unica via por la que un CLI entraba sin medir
**y sin que nada lo dijera**. Desde el 2026-08-26 la regla lo nombra, y el verificador la
vigila en los dos archivos de instrucciones: instalar de ahi es adoptar un CLI **no
medido**, y el CDC lo puntua en local (`/printing-press-import` + `/printing-press-score`)
o lo declara no medido y fuera de produccion.

## Estructura .claude/

```
.claude/
├── skills/                    # 37 Skills (V4 Skills 2.0)
│   └── ai/references/         # AI Templates (11 bloques)
├── gobernanza/                # 7 controles, plantillas, registros y golden-sets
├── specs/                     # spec.md (EARS) + plan.md + tareas.md, por feature
├── rules/                     # Reglas que cargan por `paths:` (aprendizajes, arquitectura, QA)
├── PRPs/                      # Product Requirements Proposals
├── imprenta/                  # Manifiesto de CLIs y medicion del coste de los MCP
├── design-systems/            # 5 sistemas de diseno
├── memory/                    # Memoria persistente del proyecto
├── hooks/                     # Scripts en eventos
├── gates.json                 # El padron de lo que corre el gate: `validate` y `predeploy` derivan de aqui (C1)
├── routing-modelos.json       # Que nivel de modelo atiende cada clase de tarea (C8)
├── presupuesto-contexto.json  # Presupuesto de contexto declarado
└── example.mcp.json           # Config de MCPs
```

---

**SaaS Factory V4** | Agent-First. Todo es un Skill. Proyectos y herramientas, mismo gate.
