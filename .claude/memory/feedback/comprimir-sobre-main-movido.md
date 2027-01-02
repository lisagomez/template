# Comprimir una rama sobre un main que se movió

**Al día al:** 2027-01-02

> antes de subir una rama comprimida, `git diff --name-only origin/main HEAD` solo puede listar lo que la rama tocó a propósito

El 2027-01-01 comprimí la rama de la marca v2 con `git reset --soft origin/main` después de un `fetch` que había
traído #535 (Estratega 360). El árbol de trabajo era de antes de #535, así que el commit único revertía sus 19
archivos. CodeRabbit lo vio, pero el laboratorio fusionó #536 antes de que yo leyera la revisión, y `main` quedó sin
el trabajo de #535 hasta el PR de seguimiento.

**Why:** `reset --soft` mueve la rama y conserva el índice. Todo lo que `main` ganó entre la base vieja y la nueva
entra en el commit como si la rama lo deshiciera. Ni el `validate` ni el CI lo ven: el código viejo compila y pasa.

**How to apply:** para comprimir, `git rebase origin/main` primero y después el `reset --soft`, o reconstruir el
árbol con los archivos ajenos tomados de `main`. Antes de `git push`, `git diff --name-only origin/main HEAD`: si
lista un archivo que la rama no tocó a propósito, no se sube. Y leer la revisión automática del PR antes de darlo
por listo.
