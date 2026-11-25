/**
 * Siembras de `verifica:evidencia`: cada una rompe UNA regla sobre las entradas reales y la revisión tiene que verla.
 * Las corre el gate en cada pasada (como `pruebaFirmas` en verify:gobernanza): una regla que deja de cazar su caso se
 * pone roja sola. [nombre, muta(entradas) → entradas, esperaRojo]
 */
const clona = (e) => ({ ...e, manifiesto: structuredClone(e.manifiesto), rastreados: new Map(e.rastreados), enDisco: new Map(e.enDisco), markdown: [...e.markdown], ignorados: new Set(e.ignorados), versionados: [...(e.versionados ?? [])] });
const NUEVA = 'docs/goals/siembra-capturas/entro-por-un-merge.png';
const versionaNueva = (decidida) => (e) => {
  const c = clona(e);
  c.versionados.push(NUEVA);
  if (decidida) { c.manifiesto.en_arbol.push({ ruta: NUEVA, sha256: CERO, bytes: 1, motivo: 'siembra: se queda a propósito' }); c.rastreados.set(NUEVA, CERO); }
  return c;
};
const primera = (e) => e.manifiesto.archivos[0];
const CERO = `sha256:${'0'.repeat(64)}`;
const conMd = (texto) => (e) => { const c = clona(e); c.markdown.push({ ruta: 'docs/goals/siembra.md', texto }); return c; };
const relativa = (e) => `../../${primera(e).ruta}`;

export const SIEMBRAS_EVIDENCIA = [
  ['control: el manifiesto y el árbol tal cual', (e) => e, false],
  ['versionado con otro contenido que el del manifiesto', (e) => { const c = clona(e); c.rastreados.set(primera(e).ruta, CERO); return c; }, true],
  ['copia restaurada alterada', (e) => { const c = clona(e); c.rastreados.delete(primera(e).ruta); c.ignorados.add(primera(e).ruta); c.enDisco.set(primera(e).ruta, CERO); return c; }, true],
  ['evidencia fuera del árbol que .gitignore no ignora', (e) => { const c = clona(e); c.rastreados.delete(primera(e).ruta); c.ignorados.delete(primera(e).ruta); return c; }, true],
  ['almacén en otro repo', (e) => { const c = clona(e); c.manifiesto.almacen.repo = 'otra-cuenta/otro-repo'; return c; }, true],
  ['almacén con un URL de otro proveedor', (e) => { const c = clona(e); c.manifiesto.almacen.url = 'https://almacen.example.com/evidencia'; return c; }, true],
  ['almacén que no es un release (Supabase Storage)', (e) => { const c = clona(e); c.manifiesto.almacen.tipo = 'supabase-storage'; return c; }, true],
  ['entrada fuera de las carpetas de evidencia', (e) => { const c = clona(e); c.manifiesto.archivos.push({ ...primera(e), ruta: 'public/otra.png' }); return c; }, true],
  ['evidencia versionada que el manifiesto no nombra (entró por un merge)', versionaNueva(false), true],
  ['control: evidencia versionada y declarada en_arbol con motivo', versionaNueva(true), false],
  ['binario en el árbol a propósito sin motivo', (e) => { const c = clona(e); c.manifiesto.en_arbol = [{ ruta: 'public/x.png', sha256: CERO, bytes: 1 }]; return c; }, true],
  ['Markdown con una imagen rota', conMd('Mira ![la pantalla](capturas/no-existe.png).'), true],
  ['Markdown con <img> roto', conMd('<img src="otra/no-existe.webp" alt="x">'), true],
  ['control: imagen que vive en el manifiesto', (e) => conMd(`![ok](${relativa(e)})`)(e), false],
  ['control: imagen dentro de un bloque de código', conMd('```diff\n+![x](path/to/generated/image.png)\n```'), false],
  ['control: imagen remota', conMd('![x](https://example.com/a.png)'), false],
];
