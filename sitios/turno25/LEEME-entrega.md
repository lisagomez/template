# Turno 25 — Paquete de Sitio Web, Video Comercial e Identidad Oficial

Este paquete está estructurado con rutas relativas limpias (sin espacios ni caracteres especiales) listo para visualizarse localmente o desplegarse directamente en cualquier servidor web (Cloudflare Pages, Vercel, Netlify, GitHub Pages, Nginx, Apache o cPanel).

## Estructura del paquete

```text
turno-25-entrega/
├── index.html                                    # Sitio web principal (punto de entrada estándar)
├── assets/
│   ├── video/
│   │   └── turno-25-video-comercial.mp4          # Video comercial Full HD (1920x1080, H.264 + AAC)
│   ├── js/
│   │   ├── gsap.min.js                           # Motor de animaciones empaquetado localmente
│   │   └── ScrollTrigger.min.js                  # Animaciones sincronizadas con el scroll
│   └── brand/
│       ├── logo-turno-25-oficial.svg             # Logotipo oficial V5.5 en curvas (libre de licencia SIL OFL)
│       ├── logo-turno-25-oficial.png             # Logotipo oficial PNG transparente (2400x850 px)
│       ├── isotipo-turno-25.svg                  # Isotipo / icono Squircle [25] en vectores
│       ├── isotipo-turno-25.png                  # Isotipo PNG transparente (1024x1024 px)
│       ├── mascota-turno-25.svg                  # Mascota oficial «Turno» en vectores
│       ├── mascota-turno-25.png                  # Mascota oficial «Turno» en PNG transparente
│       └── ficha-pantones-turno-25.png           # Especificación cromática Pantone / CMYK / RGB / HEX
└── LEEME.md
```

## Cómo usar o publicar

1. **Vista rápida local:** Descomprime el archivo `.zip` y abre `index.html` en cualquier navegador moderno (Chrome, Safari, Edge, Firefox).
2. **Publicación en hosting:** Sube el contenido de la carpeta `turno-25-entrega/` a la raíz pública de tu servidor o arrastra la carpeta directamente a Cloudflare Pages / Netlify / Vercel.

## Especificación de marca (Diseño 5 · Variación V5.5)

- **Naranja Turno 25:** `#FF9900` · Pantone 1375 C (`RGB 255, 153, 0`)
- **Gris Pizarra Corporativo:** `#666666` · Pantone Cool Gray 10 C (`RGB 102, 102, 102`)
- **Tipografía:** *Plus Jakarta Sans* + *IBM Plex Mono* (Licencia abierta comercial **SIL Open Font License 1.1**; logotipo convertido a curvas vectoriales propias).
