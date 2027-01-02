# Design Systems

Sistemas de diseño y patrones visuales listos para usar en proyectos SaaS Factory.

## Estructura

Cada sistema tiene su propia carpeta con:
```
design-systems/
├── README.md
└── [nombre-sistema]/
    ├── [nombre-sistema].md   # Documentación técnica
    └── images/
        └── [referencia].png  # Capturas de referencia visual
```

## Sistemas Disponibles

| Sistema | Descripción | Estado |
|---------|-------------|--------|
| [Liquid Glass](./liquid-glass/) | Vidrio líquido con blur y animaciones fluidas | ✅ Completo |
| [Neumorphism](./neumorphism/) | Soft UI con sombras duales (raised/inset) | ✅ Completo |
| [Neobrutalism](./neobrutalism/) | Bordes duros, sombras sólidas, colores vibrantes | ✅ Completo |
| [Bento Grid](./bento-grid/) | Layout modular estilo Apple/bento box | ✅ Completo |
| [Gradient Mesh](./gradient-mesh/) | Fondos fluidos estilo Stripe/Linear/Vercel | ✅ Completo |
| [Turno 25](./turno-25/) | La marca de la casa, v2: la ficha oficial (`#FF9900`, `#666666`, Plus Jakarta Sans, logo V5.5) como tokens de fuente única, generados a shadcn, Tailwind y turno25.com; movimiento en dos registros (interfaz con el criterio de Emil, vitrina con patrones medidos), muestrario vivo en `/laboratorio-marca`, voz y revisores en `validate` | ✅ Completo, medido |

## Cómo Usar

Estos documentos son **referencias para Claude**. Indica qué sistema usar:

```
/website-3d con estilo liquid-glass
```

```
Crea un dashboard usando el design system neumorphism
```

---

*Parte del SaaS Factory V2 Design System.*
