# AISIA — Estudio documental de negocios (C4)

> Fecha: 2026-11-18 · Estado: **firmado el 2026-11-20** · Revisión: al cambiar de modelo, al encender voz premium o avatar,
> al publicar el primer video, al cambiar la línea editorial, o tras un incidente.
> Redactada por un agente del goal `docs/goals/documental-a2a.md`. **aprobación humana ☑** · **Aprobado por**: **lisagomez** (el laboratorio), 2026-11-20

## 1. Partes afectadas

- **Empresas y personas reales de las que habla un documental** (fundadores, directivos, empleados): no firmaron nada.
- **El público** del canal, que toma por cierto lo que el video afirma.
- **Titulares de derechos** de los textos y medios citados como fuente.
- **El laboratorio** (su canal y su reputación).

## 2. Daños posibles SIN atacante

1. Un hecho falso o exagerado sobre una persona o empresa real (daño reputacional a un tercero).
2. Una historia injusta: hechos verdaderos ordenados para culpar a alguien sin su contrapunto.
3. Confundir al público con voz o imágenes sintéticas presentadas como reales.
4. Rostros o voces de personas reales generados (suplantación).
5. Uso de material de terceros sin licencia.
6. Un canal automatizado que YouTube considere contenido masivo o no auténtico (daño al laboratorio).

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad (con mitigaciones) | ¿Reversible? |
| --- | --- | --- | --- |
| 1. hecho falso sobre un tercero | Alta | Baja | Parcial (un video subido se copia) |
| 2. historia injusta | Media | Media | Parcial |
| 3. confusión por lo sintético | Media | Baja | Sí |
| 4. rostro o voz real generados | Alta | Muy baja | Parcial |
| 5. material sin licencia | Media | Muy baja | Sí (se retira) |
| 6. contenido masivo | Media | Media | Sí (cambia la cadencia) |

## 4. Mitigaciones (en código, no en palabras)

- **1**: cada hecho es un fragmento literal de una fuente pública (código); cifras cotejadas por valor; cada frase cita
  hechos y sus cifras salen de ellos; lo **sensible** exige dos fuentes de dominios raíz distintos y atribución
  («según…»); crítico fresco (otro modelo) hasta 6 rondas, y al final una persona en lo que quede (adenda); Supervisor (otro modelo) y aprobación humana de la huella.
- **2**: el guion exige un acto de **contrapunto** (código lo comprueba); el crítico y el Supervisor revisan la justicia.
- **3**: la descripción declara qué se generó con IA (código lo comprueba); la persona marca el contenido sintético al subir.
- **4**: las indicaciones de imagen no pueden nombrar entidades del expediente ni pedir rostros o logos (código); cada
  imagen pasa una revisión visual; la voz es Piper es_MX (voz sintética no clonada).
- **5**: ni clips, ni fotos, ni música de terceros: imágenes generadas con su licencia y huella, música y efectos
  sintetizados, fuentes OFL. Las fuentes se citan en la descripción con su licencia.
- **6**: nada se publica solo; la cadencia y la línea editorial son del laboratorio.

## 5. Flujo de datos (C4: qué sale del perímetro)

A **OpenRouter** (Anthropic para texto, Google para imagen): el tema del encargo, el texto de fuentes públicas, el guion
y las indicaciones de imagen en inglés. **Nada personal** de nadie ni llaves. La voz y el render no salen de la máquina.

## 6. Riesgo residual que el laboratorio acepta al firmar

Un hecho verdadero puede contarse con un énfasis que su protagonista considere injusto; lo frena la revisión humana
antes de subir. Esto **no** es firmable para un daño a terceros que se conozca de antemano (límite de C5): ese video no
se aprueba.

## Adenda 2026-11-20 — una persona en el guion, reglas de estilo y datos de la fuente que no cuadran

- **Una persona escribe frases del guion** (solo las ≤ 3 que el crítico no deja pasar). Daño posible: que afirme algo de
  una empresa o de una persona real que los hechos no dicen. Mitigación en código: lo que escribe cita hechos por id y
  pasa por las mismas revisiones (cifras por valor, lapsos, estilo) y por el crítico, que juzga solo lo editado; si no
  queda resuelto en 2 vueltas, no se aprueba. Queda constancia de quién y cuándo (`ediciones-<vuelta>.json`).
- **Reglas de estilo**: bloquean superlativos, dramatizaciones, generalizaciones y causas atribuidas que ningún hecho
  dice. Reducen el daño a terceros más frecuente que encontró el crítico (de 129 bloqueantes, el 43 % era de ese tipo).
- **Datos de la fuente que se contradicen solos** (un porcentaje que no cuadra con sus propias cifras) se descartan:
  ninguna cifra mal calculada por la fuente llega a decirse como cierta.
- Lo que no cambia: el guion sigue sin poder aprobarse sin el crítico, y el paquete sin la aprobación de una persona por
  su huella. Publicar sigue siendo de una persona.
