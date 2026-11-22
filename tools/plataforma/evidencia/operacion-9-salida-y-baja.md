## Simulacro · salida de Cloudflare (mismo release.json, dos plataformas)

- t-golfo @ release 1.7.0 (release.json c0e876ee6ed4): 5/5 preguntas con los mismos resultados y el mismo orden en D1 (borde emulado) y en SQLite (Node, fuera de Cloudflare)
- t-centro @ release 1.7.0 (release.json c0e876ee6ed4): 5/5 preguntas con los mismos resultados y el mismo orden en D1 (borde emulado) y en SQLite (Node, fuera de Cloudflare)

## Simulacro · baja de un tenant (efímero, sintético)

- alta e instalación por su sync: aplicado 1.7.1
- exportación: <lab>/exportaciones/t-efimero.tgz · 0.6 MB · sha256 93c5897c9fac2093 · LEEME.txt, datos-csv, doradas.json, historial-sync, oraculo.sqlite, tableros-json
- borrado de punta a punta: <lab>/tenants/t-efimero (3405 archivos) · disco del tenant existe: false
- se conserva: bitácora (1 filas, append-only) y la fila del tenant con su baja · un token vivo del tenant ahora: tenant_de_baja
- constancia: <lab>/exportaciones/t-efimero-constancia.json (sha256 5008c9fe1e9d1891)
