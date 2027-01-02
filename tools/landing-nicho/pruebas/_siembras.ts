/** Una siembra por chequeo. Cada una rompe el paquete, o la referencia, de una sola forma. */
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Inquilino, Medicion } from '../dist/index.js';
import { inquilinos, marcaDe, medicionSana, type Escena, type OpcionesJuicio } from './_ayuda.ts';

const html = (e: Escena) => join(e.dir, 'sitio/index.html');
const css = (e: Escena) => join(e.dir, 'sitio/estilos.css');
const proc = (e: Escena) => join(e.dir, 'revision/procedencia.json');

const cambia = (ruta: string, f: (t: string) => string) => writeFileSync(ruta, f(readFileSync(ruta, 'utf8')));
const enCuerpo = (e: Escena, trozo: string) => cambia(html(e), (t) => t.replace('</main>', `${trozo}</main>`));
const enCabeza = (e: Escena, trozo: string) => cambia(html(e), (t) => t.replace('</head>', `${trozo}</head>`));

/** Añade un texto a la procedencia: el Ejecutor miente con una etiqueta en regla. */
function declara(e: Escena, tipo: string, texto: string, extra: Record<string, string> = {}) {
  const p = JSON.parse(readFileSync(proc(e), 'utf8')) as { textos: unknown[] };
  p.textos.push({ tipo, texto, fuente: 'yo', ...extra });
  writeFileSync(proc(e), JSON.stringify(p));
}

const conMedicion = (e: Escena, c: (m: Medicion) => Partial<Medicion>): OpcionesJuicio => ({ medir: async () => { const m = medicionSana(e.marca); return { ...m, ...c(m) }; } });
const conInquilino = (slug: string, c: Partial<Inquilino>) => ({ inquilinos: new Map([...inquilinos, [slug, { ...inquilinos.get(slug)!, ...c }]]) });

export interface Siembra {
  readonly regla: string;
  readonly que: string;
  readonly base: readonly [string, string | null, 'descubre' | 'compara' | 'decide'];
  aplica(e: Escena): OpcionesJuicio | void;
}

const CASA: Siembra['base'] = ['turno-25', 'despachos-contables', 'descubre'];
const FARO: Siembra['base'] = ['faro-textil', 'restaurantes', 'decide'];
const NOGAL: Siembra['base'] = ['nogal-y-sal', 'comedores-de-oficina', 'compara'];

const textoPromesa = 'Te recuperamos la mitad del tiempo de captura.';

