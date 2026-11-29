# P-09 · Mesa de soporte SAP para la consultora AMS (nivel 2)

> La consultora recibe cada dump de SAP con la solución conocida preparada y verificada, en vez de
> leerlo a mano. **27** puntos, solidez **medida**. Siguiente paso: `/new-app` con la primera consultora
> real (recomendado, no ejecutado).

## Usuario

Quien paga es la consultora de soporte o AMS de SAP, en su nivel 2. Los empleados del N3, los usuarios de
SAP del cliente de la consultora, son terceros: sus nombres y sus pantallas viajan en los dumps.

## La tarea que hoy le cuesta

Atender cada incidencia o dump: entender qué falló, encontrar la solución conocida y no tocar el SAP del
cliente sin permiso. Es la única vertical con contrato firmado y con quién paga nombrado. Su único uso
real es el del propio laboratorio, que lee a mano cada dump que le llega (D-57). La base real tiene una
sola regla firmada (D-58); la mesa del experto está alojada, pero el experto SAP real no ha entrado
(D-62); los siete CLIs con que operaría la consultora son «no medido» (D-84). Para salir del laboratorio
faltan diez condiciones, y varias protegen al N3 (D-59).

## Cuánto le cuesta

**No medido** en una consultora real. Las horas por reapertura y por paro son supuestos del laboratorio.
Está medido solo el costo de operar.

## Promesa

Cada dump entra anonimizado, sale con la regla que lo resuelve o con «sin regla», y nada toca el SAP del
cliente sin el gate humano. **No hace**: operar el SAP del cliente por su cuenta ni prometer un SLA sin
GATE 3.

## Métrica de éxito

Tiempo por incidencia y tasa de reapertura de la consultora, el mes anterior contra el del piloto, y la
proporción de dumps que salen con regla.

## Qué se recombina

- `TPL-soporte-sap`: el núcleo de triage, las reglas y el anonimizador.
- `TPL-feature-soporte-sap`: la demo comercial por rol, la vitrina y la mesa del experto.
- `TPL-sala-a2a`: un canal por consultora, con aprobación con sesión y huella.
- `TPL-oraculo-empresarial`: ya corrió con un correo DUMP real del laboratorio.
- `TPL-plataforma`: el modo «en la red de la consultora», que es la respuesta a D-60.

**Falta construir**: puntuar los siete CLIs y medir el anonimizador con corpus real. **Falta conseguir**:
la consultora, el experto y el aviso de privacidad para el N3.

## App o herramienta

App sobre herramienta. Contrato: `src/features/soporte-sap/BUSINESS_LOGIC.md`, firmado como hipótesis el
2026-10-10, que se vuelve a firmar con la primera consultora. Su README comercial da por abierta una
decisión que el contrato ya tomó (D-61): corregirlo antes de la primera demo.

## Amenazas (C3)

Un dump o un correo con instrucciones incrustadas, la sala A2A expuesta a un tercero y quien falsee la
aprobación. C3 v4 firmado, solo para el laboratorio.

## Terceros (C4)

Los empleados del N3: sus datos van en los dumps. En modo gestionado vivirían en EE. UU., porque Supabase
no tiene región en México (D-60). Mitigación: el modo despacho, en la máquina de la consultora, y el
aviso de privacidad antes del primer dump real.

## Fuera de alcance

Cobrar antes de medir, otros ERPs y el soporte de nivel 3.

## Siguiente paso

`/new-app` con la primera consultora: precio (hoy pendiente, D5), modo de despliegue y quién hace de
experto. La vitrina protegida ya existe para la primera conversación.
