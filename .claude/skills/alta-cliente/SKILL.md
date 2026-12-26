---
name: alta-cliente
description: "Entrevista al laboratorio sobre el contexto de un cliente de una agencia y de ahi deriva que aplicaciones y modulos recibe su workspace (el indice, RF-106 y RF-111). Activar cuando el usuario dice: dar de alta un cliente, que herramientas le habilito, que recibe este cliente, armar el set de un cliente, alta de un workspace, configurar que ve la agencia para su cliente. NO: definir un producto nuevo desde cero (new-app), ni crear una herramienta empaquetada (crear-herramienta)."
argument-hint: "[nombre del cliente]"
allowed-tools: Read, Write, Edit, Bash
---

# Alta de un cliente por su contexto

Entrevistas al laboratorio sobre **un** cliente y de ahi sale el set de herramientas que recibe su workspace.

La diferencia con `/new-app`: aquel define un producto que no existe. Este **no inventa nada** — el catalogo de
aplicaciones y modulos ya esta construido, y lo que haces es decidir cuales de los que existen recibe este cliente,
dejando escrito por que.

## La regla que no se rompe

**Tu no eliges el set.** Lo deriva `derivaIndice`, que es una funcion pura y probada
(`tools/plataforma/src/alta/contexto.ts`). Tu unico trabajo es llenar el contexto con lo que el laboratorio te diga y
**correr el CLI**. Si eliges el set tu, volvemos a lo que esto vino a quitar: un indice escrito a ojo donde nadie sabe
por que este cliente recibe una cosa y aquel otra.

Tampoco enciendes nada que exija aprobacion (RF-65). Un modulo que actua sin una persona o que saca datos del
perimetro sale como **propuesta**: lo aprueba el admin del tenant, y la base lo niega sin su firma. La derivacion ya
se abstiene sola; no la contradigas en el documento.

Y es **un** cliente por vez. Nada de comparar workspaces de la misma agencia, ni promedios, ni rankings
(RF-118, RF-119).

## Flujo de entrevista

Una pregunta a la vez, esperando respuesta. Si una respuesta es vaga, profundiza antes de seguir: un campo mal puesto
es un modulo encendido que nadie decidio encender.

### 1. Quien es, y de quien

```
De que cliente hablamos, y que agencia lo atiende?

(La agencia es el tenant; el cliente es un workspace suyo.)
```

Saca: `nombre`, `workspace` (id corto, `w-...`), `agencia` (id del tenant), `giro` (a que se dedica, en una linea).

### 2. Quien le va a preguntar a los datos

```
Quien, en ese cliente, va a hacerle preguntas a sus datos en sus propias palabras?

Direccion / analistas / operacion. Puede ser mas de uno, o ninguno.
```

Saca: `pregunta` (lista de `direccion`, `analista`, `operacion`).

**Si dice "todos"**, pregunta quien en concreto: de ahi sale el alcance, y "toda la empresa" no es lo mismo que
"solo direccion".

### 3. Si quiere diagnostico, no solo respuestas

```
Quiere un diagnostico periodico de como va la empresa, o solo respuestas a preguntas sueltas cuando surgen?
```

Saca: `quiereDiagnostico`.

### 4. Quien lee tableros

```
Quien va a leer tableros? Los mismos que preguntan, u otros?
```

Saca: `leenTableros`.

**Importa cuantos roles distintos son**: si son dos o mas, leen los mismos numeros y hay definiciones que acordar.

### 5. Que decide cada semana o cada mes

```
Que decisiones repite este cliente cada semana o cada mes?

(Concretas, en sus palabras: "cuanto surtir por sucursal", no "optimizar inventario".)
```

Saca: `decisionesRecurrentes`.

**Si hay quien lea tableros pero ninguna decision recurrente, no lo rellenes a la fuerza.** La derivacion lo reporta
como sin resolver, y eso es informacion: un tablero que no sirve a una decision no se habilita.

### 6. Si los datos salen del perimetro

```
Los datos tienen que salir de la maquina de quien los produce, o se quedan dentro?
```

Saca: `datosSalenDelPerimetro`. **Si es que si, avisa**: eso exige la aprobacion del admin del tenant y no se
enciende en el alta.

### 7. Si pide un agente sin persona

```
Pide que un agente arme o mueva tableros sin que una persona apruebe cada vez?
```

