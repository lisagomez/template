# AISIA — Plano agent-first sobre el formulario

> Fecha: 2026-11-12 · Estado: **con la firma del laboratorio (2026-11-12)**; el flujo, **construido en el laboratorio**
> en las fases 1 a 4 del PRP-015 · Revisión: antes de usar datos reales de un cliente, al abrir Plano a agentes de fuera
> (fase 8), al sumar video o imágenes con personas, o tras un incidente.
>
> Control **C4**, sobre la plantilla `.claude/gobernanza/plantillas/aisia.md`. PRP-015 (Plano), fase 4. Hermanas: la
> AISIA del formulario (`docs/goals/landing-nicho-aisia.md`, firmada el 2026-11-10) y la de la publicación
> (`docs/goals/landing-nicho-aisia-publicacion.md`). Aquí solo lo que agrega Plano: **los borradores los hace un agente
> sin que nadie conteste nada**, y una persona solo ajusta, revisa y aprueba.
>
> **Decisiones del laboratorio del 2026-11-12** (antes de redactar): el permiso de publicar puede tenerlo alguien del
> cliente y solo lo da el laboratorio; el laboratorio ve contactos, para dar soporte, solo si se lo da alguien del cliente
> que lo tiene, y cada alta y baja queda en la bitácora.

## 1. Partes afectadas

- **Quien deja sus datos en el formulario** de una landing que redactó un agente. Es la parte que el laboratorio marcó
  (entrevista de la spec 016, respuesta 5). No sabe que un agente escribió la página ni firmó nada con nadie.
- **El cliente** (hoy Turno 25 y los clientes sintéticos): responde ante la ley y ante sus visitantes por lo que la
  página promete y por los datos que recoge.
- **Las personas del cliente y del laboratorio** que revisan y aprueban: cargan con aprobar lo que no escribieron.
- **El laboratorio**: opera los agentes y paga su gasto.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Los datos de un visitante alimentan lo que genera un agente** | Un agente con acceso a los contactos los usaría como contexto (nombres de empresas, preguntas reales) para escribir textos o videos. |
| **Una promesa que el cliente no sostiene, con un formulario debajo** | El agente redacta desde el brief una cifra, un plazo o un testimonio, y alguien deja sus datos creyéndolo. |
| **Aprobar sin mirar** | Con borradores que llegan solos y «aprobados por el Supervisor», la persona confía en el verde y aprueba sin leer. El Supervisor caza léxico, no significado. |
| **Una página con formulario se publica sin aviso vigente** | El borrador sale completo y alguien lo publica antes de que el aviso de privacidad lo revise un abogado. |
| **Un agente aprueba o publica** | Si el agente pudiera, la persona dejaría de ser el gate. |
| **El laboratorio ve contactos sin que el cliente lo sepa** | Para dar soporte, alguien del laboratorio se da acceso a los datos de los visitantes del cliente. |
| **Gasto sin freno de un cliente** | Un brief que se repite o un agente que pide otra idea sin fin gastan el presupuesto del cliente. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Datos de visitantes al agente | Alta (dato personal fuera de su finalidad) | Baja con lo construido | No: lo que vio un modelo no se le quita |
| Promesa sin sustento con formulario | Alta | Media | Parcial: se despublica, pero lo que alguien dejó ya está |
| Aprobar sin mirar | Media | Media | Sí, mientras no se publique |
| Publicar sin aviso vigente | Alta | Baja (la publicación lo exige) | Parcial |
| Un agente aprueba o publica | Alta | Baja (no existe el camino) | — |
| El laboratorio ve contactos sin permiso | Media | Baja | No: lo visto, visto está |
| Gasto sin freno | Baja (dinero, no personas) | Media | Sí |

## 4. Mitigaciones (construidas y probadas en las fases 1 a 4)

- **Ningún dato de un visitante llega a un modelo** (RF-65, RF-66): el camino que arma lo que va al modelo (redactor,
  generador, motor, departamento, brief, ejecutor, reescritura, orquestador) no importa el almacén de contactos; una
  siembra con un marcador en los contactos no aparece en ninguna petición al modelo de un brief completo de Turno 25
  (`tools/landing-nicho/pruebas/brief.ts`). Los comentarios de Plano tampoco van al modelo. En la base, los agentes de la
  fase 8 entrarán con un rol sin acceso a `lp_contacto`.
- **El brief no inventa**: es estructurado y se traduce sin modelo; lo que trae una cifra, una promesa o un testimonio
  no pasa al pedido y queda POR CONFIRMAR, a la vista de quien lo entregó (RF-13). Las promesas salen textuales de la
  lista aprobada y el Supervisor rechaza las demás (RF-12); tras tres intentos, el borrador escala a una persona con
  sus hallazgos (RF-11).
- **La persona sigue siendo el gate**: aprobar pide el permiso `aprueba` de una persona y una revisión aprobada de esa
  misma huella, y un agente recibe 403 aunque traiga permisos (RF-14); publicar, igual con `publica` (RF-15); editar lo
  aprobado obliga a aprobar otra vez (RF-22). Junto al botón de aprobar están los hallazgos, el historial y los
  comentarios.
- **Sin aviso vigente no se publica** un formulario, ni nada POR CONFIRMAR (RF-23, RF-64, regla firmada del
  2026-11-10).
- **Ver contactos es un permiso aparte** (RF-67): el laboratorio solo lo tiene si se lo da alguien del cliente, y cada
  alta y baja queda en la bitácora (decisión del 2026-11-12).
- **Tope de gasto por cliente** (RF-18): sin margen no se pide un borrador y se dice por qué.
- **Lo que se le dice al visitante**: el aviso de privacidad vigente (el de la AISIA del formulario). Esta AISIA no
  cambia la finalidad ni los campos.

## 5. Decisión

**Mitigar.** Que un agente escriba el borrador no cambia qué datos se recogen ni para qué; cambia quién escribe lo que
se promete. Las mitigaciones ponen a una persona con permiso entre el agente y el visitante, y dejan los datos del
visitante fuera del alcance de cualquier agente.

**Lo que esta AISIA no cubre** (cada uno, su propia evaluación): el video (fases 6 y 7), las imágenes con personas
(fase 5, duda abierta del consentimiento), los agentes de fuera por MCP y CLI (fase 8, con su C3) y captar personas
reales (el gate de `LANDINGS_CAPTURA_REAL`).

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-12
