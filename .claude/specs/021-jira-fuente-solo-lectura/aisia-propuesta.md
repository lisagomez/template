# AISIA — el Jira del cliente como fuente de solo lectura (spec 021)

> Fecha: 2026-12-02 · Estado: **propuesta, SIN FIRMAR**. La firma es del laboratorio; ningún agente la pone.
>
> Revisión:
> - al conectar el primer Jira real, también el de los socios;
> - al abrir el cliente a hosts de Atlassian (D-8);
> - al cambiar el mínimo de 3, la ventana (D-2), el presupuesto (D-13), la lista de agrupaciones o los campos que se
>   copian;
> - al dar a Jira un consumidor nuevo (el Oráculo, fase pendiente);
> - al recibir de Atlassian la cuota por cliente;
> - tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Al firmarse pasa a `.claude/gobernanza/AISIA-jira-fuente.md` y
> este borrador se borra. Es el C4 de la spec 021 llevado a la operación; el C3 está en `plan.md` (modelo de
> amenazas).
>
> Evidencia:
> - `tareas.md`, TAR-3 a TAR-20, con sus pruebas y sabotajes;
> - `tools/plataforma/evidencia/jira-cuota.md`, la medición de la cuota;
> - `tools/plataforma/pruebas/jira-*.ts` y `tools/estudio-dashboards/pruebas/grano-y-frescura.ts`.

## Alcance

- **Cubre** todo lo que corre contra el Jira **simulado** y en `127.0.0.1`:
  - conectar un sitio de Jira Cloud por OAuth 3LO con permisos de solo lectura;
  - elegir proyectos de Jira Software;
  - calcular métricas de scrum agregadas, con el mínimo de 3 personas por grupo y contra la resta;
  - guardar solo esos agregados, actualizarlos a diario y a mano, y desconectar con borrado y constancia;
  - las siete herramientas `jira_*` por MCP, A2A y CLI;
  - las métricas en el Estudio, en el paquete semántico 1.3.0 que añade el release 2.1.0.
- **No cubre y no autoriza**:
  - ningún Jira real, tampoco el de los socios (RNF-2);
  - Jira Service Management, Confluence y Jira Data Center;
  - el Oráculo como consumidor de estas métricas (fase pendiente, duda 3);
  - actualizar en minutos con webhooks.
- **Firmar esto no conecta nada real.** El cliente de Jira rechaza en el código cualquier host que no sea `127.0.0.1`
  (D-8). Abrirlo a Atlassian es un cambio de código con su prueba, que además espera al C3 de salir de loopback y al
  IdP real (spec 019).

## 1. Partes afectadas

- **Las personas de los equipos del cliente**, asignadas a tickets o autoras de cambios. No usan la plataforma ni
  firman nada. Son el tercero principal.
- **Los clientes del cliente**, que escriben en los tickets por correo o portal. Su texto no se copia.
- **El cliente**: su admin de datos, que conecta y desconecta, y sus analistas, su dirección y sus agentes, que
  deciden con las métricas.
- **Los demás clientes de la plataforma**, que comparten con él la cuota de Atlassian de la app (D-13).
- **Turno 25**, como encargado del tratamiento de lo que lee de Jira, frente a la LFPDPPP.
- **Atlassian**, que concede el acceso y puede revocarlo.

## 2. Daños posibles SIN atacante

1. **Medir a una persona.** Pasaría con un grupo de 1 o 2 personas, con una etiqueta con nombre propio
   («revisar-ana»), restando niveles (proyecto menos etiqueta, tablero menos sus sprints) o cruzando etiquetas. **Es
   daño sobre quien no firmó: no se acepta, se rediseñó** (límite de C5). Nada guarda una identidad, las agrupaciones
   son una lista cerrada, y ningún trozo de 1 o 2 personas queda a la vista, ni por resta ni por cruce (D-3, por
   átomos). El Estudio no suma un nivel desde otro.
2. **El límite del propio umbral.** Quien ya sabe qué hicieron dos de las tres personas de un grupo despeja a la
   tercera. Además, el admin del cliente ve en su Jira quién lleva cada ticket. La plataforma no da a nadie más de lo
   que Jira ya le da a ese admin. No es un riesgo que se firme: es el límite que fijó la spec al elegir 3.
3. **Una métrica mal calculada y una decisión equivocada.** Las causas que se ven venir:
   - un campo de estimación que no se encuentra;
   - estados sin categoría;
   - datos viejos que parecen de hoy;
   - una caché que sirviera datos ya borrados: el recorrido de la fase 7 la encontró y se arregló;
   - formas de Jira que el simulado supone ([D]): las claves de categoría, la mezcla de permisos clásicos y
     granulares, la revocación y si la cuota ya se aplica.

   Con la ventana de 6 meses, las tendencias son más cortas que con un año.
