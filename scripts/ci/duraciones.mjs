/**
 * Duraciones medidas de cada gate y de cada suite de tools/ (segundos), del log del job de la corrida verde
 * 45047019316 de gates.yml (2026-11-22, d199b790 + #352), con scripts/lib/log-ci.mjs. Las usa el reparto LPT y la
 * simulación de minutos por PR. Es una MEDICION fechada, no una fuente que se regenere: se vuelve a medir con
 * `node scripts/ci/simula.mjs --mide <log>` sobre una corrida más nueva y se reemplaza entera.
 */
export const CORRIDA = "45047019316";
export const PREPARACION_S = 50.1; // checkout, Node, apt (FFmpeg), npm ci
export const CIERRE_S = 3.4;
export const PREPARA_GATE_S = 82.5; // construir tools/ (prepara-gate), lo que cada trabajo de shards repite
export const GATES_S = {
  "typecheck": 123.2,
  "lint": 63.1,
  "build": 197.9,
  "verify:gobernanza": 8.9,
  "verifica:gates": 4.2,
  "verifica:generados": 3.5,
  "verifica:specs": 0.2,
  "revisa:readmes": 0.3,
  "revisa:memoria": 0.2,
  "revisa:interfaz": 0.2,
  "revisa:voz": 0.2,
  "regresion": 0.2,
  "audita:secretos": 51.5,
  "mide:contexto": 0.2,
  "verifica:routing": 0.2,
  "prueba:contabilidad": 0.2,
  "prueba:laboratorio": 0.7,
  "prueba:laboratorio-pymes": 1.6,
  "prueba:laboratorio-sgi": 0.4,
  "prueba:historial": 0.3,
  "prueba:ajustes": 0.3,
  "prueba:etiquetas": 12.4,
  "prueba:migraciones": 3.8,
  "prueba:trayectorias": 0.4,
  "verifica:trayectorias": 0.2,
  "verifica:inventario": 0.8,
  "verifica:marca-blanca": 0.2,
  "verifica:productos": 0.2,
  "verifica:enchufes": 0.4,
  "prueba:inventario": 0.4,
  "prueba:limpia-tmp": 0.4,
  "prueba:tools": 1339.3,
  "prueba:imprenta": 0.2,
  "audita:imprenta": 0.1,
  "audita:fugas": 4.8,
  "prueba:a2a": 0.6,
  "prueba:actualiza-a2a": 0.6,
  "prueba:analista": 1.1,
  "prueba:buzon": 78.2
};
export const SUITES_S = {
  "agora": 135.6,
  "asesor-ventas": 0.6,
  "banco-motores": 2.4,
  "bucle-voz": 4.4,
  "calendario": 31.6,
  "capa": 6.9,
  "clinica-dental": 35.4,
  "conocimiento": 5.6,
  "crecimiento-demostrado": 89.4,
  "dictado": 5.8,
  "documental": 5,
  "estratega-360": 23.2,
  "estudio-dashboards": 7.2,
  "etiquetas-gs1": 9.4,
  "extractor-documental": 15,
  "grafo-conocimiento": 4,
  "landing-nicho": 328,
  "oraculo-empresarial": 40.1,
  "plano-mcp": 5.8,
  "plano-video": 12.3,
  "plataforma": 21.8,
  "pymes-marketing": 1.6,
  "reel": 0.4,
  "sala-a2a": 37.4,
  "sistema-integrado": 0.6,
  "soporte-sap": 431.5,
  "trio": 44.6,
  "ventas-whatsapp": 31.9,
  "voz": 1.6
};
