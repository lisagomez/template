# Una prueba no importa lo que vigila

**Al día al:** 2026-11-04

> Una prueba que importa directo el módulo que debe vigilar lo instala ella misma y no ve si falta; vigilarlo por el mismo camino que sus consumidores y probarlo con una contraprueba (2026-11-04)
>
> Su línea del índice decía: se lo instala sola y no ve si falta: mismo camino que los consumidores, y contraprueba (04/11)

El 2026-11-04 la primera versión de `tools/agora/pruebas/reloj.ts` importaba `_reloj.ts` directamente para leer la
constante del día. Con eso instalaba el reloj por su cuenta, y la contraprueba (quitar el import de `_base.ts`) seguía en
verde: la prueba no vigilaba nada. Se arregló reexportando el reloj desde `_base.ts` y tomándolo por `_marco.ts`, como
las demás suites. Las dos contrapruebas (quitar la línea, apagar el desplazamiento) la hicieron caer.

**Why:** una prueba que se pone verde sola no prueba nada, y sin contraprueba nadie se entera.

**How to apply:** toda prueba de un efecto colateral de importación (un reloj, un polyfill, un registro) importa por el
mismo camino que los consumidores, nunca el módulo directo. Y se corre una contraprueba que quite lo vigilado antes de
darla por buena: la misma idea de las siembras de la casa, aplicada a la propia prueba. Ver [pglite-sigue-el-reloj-de-node](../reference/reloj-de-pruebas-en-pglite.md).
