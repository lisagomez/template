# Bitácora de prácticas

Una entrada por práctica, la más reciente arriba. Formato: prompt exacto, rondas, qué asombró,
qué falló, qué palabra funcionó. Carpeta de trabajo: `~/animacion/practicas/<fecha>-<slug>/`, fuera del repo
(los videos no entran a git).

Es la bitácora de la skill `god-animation` (`.claude/skills/god-animation/`), sacada de la skill
para que registrar una práctica no sea un CDC. Si una lección se repite en dos prácticas, se
**propone** para `oficio.md`; si un prompt nuevo funciona, para `invocacion.md`. Esas dos viven
en la skill: editarlas es un CDC, y las propuestas se juntan y entran juntas.

---

## 001 · Documental «Expediente»: cómo LEGO casi quiebra y se salvó · 2026-11-18

**Intención:** un documental de negocios de 8 a 12 minutos con la vara del género de MagnatesMedia (prólogo con tesis,
capítulos por año, contrapunto, narración continua, edición densa), hecho entero por código y encargado por A2A, sin
copiar nada de ese canal: identidad propia («Expediente», `tools/documental/marca/biblia.md`).

**Prompt exacto:** el encargo A2A
`{"tema":"Cómo LEGO estuvo a punto de quebrar y cómo se convirtió en la juguetera más grande del mundo","minutos":10,"angulo":"la crisis de 2003-2004 y el regreso","topeUsd":5}`
y los prompts de las estaciones en `tools/documental/prompts/` (el del guion y el de la escaleta llevan las palancas de
`invocacion.md`: vara heterogénea —experto, lego y niño— y «no te quedes con tu primera idea»).

**Ronda 1:** ocho encargos A2A entre las 13:07 y las 13:35 (hora UTC), todos frenados ANTES del render por las propias
barreras: respuestas cortadas por razonamiento oculto, fuentes recortadas que dejaban fuera la crisis, y el crítico
rechazando lo que el guionista dramatizaba sin hechos («a semanas de la quiebra», «casi desaparece», parques y
videojuegos que ningún hecho nombraba). Con el saldo agotado, un **borrador técnico no entregable** (el último guion,
podado, sin crítico final ni Supervisor con modelo, escaleta sin modelo y sin imágenes) probó el resto de la cadena:
8,48 min a 1920×1080 rendidos en 8,0 min con 4 tramos (≈ 32 cuadros/s, sin GPU), voz verificada de 92 frases, −14 LUFS.
El modelo eligió por su cuenta la tesis «LEGO no cayó por falta de ideas sino por tener demasiadas».

**Ver con ojos:** hoja de cuadros (`.claude/estante/god-animation/scripts/hoja.sh`) y sincronía
(`.claude/estante/god-animation/scripts/sincronia.py`).

**Qué asombró / qué falló / qué palabra funcionó:** asombró la sincronía: `sincronia.py` midió un pico de ataque de
**4,29×** la media a +22 ms del corte (la vara del oficio es 2×; «occidente», 3,2×), porque cada golpe se programa en el
cuadro del corte. Falló el guion: «no te quedes con tu primera idea» funcionó para la tesis, pero «tensión de película»
empujó a dramatizar más allá de los hechos; en un documental de no ficción la tensión tiene que salir del orden y de las
cifras. También falló el detector de cortes de `sincronia.py` para este estilo: con láminas parecidas detectó 18 cortes
de 107 escenas (2,1 cortes/min contra un cambio real cada 4,75 s); la medida de sincronía sigue valiendo, la de
cortes/min no describe estos planos.

**Ronda siguiente:** con saldo, el mismo encargo con el prompt de capítulo endurecido («parafrasea el hecho, nada de causas
ni adjetivos sin hecho») y las imágenes generadas. Propuesta para `oficio.md` (se junta con la siguiente práctica que la
repita): **en no ficción, la vara heterogénea se cumple con orden y cifras, no con adjetivos**.

---

## 00N · <tema> · <fecha>

**Intención:** qué quieres ver y por qué.

**Prompt exacto:**

> (cópialo tal cual lo mandaste)

**Ronda 1:** qué entregó, cuánto tardó, qué eligió el modelo por su cuenta.

**Ver con ojos:** hoja de cuadros (`.claude/skills/god-animation/scripts/hoja.sh`) y sincronía
(`.claude/skills/god-animation/scripts/sincronia.py`).

**Qué asombró / qué falló / qué palabra funcionó:**

**Ronda siguiente:** el empuje, escrito contra la vara y no contra la versión anterior.
