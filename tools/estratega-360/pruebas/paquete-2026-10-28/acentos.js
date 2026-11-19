/* Ortografia del texto visible: el codigo y los datos viven sin acentos (identificadores, llaves, CSV de prueba);
   lo que la persona lee pasa por aqui. Solo toca nodos de texto y algunos atributos de lectura, nunca valores
   de formularios, especificaciones ni identificadores (las palabras unidas por _ o - se respetan). */
(function () {
  'use strict';
  const FRASES = [
    ['quien tiene que, quien cobra que y quien responde por que', 'quién tiene qué, quién cobra qué y quién responde por qué'],
    ['¿Que ', '¿Qué '], ['¿Cuanto', '¿Cuánto'], ['¿Cuantas', '¿Cuántas'], ['¿Como', '¿Cómo'], ['Preguntale', 'Pregúntale'],
    ['Como trabaja', 'Cómo trabaja'], ['Como se ', 'Cómo se '], ['Como entra', 'Cómo entra'], ['Donde rinde', 'Dónde rinde'],
    ['Lo que entendi', 'Lo que entendí'], ['No lo se.', 'No lo sé.'], ['No se que', 'No sé qué'], ['estas viendo', 'estás viendo'],
    ['no esta en', 'no está en'], ['Cuanto vale', 'Cuánto vale'], ['cuanto vale', 'cuánto vale'], ['Cuanto pregunta', 'Cuánto pregunta'], ['cuanto pregunta', 'cuánto pregunta'],
    ['A quien danamos', 'A quién dañamos'], ['Quien nos ataca', 'Quién nos ataca'], ['en que areas', 'en qué áreas'], ['que pesa mas', 'qué pesa más'],
    ['que pones', 'qué pones'], ['Que trae', 'Qué trae'], ['a que metrica', 'a qué métrica'], ['Para quien', 'Para quién'], ['Para que', 'Para qué'],
    ['Que pasa', 'Qué pasa'], ['quien esta desequilibrado', 'quién está desequilibrado'], ['y cuanto en', 'y cuánto en'], ['¿Que pasa', '¿Qué pasa'], ['que preguntar', 'qué preguntar'], ['Pidela', 'Pídela'], ['muevelo', 'muévelo'], ['mira el', 'mira el'],
    ['Sin alertas: su', 'Sin alertas: su'], ['Dra. ', 'Dra. ']
  ];
  const PAL = {
    ano: 'año', anos: 'años', terminos: 'términos', termino: 'término', dias: 'días', mas: 'más', tambien: 'también', despues: 'después', ademas: 'además',
    aqui: 'aquí', asi: 'así', segun: 'según', atras: 'atrás', ahi: 'ahí', via: 'vía', ningun: 'ningún', algun: 'algún', comun: 'común', pais: 'país',
    ultimo: 'último', ultima: 'última', ultimos: 'últimos', unico: 'único', unica: 'única', minimo: 'mínimo', minima: 'mínima', maximo: 'máximo', maxima: 'máxima', maximos: 'máximos',
    numero: 'número', metrica: 'métrica', metricas: 'métricas', analisis: 'análisis', economia: 'economía', logistica: 'logística', clinica: 'clínica', clinicas: 'clínicas',
    medico: 'médico', medicos: 'médicos', vehiculo: 'vehículo', vehiculos: 'vehículos', nucleo: 'núcleo', indice: 'índice', credito: 'crédito', pagina: 'página',
    linea: 'línea', lineas: 'líneas', tecnico: 'técnico', tecnica: 'técnica', electronica: 'electrónica', electronico: 'electrónico', fisica: 'física', fisicas: 'físicas',
    juridica: 'jurídica', publico: 'público', politica: 'política', regimen: 'régimen', codigo: 'código', metodos: 'métodos', metodo: 'método', area: 'área', areas: 'áreas',
    automatico: 'automático', automatica: 'automática', compania: 'compañía', espanol: 'español', diseno: 'diseño', pequeno: 'pequeño', duena: 'dueña', dueno: 'dueño',
    duenos: 'dueños', acompanamiento: 'acompañamiento', acompanar: 'acompañar', tamano: 'tamaño', fabrica: 'fábrica', diagnostico: 'diagnóstico', semantica: 'semántica',
    semantico: 'semántico', grafica: 'gráfica', graficas: 'gráficas', logica: 'lógica', exito: 'éxito', tecnologia: 'tecnología', camaras: 'cámaras', desempeno: 'desempeño',
    organico: 'orgánico', catalogo: 'catálogo', hipotesis: 'hipótesis', estan: 'están', tocaria: 'tocaría', cobraria: 'cobraría', quedaria: 'quedaría', gustaria: 'gustaría',
    podria: 'podría', nomina: 'nómina', perdidas: 'pérdidas', perdida: 'pérdida', categoria: 'categoría', dano: 'daño', danamos: 'dañamos', interes: 'interés',
    sofia: 'Sofía', andres: 'Andrés', perez: 'Pérez', mexico: 'México', region: 'región', basico: 'básico', basica: 'básica', unicamente: 'únicamente', rapido: 'rápido',
    facil: 'fácil', util: 'útil', dificil: 'difícil', estrategico: 'estratégico', estrategica: 'estratégica', periodico: 'periódico', historico: 'histórico', tipico: 'típico',
    aleatorio: 'aleatorio', telefono: 'teléfono', proximo: 'próximo', proxima: 'próxima', paginas: 'páginas', notarial: 'notarial', limite: 'límite', limites: 'límites',
    titulo: 'título', titulos: 'títulos', capitulo: 'capítulo', articulo: 'artículo', articulos: 'artículos', calculo: 'cálculo', calcula: 'calcula', publica: 'publica',
    parametros: 'parámetros', parametro: 'parámetro', supuesto: 'supuesto', ambito: 'ámbito', credibilidad: 'credibilidad', critica: 'crítica', critico: 'crítico',
    unicos: 'únicos', especifica: 'específica', especificas: 'específicas', especifico: 'específico', especificos: 'específicos', dinamica: 'dinámica', practica: 'práctica',
    proposito: 'propósito', clausula: 'cláusula', clausulas: 'cláusulas', organo: 'órgano', valido: 'válido', valida: 'valida', invalido: 'inválido', invalida: 'inválida',
    vigencia: 'vigencia', guia: 'guía', rapida: 'rápida', relampago: 'relámpago', dolar: 'dólar', minimos: 'mínimos', centimos: 'céntimos', escenario: 'escenario',
    debil: 'débil', habil: 'hábil', moviles: 'móviles', movil: 'móvil', energia: 'energía', garantia: 'garantía', tematica: 'temática', publicos: 'públicos',
    juridico: 'jurídico', aereo: 'aéreo', biologico: 'biológico', genetico: 'genético', quimico: 'químico', farmaceutico: 'farmacéutico', laboratorios: 'laboratorios',
    estadistica: 'estadística', estadisticas: 'estadísticas', matematica: 'matemática', academico: 'académico', etica: 'ética', etico: 'ético', politicas: 'políticas',
    rapidos: 'rápidos', mecanica: 'mecánica', mecanico: 'mecánico', practicas: 'prácticas', unidades: 'unidades', tecnicos: 'técnicos', electronicos: 'electrónicos',
    polizas: 'pólizas', poliza: 'póliza', buzon: 'buzón', idem: 'ídem', interprete: 'intérprete', almacen: 'almacén', asesoria: 'asesoría', autonomia: 'autonomía', demas: 'demás', lexico: 'léxico',
    maquina: 'máquina', maquinas: 'máquinas', mayoria: 'mayoría', modulo: 'módulo', modulos: 'módulos', pequena: 'pequeña', razon: 'razón', regalia: 'regalía', lider: 'líder',
    clinico: 'clínico', clinicos: 'clínicos', heroe: 'héroe', economicos: 'económicos', economico: 'económico', economica: 'económica', economicas: 'económicas', analitica: 'analítica', basicos: 'básicos'
  };
  const DIACRITICAS = new Set(['sofia', 'andres', 'perez', 'mexico']);
  const reFrase = FRASES.map(([a, b]) => [new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), b]);
  const rePal = new RegExp('(?<![\\p{L}\\d_\\-/.])(' + Object.keys(PAL).join('|') + ')(?![\\p{L}\\d_\\-])', 'giu');
  const reCion = /(?<![\p{L}\d_\-/.])(\p{L}+?)([cs])ion(?![\p{L}\d_\-])/gu;
  function capital(src, out) { return src[0] === src[0].toUpperCase() && src[0] !== src[0].toLowerCase() ? out[0].toUpperCase() + out.slice(1) : out; }
  function texto(s) {
    if (!s || !/[a-z]/i.test(s)) return s;
    let t = s;
    reFrase.forEach(([re, b]) => { t = t.replace(re, b); });
    t = t.replace(reCion, (m, raiz, cs) => (/[A-Z]{2}/.test(raiz) ? m : raiz + cs + 'ión'));
    t = t.replace(rePal, (m) => { const k = m.toLowerCase(); const v = PAL[k]; if (!v) return m; if (m === m.toUpperCase() && m.length > 1) return v.toUpperCase(); return DIACRITICAS.has(k) ? v : capital(m, v); });
    return t;
  }
  const NO = new Set(['PRE', 'CODE', 'TEXTAREA', 'INPUT', 'SCRIPT', 'STYLE', 'OPTION']);
  function aplica(raiz) {
    if (!raiz) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => { for (let p = n.parentNode; p && p !== raiz.parentNode; p = p.parentNode) { if (p.nodeType === 1 && (NO.has(p.tagName) || (p.classList && (p.classList.contains('msj') || p.classList.contains('crudo'))))) return NodeFilter.FILTER_REJECT; } return NodeFilter.FILTER_ACCEPT; } });
    const nodos = []; while (w.nextNode()) nodos.push(w.currentNode);
    nodos.forEach((n) => { const v = texto(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
    if (raiz.querySelectorAll) raiz.querySelectorAll('[placeholder],[aria-label],[title]').forEach((el) => ['placeholder', 'aria-label', 'title'].forEach((a) => { const v = el.getAttribute(a); if (v) { const t = texto(v); if (t !== v) el.setAttribute(a, t); } }));
  }
  let obs = null;
  function observa(raiz) {
    aplica(raiz);
    obs = new MutationObserver((ms) => {
      obs.disconnect();
      ms.forEach((m) => { if (m.type === 'characterData') aplica(m.target.parentNode); else m.addedNodes.forEach((n) => (n.nodeType === 1 ? aplica(n) : n.nodeType === 3 && n.parentNode ? aplica(n.parentNode) : null)); });
      obs.observe(raiz, { childList: true, subtree: true, characterData: true });
    });
    obs.observe(raiz, { childList: true, subtree: true, characterData: true });
  }
  globalThis.Acentos = { texto, aplica, observa };
})();
