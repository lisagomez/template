# Modelo de amenazas (C3) — Editor de landings, formulario y publicación

> Fecha: 2026-11-09 · Estado: **con la firma del laboratorio (2026-11-10)**; el formulario y la publicación, **construidos en el laboratorio** el mismo día (PRP-014, fases 8 y 9) · Plantilla `.claude/gobernanza/plantillas/modelo-amenazas.md`.
> PRP-014 (`.claude/PRPs/PRP-014-editor-visual-landings.md`), fase 8. Hermana: la AISIA (`docs/goals/landing-nicho-aisia.md`).
> **Alcance**: el editor (fases 1 a 7, construido, solo laboratorio), el formulario y los contactos (fase 8, **se construye
> después de esta firma**) y la publicación (fase 9, anticipada aquí; su gate pide revisar este documento).
> **Qué abre la firma**: construir y probar el formulario en el laboratorio. **No abre** capturar contactos de personas
> reales: eso pide además el aviso de privacidad revisado por un abogado y con los datos reales del responsable
> (`docs/goals/landing-nicho-aviso-privacidad.md`), y una página publicada (fase 9).
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez
>
> **Revisión 2 (2026-11-10): la publicación, con la firma del laboratorio (lisagomez, 2026-11-10).** Reescribe la sección de la fase 9 con las tres
> decisiones del laboratorio del 2026-11-10: se prueba primero en el laboratorio; una página con formulario no se publica
> mientras el aviso no esté vigente; nada se publica con algo POR CONFIRMAR. **Qué abre su firma**: construir y probar la
> publicación en el laboratorio (un Caddy local, dominios de prueba y certificados de prueba). **No abre** publicar en
> internet: eso pide un servidor contratado, el dominio del negocio apuntado a él y que una persona lo declare
> (`LANDINGS_PUBLICACION_REAL=1`). Lo de las fases 1 a 8 queda como se firmó. Su AISIA:
> `docs/goals/landing-nicho-aisia-publicacion.md`.

**Activos que toca** (por daño): (1) los datos de contacto de quien llena el formulario (nombre, correo, teléfono y
empresa) y su consentimiento; (2) lo que se publica en nombre del negocio: la página aprobada y su lista de promesas;
(3) la reputación del negocio, si sale una promesa falsa o un patrón oscuro; (4) la llave del modelo y su presupuesto,
que solo tiene el Ejecutor del trío; (5) los dominios del negocio y sus certificados (fase 9); (6) la constancia de quién
aprobó qué.

**Fronteras que cruza** (entrada NO confiable, todo con Zod):
- el formulario público: internet sin sesión, con sus campos, el campo trampa y el `Referer` con el UTM;
- el texto que escribe una persona en el editor;
- **las salidas del modelo**: el copy del redactor y las propuestas de «Reescribir con IA»;
- el texto de la marca y del contexto: la liga del sitio, la frase y las objeciones;
- los dominios que piden certificado (fase 9).

**Atacantes relevantes** (catálogo O1-O6):
- **O1**, un visitante o un miembro que inyecta por un campo de texto;
- **O2**, alguien que escribe el correo de otra persona;
- **O3**, aprobar sin mirar;
- **O4**, bots contra el formulario y pedidos de certificado para dominios ajenos;
- **O6**, una cuenta del panel comprometida que exporta contactos o publica.

## Amenazas y controles

