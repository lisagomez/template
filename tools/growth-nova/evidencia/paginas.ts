/**
 * Las páginas estáticas de las capturas: cada inquilino con SU marca (colores, tipografía y nombre de su guía), y
 * solo datos ya calculados por el laboratorio. Sin scripts, sin recursos de terceros.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { estimaCanales, corta, type InquilinoGrowth } from '../dist/index.js';
import type { Corrida, Producto } from '../dist/laboratorio/index.js';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
const pesos = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function pagina(i: InquilinoGrowth, titulo: string, cuerpo: string): string {
  const k = i.marca.colores;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titulo)}</title><style>
  body{margin:0;background:${k.fondo};color:${k.texto};font-family:${i.marca.tipografia.cuerpo};font-size:15px;line-height:1.45}
  header{background:${k.inverso};color:${k.sobreInverso};padding:14px 28px;display:flex;justify-content:space-between;align-items:baseline}
  header b{font-family:${i.marca.tipografia.titulos};font-size:20px} header span{opacity:.8;font-size:13px}
  main{max-width:1180px;margin:0 auto;padding:20px 28px} h1{font-family:${i.marca.tipografia.titulos};font-size:24px;margin:6px 0 4px}
  h2{font-family:${i.marca.tipografia.titulos};font-size:17px;margin:18px 0 6px;color:${k.texto}} .sub{color:${k.textoSuave};margin:0 0 12px}
  .caja{background:${k.superficie};border:1px solid ${k.borde};border-radius:${i.marca.radio};padding:12px 16px;margin:8px 0}
  .acento{background:${k.acentoSuave};border-left:4px solid ${k.acento}} .marca{color:${k.acento};font-weight:600}
  table{border-collapse:collapse;width:100%;font-size:13px} th,td{border-bottom:1px solid ${k.borde};padding:6px 8px;text-align:left;vertical-align:top}
  th{color:${k.textoSuave};font-weight:600} .mono{font-family:${i.marca.tipografia.etiquetas};font-size:12px} .no{color:#9a3412} .si{color:#166534}
  .dos{display:grid;grid-template-columns:1fr 1fr;gap:16px} pre{white-space:pre-wrap;margin:0;font-family:inherit}
  </style></head><body><header><b>${esc(i.marca.nombre)}</b><span>${esc(i.marca.lema ?? '')} · laboratorio, nada se publica</span></header><main>${cuerpo}</main></body></html>`;
}

function estrategia(p: Producto): string {
  const letras = p.diagnostico.letras.map((l) => `<tr><td><b>${l.letra}</b> ${esc(l.nombre)}</td><td>${l.estado === 'hueco' ? '<span class="no">hueco</span>' : '<span class="si">con evidencia</span>'}</td><td>${l.hechos.length} hechos · ${l.casos.length} casos</td><td>${l.huecos.map((h) => esc(h.campo)).join(', ') || '—'}</td></tr>`).join('');
  const v = p.estrategia.verificacion;
  return pagina(p.inquilino, `Estrategia NOVA · ${p.inquilino.cliente.nombre}`, `<h1>Estrategia NOVA de ${esc(p.inquilino.cliente.nombre)}</h1><p class="sub">Con la marca de <span class="marca">${esc(p.inquilino.marca.nombre)}</span> · versión ${corta(p.estrategia.version)} · números ⊆ hechos: ${v.texto.ok ? '<span class="si">verificado</span>' : '<span class="no">bloqueado</span>'}</p>
  <div class="caja acento"><pre>${esc(p.estrategia.texto)}</pre></div><h2>Hipótesis con su experimento</h2><div class="caja"><pre>${esc(p.estrategia.textoHipotesis || 'Sin hipótesis: faltan datos.')}</pre></div>
  <h2>Diagnóstico NOVA</h2><table><tr><th>Letra</th><th>Estado</th><th>Evidencia</th><th>Huecos (siguiente pregunta)</th></tr>${letras}</table>`);
}

function posterior(c: Corrida, p: Producto): string {
  const antes = estimaCanales(p.posteriores ?? []);
  const despues = estimaCanales(c.ciclo.posteriores);
  const ic = (e: (typeof antes)[number]['conversion']) => (e.estado === 'medido' ? `${pct(e.media)} [${pct(e.intervalo90[0])}, ${pct(e.intervalo90[1])}]` : `no medido (${esc(e.motivo)})`);
  const filas = antes.map((a, k) => `<tr><td>${esc(a.canal)}</td><td>${ic(a.conversion)}</td><td>${ic(despues[k]!.conversion)}</td><td>${a.thetaMedia.toFixed(3)} → ${despues[k]!.thetaMedia.toFixed(3)}</td></tr>`).join('');
  const s1 = c.ciclo.decisiones[0]!;
  const rep = s1.antes.filas.map((f, k) => `<tr><td>${esc(f.canal)}</td><td>${pct(f.probMejor)}</td><td>${pesos(f.asignacionCentavos)}</td><td>${pct(s1.despues.filas[k]!.probMejor)}</td><td>${pesos(s1.despues.filas[k]!.asignacionCentavos)}</td></tr>`).join('');
  return pagina(p.inquilino, 'Posterior antes y después', `<h1>El posterior antes y después de un evento</h1><p class="sub">Conversión lead → cliente por canal (media y IC del 90 %): con los 90 días que contó la dueña y tras las cuatro semanas del ciclo.</p>
  <table><tr><th>Canal</th><th>Antes (90 días)</th><th>Después (ciclo)</th><th>θ clientes por mil pesos</th></tr>${filas}</table>
  <h2>La siguiente decisión cambia con la evidencia (semana 1: antes y después de sus eventos)</h2><table><tr><th>Canal</th><th>P(mejor) antes</th><th>Reparto antes</th><th>P(mejor) después</th><th>Reparto después</th></tr>${rep}</table>
  <div class="caja">${esc(s1.despues.porque)}</div>`);
}

function casos(c: Corrida, i: InquilinoGrowth): string {
  const par = (hueco: string) => { const k = c.turnos.findIndex((t) => t.hueco === hueco); return [c.turnos[k]!, c.turnos[k + 1]!] as const; };
  const lista = (t: (typeof c.turnos)[number]) => t.listaCasos.map((x) => `<div class="caja"><b>${esc(x.id)}</b> · ${esc(x.quien)}<br><span class="sub">${esc(x.impide)}</span></div>`).join('');
  const bloque = (hueco: string, titulo: string) => {
    const [a, d] = par(hueco);
    return `<h2>${esc(titulo)}</h2><p class="sub">Respuesta: «${esc(d.respuesta ?? '')}» · ${d.cambioDeCasos?.iguales ? 'los casos no se mueven' : `${d.cambioDeCasos?.nuevos.length ?? 0} caso(s) con contenido nuevo`}</p><div class="dos"><div><b>Antes (${a.casos})</b>${lista(a)}</div><div><b>Después (${d.casos})</b>${lista(d)}</div></div>`;
  };
  return pagina(i, 'Casos de uso antes y después', `<h1>Casos de uso que se rehacen con cada respuesta</h1><p class="sub">Cada caso cita una reunión o una respuesta; el verificador del analista comprueba que el literal está en su fuente.</p>${bloque('negocio.dolor', 'Una respuesta que trae un dolor nuevo')}${bloque('negocio.flujo', 'Una respuesta sin dolor')}`);
}

function opciones(c: Corrida, i: InquilinoGrowth): string {
  const p = c.eleccion!.presentacion;
  const esc_ = p.escenarios.map((e) => e.id);
  const filas = p.opciones.map((o) => `<tr><td><b>«${esc(o.id)}»</b><br>${esc(o.nombre)}</td>${esc_.map((e) => { const x = o.porEscenario.find((y) => y.escenario === e); return `<td>${x ? `${x.perdidaEquilibrio.toFixed(2)}<br><span class="mono">caja $${Math.round(x.perdidaCaja).toLocaleString('en-US')}</span>` : '—'}</td>`; }).join('')}<td>${esc(o.peor.escenario)}</td><td>${o.recomendable ? '<span class="si">sí</span>' : `<span class="no">no</span><br><span class="mono">${esc(o.porQueNo.slice(0, 2).join('; '))}</span>`}</td></tr>`).join('');
  const choques = p.escenarios.filter((e) => e.citas.length).map((e) => `<div class="caja"><b>${esc(e.id)}</b> · «${esc(e.citas.join(' / '))}»</div>`).join('');
  return pagina(i, 'Opciones de la elección', `<h1>Las opciones en todos los escenarios</h1><p class="sub">Pérdida de equilibrio y de caja por escenario; el peor siempre a la vista. Con los pesos de quien decide (${esc(Object.entries(p.pesos ?? {}).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', '))}); tope de caja $${(p.topeCajaPesos ?? 0).toLocaleString('en-US')}.</p>
  <h2>Choques del pre-mortem, con la cita que los origina</h2>${choques}<table><tr><th>Opción</th>${esc_.map((e) => `<th>${esc(e)}</th>`).join('')}<th>Peor</th><th>Recomendable</th></tr>${filas}</table>
  <div class="caja acento">Recomendación del motor: «${esc(p.recomendada ?? 'ninguna')}». Quien decide escogió «${esc(c.eleccion!.registro.opcion)}»: ${esc(c.eleccion!.registro.cita)} · huella ${esc(c.eleccion!.registro.huella)}</div>
  <div class="caja">Contraprueba de la falla plantada: sin el choque del revendedor, el motor recomienda «${esc(c.falla.sinChoque ?? 'ninguna')}».</div>`);
}

function cola(c: Corrida, i: InquilinoGrowth): string {
  const bloque = (inq: string) => {
    const q = c.colas[inq]!;
    const fila = (x: (typeof q.pendientes)[number]) => { const d = q.decisiones.find((y) => y.huella === x.huella); return `<tr><td>${esc(x.paso)}</td><td class="mono">${esc(x.regla)}</td><td class="mono">${corta(x.huella)}</td><td>${d ? `${d.accion === 'aprobar' ? '<span class="si">aprobada</span>' : '<span class="no">rechazada</span>'} por ${esc(d.persona)} · sin ejecutar` : 'pendiente · nada ejecutado'}</td></tr>`; };
    return `<h2>${esc(inq)}</h2><table><tr><th>Paso irreversible</th><th>Regla</th><th>Huella</th><th>Estado</th></tr>${q.pendientes.map(fila).join('')}</table>`;
  };
  return pagina(i, 'Cola HIL', `<h1>Cola de aprobaciones (HIL por Remote Control)</h1><p class="sub">Lo irreversible espera una aprobación humana sobre su huella exacta. Aprobar no es ejecutar: todo sigue en dry-run.</p>${bloque('turno-25')}${bloque('agencia-lumbre')}
  <div class="caja">Una huella ajena (${corta(c.hil.huellaAjena)}) se rechaza: ${esc(c.hil.ajenaRechazada)}. ¿Ejecutable con la huella aprobada? ${c.hil.ejecutableConLaHuella ? 'sí (y aun así en dry-run)' : 'no'}; ¿con otra huella? ${c.hil.ejecutableConOtra ? 'sí' : 'no'}.</div>`);
}

export function paginas(dir: string, c: Corrida, casa: Producto, pyme: Producto): void {
  const w = (n: string, h: string) => writeFileSync(join(dir, n), h);
  w('estrategia-turno-25.html', estrategia(casa));
  w('estrategia-agencia-lumbre.html', estrategia(pyme));
  w('posterior-antes-despues.html', posterior(c, pyme));
  w('casos-antes-despues.html', casos(c, pyme.inquilino));
  w('opciones-eleccion.html', opciones(c, pyme.inquilino));
  w('cola-hil.html', cola(c, c.mundo.casa));
}
