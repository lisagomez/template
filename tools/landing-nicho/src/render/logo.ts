/** Dónde viaja el logo dentro de `sitio/`, con nombre fijo. `null` es un hueco declarado: la cabecera escribe el nombre. */
export const destinoDeLogo = (marca: { readonly logo: string | null } | null | undefined): string | null => {
  if (!marca?.logo) return null;
  const punto = marca.logo.lastIndexOf('.');
  return `marca/logo${punto > marca.logo.lastIndexOf('/') ? marca.logo.slice(punto) : ''}`;
};
