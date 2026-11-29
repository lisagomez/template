# Propuesta de CDC: el departamento de cobertura del trío (PRP-021)

> **Sin firmar.** Borrador para el laboratorio. Al firmar se pega en `.claude/gobernanza/BITACORA-CDC.md` y este documento
> queda como evidencia. No hay ninguna entrada «pendiente» dentro de la bitácora.
>
> **Firmado el 2026-11-28, después del merge (#381), con candado.** Al revisarlo salió que el encierro no cubre la corrida
> de cobertura y que el motor ejecuta lo generado antes del filtro. La entrada firmada (en la bitácora, «el departamento de
> cobertura del trío entra con candado») aprueba el juez con pruebas ya escritas y `prueba:auth`, y deja cerrado el modelo
> hasta la fase 5. Su «Riesgo» de abajo se queda corto: la medición está en la entrada.

## Lo que cambia y por qué

1. **Superficie de herramientas del agente.** `tools/autocobertura` (nuevo) le da al Ejecutor del trío un motor que escribe
   y **ejecuta** código generado por un modelo: un solo comando, `node --test` con argumentos fijos, en encierro y con
   entorno limpio. El README del trío decía que darle un agente de código era un CDC aparte: es este.
2. **Prompt nuevo**: `REGLAS_PROMPT` y `promptsDe` en `tools/autocobertura/src/generador.ts`, clase `pruebas` (nivel
   `capaz`, ya asignada en `routing-modelos.json`; no cambia el routing).
3. **Reglas del departamento**: `tools/autocobertura/reglas/autocobertura.json`, con `fuente_intacta` y `sin_trampas`
   infirmables, cuatro obligatorias por código y `pruebas_con_sentido` declarada con `runner: modelo` e inactiva.
4. **Padrón de gates**: alta de `prueba:auth` (perfil `validate`) para `src/features/auth/pruebas/*.ts`, que sin gate
   dejaría el archivo huérfano para `verifica:gates`.

## Medido (2026-11-28, Node 26.13.1 y 22.23.5)

| | Resultado |
|---|---|
| Suite de la herramienta | 28/28 (`npm run prueba:tools -- autocobertura`): andamio, trampas, corredor (encierro, entorno, tope), chequeos uno a uno y el trío en proceso |
| `auth/services/destino.ts` por el flujo | aprobado en 1 intento, 5/5 chequeos; 11 pruebas, 100 % líneas, funciones y ramas; huella `22269d95…` |
| `auth/services/acciones.ts` | omitido: `'use server'`, pide dobles |
| `dashboard` | sin módulos con lógica: nada que pedir |
| Gasto | US$0: la prueba de `destino.ts` se juzgó con `--prueba` (generador fijo). **No hubo corrida con modelo** |

## Riesgo

- La red no la cierra el encierro de Node 22: la cierra un filtro estático. Mitigación declarada en el PRP; endurecer es un
  contenedor sin red.
- Las pruebas de `destino.ts` no salieron de un modelo dentro del flujo: las escribió el agente de la sesión y el flujo las
  juzgó. Lo que mide este CDC es el juez, no el generador. La corrida con modelo es la fase 5.

## Gate aplicado

- Diff: el PR de la rama `autocobertura/motor-trio`.
- Regresión: `npm run regresion` (capa A). La capa B no la corre el agente.
- Aprobación humana: ☐ (el laboratorio)
