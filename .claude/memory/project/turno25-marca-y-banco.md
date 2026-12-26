# Turno 25: marca, banco de motores, fechas de Ágora y turno25.com — en qué quedamos

**Al día al:** 2026-12-26

**En `main` desde el 2026-11-03**: #293 (pruebas de Ágora), #294 (marca, banco, revisores y skills) y #295 (dos
arreglos de gobernanza). Lo construido está en el código, en `docs/goals/gradio-marca-turno25-reporte.md` y en la
bitácora; aquí vive lo que el código no dice.

## Lo que decidió el laboratorio

- **Turno 25 es la marca única** del repo; su fuente es `.claude/design-systems/turno-25/tokens.json` y lo demás se
  genera. Ágora, Soporte SAP, Recepción y clínicas **conservan su acento** (marca blanca): migrarlas es otra decisión.
- **El banco de motores toma la idea de Gradio sin Gradio**: núcleo en `tools/banco-motores`, pantalla en
  `src/features/banco`. Solo laboratorio y solo datos sintéticos; exponerlo exige auth, límite de peticiones, C3 y C4.
- **Skills de terceros:** `humanizer` y `emil-design-eng` cargados; diez de Emil Kowalski en `.claude/estante/`, sin
  coste por sesión. Pasar uno del estante a `.claude/skills/` es un CDC.
- Los CDC de #294 y #295 se firmaron con **«capa A basta»**.

## Abierto (lo decide el laboratorio)

- **La v1.1 de la marca:** subir `fg-3` (4,04:1 en claro; hoy la regla `sutil-chico` lo limita a texto grande),
  adoptar los estados oscuros derivados (pasan AA, de 6,80:1 a 8,33:1) y las curvas de Emil. El logo, sin elegir.
