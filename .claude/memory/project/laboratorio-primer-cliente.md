# Spec 020, el laboratorio como primer cliente: en qué quedamos

**Al día al:** 2026-12-03

> 03/12: spec, plan y tareas en `main` (#398), aprobados por el laboratorio el 2026-11-30. Solo documentos: no hay
> código. Sigue la fase 0: AISIA del ensayo, enmienda de la spec 017, dudas y línea base de horas.

**Qué es.** `.claude/specs/020-laboratorio-primer-cliente/` cubre la fase 15 del PRP-020 («primer cliente real»), que
la spec 019 deja fuera porque trae datos reales. El laboratorio es su propio primer cliente, en su red y con sus datos
reales. Corre el paquete de evidencia fiscal (extractor, buzón de CFDI, Oráculo y grafo 2027) y la capa de crecimiento
(Estudio, Estratega 360 y Growth NOVA). Es el ensayo general antes del primer despacho: 67 requisitos y 64 tareas en
dieciséis fases. **Ningún dato real entra antes del checkpoint humano de la fase 14.**

**De dónde sale.** De la estrategia de Turno 25 del 2026-11-29, hecha con deep research. El nicho principal es «la
evidencia fiscal de la empresa, revisada en su red», vendida a través de despachos contables, porque es lo más cercano
a lo ya construido. Las amenazas fiscales más urgentes de 2027 caen donde no hay nada construido. El informe y sus notas
(mercado, partners, capacidades y amenazas 2027) viven fuera del repo:
`~/code/t25/reports/Estrategia Turno 25 gestión agéntica.md` y `~/code/t25/research_notes/`.

## Lo que decidió el laboratorio (29 y 30/11)

- **Cliente, modo y alcance:** el propio laboratorio, en su red, con todos los productos y sus propios datos: CFDI,
  documentos y correos, nómina y expedientes, cifras del negocio y backoffice (bancos, cobranza y pagos, compras e
  inventario, contabilidad).
- **Gmail por persona:** leer el correo del laboratorio desde el Oráculo fue una prueba. Cada persona conecta sus
  cuentas, solo lectura y solo con las etiquetas que elige. Por eso la red tiene tres salidas y no dos (RF-7).
- **Modelo local medido antes de habilitarse.** Mientras no pase, todo funciona sin agente.
- **Perfilar a una persona queda prohibido (RF-43), no mitigado.**
- **Lo que el ensayo demuestra:** instalación y costo de servir, horas del cierre mensual, restauración probada y un
  segundo release que no cambia cifras.

## Abierto

- **Fase 0:** TAR-3 (AISIA del ensayo; la redacta el agente y la firma el laboratorio), TAR-4 (enmienda de la spec 017
  para que el Estratega acepte el caso real), TAR-5 (las dudas que se cierran antes de construir) y TAR-6 (la línea
  base de horas del último cierre).
- **Las diez dudas de la spec**, al final de `spec.md`. La de Workspace o @gmail.com pesa más: con cuentas @gmail.com,
  la verificación de Google entra en la ruta crítica y cambia el costo de servir a cada cliente.
- **Seis CDC** que pedirá el plan: la lista está en «Gates y riesgos» de `plan.md`.
- **Depende del grafo 2027:** la fase 5 (RF-25) lo toma de la rama `conocimiento/version-2027`, de otra sesión, que el
  03/12 seguía en local, sin subir ni firmar. Sin firma, lo de 2027 sale sin veredicto. Es lo correcto, no un bloqueo.
- **El #394** (estatus ante el SAT y lista del art. 49 Bis en el buzón) entró a `main` después del plan. El plan lo deja
  fuera del ensayo, y eso no cambia.

Relacionado: [plataforma-t25](plataforma-t25.md), [oraculo-empresarial](oraculo-empresarial.md),
[growth-nova](growth-nova.md), [piloto-buzon-cfdi](piloto-buzon-cfdi.md).
