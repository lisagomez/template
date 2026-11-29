# P-10 · Landings de nicho de Turno 25 como canal para medir la demanda de cada nicho

> Una página por nicho, publicada con la marca de la casa, para saber qué nicho responde antes de
> invertir en él. **27** puntos, solidez **medida**. Siguiente paso: `/prp` del lanzamiento
> (recomendado, no ejecutado).

## Usuario

El equipo de Turno 25, la casa, que lanza y ajusta las landings de sus propios nichos. Y el visitante
de cada página, un tercero que no firmó nada y recibe lo que la página le promete.

## La tarea que hoy le cuesta

Probar si un nicho existe: ponerle delante una página que le hable a su situación y ver si agenda.
El generador, el editor, el Supervisor y el video están construidos, pero las landings **no pueden
salir a internet**. Faltan el aviso de privacidad vigente revisado por un abogado, con razón social y
domicilio, además del servidor, el dominio, la liga de agenda y la firma de las rutas públicas (D-41).
Ningún KPI está medido: la conversión es desconocida y la parada de la corrida 1 espera respuesta desde
el 2026-11-05 (D-42). El trío no tiene C3, C4 ni CDC firmados, así que la entrada por A2A no se abre (D-45).
La marca no tiene logo y su v1.1 espera decisión (D-80).

## Cuánto le cuesta

**No medido** el costo del dolor. Sí está medido el de producir una página (≈ US$0.0088 en la matriz
final, según el contrato de landings), pero ese es el costo de servir, no el del dolor.

## Promesa

Cada nicho tiene su página, en su etapa del funnel, sin una promesa que no esté en la lista aprobada; y
el laboratorio ve cuántos visitantes de cada nicho agendan. **No hace**: publicar sola (una persona
aprueba), comprar tráfico ni decidir el nicho.

## Métrica de éxito

Conversión por nicho y etapa (visitas que agendan), con la misma inversión de tráfico por nicho. Y el
KPI de usuario del contrato: ajustar y aprobar una página en menos de 10 minutos.

## Qué se recombina

- `TPL-landing-nicho`: el generador, el editor por parches, el almacén y el Supervisor de 27 chequeos.
- `TPL-feature-landing-pages`: el panel donde se piden y aprueban.
- `TPL-plano-video`: el video 9:16 y 16:9 de cada landing.
- `TPL-trio`: el Orquestador, Ejecutor y Supervisor que generan con reintento y esperan la aprobación.
- `TPL-marca-turno25`: la marca de la casa.

**Falta construir**: nada para publicar. **Falta decidir y firmar**: aviso de privacidad, dominio,
servidor, migraciones `lp_*` en la base real, las filas de rutas públicas y el logo.

## App o herramienta

App (el panel) sobre herramienta empaquetada. El contrato es `src/features/landing-pages/BUSINESS_LOGIC.md`,
firmado como hipótesis el 2026-11-09.

## Amenazas (C3)

El formulario público (spam, inyección en lo que el visitante escribe), quien falsee la aprobación y,
si se abre, la entrada A2A del trío. El C3 del formulario y el de la publicación están firmados; el del
trío no.

## Terceros (C4)

El visitante: recibe la promesa y deja sus datos de contacto. El Supervisor caza palabras, no promesas
(D-43), así que una página aprobada puede llevarle una promesa falsa: la persona que aprueba sigue siendo
la barrera. Sus datos quedan bajo el aviso de privacidad, que todavía es borrador.

## Fuera de alcance

Vender la marca blanca a agencias (va después de medir con la casa), comprar anuncios y abrir el A2A del trío.

## Siguiente paso

`/prp` del lanzamiento: qué nichos van primero (los del mapa de nichos del informe), con qué tráfico y
cuándo se lee la conversión. Antes, el laboratorio contesta la parada de la corrida 1.