### El editor (construido: los controles están probados)

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| T-1 | **Inyección por la marca o el contexto hacia el redactor** (O1): «ignora tus instrucciones» en el título del sitio o en una objeción | El texto de terceros pasa por `revisaTextoDeTerceros`, que quita datos personales y descarta lo que trae una orden para una máquina. Llega al modelo entre `<dato>`. El modelo solo llena ranuras y las promesas se pegan textuales. Probado en las pruebas del departamento y de piezas | Lo sutil llega al modelo. El daño posible es un texto, que todavía pasa el filtro y el Supervisor |
| T-2 | **Una promesa inventada**, del modelo o de una persona | Las promesas se eligen de la lista, no se escriben. El texto libre pasa el filtro léxico en cada vía: redactor, edición, reescritura y biblioteca. El Supervisor juzga el paquete ya renderizado. Probado con siembras por vía | El filtro caza léxico, no significado: lo que se cuele lo ve quien aprueba |
| T-3 | **Aprobar sin mirar** (O3) | Se aprueba la huella de la versión revisada y editar la revoca. No se aprueba con hallazgos ni con textos POR CONFIRMAR, y cada hallazgo se señala en su sección. Probado en el recorrido del editor | La fatiga la sigue cargando la persona |
| T-4 | **Lectura o escritura cruzada entre negocios** | RLS por membresía en toda tabla `lp_*`, sin `service_role`. La base pone el autor y rechaza la página de otro negocio. Probado en un Postgres efímero actuando como cada rol | Las migraciones no están aplicadas a ninguna base. En el laboratorio el aislamiento es de código (archivos) |
| T-5 | **Una aprobación insertada por la API sin revisión** (O6): un miembro escribe en `lp_aprobacion` directo | — | **Abierta**: con la sesión del usuario, la base no sabe si el Supervisor aprobó. Se cierra en la fase 9: publicar vuelve a juzgar el paquete exacto, y sin ese veredicto no se publica |
| T-6 | **Gastar el presupuesto con «Reescribir con IA»** (O4) | La llave solo vive en el Ejecutor, con topes por tarea, negocio, total y ventana. Hay una reescritura a la vez por landing, y el laboratorio enciende el modelo solo cuando se pide. Probado | En el laboratorio no hay sesión: quien llega a 127.0.0.1 puede gastar hasta el tope |
| T-7 | **El lienzo ejecuta código de la página** | Marco con `sandbox` sin scripts y la CSP del paquete. Probado: el recorrido cuenta los scripts bloqueados y una liga que no navega | — |

### El formulario y los contactos (fase 8: se construyen después de firmar)

| # | Amenaza | Control que se construye y se prueba | Brecha que queda |
|---|---|---|---|
| T-8 | **Bots que llenan el formulario** (O4) | Los controles que se construyen:<br>• un campo trampa oculto sin JavaScript: si llega lleno, se responde igual y se descarta;<br>• un tope de 4 KB por envío;<br>• Zod con largos máximos y solo los campos que declara el negocio;<br>• un límite por IP en el borde y en la app, y un tope de envíos por landing por día.<br>La respuesta no repite lo escrito | Detrás de un proxy, `x-forwarded-for` es falsificable: el límite real va en el borde. Un bot paciente ensucia la lista sin exponer datos. **Sin CAPTCHA**: cargaría terceros, y `sin_rastreadores` es infirmable |
| T-9 | **Escribir con privilegio desde internet** (O6) | La ruta pública escribe con un **rol de base dedicado**, sin `bypassrls` ni `service_role`. Ese rol solo inserta, por una función que valida la landing, y no lee nada. Se prueba como en la fase 2, actuando como ese rol, y es verificable en el código: no hay `service_role` en la ruta | — |
| T-10 | **Un envío a nombre de una landing ajena o no publicada** | La landing se resuelve por el dominio y la ruta publicados (fase 9), y lo que no está publicado se rechaza. En el laboratorio se resuelve por la landing y su aprobación vigente | — |
| T-11 | **El correo de otra persona** (O2): alguien deja datos ajenos | Cada consentimiento guarda la versión del aviso, la página y la hora. El primer mensaje del negocio dice de dónde salió el contacto y cómo pedir que se borre, y el borrado a petición existe | **Sin doble confirmación por correo** en la v1 (decisión al firmar, abajo): el negocio puede escribirle una vez a quien no lo pidió |
| T-12 | **Inyección en el panel o en la hoja de cálculo** (O1): `=HYPERLINK(...)` en el nombre | React escapa al pintar. El CSV neutraliza las celdas que empiezan con `=`, `+`, `-`, `@`, tabulador o retorno. Se prueba con siembras | — |
| T-13 | **Exportación masiva por una cuenta comprometida** (O6) | Solo exportan los miembros de ese negocio, y de un negocio a la vez. Cada exportación y cada borrado quedan en una bitácora: quién, cuándo y cuántos | No hay segundo factor propio: depende de la cuenta |
| T-14 | **Datos personales donde no deben** | Los contactos nunca van al modelo, a los logs (no se registra el cuerpo del envío) ni a la analítica, que no existe. No se guarda la IP | — |
| T-15 | **Un consentimiento alterado o perdido** | Las constancias se agregan y no se editan: sin `update` ni `delete`, y la hora la pone la base. El borrado a petición quita contacto, envíos y consentimientos, y deja una constancia sin datos personales (landing, fecha, quién lo hizo). El respaldo es inmutable (Crítica), y la lista de borrados se vuelve a aplicar al restaurar | Un borrado tarda en llegar a las copias lo que dura la copia más larga (ver la AISIA y el aviso) |
| T-16 | **Un formulario publicado con un aviso de mentira** | El Supervisor ya rechaza un formulario sin aviso declarado (`formulario_con_aviso`). Además, la ruta pública responde 503 mientras una persona no declare cerrado el gate, igual que el portal de la clínica | La variable la pone una persona: el gate es esta firma más la del aviso revisado |

