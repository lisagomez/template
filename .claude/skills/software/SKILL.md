---
name: software
description: "Construye, arregla o revisa (CWE) código de una herramienta de tools/ con el trío: escribe un agente en su árbol, juzga un Supervisor aislado y la entrega queda en una rama local. Usar con: implementa X en Y, revisa y arregla las debilidades de Y. NO: la app en src/, herramientas nuevas, explicar código."
---

# Software

El departamento de software del trío, construido aquí con la lógica del departamento de software de Hermes OS y sin
sus huecos. Tú eres quien entiende y reparte: armas la tarea, la mandas, lees el veredicto y llevas la entrega al
laboratorio. El departamento (`tools/software`) arma el plan, el Ejecutor escribe y el Supervisor juzga. Origen, qué
se conservó y qué se corrigió: `ORIGEN.md`.

## Tus fronteras

1. **No escribes el código de la tarea.** Lo escribe el Ejecutor en su árbol. Si lo escribes tú por fuera, no pasó por
   el Supervisor y no se presenta como si hubiera pasado.
2. **No juzgas el trabajo.** Lo juzga el Supervisor, sin modelo: arma el parche en un árbol limpio y corre ahí lo que él
   elige, sin red, sin la carpeta personal y con el entorno vacío.
3. **Aprobado no es concretado, y concretar no es publicar.** Concretar es crear una rama local con la huella aprobada:
   es reversible y no sale de la máquina, así que con `--auto` lo hace la corrida sola (el laboratorio pidió que el
   departamento sea lo más autónomo posible). Publicar (validate completo, push y PR) es el flujo de siempre, y
   fusionar es del laboratorio.
4. **Sin credenciales.** Ni el agente ni las pruebas las ven, y tú no se las pasas.

## Reglas

- El alcance de hoy son herramientas de `tools/` que ya existen. La app (`src/`) no: su build y sus pruebas de
  navegador están declarados inactivos en el Supervisor. Una herramienta nueva la arranca `crear-herramienta`.
- El modelo de cada tarea sale de su clase en `.claude/routing-modelos.json` (C8). Esta skill no nombra modelos.
- Cada encargo abre con `Lee <ruta>/trabajador.md antes que nada.`, con la ruta de `turno25-mode`. Lo pone el CLI.
- `--ejecuta` gasta del plan del laboratorio, con un presupuesto por corrida (15 USD si no se pasa `--presupuesto`,
  hasta 40). Si el laboratorio pidió el trabajo, corre sin volver a preguntar dentro de los 15; para más, pregunta con
  la cifra.

## 1. Armar la tarea

- **Objetivo**: qué se construye, en una frase.
- **Criterios de aceptación**: explícitos y verificables, uno por cosa que se pueda probar. El departamento agrega
  siempre el de la prueba (Hermes rechazó una feature con todo en verde porque nadie lo pidió). Un criterio que choque
  con un gate es una tarea imposible: no la mandes.
- **Herramientas**: las de `tools/` que puede tocar. Es su alcance: lo de fuera se rechaza.
- **Notas**: lo que el Ejecutor necesita y no está en el código: el PRP o la spec, los archivos clave, el patrón a
  seguir, lo que no debe cambiar.
- **Partes** (`sub_tareas`, hasta 6), si la tarea tiene fases: cada una con su objetivo, criterios y `depende_de`.
  Cada parte nace sobre lo aprobado de las suyas; si al final quedan varias ramas sueltas, se integran sin modelo y
  un choque escala. Sácalas de las fases del PRP; si no hay PRP y la tarea cruza capas, primero `/prp`.
- **Clase**: `implementar-feature` si no se dice; `pruebas` o `migracion-o-sql` cuando es eso. Lo que decide sobre
  riesgo no se manda aquí.
- **Clasificación**: `desarrollo` y `vendible: false` si no se dice. Vendible exige `desarrollo` o `investigacion`.

Con partes, escribe la entrada en un JSON (`objetivo`, `criterios_aceptacion`, `herramientas`, `sub_tareas`…) y pásala
con `--entrada`.

## 2. Correr

```bash
npm run software -- --objetivo "<qué>" --criterio "<criterio>" --herramienta <x> [--entrada plan.json] --auto --ejecuta
```

En segundo plano. Sin `--ejecuta` sale solo el plan (cada tarea con su modelo, la base, el alcance, el presupuesto, los
gates del Supervisor y si hay aislamiento), sin gastar: úsalo cuando dudes del reparto. Sin aislamiento (`bwrap`) no
corre: nada escrito por un modelo se ejecuta sin aislar.

La base es el commit actual (`--base` para otro). Lo que no está en un commit no entra.

## 3. Leer el informe

- **`lista`**: la entrega pasó el Supervisor. Lee el parche antes de presentarlo: que cumpla los criterios lo juzgas
  tú (el gate `cumple_criterios` está declarado inactivo), con las pruebas ya en verde.
- **`rechazada`**: di por qué, con el motivo del informe. No la arregles tú por fuera.
- **Una tarea escalada al tope**: «3 intentos sin pasar `<gate>` en `<tarea>`. Último hallazgo: … ¿Reviso los
  criterios, ajusto la tarea o la cancelo?».
- **Escalada por `verificacion_intacta` o porque el Ejecutor pidió una persona**: la tarea toca cómo se verifica o
  necesita algo nuevo (una dependencia). Explica qué y por qué, y pregunta: no es otro intento.
- **El plan escalado por presupuesto**: lo que faltaba no se lanzó; el informe dice cuánto se gastó.

Tres reglas de honestidad: lo que sigue corriendo se dice que sigue corriendo; no saber no es «falló»; y nunca se dice
«publicado», «subido» ni «abrí el PR» de algo que solo está concretado o aprobado.

## 4. Revisar y arreglar debilidades CWE

Cuando piden revisar la seguridad o las debilidades de una herramienta:

```bash
npm run software -- --revisa-cwe --herramienta <x>
```

El escaneo es gratis y sin modelo: busca en la base las debilidades del catálogo CWE que se ven con un patrón (el Top
25 de 2026 y vecinas) y dice cuáles no se pueden ver así. Si encontró algo, la misma línea con `--auto --ejecuta`: cada
hallazgo va al Ejecutor con su arreglo, el Supervisor vuelve a buscar en todo el código de la herramienta y no aprueba
mientras quede una. Si el Ejecutor dice que una es un falso positivo, escala: la excepción (`cwe-ok`) la marca una
persona, nunca el agente.

Lo que el patrón no ve (autenticación, autorización, subida de archivos) dilo como no revisado. Para mirarlo,
`/como-funciona` con `--criticar --riesgo` sobre ese flujo.

## 5. Concretar y publicar

Con `--auto`, la entrega aprobada ya queda en la rama `software/<nombre>`. Sin `--auto`, presenta la entrega (qué
archivos, qué cambia, qué pruebas trae y lo que quedó abierto) y concreta con la huella:

```bash
npm run software -- --concreta <carpeta de la corrida> --huella <12 caracteres> --rama software/<nombre>
```

Crea la rama local desde la base con ese parche y nada más; si el paquete cambió, se niega. No hace push. Después, el
flujo de siempre en esa rama: lee el parche (que cumpla los criterios es tu juicio), validate completo (el Supervisor no
lo reemplaza: no corre la app ni los gates de la fábrica), push y PR. Fusionar es del laboratorio.