- **Las fechas de Ágora:** la siembra de su laboratorio vive en octubre de 2026, y con el reloj real tres pruebas se
  cayeron solas (1/11 y 3/11; parche en #293). **Arreglo de fondo, 2026-11-04:** las pruebas corren con un reloj fijo
  (`tools/agora/pruebas/_reloj.ts`, desde el 2026-10-29) que mueve juntos PGlite y el código; los parches se quitaron.
  Sigue abierto: contra PostgreSQL real (`agora:pg`) el reloj es el del servidor, y el laboratorio de la app, también
  sobre PostgreSQL real, muestra en 0 el gasto del mes desde noviembre.
- **El banco:** llevar la señal de cancelar al propio extractor (hoy el banco la inyecta por `ejecuta`). Y no cierra a
  quien falsea Host y `x-forwarded-for` desde la red: esa barrera es la red (nota C3, en la entrada de la bitácora).

## Turno 25: marca y banco de motores

> Venía de la memoria automática (al día al 2026-11-04). Su línea del índice decía: 03/11: todo MERGEADO (#293 Ágora, #294 marca y banco, #295 gobernanza, #296 memoria del proyecto), CDC con capa A basta; reloj de pruebas de Ágora en #297 (04/11); abierto: v1.1 de la marca

El goal `docs/goals/gradio-marca-turno25.md` (lanzado el 2026-11-02) quedó en `main` el **2026-11-03** en tres PR,
todos con CDC firmado por el laboratorio cuando tocaba, validate local completo y CI en verde:

- **#293** (`b090955`): `agora/gasto-del-mes`. `main` estaba en rojo desde el 1/11: tres pruebas de Ágora atadas al
  reloj (la siembra tiene el gasto fijo en octubre, `HOY_DEL_PROTOTIPO`, y la serie de tipos de cambio termina el 28/10).
  Arreglo solo en pruebas: `gastaHoy` y `tipoDeCambioDeHoy` en `tools/agora/pruebas/_marco.ts`. Ver [agora-a2a-goal](../project/agora-a2a.md).
- **#294** (`741abd9`): la marca Turno 25 (tokens → shadcn, generador con `--comprueba`), el banco de motores
  (`tools/banco-motores` + `/laboratorio-banco`, cerrado fuera del laboratorio y de esta máquina, cancelar mata a
  Tesseract), `revisa:interfaz` y `revisa:voz` en `validate`, y doce skills de terceros (dos cargados, diez en
  `.claude/estante/`). CDC firmado con «capa A basta» (`cdcae6f`).
- **#295** (`3039b5f`): dos hallazgos de gobernanza de la firma del #294, CDC firmado con «capa A basta»: el cierre de
  `regresion -- --trampa` ya no dice «promovible» (no ejecuta casos) y la 6b lee `**Gate aplicado** (…):`. El
  laboratorio lo mergeó con el CI aún corriendo; el árbol era el validado en local, y el CI salió en verde después.

Lo mismo quedó en la memoria del proyecto (`.claude/memory/project/turno25-marca-y-banco.md` y el primer
`feedback/firmar-un-cdc.md`), mergeado en **#296** el 2026-11-04 (`f5dab2e`; el índice cabe en 797 de 800 tokens).

Worktrees, ramas locales y temporales de `~/` (propuestas, enlace a la bitácora, cuerpos de PR) borrados.

**Why:** lo que sigue abierto es decisión del laboratorio, no trabajo pendiente del agente.

**How to apply:** si vuelve el tema, lo abierto es:
- la v1.1 de la marca: subir `fg-3` (4,04:1 en claro; hoy acotado por la regla `sutil-chico`), adoptar los estados
  oscuros derivados (pasan AA) y las curvas de Emil;
- las fechas de Ágora: el arreglo de fondo quedó en **#297** (2026-11-04, `dc1c3f0`), un reloj fijo en el arnés de
  pruebas (`tools/agora/pruebas/_reloj.ts`); siguen con la hora real `agora:pg` y el laboratorio de la app, que muestra
  en 0 el gasto del mes;
- llevar la señal de cancelar al propio extractor (hoy el banco la inyecta por `ejecuta`);
- el banco no cierra a quien falsea Host y `x-forwarded-for` desde la red: la barrera es la red (dicho en la nota C3).
Lecciones del día: [capa-b-no-la-corre-el-agente](../feedback/firmar-un-cdc.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [validate-en-worktree](../feedback/validate-en-worktree.md),
[ci-github-no-bloquea](../reference/ci-github-no-bloquea.md).

## turno25.com: la landing en vivo y el CRM que viene (2026-12-20)

**Lo que hay.** `turno25.com` (inicio, `/cotizador/`, `/privacidad/` con el aviso integral v1.2 y `/terminos/` v1.1) es un Worker de
archivos estáticos (`turno25-web`) en la **tercera cuenta de Cloudflare**, la única con zona DNS. No es la de la mesa
ni la de la plataforma. Tiene Email Routing (`soporte@` y `atencion@` van al Gmail del laboratorio) y Web Analytics sin
cookies. «Agendar» abre la agenda de Google Calendar de la cuenta dedicada `atencion@turno25.com`, que **ya recibe citas
reales**. El código vive en `sitios/turno25/` desde el 2026-12-21 (entró con su historia; inventario: `TPL-landing-turno25`,
descripción «CPQ Cotizador») y se despliega solo con su `despliega.sh`, que usa una sesión de wrangler aislada.
En vivo con `/cotizador/` desde el 2026-12-21 (#458 y #459), comprobado byte a byte, y sin las cifras sin medir
(85 %, 3×, 42→4 h): en su lugar, la oferta del diagnóstico de 30 min y el piloto de 30 días. Qué commit está en vivo
lo dice la etiqueta de cada despliegue (`despliega.sh` la pone). Las tarjetas de «Cómo trabajamos» son de cada página,
y en el cotizador el ejemplo del proceso va después de la oferta. El sitio salió de un zip externo del 19/12, no de
`tools/landing-nicho`. La copia vieja `~/sitios/turno25` se borró el 2026-12-21; su `.pruebas/` quedó en
`~/respaldo-turno25-pruebas-2026-12-21`.
El detalle técnico está en `docs/CLOUDFLARE.md` §5 y en `docs/CLOUDFLARE-PANEL.md`, cuenta 3.
**El pie y Meta (2026-12-25; #473, fusionado el 26/12):**
- Las cuatro páginas llevan en el pie el nombre legal, el domicilio y el teléfono. Sus cifras están en
  `mensajes/aprobado.json`, porque el candado las exige.
- La plantilla lleva la etiqueta `facebook-domain-verification` del portafolio Turno25, con un aviso de NO BORRAR. Si
  un despliegue la quita, Meta puede dar el dominio por no verificado. Ver
  [ventas-whatsapp](../project/ventas-whatsapp.md).
- El botón flotante de Turnito tapaba el teléfono en móvil; por eso el pie lleva 112 px de margen abajo hasta los
  1180 px de ancho.

**El aviso.** El 2026-12-20 el laboratorio informó que **el aviso publicado ya lo revisó un abogado**, que era el gate
de la AISIA del 2026-11-10 antes del primer contacto real. El repo no guarda la fecha ni la versión exacta que se
revisó. El borrador del repo (`docs/goals/landing-nicho-aviso-privacidad.md`, el del formulario de las landings) es
otro texto y sigue como borrador. El CRM pide **otra versión del aviso**, que nombre la D1 y su retención, con su propia
revisión legal (gate A del PRP-027).

**Abierto (lo decide el laboratorio):**
- el aviso promete que los proveedores de IA no entrenan con los datos: tiene que ser cierto en cada cuenta;
- Google con cuentas personales, sin contrato de encargado;
- no se ha comprobado que los subtítulos del video digan lo mismo que la voz;
- en la agenda: «Company Name»→«Empresa», la pregunta del proceso, el acento del título y borrar la agenda vieja;
- en la cuenta de la plataforma siguen tres D1 `t25-medida-*` que los documentos daban por borradas.

**El CRM.** El PRP-027 (`tools/crm`, Worker + D1 por workspace en `crm.turno25.com`, detrás de Access) se guardó el
2026-12-20 en la rama `crm/prp-027`. Sigue **PENDIENTE**: sus decisiones D-1 a D-12 llevan la recomendación del agente
y ninguna está tomada. Trae dos CDC para más adelante: la cuenta `atencion@` en `gog` y la regla `deny` del token.

**Why:** la cuenta y su sesión no están en el repo, y la revisión legal solo existe porque el laboratorio la dijo.
**How to apply:** antes de tocar `turno25.com` o la cuenta, leer `docs/CLOUDFLARE.md` §5. Antes de cargar datos
reales en el CRM, cerrar el gate A con el aviso nuevo revisado: la revisión de la v1.2 no lo cubre. Ver
[editor-de-landings](../project/editor-de-landings.md) y la marca, arriba.
