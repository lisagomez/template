# AISIA de Growth NOVA (C4) — propuesta sin firmar

> Propuesta sin firmar. Redactada por el agente el 2026-11-29 en `growth/nova-marca-blanca`; no está en ningún
> registro. Sin la firma del laboratorio, Growth NOVA no atiende a ningún cliente real.

## A quién afecta lo que el sistema decide

| Tercero | Qué dato suyo toca | Qué decide sobre él | Daño posible |
|---|---|---|---|
| Los clientes de cada inquilino (las cafeterías, los suscriptores) | sus palabras en reuniones grabadas, su RFC en los CFDI | nada directo: sus dolores se vuelven casos de uso citados | que su palabra literal o su RFC salgan del perímetro del inquilino |
| Los eslabones fuera de la mesa (revendedor, agencia, especialista futuro) | lo que reciben y lo que ganarían en otra parte | sus términos (rev share, fee) en las opciones del Estratega | que la opción escogida los deje bajo su piso sin saberlo |
| El dueño de la empresa | sus respuestas, su plan de vida, su caja | qué canal financiar, qué experimentos correr | una cifra inventada, una causa presentada como hecho, una elección que no hizo |

## Mitigaciones construidas (con su prueba)

- **Nada sale de la máquina**: el A2A escucha en `127.0.0.1`; no hay red ni modelo (lazos L14, L15, L20).
- **La palabra de un tercero no viaja en la estrategia**: el supervisor rechaza un paquete con un literal de reunión, un RFC, un correo o un teléfono (trampas 07, 08 y 09; lazo L11). Los RFC de los CFDI se seudonimizan con la llave del inquilino (crecimiento-demostrado).
- **Ningún eslabón fuera de la mesa paga la elección**: una opción bajo su piso viene marcada por el Estratega y no es recomendable; un piso desconocido no recomienda nada (lazo L26). Es daño a un tercero: **no es firmable** y no se ofrece la vía del registro de riesgo.
- **El agente no elige**: escoge quien decide con su cita textual (lazo L26); sin pesos solo se recomienda la que domina.
- **Ausente no es cero** y **números ⊆ hechos** (lazos L03, L07, L10).

## Lo que queda abierto (decide el laboratorio)

- **Los casos de uso llevan citas de los clientes del inquilino** y viajan por el A2A local a la agencia que revende. Recomendación: antes de un cliente real, que la agencia vea los casos con la cita seudonimizada y solo el dueño vea el literal.
- **Dónde vive el expediente** en producción (región, cifrado, retención). Sin decisión no hay despliegue.
- **El Estratega 360 solo acepta casos ficticios** (`ficticio: true` en su esquema): un cliente real necesita cambiar la spec 017, no este goal.
