# Origen de las fuentes (marca Turno 25 v2)

Las familias de la marca viajan en el repo y no se piden a nadie, ni al construir ni al servir. Cada archivo viene
de la fuente oficial de su familia, tal cual, sin recortar ni convertir. Su sha256 está abajo, escrito
`sha256:<hex>` como ancla pública: si un archivo no coincide, no es el que se revisó. La app los carga desde aquí
(`src/app/layout.tsx`, con `next/font/local`), y `npm run marca:genera` copia los de la landing a
`sitios/turno25/public/assets/fuentes/`. `npm run marca:comprueba` falla si esa copia no es idéntica byte a byte.

## Plus Jakarta Sans (interfaz y textos)

- **Fuente oficial**: el repositorio de su fundidora, `github.com/tokotype/PlusJakartaSans`, commit
  `18d1cd2f7ea10481919d2f05c1f7064b7307fc26` (2024-01-18, la rama principal tras el release 2.7.1). El tag `2.7.1`
  (`489ca9f6`) no trae la carpeta `fonts/webfonts/`; el commit sí.
- **Archivo**: `fonts/webfonts/PlusJakartaSans[wght].woff2`, variable en el eje `wght` de 200 a 800, juego de
  caracteres completo. Aquí se llama `plus-jakarta-sans-variable.woff2`.
- **Licencia**: SIL Open Font License 1.1, `OFL.txt` del mismo commit → `OFL-plus-jakarta-sans.txt`.

## IBM Plex Mono (cifras, IDs, tiempos y código)

- **Fuente oficial**: el paquete de IBM en npm, `@ibm/plex-mono@2.5.0`
  (`https://registry.npmjs.org/@ibm/plex-mono/-/plex-mono-2.5.0.tgz`, integridad
  `sha512-STBJIPxPomOYPmBMO7z5TKPJUotAF9u3gAUumTqVgwgrAO+K4FRNh0MlhsoJjKhJKsMbBJR10/bk4inkj/wc1w==`, comprobada al bajarlo).
- **Archivos**: `fonts/split/woff2/IBMPlexMono-{Regular,Medium,SemiBold,Bold}-Latin1.woff2`, el subconjunto Latin1 que
  publica IBM (U+0020-007E, U+00A0-00FF y la puntuación tipográfica: cubre el español entero, con ¿ ¡ ñ y las
  comillas). Aquí se llaman `ibm-plex-mono-latin1-<peso>.woff2`.
- **Licencia**: SIL Open Font License 1.1, `LICENSE.txt` del paquete → `OFL-ibm-plex-mono.txt`.

## sha256

| Archivo | sha256 | Bytes |
|---|---|---|
| `plus-jakarta-sans-variable.woff2` | `sha256:49c62cf1fb70f225ea113361f0134a48858c3a7d0175173aa3e38a0c6c8539d2` | 60 612 |
| `ibm-plex-mono-latin1-400.woff2` | `sha256:e8993d946649b9d01abb1ed06d574b19d8ea3e66b5c3948602db335c44c18e56` | 17 544 |
| `ibm-plex-mono-latin1-500.woff2` | `sha256:41201b658a328b9d00368215c2f1102770f80b15952ab82631e4006255e6365d` | 17 868 |
| `ibm-plex-mono-latin1-600.woff2` | `sha256:b7acd05041ab65f3b7039e218ddd893065e11a07e85ea85019473152a51b6b7d` | 17 872 |
| `ibm-plex-mono-latin1-700.woff2` | `sha256:e256c6e8225a8792d0274ac83ead8d668b3c0668f9bd8d36a57a56594ef777e5` | 17 860 |
| `plex-mono-2.5.0.tgz` (el paquete entero, para rehacer la extracción) | `sha256:55b5ffcfcd5e9db36ef2070b2b07a573434ca02c6f3be2b921c0b88fff29acad` | — |

## Para rehacerlo

```bash
curl -sSfLo 'PlusJakartaSans[wght].woff2' \
  'https://raw.githubusercontent.com/tokotype/PlusJakartaSans/18d1cd2f7ea10481919d2f05c1f7064b7307fc26/fonts/webfonts/PlusJakartaSans%5Bwght%5D.woff2'
curl -sSfLO https://registry.npmjs.org/@ibm/plex-mono/-/plex-mono-2.5.0.tgz
tar -xzf plex-mono-2.5.0.tgz package/fonts/split/woff2 package/LICENSE.txt
sha256sum 'PlusJakartaSans[wght].woff2' package/fonts/split/woff2/IBMPlexMono-*-Latin1.woff2
```

Sale de la v1.0: Source Sans 3, que la ficha oficial no usa.