### La publicación (fase 9: revisión 2, firmada el 2026-11-10)

Publicar = una persona pulsa «Publicar» en una landing aprobada; el sistema vuelve a juzgar el paquete exacto y lo copia
como archivos estáticos a la carpeta del dominio, que sirve Caddy. Nada se publica al guardar ni al aprobar.

| # | Amenaza | Control que se construye y se prueba | Brecha que queda |
|---|---|---|---|
| T-17 | **Certificados para dominios ajenos** (O4): alguien apunta un dominio al servidor, o lo pide por SNI, para que se le emita un certificado | TLS bajo demanda con `ask`: Caddy pregunta antes de emitir y solo hay certificado para un dominio registrado **y verificado** del negocio. El `ask` responde sin datos y tiene su límite | Lo prueba el laboratorio con certificados de prueba; con certificados reales, en el servidor |
| T-18 | **Publicar otra cosa que lo aprobado** (O6) | Publicar vuelve a renderizar la versión aprobada, la vuelve a juzgar el Supervisor y exige que la huella sea la aprobada. Así se cierra T-5: una aprobación metida por la API sin revisión no basta para publicar | — |
| T-19 | **Registrar el dominio de otro** (O6): un miembro da de alta `competencia.com` | Un dominio nuevo nace **sin verificar**: no recibe certificado ni publicaciones hasta probar que el negocio lo controla (un registro TXT en su DNS). En el laboratorio, la verificación la marca una persona | — |
| T-20 | **Pisar otra página publicada** en la misma ruta del mismo dominio | Una ruta de un dominio tiene una sola publicación activa. Reemplazarla pide decirlo y queda en la historia | — |
| T-21 | **Escribir fuera de la carpeta del dominio** (una ruta con `..`) | La ruta y el dominio se validan con Zod y la carpeta final se resuelve y se compara. Se copia a una carpeta temporal y se renombra entera: nunca queda una página a medias | — |
| T-22 | **Un formulario publicado sin aviso vigente** | Lo decidido el 2026-11-10: publicar se niega si la página lleva formulario y el aviso del negocio no está declarado vigente | La declaración la hace una persona tras la revisión del abogado |
| T-23 | **Algo POR CONFIRMAR publicado** | Lo decidido el 2026-11-10: publicar exige cero textos por escribir, cero pendientes a la vista y que la página no diga «POR CONFIRMAR» | — |
| T-24 | **Una marca ficticia en un dominio real** | Una marca ficticia solo se publica en dominios de prueba del laboratorio (`.test`, `.localhost`) | — |
| T-25 | **Una promesa vieja publicada**: era cierta al aprobar y ya no | Antes de publicar se muestran las promesas de la página y la persona confirma que siguen siendo ciertas ese día. Queda en la historia | Confirmarlas sin leerlas es la fatiga de T-3 |
| T-26 | **Despublicar que no retira** | Despublicar borra la carpeta de la ruta y el HTML se sirve con caché corta. Volver a la versión anterior es publicar otra vez esa versión, con los mismos controles | Lo que un buscador o un visitante ya copió no se retira |
| T-27 | **La administración de Caddy expuesta** | La API de administración de Caddy no escucha fuera de su contenedor, y la carpeta de sitios la monta solo para leer | — |

**Separaciones que se preservan**:
- quien redacta (el modelo) no aprueba ni publica;
- la llave del modelo solo vive en el Ejecutor;
- la ruta pública del formulario solo inserta y no lee;
- los contactos no salen al modelo;
- aprobar, publicar, exportar y borrar un contacto son acciones de una persona;
- quien publica no escribe fuera de la carpeta del dominio, y Caddy solo lee.

## Lo que se decidió al firmar

Se firmó con las cuatro recomendaciones del agente, tal cual. Cambiar una después pide revisar este documento.

1. **Sin doble confirmación por correo en la v1.** Pedirla exige mandar correos (otro proveedor y otra AISIA). La brecha
   queda en T-11. *Recomendación: sin ella ahora; con ella si aparece un envío ajeno.*
2. **Sin CAPTCHA.** Todos los conocidos cargan terceros en la página. *Recomendación: campo trampa y límites.*
3. **Límites iniciales**: 5 envíos por IP por hora y 200 por landing por día. Se ajustan con datos.
4. **No se guarda la IP** del visitante.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-10

Revisión 2 (la publicación). Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-10
