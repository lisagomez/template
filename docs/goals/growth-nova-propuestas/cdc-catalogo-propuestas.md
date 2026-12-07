# Propuesta de entrada CDC: el catálogo de propuestas del cerebro de anuncios, con sus umbrales medidos

> **Sin firmar.** La redactó el agente el 2026-12-07, fuera del registro, con los umbrales que salen del criterio que
> eligió el laboratorio ese día al ver la calibración. Al firmarla, el laboratorio pega la entrada de abajo al final de
> `.claude/gobernanza/BITACORA-CDC.md`, marca la aprobación humana, escribe su firma y borra este archivo, y la fila del
> `INDICE.md` pasa a «firmado».

---

### 2026-12-07 — growth-nova: el catálogo de propuestas del cerebro de anuncios entra con sus umbrales medidos (`tools/growth-nova/catalogo/propuestas.json` 0.2.0) — radio: herramienta (el catálogo cerrado de una skill de solo lectura en una herramienta, PRP-025, rama `growth-nova/cerebro-calibracion`), sin modelo, prompt, skill de `.claude/skills/`, ruteo ni `gates.json`

- **Cambio**: `tools/growth-nova/catalogo/propuestas.json` pasa de 0.1.0 (umbrales en `null`) a 0.2.0, huella
  `sha256:e62b571c56ea1653d13748beec1f450c837e1c180343518474c9843c4fb220dd`:
  - `criterio.topeDeDaninas`: 0.05 (nuevo);
  - `renovar_anuncio`: `frecuencia` 2, `probCaida` 0.99;
  - `pausar_anuncio`: `probMejor` 0.9;
  - `mejorar_asistencia`: `probBajoMeta` 0.85;
  - `lanzar_prueba_ab`: `probMejor` 0.5, `diferencia` 0.25;
  - `mover_presupuesto`: sigue en `null`, y no se evalúa.
  Con el catálogo cambia también el código que lo aplica (`tools/growth-nova/src/cerebro/`). `mover_presupuesto` compara
  solo conjuntos con 10 contactos y 10 pacientes en la ventana, el mínimo del kernel (`MINIMO_LEADS_CONVERSION`). Y lo
  que «se acerca» sin alcanzar su regla ya no sale, porque la calibración no lo midió.
- **Motivo**: el catálogo decide qué se le recomienda a una clínica que mueve dinero (PRP-025, pregunta 9: CDC de radio
  herramienta con la capa A). Los umbrales no se ponen a ojo: se midieron contra la verdad plantada y el laboratorio los
  fijó con un criterio, al ver la tabla.
- **Medido** (`tools/growth-nova/evidencia/calibracion-cerebro.json`):
  - **la corrida**: 1,000 clínicas sintéticas con parámetros distintos, semilla 25, 4,000 muestras. El cerebro midió con
    lo mismo que en producción y se barrió cada umbral;
  - **el criterio** del laboratorio, del 2026-12-07: de la rejilla, el umbral que más acierta sin que la banda del 90 %
    de las propuestas dañinas pase de 5 %;
  - **cada tipo**, con dañinas = propuestas que contradicen la verdad plantada:

    | Tipo | Umbral | Propuestas | Dañinas | Banda hasta | Aciertos | Dañinas sin umbral |
    |---|---|---|---|---|---|---|
    | `pausar_anuncio` | 0.9 | 1,927 | 3.4 % | 4.2 % | 46.5 % | 7.3 % |
    | `renovar_anuncio` | 2 vistas, 0.99 | 1,529 | 2.9 % | 3.6 % | 51.4 % | 63.9 % |
    | `mejorar_asistencia` | 0.85 | 498 | 3.0 % | 4.5 % | 70.2 % | 31.2 % |
    | `lanzar_prueba_ab` | 0.5, 25 % | 242 | 2.1 % | 4.0 % | 35.4 % | 32.8 % |
    | `mover_presupuesto` | mejor punto: 0.99 | 118 | 2.5 % | 5.8 % | 18.9 % | 20.4 % |

    `mover_presupuesto` no cumple el criterio en ningún punto y queda sin umbral;
  - **los del prototipo** (90 %, 3.5 vistas, 15 %) no cumplen en `renovar_anuncio` (13.3 %, banda hasta 14.8 %) ni en
    `lanzar_prueba_ab` (banda hasta 7.1 %);
  - **las pruebas**:
    - `pruebas/cerebro-calibracion.ts`: 6 pruebas. La evidencia se reproduce (las primeras 60 réplicas dan la misma
      huella y las mismas curvas), y con los umbrales en cero la tasa dañina sube en cada tipo. Cada umbral fijado es un
      punto medido, cumple el criterio y es el que más acierta; mover queda sin umbral solo porque ningún punto cumple;
    - `pruebas/cerebro-propuestas.ts`: 14 pruebas. Con el catálogo calibrado sale el caso del prototipo (el anuncio
      cansado se renueva y lo que le mandaría presupuesto espera) y el supervisor no encuentra nada en la entrega limpia;
    - 38 sabotajes de las fases 2 y 3, todos en rojo. Entre ellos: pausar a 0.85, renovar con los valores del prototipo,
      mover a 0.99 y un umbral fuera de la rejilla.
- **Lo que esta entrada aprueba**: el catálogo 0.2.0 como el catálogo del cerebro de anuncios, con sintéticos y en el
  alcance de la AISIA firmada (`.claude/gobernanza/AISIA-growth-nova.md`: laboratorio, loopback, dry-run).
- **Lo que esta entrada NO aprueba**:
  - usar el cerebro con una clínica real: espera la AISIA de datos reales firmada y su revisión para el vertical dental
    (fase 8 del PRP-025);
  - fijar un umbral para `mover_presupuesto`: pide un modelo que no se confíe de más con campañas chicas (por ejemplo,
    una previa compartida entre los conjuntos de la clínica), una calibración nueva y su CDC;
  - cambiar un umbral sin otra entrada: otro valor, aunque sea un punto medido, es otro CDC.
- **Riesgo**:
  - La verdad es la de la clínica sintética. En una real, la temporada, la atribución y el reparto de Meta pueden mover
    las tasas. El seguimiento de las órdenes (fase 6) lo vigila con cada lote.
  - Lo que se mide son tasas por propuesta, no el dinero de cada error.
  - La definición de «dañina» de `lanzar_prueba_ab` (probar dos componentes que rinden igual en la verdad) es una
    elección declarada en la evidencia.
- **Gate aplicado**:
  - diff revisado ☐;
  - contrapruebas ☑: con los umbrales en cero, la tasa dañina sube en cada tipo; con un umbral que no cumple el
    criterio, la prueba sale en rojo;
  - regresión ☑ (capa A: `npm run regresion` 209/209; capa B: no la corre el agente, y el catálogo no toca ningún skill,
    prompt ni modelo);
  - `taskset -c 0-3 npm run validate` tras el commit ☐ (se marca con el resultado del PR de la fase 3 del PRP-025);
  - aprobación humana ☐.
- **Aprobado por**: lo escribe el laboratorio al firmar.
