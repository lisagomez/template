// ALTO: ARTEFACTO AUTOGENERADO por scripts/marca/genera.mjs desde .claude/design-systems/turno-25/tokens.json. No lo edites: cambia los tokens y corre `npm run marca:genera`.

/** La marca Turno 25 para el código TS y para `tailwind.config.ts`. Los colores de tema van por CSS (`marca.generada.css`). */
export const MARCA = {
  "version": "2.0.0",
  "tipografia": {
    "sans": [
      "Plus Jakarta Sans",
      "ui-sans-serif",
      "system-ui",
      "-apple-system",
      "Segoe UI",
      "sans-serif"
    ],
    "mono": [
      "IBM Plex Mono",
      "ui-monospace",
      "SF Mono",
      "Menlo",
      "monospace"
    ],
    "tamanos": {
      "xs": "12px",
      "sm": "14px",
      "md": "16px",
      "lg": "18px",
      "xl": "22px",
      "2xl": "28px",
      "3xl": "36px",
      "4xl": "48px",
      "5xl": "64px",
      "6xl": "96px"
    }
  },
  "movimiento": {
    "curvas": {
      "salida": "cubic-bezier(.23,1,.32,1)",
      "entrada-salida": "cubic-bezier(.77,0,.175,1)",
      "color": "ease",
      "lineal": "linear"
    },
    "duraciones": {
      "rapida": "160ms",
      "base": "200ms",
      "lenta": "250ms"
    },
    "vitrina": {
      "curvas": {
        "resorte": "cubic-bezier(.2,1.4,.4,1)",
        "respiracion": "cubic-bezier(.37,0,.63,1)"
      },
      "duraciones": {
        "digito": "450ms",
        "revelado": "600ms",
        "sello": "600ms",
        "entrada": "700ms",
        "destello": "1200ms",
        "inercia": "1000ms",
        "escena": "1800ms",
        "respiracion": "2400ms",
        "latido": "5500ms",
        "brillo": "16s",
        "carril": "32s",
        "deriva": "140s"
      },
      "escalon": "45ms",
      "distancias": {
        "entrada": "8px",
        "revelado": "24px",
        "digito": "-40%"
      },
      "desenfoque": {
        "palabra": "6px",
        "cristal": "20px",
        "velo": "14px"
      },
      "escalas": {
        "sello": "1.4",
        "pulso": "1.6"
      },
      "destello-veces": 2,
      "tope-bucles": 3
    }
  },
  "radio": {
    "xs": "4px",
    "sm": "6px",
    "md": "8px",
    "lg": "12px",
    "xl": "16px",
    "2xl": "24px",
    "3xl": "28px",
    "pill": "999px"
  },
  "paleta": {
    "naranja": {
      "50": "#FFF7EB",
      "100": "#FFE6C1",
      "200": "#FFD596",
      "300": "#FFB340",
      "400": "#FFA62A",
      "500": "#FF9900",
      "600": "#E68700",
      "700": "#D97800",
      "800": "#A65100",
      "900": "#733F1C"
    },
    "pizarra": {
      "500": "#666666"
    },
    "gris": {
      "0": "#FFFFFF",
      "50": "#F5F5F7",
      "100": "#ECECF0",
      "200": "#E4E4E9",
      "300": "#D2D2D7",
      "400": "#A6A6B0",
      "450": "#8E8E96",
      "500": "#76767F",
      "600": "#5E5E66",
      "700": "#484852",
      "800": "#323238",
      "850": "#202024",
      "900": "#1D1D1F",
      "950": "#161618"
    },
    "exito": {
      "50": "#E8F6EE",
      "500": "#1F9D55",
      "700": "#15703C"
    },
    "aviso": {
      "50": "#FEF8E1",
      "500": "#E0B000",
      "700": "#735800"
    },
    "error": {
      "50": "#FCEBEA",
      "500": "#D63A2F",
      "600": "#C8332A",
      "700": "#9E241D"
    },
    "info": {
      "50": "#EAF1FC",
      "500": "#2F6FDB",
      "700": "#1F4FA3"
    },
    "turnito": {
      "sombra": "#18181B",
      "cuerpo": "#27272A",
      "antena": "#3A3D45",
      "detalle": "#52525B",
      "pantalla": "#F4F5F8"
    }
  }
} as const;