Saca: `pideAgenteSinPersona`. Mismo aviso: aprobacion del admin.

### 8. Cuanto se guardan sus datos

```
Cuanto tiempo se acordo con el cliente que se guardan sus datos, en dias?

(Es el plazo del contrato, no una estimacion.)
```

Saca: `retencionDias`. **No va en el `contexto.json`** —no decide ninguna herramienta— sino en el argumento
`--retencion` del paso del alta. El guion lo exige y NO tiene defecto: un defecto inventado seria un acuerdo que nadie
tuvo (RF-125).

### Lo que NO preguntas

**Que le cobra la agencia a su cliente.** No se guarda (RF-121). El cobro sale de lo que el indice tiene encendido
(RF-120), no de una cifra que alguien teclee aqui.

## Output

1. Escribe el contexto como JSON (los diez campos, sin suponer ninguno) en `contexto.json`.
2. Corre la derivacion:

```bash
cd tools/plataforma && npm run build
node dist/alta/cli-deriva.js ../../contexto.json
```

3. Pega su salida en `CONTEXTO-CLIENTE-<workspace>.md`, con la entrevista arriba:

```markdown
# <Nombre del cliente> — contexto y set de herramientas

**Workspace:** `w-...` · **Agencia:** `t-...` · **Fecha:** <hoy>

## Contexto (lo que dijo el laboratorio)

| Que se pregunto | Respuesta |
|---|---|
| Giro | ... |
| Quien pregunta | ... |
| Diagnostico periodico | ... |
| Quien lee tableros | ... |
| Decisiones recurrentes | ... |
| Datos fuera del perimetro | ... |
| Agente sin persona | ... |

<-- aqui la salida del CLI tal cual: la tabla, las razones, lo que espera aprobacion y lo sin resolver -->

## Firma

Sin firmar. El indice no se aplica hasta que el laboratorio lo apruebe.
```

4. **Dile al usuario que falta la firma.** El documento es una propuesta: no toca ni el indice ni la base.

## El paso del alta

El `contexto.json` no se tira. Se da de alta el workspace y se guarda su contexto:

```bash
cd tools/plataforma && npm run build
# 1. Ensayo: imprime lo que le tocaria y NO escribe nada
node dist/laboratorio/cli-alta-cliente.js ../../contexto.json --retencion 90
# 2. Con el visto bueno, escribe
node dist/laboratorio/cli-alta-cliente.js ../../contexto.json --retencion 90 --aplica
```

**Corre siempre el ensayo primero** y enseñaselo al usuario antes de `--aplica`.

Que escribe `--aplica`: la fila del workspace y su contexto estructurado, con constancia en la bitacora. Que **no**
escribe, y no es un pendiente sino el diseño:

- **El indice sigue vacio.** Encender herramientas es otra decision, con firma. El guion imprime la derivacion para que
  el documento la lleve, pero no escribe ni una fila de `t25.indice`.
- **No asigna a nadie.** Sin una fila en `t25.workspace_personas` no entra NADIE al workspace (RF-114), tampoco el
  admin de la agencia. Se asigna aparte, con `asignaPersona`.

Guardarlo es lo que permite preguntar despues **«estrenamos un modulo, ¿a que clientes les toca?»** con `reDeriva`, en
vez de reabrir los documentos uno a uno.

Lo que NO se guarda, y por que:

| Campo | Donde vive | Por que |
|---|---|---|
| Roles, los tres booleanos, cuantas decisiones recurrentes | La base | Es lo que DECIDE: las reglas solo miran eso |
| Las decisiones **en palabras del cliente** | Solo el documento | Es por donde entran nombres y cifras de un tercero que no firmo (`GOBERNANZA.md` §5). Meterlas en la base pide una AISIA firmada antes |
| El giro | Solo el documento | No decide nada: ninguna regla lo mira |
| Lo que la agencia le cobra a su cliente | **En ningun sitio** | RF-121 |

Por eso el documento no es un tramite: es la unica copia del texto. Una derivacion hecha despues desde la base da el
**mismo set** pero explica en terminos de conteo («3 decisiones recurrentes») en vez de nombrarlas.

## Si el contexto no habilita nada

Pasa, y no es un error que haya que tapar: si nadie pregunta, nadie lee tableros y no quiere diagnostico, este
cliente no necesita todavia ninguna de las aplicaciones. Dilo tal cual en vez de encender algo para que el documento
no quede vacio.