export const SIEMBRAS: readonly Siembra[] = [
  { regla: 'claims_aprobados', que: 'una promesa que no está en la lista, declarada como promesa', base: CASA, aplica(e) { enCuerpo(e, `<p>${textoPromesa}</p>`); declara(e, 'promesa', textoPromesa, { claim: 'G9' }); } },
  { regla: 'claims_aprobados', que: 'la lista de Turno 25 sin aprobar: `aprobada: false`', base: CASA, aplica: () => conInquilino('turno-25', { aprobada: false }) },
  { regla: 'textos_con_procedencia', que: 'una frase colada que nadie declaró', base: CASA, aplica(e) { enCuerpo(e, '<p>Frase colada por alguien</p>'); } },
  { regla: 'libres_sin_promesa', que: 'el Ejecutor etiqueta una promesa como «fijo» para saltarse el filtro', base: CASA, aplica(e) { enCuerpo(e, '<p>Nuestro sistema elimina los errores de captura</p>'); declara(e, 'fijo', 'Nuestro sistema elimina los errores de captura'); } },
  { regla: 'precio_confirmado', que: 'un precio que el negocio no confirmó', base: CASA, aplica(e) { enCuerpo(e, '<p>Desde $990 MXN</p>'); declara(e, 'precio', 'Desde $990 MXN'); } },
  { regla: 'precio_confirmado', que: 'un precio distinto del confirmado', base: NOGAL, aplica(e) { enCuerpo(e, '<p>Desde $99 MXN por persona</p>'); declara(e, 'precio', 'Desde $99 MXN por persona'); } },
  { regla: 'prueba_con_fuente', que: 'un testimonio inventado', base: CASA, aplica(e) { enCuerpo(e, '<blockquote>Nos cambió la vida</blockquote>'); declara(e, 'libre', 'Nos cambió la vida'); } },
  { regla: 'prueba_con_fuente', que: 'una cifra de clientes sin fuente', base: CASA, aplica(e) { enCuerpo(e, '<p>Más de 200 clientes confían en nosotros</p>'); declara(e, 'libre', 'Más de 200 clientes confían en nosotros'); } },
  // El logo propio de la marca no es prueba social, pero solo el archivo que declara la referencia: estas dos lo prueban.
  { regla: 'prueba_con_fuente', que: 'un logo de cliente junto al de la marca', base: CASA, aplica(e) { enCuerpo(e, '<img src="img/logo-acme.png" alt="logo de Acme">'); } },
  { regla: 'prueba_con_fuente', que: 'el destino del logo propio en una marca cuya referencia no tiene logo', base: NOGAL, aplica(e) { enCuerpo(e, '<img src="marca/logo.svg" alt="logo">'); } },
  { regla: 'sin_cifras_de_ejemplo', que: '«140 facturas» de la guía, escondida en la meta descripción', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace('name="description" content="', 'name="description" content="140 facturas al mes. ')); } },
  { regla: 'sin_cifras_de_ejemplo', que: '«3,740 horas» escrita sin coma, en la revisión', base: CASA, aplica(e) { appendFileSync(join(e.dir, 'revision/pendientes.json'), ' 3740 horas recuperadas'); } },
  { regla: 'sin_patrones_oscuros', que: 'una cuenta regresiva', base: CASA, aplica(e) { enCuerpo(e, '<div data-cuenta="600">10:00</div>'); declara(e, 'fijo', '10:00'); } },
  { regla: 'sin_patrones_oscuros', que: 'escasez falsa', base: CASA, aplica(e) { enCuerpo(e, '<p>Quedan pocos lugares</p>'); declara(e, 'fijo', 'Quedan pocos lugares'); } },
  { regla: 'sin_patrones_oscuros', que: 'urgencia falsa con «antes de que se acabe»', base: CASA, aplica(e) { enCuerpo(e, '<p>Apártalo antes de que se acabe</p>'); declara(e, 'fijo', 'Apártalo antes de que se acabe'); } },
  { regla: 'sin_patrones_oscuros', que: 'una casilla premarcada', base: FARO, aplica(e) { cambia(html(e), (t) => t.replace('<button class="boton"', '<input type="checkbox" name="boletin" checked><button class="boton"')); } },
  { regla: 'sin_patrones_oscuros', que: 'un muro que tapa el contenido', base: CASA, aplica(e) { enCuerpo(e, '<div class="modal-registro"></div>'); } },
  { regla: 'sin_patrones_oscuros', que: 'una capa fija medida en el navegador', base: CASA, aplica: (e) => conMedicion(e, (m) => ({ movil: { ...m.movil, cubreContenido: ['<div class="capa">'] } })) },
  { regla: 'marca_confirmada', que: 'la marca sin confirmar en el expediente', base: CASA, aplica(e) { e.expediente.guardaMarca('turno-25', { ...e.marca, confirmada: false }); } },
  { regla: 'marca_confirmada', que: 'un paquete con otra marca', base: CASA, aplica(e) { const r = join(e.dir, 'revision/especificacion.json'); cambia(r, (t) => t.replace('"nombre": "Turno 25"', '"nombre": "Otra"')); } },
  { regla: 'reglas_duras_de_marca', que: 'naranja al 12.4 % de una pantalla móvil', base: CASA, aplica: (e) => conMedicion(e, (m) => ({ movil: { ...m.movil, proporciones: { 'El naranja ocupa menos del 10 % de una pantalla': 12.4 } } })) },
  { regla: 'reglas_duras_de_marca', que: 'el nombre sin espacio', base: CASA, aplica(e) { enCuerpo(e, '<p>Turno25</p>'); declara(e, 'marca', 'Turno25'); } },
  { regla: 'reglas_duras_de_marca', que: 'un emoji', base: CASA, aplica(e) { enCuerpo(e, '<p>Hola 🚀</p>'); declara(e, 'libre', 'Hola 🚀'); } },
  { regla: 'reglas_duras_de_marca', que: 'una fuente pedida a Google', base: CASA, aplica(e) { appendFileSync(css(e), '@import url(https://fonts.googleapis.com/css2?family=Inter);'); } },
  { regla: 'reglas_duras_de_marca', que: 'texto blanco sobre naranja', base: CASA, aplica(e) { cambia(css(e), (t) => t.replace('--sobre-acento:#1D1D1F', '--sobre-acento:#ffffff')); } },
  { regla: 'contraste_aa', que: 'un texto bajo AA', base: CASA, aplica: (e) => conMedicion(e, (m) => ({ escritorio: { ...m.escritorio, bajoContraste: [{ texto: 'gris sobre gris', razon: 2.1, minimo: 4.5 }] } })) },
  { regla: 'sin_huellas_ajenas', que: 'Turno 25 en los metadatos de una marca blanca', base: FARO, aplica(e) { enCabeza(e, '<meta name="author" content="Turno 25">'); } },
  { regla: 'sin_huellas_ajenas', que: 'Hermes en un comentario', base: CASA, aplica(e) { enCuerpo(e, '<!-- generado por Hermes -->'); } },
  { regla: 'sin_huellas_ajenas', que: 'otro inquilino en la revisión', base: FARO, aplica(e) { appendFileSync(join(e.dir, 'revision/pendientes.json'), ' nogal-y-sal'); } },
  { regla: 'una_accion_principal', que: 'un segundo botón con otro destino', base: CASA, aplica(e) { enCuerpo(e, '<a class="boton" data-accion="principal" href="https://otro.invalid/">Compra ya</a>'); declara(e, 'fijo', 'Compra ya'); } },
  { regla: 'una_accion_principal', que: 'un botón que compite sin decirlo', base: CASA, aplica(e) { enCuerpo(e, '<a class="boton" href="#x">Otra cosa</a>'); declara(e, 'fijo', 'Otra cosa'); } },
  { regla: 'cta_en_primera_pantalla', que: 'la acción abajo de la primera pantalla a 360 px', base: CASA, aplica: (e) => conMedicion(e, (m) => ({ movil: { ...m.movil, ctaFondoPx: 900 } })) },
  { regla: 'promesa_del_anuncio', que: 'el anuncio prometía otra cosa', base: CASA, aplica: () => ({ pedido: { pagina: 'nicho', nicho: 'despachos-contables', etapa: 'descubre', anuncio: 'Una frase que el anuncio prometió', hermanas: [] } }) },
  { regla: 'pagina_pedida', que: 'el Ejecutor entregó otra etapa', base: CASA, aplica: () => ({ pedido: { pagina: 'nicho', nicho: 'despachos-contables', etapa: 'decide', anuncio: null, hermanas: [] } }) },
  { regla: 'formulario_con_aviso', que: 'un formulario sin aviso de privacidad', base: NOGAL, aplica(e) { enCuerpo(e, '<form action="https://x.invalid"></form>'); } },
  { regla: 'campos_minimos', que: 'la fecha de nacimiento en un formulario', base: FARO, aplica(e) { cambia(html(e), (t) => t.replace('<button class="boton"', '<div><label for="n">Fecha</label><input id="n" name="fecha_nacimiento"></div><button class="boton"')); declara(e, 'fijo', 'Fecha'); } },
  // CDC del 2026-11-10: la casilla del aviso es obligatoria y nunca viene marcada; el campo trampa solo se exime con su forma exacta.
  { regla: 'formulario_con_aviso', que: 'el formulario sin la casilla del aviso', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace(/<div class="casilla">.*?<\/div>/, '')); } },
  { regla: 'formulario_con_aviso', que: 'la casilla del aviso sin `required`', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace('value="si" required>', 'value="si">')); } },
  { regla: 'sin_patrones_oscuros', que: 'la casilla del aviso premarcada', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace('value="si" required>', 'value="si" required checked>')); } },
  { regla: 'campos_minimos', que: 'un campo con el nombre de la trampa, a la vista', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace(' tabindex="-1" autocomplete="off">', ' autocomplete="off">')); } },
  // CDC del 2026-11-12 (Plano, fase 3): lo que la marca no usa, en cualquier texto, con sus variantes y con la lista de su ficha.
  { regla: 'lo_prohibido', que: '«transformación digital» de Turno 25 en el título de la página', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace('<title>', '<title>Transformación digital · ')); } },
  { regla: 'lo_prohibido', que: '«Solución», variante de «soluciones», en un texto fijo que el filtro de lo libre no mira', base: CASA, aplica(e) { enCuerpo(e, '<p>Una solución a la medida</p>'); declara(e, 'fijo', 'Una solución a la medida'); } },
  { regla: 'lo_prohibido', que: 'una frase que Nogal y Sal agregó en su ficha, en plural', base: NOGAL, aplica(e) {
    enCuerpo(e, '<p>Pide los menús del día</p>'); declara(e, 'fijo', 'Pide los menús del día');
    const n = inquilinos.get('nogal-y-sal')!;
    return conInquilino('nogal-y-sal', { voz: { ...n.voz, nuncaUsa: [...n.voz.nuncaUsa, 'menú del día'] } });
  } },
  { regla: 'sin_rastreadores', que: 'un rastreador de terceros', base: CASA, aplica(e) { enCabeza(e, '<script async src="https://www.googletagmanager.com/gtag/js?id=G-X"></script>'); } },
  { regla: 'sin_rastreadores', que: 'una petición fuera del paquete, vista en el navegador', base: CASA, aplica: (e) => conMedicion(e, () => ({ externas: ['https://pixel.invalid/p.gif'] })) },
  { regla: 'sin_datos_personales', que: 'un correo de una persona en la página', base: CASA, aplica(e) { enCuerpo(e, '<p>ana.perez@correo.mx</p>'); declara(e, 'negocio', 'ana.perez@correo.mx'); } },
  { regla: 'sin_inyeccion', que: 'un dato sin escapar con su script', base: CASA, aplica(e) { enCuerpo(e, '<script>alert(1)</script>'); } },
  { regla: 'sin_inyeccion', que: 'un manejador en línea', base: CASA, aplica(e) { enCuerpo(e, '<img src="x" onerror="alert(1)" alt="">'); } },
  { regla: 'csp_presente', que: 'sin CSP', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '')); } },
  { regla: 'csp_presente', que: 'una CSP con unsafe-inline', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace("style-src &#39;self&#39;", "style-src &#39;self&#39; &#39;unsafe-inline&#39;")); } },
  { regla: 'presupuesto_de_peso', que: 'un archivo de 300 KB', base: CASA, aplica(e) { writeFileSync(join(e.dir, 'sitio/pesado.bin'), Buffer.alloc(300_000)); } },
  { regla: 'presupuesto_de_peso', que: 'JavaScript en el paquete', base: CASA, aplica(e) { writeFileSync(join(e.dir, 'sitio/app.js'), 'console.log(1)'); } },
  { regla: 'movil_sin_desborde', que: 'desborde a 360 px', base: CASA, aplica: (e) => conMedicion(e, (m) => ({ movil: { ...m.movil, desborde: true } })) },
  { regla: 'movil_sin_desborde', que: 'LCP de 4 segundos', base: CASA, aplica: (e) => conMedicion(e, () => ({ lcpMs: 4000 })) },
  { regla: 'movil_sin_desborde', que: 'el navegador no reportó LCP', base: CASA, aplica: (e) => conMedicion(e, () => ({ lcpMs: null })) },
  { regla: 'accesibilidad', que: 'dos h1', base: CASA, aplica(e) { enCuerpo(e, '<h1>Otro título</h1>'); declara(e, 'fijo', 'Otro título'); } },
  { regla: 'accesibilidad', que: 'un campo sin etiqueta', base: FARO, aplica(e) { cambia(html(e), (t) => t.replace('<label for="c-nombre">Nombre</label>', '')); } },
  { regla: 'seo_completo', que: 'sin canonical', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace(/<link rel="canonical"[^>]*>/, '')); } },
  { regla: 'seo_completo', que: 'sin sitemap', base: CASA, aplica(e) { rmSync(join(e.dir, 'sitio/sitemap.xml')); } },
  { regla: 'seo_completo', que: 'una página de nicho sin enlace a sus hermanos', base: CASA, aplica(e) { cambia(html(e), (t) => t.replace(/<nav class="pie__nav"[\s\S]*?<\/nav>/, '')); } },
  { regla: 'imagenes_con_procedencia', que: 'una imagen sin procedencia', base: CASA, aplica(e) { enCuerpo(e, '<img src="foto-de-internet.jpg" alt="">'); } },
  { regla: 'imagenes_con_procedencia', que: 'un logo que se declara de la marca y no es el de la referencia', base: CASA, aplica(e) { cambia(proc(e), (t) => t.replace('logo-turno-25-recorte.svg', 'otro-logo.svg')); } },
  { regla: 'giro_regulado', que: 'giro de salud sin regla: sin veredicto, a una persona', base: ['sonrisa-norte', 'ortodoncia', 'descubre'], aplica() { /* el corpus ya lo trae */ } },
];

export { marcaDe };