4. **Exclusión.**
   - Un equipo de 1 o 2 personas no ve nada suyo.
   - Con la cuota de partida caben unos 672 equipos pequeños o 48 áreas medianas al día, en total. El siguiente
     tenant se quedaría sin su actualización diaria.
   - Una empresa grande (unos 17.700 tickets en la ventana) no puede elegir todos sus proyectos hasta que Atlassian
     conceda la cuota por cliente.
5. **Dejar sin servicio a otros clientes**: un tenant grande, o muchas actualizaciones a mano, gastarían la cuota que
   es de todos.
6. **Datos personales en tránsito.** Leer de Jira trae, en memoria y por la red, el nombre, el correo y el id de cada
   persona asignada y de cada autor de un cambio. No se guarda nada de eso: zod lo descarta al leer, y TAR-7 y TAR-17
   lo prueban. Aun así, con un Jira real es tratamiento de datos personales.
7. **Leer más de lo elegido.** El token lee todo lo que ve la cuenta que conectó: Atlassian no limita la lectura por
   proyecto. La plataforma solo lee los proyectos elegidos, pero el permiso alcanza a todos.
8. **Lo borrado que sigue en los respaldos.** Desconectar borra en el acto la credencial y los agregados. Pero los
   respaldos de la carpeta del tenant y del plano de control los conservan hasta su rotación. El sobre cifrado no abre
   sin la llave, que vive fuera de la base. Los agregados sí se leen, aunque no llevan identidades.
9. **Texto de Jira que parece una instrucción.** Un nombre de sprint o de etiqueta escrito así viaja como dato
   (RF-14). Pero cuando el agente del Estudio interpreta una frase sobre un tablero con métricas de Jira, esos nombres
   llegan al proveedor del modelo, y un modelo puede seguir un texto inyectado.
10. **Desconectar por un `invalid_grant`.** Un cambio de contraseña, por ejemplo, desconecta y borra todo (D-14). Con
    D-1 no se pierde nada que Jira no tenga, pero el cliente se queda sin métricas hasta que vuelve a conectar.
11. **Restar dos actualizaciones seguidas** (hallazgo del revisor fresco). Si un grupo se ve en las dos y entre ellas
    un solo ticket cambia (se termina, se borra o cambia de proyecto), la diferencia entre las dos fotos es ese ticket.
    Quien sepa en Jira de quién es, lo atribuye a una persona. D-3 protege contra la resta dentro de un mismo periodo,
    no entre fotos de días distintos. Es el límite de publicar agregados que cambian cada día; cerrarlo pediría añadir
    ruido o publicar con menos frecuencia.
12. **El mínimo cuenta personas por grupo, no por medida** (hallazgo del revisor fresco). Un sprint de 5 personas se
    ve entero, y su arrastre puede ser un solo ticket, es decir, de una persona. Cumple la letra de RF-21. Exigir 3
    personas también en cada medida ocultaría muchas cifras.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| 1. Medir a una persona | **Alta** | Baja tras el rediseño: 5 sabotajes en TAR-6 y 2 en TAR-7, todos en rojo | **No**: lo visto no se desve |
| 2. El límite del umbral | Media | Baja | No |
| 3. Una métrica mal calculada | Media | Media mientras el simulado sea la única referencia | Sí: se recalcula desde Jira |
| 4. Exclusión por tamaño o cuota | Media | **Alta** para equipos chicos y empresas grandes | Sí, con la cuota por cliente |
| 5. Sin servicio a otros clientes | Media | Baja con el presupuesto y la hora fija | Sí: espera a la hora siguiente |
| 6. Datos personales en tránsito | Media | Cierta en cada actualización real | No guardados; el tránsito no se deshace |
| 7. Leer más de lo elegido | Media | Baja: el código solo lee lo elegido | Depende de la cuenta que conecte |
| 8. Lo borrado en los respaldos | Baja-media | Cierta mientras rote el respaldo | Sí, al rotar |
| 9. Texto inyectado en el modelo | Media | Baja-media | Sí, si nadie actúa sobre la respuesta |
| 10. Desconexión por `invalid_grant` | Baja | Baja-media | Sí: se vuelve a conectar |
| 11. Restar dos fotos seguidas | Media | Media: basta mirar el día siguiente | No: lo visto no se desve |
| 12. Una medida de una sola persona dentro de un grupo visible | Media | Alta: el arrastre de un sprint suele ser de pocos tickets | No |

## 4. Mitigaciones

- **1 y 2.** RF-12 y RF-13: ninguna identidad, solo cuántas personas. RF-20 a RF-23: lista cerrada de agrupaciones, el
  rechazo por persona en MCP, A2A y CLI, y el mínimo de 3 como constante. D-3: los átomos y los totales de tablero
  solo con sus sprints visibles. En el Estudio, `meta.grano` y ninguna dimensión de persona. Probado en TAR-6, TAR-7,
  TAR-16 y TAR-18.
