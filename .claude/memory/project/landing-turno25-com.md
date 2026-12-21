# turno25.com: la landing en vivo y el CRM que viene

**Al día al:** 2026-12-20

> La landing de Turno 25 está en vivo en una tercera cuenta de Cloudflare, con su código fuera del repo. El aviso v1.2
> ya lo revisó un abogado, según el laboratorio. El PRP-027 (CRM) está guardado y espera aprobación.

**Lo que hay.** `turno25.com` (inicio, `/privacidad/` con el aviso integral v1.2 y `/terminos/` v1.1) es un Worker de
archivos estáticos (`turno25-web`) en la **tercera cuenta de Cloudflare**, la única con zona DNS. No es la de la mesa
ni la de la plataforma. Tiene Email Routing (`soporte@` y `atencion@` van al Gmail del laboratorio) y Web Analytics sin
cookies. «Agendar» abre la agenda de Google Calendar de la cuenta dedicada `atencion@turno25.com`, que **ya recibe citas
reales**. El código vive en `~/sitios/turno25` (git propio, **sin remoto ni respaldo**) y se despliega solo con su
`despliega.sh`, que usa una sesión de wrangler aislada. Salió de un zip externo del 19/12, no de `tools/landing-nicho`.
El detalle técnico está en `docs/CLOUDFLARE.md` §5 y en `docs/CLOUDFLARE-PANEL.md`, cuenta 3.

**El aviso.** El 2026-12-20 el laboratorio informó que **el aviso publicado ya lo revisó un abogado**, que era el gate
de la AISIA del 2026-11-10 antes del primer contacto real. El repo no guarda la fecha ni la versión exacta que se
revisó. El borrador del repo (`docs/goals/landing-nicho-aviso-privacidad.md`, el del formulario de las landings) es
otro texto y sigue como borrador. El CRM pide **otra versión del aviso**, que nombre la D1 y su retención, con su propia
revisión legal (gate A del PRP-027).

**Abierto (lo decide el laboratorio):**
- las cifras de resultado sin medir (85 %, 38→2, 95 %) se publicaron tal cual, y `docs/goals/landing-nicho-casa.json`
  las prohíbe: una de las dos cosas se corrige. Los términos las llaman «ilustrativas»;
- el aviso promete que los proveedores de IA no entrenan con los datos: tiene que ser cierto en cada cuenta;
- Google con cuentas personales, sin contrato de encargado;
- no se ha comprobado que los subtítulos del video digan lo mismo que la voz;
- en la agenda: «Company Name»→«Empresa», la pregunta del proceso, el acento del título y borrar la agenda vieja;
- en la cuenta de la plataforma siguen tres D1 `t25-medida-*` que los documentos daban por borradas.

**El CRM.** El PRP-027 (`tools/crm`, Worker + D1 por workspace en `crm.turno25.com`, detrás de Access) se guardó el
2026-12-20 en la rama `crm/prp-027`. Sigue **PENDIENTE**: sus decisiones D-1 a D-12 llevan la recomendación del agente
y ninguna está tomada. Trae dos CDC para más adelante: la cuenta `atencion@` en `gog` y la regla `deny` del token.

**Why:** el sitio y su cuenta no están en el repo, y la revisión legal solo existe porque el laboratorio la dijo.
**How to apply:** antes de tocar `turno25.com` o la cuenta, leer `docs/CLOUDFLARE.md` §5. Antes de cargar datos
reales en el CRM, cerrar el gate A con el aviso nuevo revisado: la revisión de la v1.2 no lo cubre. Ver
[editor-de-landings](../project/editor-de-landings.md) y [turno25-marca-y-banco](../project/turno25-marca-y-banco.md).
