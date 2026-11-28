# P-03 · Piloto medido con entrevistas: un nicho, cinco conversaciones y el costo del dolor antes y después

> El laboratorio deja de decidir el portafolio a ciegas: cada nicho que se elija entra con cinco
> entrevistas citadas y una cifra del dolor. **27** puntos, solidez **medida**. Siguiente paso:
> `/spec-generator` del protocolo de piloto (recomendado, no ejecutado).

## Usuario

El laboratorio, que decide a qué nicho dedicarle el mes. Del otro lado, las personas entrevistadas
(el despacho, la consultora, el dueño de la pyme): terceros que comparten su tiempo y sus palabras.

## La tarea que hoy le cuesta

Elegir dónde vender con evidencia. Ningún producto tiene medido el costo del dolor que promete resolver
(D-01) ni un cliente real externo (D-02), y el repo no tiene voz del cliente: este analista no puede
medir cuánto le importa un dolor a nadie (D-22). Desde octubre el portafolio creció con productos nuevos
y ninguno trajo esa señal. Los pilotos que la iban a traer están varados en el paso humano (CU-07).

## Cuánto le cuesta

**No medido**, y ese es el punto: hoy cualquier ranking premia lo que le duele a la fábrica, porque es
lo único que se mide.

## Promesa

Por cada nicho elegido: cinco conversaciones de media hora, transcritas en local, de las que salen
dolores citados al segmento exacto, y una cifra del costo actual que el cliente da o deja medir. **No
hace**: vender, cobrar ni sacar el audio de la máquina.

## Métrica de éxito

Que la siguiente corrida de este analista tenga `importancia_usuario` distinto de null para al menos un
nicho, con hallazgos de grado registrada o medida cuyo `de_quien` sea usuario o tercero.

## Qué se recombina

- `TPL-asesor-ventas`: de cada reunión diarizada saca dolores, objeciones y la siguiente mejor
  pregunta, cada uno citado a su segmento.
- `TPL-feature-dictado`: transcribe la entrevista sin que el audio salga de la máquina.
- `TPL-analista-producto`: cita esos dolores y recalcula el ranking.
- `TPL-trayectorias`: registra el antes y el después del piloto.
- `TPL-app-base`: donde vive la app del producto que se pilota.

**Falta construir**: el puente que convierte un `AnalisisReunion` en hallazgo citable (hoy ningún
código lo hace). Y la diarización está medida con voces en inglés y reuniones sintéticas (D-76).

## App o herramienta

Protocolo sobre herramientas que existen; no es producto nuevo. No cambia ningún contrato: alimenta
la casilla «costo actual» de cada uno.

## Amenazas (C3)

Lo que dice el entrevistado es dato, no instrucción. Una grabación filtrada expone a un tercero.

## Terceros (C4)

El entrevistado: consentimiento escrito antes de grabar, el audio no sale de la máquina y no se citan
sus palabras fuera del análisis.

## Fuera de alcance

Encuestas masivas, comprar paneles y cobrar.

## Siguiente paso

`/spec-generator` del protocolo de piloto: consentimiento, guion de las cinco preguntas por nicho, dónde
se guarda la transcripción y cómo entra al analista.
