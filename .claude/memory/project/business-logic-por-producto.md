# BUSINESS_LOGIC por producto

**Al día al:** 2026-10-14

> BUSINESS_LOGIC.md es por producto y la raíz es índice del portafolio (PR #193, 2026-09-30); todos firmados salvo WhatsApp (14/10)
>
> Su línea del índice decía: raíz = índice del portafolio (PR #193, 30/09); etiquetas, extractor y reel firmados el 13/10 (#262, mergeado); estudio pymes firmado y mergeado el 14/10 (#204, 73a3534); solo falta WhatsApp; gate del índice endurecido y con cifra fija (#199, 02/10)

Desde el 2026-09-30 (PR #193, CDC firmado, capa A basta) cada **producto** lleva su contrato junto a
su feature principal y el `BUSINESS_LOGIC.md` de la raíz es el **índice del portafolio** (§1
productos, §2 lo que no es producto con motivo, §3 herencia de la fábrica, §4 respaldo del servidor;
el §4 conserva el número porque lo citan `AGENTS.md` y dos SDD). Herramientas y base común no llevan
contrato. El asesor de ventas por voz vive en `src/features/dictado/BUSINESS_LOGIC.md`; el ERP
usa `erp/ERP-MAESTRO.md`.

`verify:gobernanza` cruza el índice con `inventario/activos.json`: todo PRODUCTO beta/producción
tiene que estar en el índice; los pendientes llevan `falta:` y se listan sin contar como verde.

**Etiquetas (PR #194, mergeado el 2026-09-30):** contrato en `src/features/etiquetas/BUSINESS_LOGIC.md` como
hipótesis, **firma pendiente a petición del laboratorio**; pendientes dentro: primera cadena, KPI,
costo, despliegue, plazo de caducidad del respaldo de seudónimos. Decidido el 30/09: seudónimos con
respaldo de caducidad corta; la traza de operador no sirve para sancionar.
**Extractor (PR #196, mergeado el 2026-09-30):** es PRODUCTO (decisión del laboratorio); contrato en
`src/features/a2a/BUSINESS_LOGIC.md`, firma pendiente; puente A2A solo red interna (no a partners por
ahora); corpus de medición no se respalda; pendiente sin diseñar: restaurar un respaldo anterior a una
supresión devuelve lo borrado; RLS de la migración 001 nunca ejecutada.
**Reel (PR #200, mergeado el 2026-10-02):** contrato que consolida lo firmado el 27/09 (propuesta-video §7-§8)
y la propuesta de respaldo nunca firmada (se firma con el contrato); firma pendiente. Hallazgo: el riesgo 5
firmado no estaba construido → PR #201, mergeado el 2026-10-02 (corte en voz ajena bloquea hasta revisarlo; la otra mitad, la
transcripción íntegra con el consentimiento, sigue pendiente). Lección: cada riesgo firmado necesita su caso.
**Consentimientos del reel (PR #202, 2026-10-02):** no había forma de registrarlos desde la app ni de retirarlos (la
fase 6 del PRP-007 estaba marcada hecha). #202 los pone en la sala; retirar borra el documento, revoca lo aprobado
y avisa que la voz e imagen siguen en el clip original hasta borrar el proyecto. #202 mergeado. Decidido el 02/10: al retirar,
el clip original lo decide el dueño con aviso. PR 2 = #203, mergeado el 2026-10-02 (transcripción íntegra en consentimientos/, vence con la
vigencia más larga vía reel:retencion, la borra el retiro). Documentos de consentimientos vencidos: PR #205, mergeado el 2026-10-02 (vigencia junto al documento; reel:retencion los borra al vencer). Copias (decidido el 02/10, PR #206 mergeado): documentos de consentimiento y transcripción conservada solo a N0
(7 días), nunca a N1 append-only ni N2 Object Lock; `reel:tras-restaurar` (job C7 con SUPABASE_SERVICE_ROLE_KEY, solo
lectura) reaplica retiros tras restaurar, antes de `reel:retencion`. Regla general en FASE0 §9.9. Máster aprobado: solo N0
también (decidido el 02/10, PR #207): NADA de REEL_DATOS va a N1/N2; la constancia es la huella en Supabase + la
copia del dueño. Siguiente paso: que N0 viva fuera del servidor (si arde, el almacén del reel no se recupera).
**Sala probada en el navegador (2026-10-05):** 15/15, 0 errores de consola (consentimiento → riesgo 5 → revisión →
aprobar con transcripción → retirar → borrar); recorrido reutilizable en `scripts/reel/captura-sala.mjs` (PR #213, mergeado el 2026-10-05).
Quedó una cuenta reel-prueba-*@example.com en Supabase sin proyectos. Entorno: ver [entorno-local-wsl-docker](../reference/entorno-git-y-red.md). La sala no se pudo recorrer en el navegador: faltan el clip sintético, cv2, Tesseract en PATH y las
rutas de motores.
**Estudio pymes (PR #204, abierto el 2026-10-02, firmado y mergeado el 2026-10-14 en 73a3534):** contrato en `src/features/estudio-pymes/BUSINESS_LOGIC.md`,
consolida goal 26/09 + AISIA reseñas + CDC redactor + candado PRP-006; firmado como hipótesis el 14/10 (firma corta: el encabezado ya dice que con el contrato se firman la AISIA y la tabla). Entraron sin firma
previa la AISIA de ventas/contenido/anuncios/visibilidad y la tabla de respaldo (nada en servidor; la fase 9
entra a la tabla antes de construirse). Riesgo mayor: columnas de Meta nunca cotejadas con archivo real.
Decidido el 02/10 en #204: costo = sin cifra hasta el piloto (horas del dueño + gasto en «problema»);
KPI = horas con el estudio contra las de antes, meta tras medir; plan del piloto en
`.claude/goals/pymes-marketing/piloto.md` (sin negocio aún; datos en el equipo del dueño; app desplegada,
con revisión de rutas públicas pendiente). Requisito previo hecho en #208 (apilado sobre #204, 0.3.1).
Piloto: 1-2 pymes que trae una consultora de estrategia GTM, sin operar el estudio (anexo C, compromiso).
Cobro: investigación en `docs/INVESTIGACION-cobro-estudio-pymes.md` (suscripción por negocio en MXN con
CFDI + consultora referidora; sin cuentas no se cobra; Polar no emite CFDI → pasarela local = CDC de
/add-payments); precio tras el piloto con las 4 preguntas Van Westendorp (anexo D). Pendiente: precio,
pasarela; rutas públicas ya revisadas (#209/#210), faltan las dos decisiones (rutas solo locales y registro); el plan del piloto sigue sin firmar.
**Pendientes:** WhatsApp (#195) entró como fila pendiente. **El 13/10 el laboratorio firmó como hipótesis etiquetas,
extractor y reel** (PR #262, mergeado el 13/10 en fe1ca58; antes de firmar: extractor cubre el buzón, cuya AISIA se firma aparte, y va en 0.9.0;
el login del reel protege también el buzón). Soporte SAP ya estaba firmado (10/10) y su fila del índice al día. El 14/10 se
firmó estudio pymes (#204, puesto al día con main el 13/10 en 63e7af9). **Solo queda WhatsApp.**
**Gate del índice (CDC firmado, PR #199, mergeado el 2026-10-02):** un enlace dentro de código no
cuenta; todo contrato enlazado lleva línea `**Firma:**` (si dice pendiente, se lista y no es verde);
las comprobaciones del índice son 11 fijas, así que una fila nueva **ya no mueve** la cifra de los
README (166). La trampa de PR paralelos con la cifra queda cerrada para el índice.

**Why:** el repo pasó a monorepo el 2026-09-24 y el contrato de la raíz cubría un solo producto:
la AISIA (C4) dejaba fuera a terceros de otros productos.
**How to apply:** un producto nuevo → `/new-app` escribe junto a la feature y cambia su fila del
índice; nunca sobrescribir la raíz. Ver [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md).