- **3.**
  - Sin estimación sale sin dato, nunca cero (RF-24, RNF-4).
  - Los estados sin categoría se avisan.
  - Cada métrica lleva su fecha y la marca de desactualizada a las 48 h (RF-30, RF-33).
  - Lo de Jira no se guarda en caché.
  - La primera conexión real mide las formas [D] y obliga a revisar esta AISIA.
- **4 y 5.**
  - Al elegir proyectos se estima su coste y lo que no cabe no se elige, con números.
  - El presupuesto es por tenant y día, y cada tenant actualiza a su hora fija. Los puntos del día se suman, nunca se
    pisan: antes, dos operaciones a la vez se perdían una a la otra y el presupuesto se podía esquivar (revisor).
  - Un 429 de cuota global frena a todos, y la actualización a mano espera 10 minutos. Si Atlassian pide esperar más
    de lo que se espera dentro de una actualización, se guarda y nada vuelve a llamar antes de esa hora (RF-34;
    antes solo se recordaba el de cuota global, revisor).
  - **Antes del primer cliente real se pide a Atlassian la cuota por cliente.** Mientras no llegue, el tope de
    tenants está escrito en `evidencia/jira-cuota.md`.
  - A un equipo de menos de 3 personas, `jira_metricas` le dice por qué no ve cada grupo (RF-21).
- **6.** Los datos personales solo en memoria, descartados al leer y nunca en trazas, bitácora ni reporte (TAR-7,
  TAR-17). **Antes de un Jira real:** el aviso de privacidad del cliente cubre este tratamiento, y el contrato con él
  dice que Turno 25 es su encargado.
- **7.** Se recomienda al cliente conectar con una cuenta de Atlassian dedicada que solo vea los proyectos que va a
  elegir. Lo dicen `jira_conectar` y la página de vuelta del consentimiento, y la prueba de las superficies lo
  comprueba.
- **8.** La llave de los sobres vive fuera de la base y de los respaldos de la base. **Antes de un Jira real:** el
  inventario de respaldos (`BUSINESS_LOGIC.md` §4) declara cuánto tiempo guarda los agregados de un tenant
  desconectado.
- **9.** Los valores de Jira salen como datos, marcados así en `jira_metricas` (RF-14). Las herramientas de la fuente
  no escriben nada: un agente engañado no puede tocar Jira (RF-26, solo lectura en la puerta).
- **10.** La constancia de la revocación le dice al admin que vuelva a conectar, y con D-1 todo se recalcula. El token
  rotado se guarda antes de revisar sus permisos (D-14): un refresco con un permiso de más ya no deja la credencial
  vieja, que a los 10 minutos daba un `invalid_grant` falso y borraba todo (revisor). Tampoco pisa la credencial de
  una conexión nueva hecha en medio (revisor).
- **11 y 12. No hay mitigación en el código: lo decide el laboratorio** (ver «Decisiones pendientes»).

## Decisiones pendientes del laboratorio

Lo encontró el revisor fresco (TAR-22). No son defectos del código: son límites del diseño que la spec no decidió.

- **Daño 11, restar dos fotos seguidas.** Se puede aceptar como límite, igual que el daño 2, porque el admin del
  cliente ya ve en su Jira quién lleva cada ticket. Si no, las opciones son añadir ruido o publicar con menos
  frecuencia, y las dos cambian la spec.
- **Daño 12, el mínimo por medida.** O se queda por grupo, como dice RF-21, o se exige también en cada medida (por
  ejemplo, que el arrastre de un sprint sea de 3 personas o más), a costa de ocultar muchas cifras.
- **RF-32 se cumple solo de forma pasiva.** El motivo de un fallo se ve en `jira_estado`, y lo lee cualquiera con
  `datos:leer`, pero nadie avisa al admin de datos. Avisarle de verdad necesita un canal (correo u otro), y un canal
  es superficie nueva, con su C3 y su C4.

## 5. Decisión propuesta

**Mitigar. Lo que no es firmable quedó rediseñado: el daño 1.**

Esta AISIA autoriza la fuente **solo contra el Jira simulado**. Para conectar un Jira real, también el de los socios,
hace falta además:
- el C3 de salir de loopback y el IdP real (spec 019), y el cambio de código de D-8 con su prueba;
- la cuota por cliente pedida a Atlassian;
- comprobar en la consola de Atlassian si una app puede mezclar permisos clásicos y granulares;
- el aviso de privacidad del cliente y su contrato de encargo;
- la retención de los respaldos declarada;
- y, con la primera conexión real, revisar esta AISIA con lo medido.

Firmada por: ____________  Rol: ____________  Fecha: ____________
