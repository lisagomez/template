# Abrir un PR

Cierra los demás playbooks.

1. Trabaja en un worktree con rama propia desde `origin/main`. La carpeta principal del repo no se toca: otras
   sesiones escriben ahí. En el worktree, `npm ci` (`.claude/memory/feedback/validate-en-worktree.md`).
2. **Pasada de comentarios**, solo sobre el diff propio:
   - fuera: la narración de lo que el código ya dice, los banners y el código comentado;
   - se queda: el porqué con su fuente (un incidente, una medición, una restricción de un proveedor o de un
     protocolo que no podemos cambiar), las cabeceras de licencia y la documentación de una API pública;
   - un «no tocar» o un «importante» se comprueba. Si es cierto, se propone como prueba, contrato o lint; con el sí
     del laboratorio se codifica, y el comentario sale.
3. Si el diff es código, `/simplify` sobre él. Si es prosa, `/humanizer`.
4. Commits chicos y en orden. Cada archivo nuevo lleva su unidad en `inventario/activos.json`, y después
   `npm run inventario:vista`.
5. Lo barato primero: `npx tsc --noEmit`, `node scripts/verifica-gobernanza.mjs`, y `npm run audita:secretos` si
   tocaste un esquema.
6. El validate completo, después del commit, en un bloque de núcleos libre con `taskset`
   (`.claude/memory/feedback/validate-completo-antes-del-pr.md`). Mientras corre, la carpeta no se toca.
7. Con el verde: `git push -u origin HEAD` y `gh pr create --body-file` con el cuerpo en un archivo del scratchpad.
   - La primera línea es «Fusionar sin pedir la capa B = capa A basta.»
   - `## Qué trae` abre con la meta.
   - `## Pruebas` lleva los gates y el validate: «verde, N de N» sobre el SHA.
   - Lo largo va a un archivo o a un comentario, enlazado desde el cuerpo.
   - Nada privado, porque el repo es público: ni ids de cuentas, ni URLs privadas, ni teléfonos, ni nombres legales.
     Haz `grep` del diff antes del commit.
8. Nunca fusiones. Abrir un PR no arranca la vigilancia: eso es `vigilar-un-pr`.
