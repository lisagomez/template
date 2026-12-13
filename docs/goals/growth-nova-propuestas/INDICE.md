# Growth NOVA — propuestas y firmas

> El agente no firma CDC, AISIA ni C3: redacta la propuesta fuera del registro y la firma la escribe el laboratorio.

| Control | Estado | Dónde vive |
|---|---|---|
| C4 con su C3 dentro | **firmada** por el laboratorio el 2026-11-29, solo para el laboratorio (sintéticos y la casa, loopback, dry-run) | `.claude/gobernanza/AISIA-growth-nova.md` |
| C1: las siete reglas del supervisor | **firmado** por el laboratorio el 2026-11-29, capa A basta | `.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-11-29 «growth-nova: el supervisor independiente…» |
| C4 con su C3 dentro: el análisis de anuncios con los datos reales de un cliente | **firmada** por el laboratorio el 2026-12-12. D-1, D-2, D-6 y D-7 decididas el 2026-12-05: el cliente consulta en el modelo que elija con su cuenta, baja él el export, entra como inquilino de marca blanca, y el análisis lo corre el agente A2A en loopback. D-3 a D-5 el 2026-12-12: 30 días desde la carga y como mucho 90 (lo exigen el código y la base), el margen y la aceptación por escrito. Las skills A2A están construidas (PRP-024) y la base no se respalda. Antes del primer cliente faltan el contrato con `/new-app` y la aceptación escrita del cliente | `.claude/gobernanza/AISIA-growth-nova-anuncios.md` |
| C1: el catálogo de propuestas del cerebro de anuncios con sus umbrales medidos y el nivel de su seguimiento (PRP-025, fases 3 y 6) | **firmado** por el laboratorio el 2026-12-13, capa A basta: catálogo 0.3.0 (huella `sha256:f607fa54…`); umbrales con el criterio del laboratorio (dañinas hasta 5 %); `mover_presupuesto` sin umbral; seguimiento al 95 % | `.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-12-07 «growth-nova: el catálogo de propuestas…» |
| C4 con su C3 dentro: la revisión de la AISIA de datos reales para el cerebro con una clínica dental (PRP-025, fase 8) | **firmada** por el laboratorio el 2026-12-13, como anexo B de la de datos reales. Los pacientes como parte afectada y DD-1 a DD-5 decididas: solo la etapa «contacto», los conteos chicos aceptados con condiciones, lo que suma el acuerdo y la regulación sanitaria del lado de la clínica (como se propusieron), y la regla `deny` de la carpeta antes de la primera clínica (su CDC). Abrir el código a una clínica real es trabajo nuevo: la carga solo con «contacto» y el cambio que abra ese inquilino | `.claude/gobernanza/AISIA-growth-nova-anuncios.md`, anexo B |
| C1: los agentes no leen ni editan la carpeta de secretos de Growth NOVA (PRP-026, pregunta 7) | **firmado** por el laboratorio el 2026-12-09, capa A basta: la regla `deny` de `Read` y `Edit` sobre `~/.growth-nova-lab/secretos/**` en `.claude/settings.json`. Un `node -e` que arma la ruta pasa (hueco declarado, cerrarlo es otro CDC). Solo protege a la sesión que carga esos ajustes: el token va después de `main` y de una sesión nueva | `.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-12-08 «`.claude/settings.json`: los agentes no leen ni editan…» |

| C4 con su C3 dentro: la revisión de la AISIA de datos reales para traer de Meta con un token en lugar del export (PRP-026, fase 5) | **firmada** por el laboratorio el 2026-12-13, como anexo A de la de datos reales. D-2 sigue por omisión. DM-1: el cliente comparte su cuenta con el Business del laboratorio (`ANALYZE`, token `ads_read`), con la condición de verificar el negocio y tener el acceso avanzado y el nivel de Meta para anunciantes reales; DM-2: 60 días; DM-3, DM-4 y DM-6 como se propusieron; DM-5: un usuario de Linux aparte para el token. Firmarla no abre nada: abrir es un cambio de código, después de lo que piden DM-1, DM-4 y DM-5 | `.claude/gobernanza/AISIA-growth-nova-anuncios.md`, anexo A |

## Lo que queda por proponer (se redacta cuando toque, sin firmar)

- **Cablear el redactor de preguntas con modelo**: CDC propio; absorbe la CDC-3 del Estratega y pide una clase de
  routing pineada (`redaccion-entrevista`), con su contabilidad (`null` ≠ 0).
- **Cablear el narrador de la estrategia con modelo**: CDC propio, con su clase de routing (`narracion-estrategia`).
- **Un cliente real o salir de loopback** para la entrevista, el Estratega y el A2A: revisión de la AISIA (IdP real,
  tareas persistidas, dónde vive el expediente, la cita de los clientes del cliente ante la agencia). El análisis de
  anuncios va por su cuenta, en la propuesta de arriba.
- **El cerebro para otro giro** (no dental): generalizar las etapas, el embudo y el catálogo es un PRP nuevo, con su CDC
  del catálogo y su revisión de la AISIA; la de arriba solo cubre clínicas dentales.
