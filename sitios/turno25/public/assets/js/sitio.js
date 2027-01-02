{
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  // Colores, curvas y duraciones salen de los tokens (/assets/css/marca.generada.css, generado): aquí no hay ninguno
  // suelto. GSAP recibe las mismas curvas que el CSS por CustomEase, de la misma versión (3.13.0).
  const raizCss = getComputedStyle(document.documentElement);
  const tok = n => raizCss.getPropertyValue(n).trim();
  const seg = n => parseFloat(tok(n)) / (tok(n).endsWith('ms') ? 1000 : 1);
  const curva = (nombre, variable) => CustomEase.create(nombre, tok(variable).replace(/^cubic-bezier\(|\)$/g, ''));
  const SALIDA = curva('t25Salida', '--t25-ease-salida');
  const ENTRA_SALE = curva('t25EntradaSalida', '--t25-ease-entrada-salida');
  const RESPIRA = curva('t25Respiracion', '--t25-vitrina-ease-respiracion');
  const RESORTE = curva('t25Resorte', '--t25-vitrina-ease-resorte');
  // Con JS, lo que entra una sola vez al verse (cifras, sello) arranca oculto; sin JS se ve desde el principio.
  document.documentElement.setAttribute('data-v-js', '');
  const C = {
    or: tok('--or'), orSoft: tok('--or-soft'), slate: tok('--slate'), line: tok('--line'), lineStrong: tok('--line-strong'),
    white: tok('--white'), trazo: tok('--dark-trazo'), pin: tok('--dark-muted'),
  };

  // Bucles (movimiento que se repite solo): cada uno se registra con su elemento. Fuera de pantalla se pausa, y el
  // botón de pausa los para todos (WCAG 2.2.2). `data-bucle-activo` dice si corre: lo lee la medición del tope.
  const bucles = new Map();
  const pausaGlobal = () => document.documentElement.hasAttribute('data-v-pausa');
  const aplica = el => {
    const b = bucles.get(el);
    const activo = b.visible && !pausaGlobal();
    b.tweens.forEach(t => (activo ? t.resume() : t.pause()));
    el.classList.toggle('v-fuera', !b.visible);
    el.dataset.bucleActivo = String(activo);
  };
  const vista = new IntersectionObserver(es => es.forEach(e => {
    const b = bucles.get(e.target);
    if (b) { b.visible = e.isIntersecting; aplica(e.target); }
  }));
  const registra = (el, tweens = []) => {
    if (!el) return;
    bucles.set(el, { tweens, visible: true });
    aplica(el);
    vista.observe(el);
  };

  // Procesador central en el Hero construido con la geometría exacta Squircle G² y vectores V5.5
  const NS = 'http://www.w3.org/2000/svg';
  const CX = innerWidth < 860 ? 800 : 1190;
  const CY = innerWidth < 860 ? 210 : 445;
  const S = 176;
  const mk = (t, a, p) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    p && p.append(e);
    return e;
  };
  const R = gsap.utils.random;
  const base = $('.c-base'), glowG = $('.c-glow'), vias = $('.c-vias'), chips = $('.c-chips'), mainG = $('.c-main'), parts = $('.c-parts');
  const traces = [];

  [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy]) => {
    const n = dx ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const off = -S/2 + 20 + i*(S-40)/(n-1), px = dx, py = dy;
      let x = CX + (dx ? dx*(S/2 + 14) : off), y = CY + (dy ? dy*(S/2 + 14) : off);
      const pts = [[x,y]];
      const l1 = R(24,140), side = i < n/2 ? -1 : 1, l2 = R(14,88), l3 = R(300,900);
      x += px*l1; y += py*l1; pts.push([x,y]);
      x += px*l2 + (dy ? side*l2 : 0); y += py*l2 + (dx ? side*l2 : 0); pts.push([x,y]);
      if (Math.random() < 0.5) {
        const l5 = R(40,150); x += px*l5; y += py*l5; pts.push([x,y]);
        const l4 = R(12,58); x += px*l4 + (dy ? -side*l4 : 0); y += py*l4 + (dx ? -side*l4 : 0); pts.push([x,y]);
      }
      x += px*l3; y += py*l3; pts.push([x,y]);
      const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');
      mk('path', {d, fill:'none', stroke:C.line, 'stroke-width':2.1, 'stroke-linejoin':'round'}, base);
      const mid = pts[2];
      traces.push({d, mid});
      mk('circle', {cx:mid[0], cy:mid[1], r:4.5, fill:C.white, stroke:C.lineStrong, 'stroke-width':2, class:'via'}, vias);
    }
  });

  // Nodos satélite estilo tarjeta elevada con la pestaña naranja de la marca
  for (let k = 0; k < 7; k++) {
    const a = R(0, Math.PI*2), r = R(290, 590), x = CX + Math.cos(a)*r, y = CY + Math.sin(a)*r*0.74, w = R(46, 82), h = R(34, 54);
    const g = mk('g', {class:'mini'}, chips);
    mk('rect', {x:x-w/2, y:y-h/2, width:w, height:h, rx:10, fill:C.white, stroke:C.pin, 'stroke-width':1.6}, g);
    mk('path', {d:`M${x-w/2},${y-h/2+10} a10,10 0 0 1 10,-10 h${w*0.32} v${h*0.26} a5,5 0 0 1 -5,5 h${-w*0.32-5} z`, fill:C.or}, g);
    for (let j = 0; j < 4; j++) {
      mk('rect', {x:x-w/2+9+j*(w-18)/3-2, y:y+h/2+1, width:4, height:6, rx:1, fill:C.pin}, g);
      mk('rect', {x:x-w/2+9+j*(w-18)/3-2, y:y-h/2-7, width:4, height:6, rx:1, fill:C.pin}, g);
    }
  }

  // Chip central: Isotipo Oficial Squircle G² V5.5 con pines de precisión en Gris Pizarra
  mk('circle', {cx:CX, cy:CY, r:S*1.35, fill:'url(#halo)', class:'halo'}, mainG);
  for (let i = 0; i < 7; i++) {
    const o = -S/2 + 30 + i*(S-60)/6;
    [[o,-S/2-12,6,11],[o,S/2+1,6,11],[-S/2-12,o,11,6],[S/2+1,o,11,6]].forEach(([a,b,w,h]) =>
      mk('rect', {x:CX+a-(w===6?3:0), y:CY+b-(h===6?3:0), width:w, height:h, rx:2, fill:C.trazo}, mainG)
    );
  }
  mk('rect', {x:CX-S/2-3, y:CY-S/2-3, width:S+6, height:S+6, rx:52, fill:'none', stroke:C.or, 'stroke-width':2.2, opacity:0.45, class:'edge', filter:'url(#cglow)'}, mainG);
  const chipWrap = mk('g', {filter:'url(#chipShadow)'}, mainG);
  mk('use', {href:'#isotipo-v55', x:CX-S/2, y:CY-S/2, width:S, height:S}, chipWrap);

  // Partículas de datos
  for (let k = 0; k < 64; k++) {
    mk('circle', {cx:CX, cy:CY, r:R(1.2, 2.8), fill:k%3 ? C.or : C.slate, opacity:0, class:'pt'}, parts);
  }

  // Animación tipográfica del título por palabra preservando <em> y <span>
  const h1 = $('.hero h1');
  h1.querySelectorAll('em, .sl').forEach(e => {
    const cls = ` class="${e.className || 'v-asienta'}"`;
    const tag = e.tagName.toLowerCase();
    e.outerHTML = e.textContent.split(' ').map(w => `<${tag}${cls}>${w}</${tag}>`).join(' ');
  });
  h1.innerHTML = h1.innerHTML.split(/ (?![^<]*>)/).map(w => '<span class="w"><span>' + w + '</span></span>').join(' ');
  // La entrada del titular es CSS (vitrina.css: v-titular y v-asienta): corre fuera del hilo principal mientras la
  // página carga y arma el circuito. Aquí solo se numera cada palabra para su escalón.
  h1.querySelectorAll('.w').forEach((w, i) => {
    w.firstElementChild.style.setProperty('--v-i', i);
    const asienta = w.querySelector('.v-asienta');
    if (asienta) asienta.style.setProperty('--v-i', i);
  });

  const mm = gsap.matchMedia();
  mm.add({ok: '(prefers-reduced-motion: no-preference)'}, () => {
    gsap.fromTo('.cz1', {scale:2.0, opacity:0, svgOrigin:CX+' '+CY}, {scale:1, opacity:1, svgOrigin:CX+' '+CY, duration:seg('--t25-vitrina-dur-escena'), ease:SALIDA});

    // El circuito vivo del hero es UN bucle ambiental (cuenta uno para el tope): sus piezas se pausan juntas.
    const circuito = [];
    gsap.set(['.cz2','.cz3','.halo'], {svgOrigin:CX+' '+CY});
    circuito.push(gsap.to('.cz3', {scale:1.05, duration:seg('--t25-vitrina-dur-latido'), yoyo:true, repeat:-1, ease:RESPIRA}));
    gsap.to('.cz2', {scale:1.75, ease:'none', scrollTrigger:{trigger:'.hero', start:'top top', end:'bottom top', scrub:true}});

    traces.forEach(tr => {
      const p = mk('path', {d:tr.d, fill:'none', stroke:C.or, 'stroke-width':2.8, 'stroke-linecap':'round'}, glowG);
      const L = p.getTotalLength(), len = R(50,115), out = Math.random() < 0.72;
      p.setAttribute('stroke-dasharray', len + ' ' + (L + len));
      circuito.push(gsap.fromTo(p, {strokeDashoffset: out ? len : -L}, {strokeDashoffset: out ? -L : len, duration: L/R(270,430), ease:'none', repeat:-1, repeatDelay:R(0.4,3.4), delay:R(0,3.6)}));
    });

    circuito.push(
      gsap.to('.via', {stroke:C.or, fill:C.orSoft, duration:seg('--t25-dur-lenta'), stagger:{each:0.35, from:'random', repeat:-1, yoyo:true, repeatDelay:3.8}}),
      gsap.fromTo('.edge', {opacity:0.2}, {opacity:0.85, duration:seg('--t25-vitrina-dur-respiracion'), yoyo:true, repeat:-1, ease:RESPIRA}),
      gsap.fromTo('.halo', {opacity:0.55, scale:0.9}, {opacity:1, scale:1.12, duration:seg('--t25-vitrina-dur-respiracion'), yoyo:true, repeat:-1, ease:RESPIRA}),
      gsap.to('.mini', {y:-4, duration:seg('--t25-vitrina-dur-respiracion'), stagger:{each:0.35, from:'random', repeat:-1, yoyo:true}, ease:RESPIRA}),
    );

    $$('.pt').forEach(c => {
      const a = R(0, Math.PI*2), r1 = R(650, 1050), dur = R(3.2, 6.8);
      // Las partículas arrancan despacio y aceleran al alejarse (entrada-salida; el final ya va sin opacidad): es
      // movimiento ambiental, no la respuesta a una acción, que es donde Emil prohíbe empezar lento.
      circuito.push(gsap.timeline({repeat:-1, delay:R(0, 5.5)})
        .fromTo(c, {attr:{cx:CX+Math.cos(a)*S*0.58, cy:CY+Math.sin(a)*S*0.58}, opacity:0}, {attr:{cx:CX+Math.cos(a)*r1, cy:CY+Math.sin(a)*r1}, duration:dur, ease:ENTRA_SALE})
        .to(c, {opacity:R(0.35, 0.75), duration:dur*0.3, ease:SALIDA}, 0)
        .to(c, {opacity:0, duration:dur*0.3}, dur*0.7));
    });
    registra($('.hero'), circuito);

    // Cinta reactiva a la velocidad del scroll
    const mq = gsap.to('.track', {xPercent:-50, duration:seg('--t25-vitrina-dur-carril'), ease:'none', repeat:-1});
    registra($('.marq'), [mq]);
    ScrollTrigger.create({
      onUpdate: self => {
        const v = gsap.utils.clamp(-5, 5, self.getVelocity()/320);
        gsap.to(mq, {timeScale: v < 0 ? -1 + v : 1 + v, duration:seg('--t25-dur-base'), overwrite:true});
        gsap.to(mq, {timeScale: self.direction < 0 ? -1 : 1, duration:seg('--t25-vitrina-dur-inercia'), delay:seg('--t25-dur-lenta')});
      }
    });

    // Barra inteligente al hacer scroll
    ScrollTrigger.create({
      start: 90,
      onUpdate: s => gsap.to('.bar', {yPercent: s.direction > 0 ? -100 : 0, duration:seg('--t25-dur-lenta'), ease:SALIDA, overwrite:true})
    });

    // Brillo de borde de la tarjeta del cierre: bucle de CSS (vitrina.css), que también se pausa fuera de pantalla.
    registra($('.diag-card.v-bucle'));

    // Recorrido horizontal fijado con ScrollTrigger
    const rail = $('.rail'), ci = $('.ci'), pi = $('.prog i');
    const dist = () => Math.max(0, rail.scrollWidth - $('.rv').clientWidth);
    gsap.to(rail, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.jr',
        start: 'top top',
        end: () => '+=' + (dist() + innerHeight * 0.6),
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: s => {
          const k = Math.min(4, Math.floor(s.progress * 5));
          ci.textContent = '0' + (k + 1);
          gsap.set(pi, {scaleX: 0.2 + s.progress * 0.8});
        }
      }
    });
    gsap.from('.step', {opacity:0.3, scale:0.95, stagger:0.1, scrollTrigger:{trigger:'.jr', start:'top 72%', end:'top top', scrub:true}});

    // Tarjetas 3D de industrias con expansión de pestaña naranja. Sigue al puntero, así que solo con puntero fino, y
    // vuelve con el resorte de la vitrina, que se puede interrumpir: es el caso de Emil para los resortes.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.ind').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left)/r.width - 0.5, y = (e.clientY - r.top)/r.height - 0.5;
        gsap.to(c, {rotationY:x*9, rotationX:-y*9, transformPerspective:750, duration:seg('--t25-dur-lenta'), '--s':1.45});
        gsap.to(c.querySelector('svg'), {x:x*9, y:y*9, color:C.or, duration:seg('--t25-dur-lenta')});
      });
      c.addEventListener('pointerleave', () => {
        gsap.to(c, {rotationY:0, rotationX:0, '--s':1, duration:seg('--t25-vitrina-dur-revelado'), ease:RESORTE});
        gsap.to(c.querySelector('svg'), {x:0, y:0, color:C.slate, duration:seg('--t25-vitrina-dur-revelado'), ease:SALIDA});
      });
    });

    // Cierre con palabras que se iluminan con el scroll
    const rv = $('.reveal');
    rv.innerHTML = rv.textContent.split(' ').map(w => '<span class="cw">' + w + '</span>').join(' ');
    gsap.to('.cw', {color:C.white, stagger:0.08, ease:'none', scrollTrigger:{trigger:rv, start:'top 82%', end:'bottom 48%', scrub:true}});
  });

  mm.add({rm: '(prefers-reduced-motion: reduce)'}, () => {
    $$('.cw').forEach(w => w.style.color = C.white);
  });

  // Cifras: cada dígito cae y se asienta, y un brillo las recorre una vez (vitrina.css: v-cifra). Solo tocan cifras
  // que genera.mjs deja publicar. El lector de pantalla lee el valor final, no los dígitos sueltos.
  $$('[data-to]').forEach(n => {
    const num = n.parentElement;
    if (!num.querySelector('.sr-only')) {
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = [n.dataset.to, ...[...num.children].filter(c => c !== n).map(c => c.textContent)].join(' ');
      [...num.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
      num.append(sr);
    }
    n.replaceChildren(...[...n.dataset.to].map((d, i) => {
      const s = document.createElement('span');
      s.className = 'v-digito';
      s.style.setProperty('--v-i', i);
      s.textContent = d;
      return s;
    }));
  });
  // Lo que se anima una sola vez al entrar en pantalla (cifras y sello) recibe `v-en-vista` y se deja de observar.
  const unaVez = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('v-en-vista');
    unaVez.unobserve(e.target);
  }), { rootMargin: '0px 0px -14% 0px' });
  $$('.v-cifra, .v-sello').forEach(el => unaVez.observe(el));

  // Selector interactivo de Casos B2B
  const CASES = [
    {
      kicker: 'CPQ a la medida + WhatsApp + ERP',
      title: 'Cotización técnica de pedidos y listas de materiales',
      desc: 'Unificamos solicitudes que llegaban en Excel, PDF y WhatsApp en un cotizador con reglas de margen, existencias multi-almacén y envío inmediato de propuesta formal.',
      tags: ['Motor CPQ Web', 'Integración ERP', 'Bot Comercial']
    },
    {
      kicker: 'IA Documental + Validación Fiscal + ERP',
      title: 'Captura de facturas, órdenes de compra y conciliación',
      desc: 'Extraemos partidas automáticamente, validamos XML/CFDI contra órdenes de compra recibidas y registramos en el ERP dejando solo excepciones para revisión humana.',
      tags: ['Extractor IA / OCR', 'Validación CFDI', 'Conector Contable']
    },
    {
      kicker: 'App Operativa QR + Tiempo Real',
      title: 'Trazabilidad de órdenes en piso, almacén y consignación',
      desc: 'Reemplazamos hojas viajeras de papel y conteos tardíos por lectura QR desde celular o tablet en cada estación, disparando alertas de merma y facturación al instante.',
      tags: ['App Web / Móvil QR', 'Alertas de Stock', 'Tablero por Turno']
    },
    {
      kicker: 'Reglas de Negocio + BI Directivo',
      title: 'Armado de prenómina, turnos, destajos y cierre mensual',
      desc: 'Conectamos asistencias, turnos extra, bonos de productividad y comisiones comerciales en un flujo auditable que genera el cierre listo para dispersión.',
      tags: ['Motor de Reglas', 'Cruce de Asistencia', 'Reporte Ejecutivo']
    }
  ];

  const tabsEl = $$('.tab');
  let cur = 0;
  const showCase = i => {
    if (i === cur) return;
    cur = i;
    tabsEl.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
    $('#panel-casos').setAttribute('aria-labelledby', tabsEl[i].id);
    const c = CASES[i], d = reduce ? 0 : 1;
    gsap.timeline()
      .to('.case > *', {opacity:0, y:-12, duration:seg('--t25-dur-rapida')*d, stagger:seg('--t25-vitrina-escalon'), ease:SALIDA})
      .add(() => {
        $('.ck').textContent = c.kicker;
        $('.ct').textContent = c.title;
        $('.cd').textContent = c.desc;
        $('.cs-tags').innerHTML = c.tags.map(t => `<span>${t}</span>`).join('');
      })
      .to('.case > *', {opacity:1, y:0, duration:seg('--t25-dur-lenta')*d, stagger:seg('--t25-vitrina-escalon'), ease:SALIDA});
  };
  tabsEl.forEach((t, i) => {
    t.onclick = () => showCase(i);
    t.onkeydown = e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = (i + (e.key === 'ArrowRight' ? 1 : CASES.length - 1)) % CASES.length;
        tabsEl[n].focus();
        showCase(n);
      }
    };
  });

  // Modal interactivo del video comercial con la mascota Turno
  // El foco entra al abrir, no sale con Tab mientras está abierto y vuelve al botón al cerrar.
  const vModal = $('#vidModal'), pVid = $('#promoVid'), closeBtn = $('#closeVidBtn');
  let abridor = null;
  const closeVid = () => {
    vModal.classList.remove('on');
    pVid.pause();
    if (abridor) abridor.focus();
  };
  $('#openVidBtn').addEventListener('click', () => {
    abridor = document.activeElement;
    vModal.classList.add('on');
    pVid.currentTime = 0;
    pVid.play().catch(() => {});
    closeBtn.focus();
  });
  closeBtn.addEventListener('click', closeVid);
  vModal.addEventListener('click', e => { if (e.target === vModal) closeVid(); });
  addEventListener('keydown', e => {
    if (!vModal.classList.contains('on')) return;
    if (e.key === 'Escape') { closeVid(); return; }
    if (e.key === 'Tab') {
      const orden = [closeBtn, pVid];
      const i = orden.indexOf(document.activeElement);
      e.preventDefault();
      orden[(i + (e.shiftKey ? orden.length - 1 : 1)) % orden.length].focus();
    }
  });

  // Pausar el movimiento continuo (WCAG 2.2.2): solo los bucles infinitos; las apariciones al hacer scroll siguen.
  const pausaBtn = $('#pausaBtn');
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const muestraPausa = () => { pausaBtn.hidden = sinMovimiento.matches; };
  muestraPausa();
  sinMovimiento.addEventListener('change', muestraPausa);
  pausaBtn.addEventListener('click', () => {
    const pausar = pausaBtn.getAttribute('aria-pressed') !== 'true';
    pausaBtn.setAttribute('aria-pressed', String(pausar));
    document.documentElement.toggleAttribute('data-v-pausa', pausar);
    bucles.forEach((_, el) => aplica(el));
  });

  // Turnito: asistente guiado de primer contacto. Sin IA y sin guardar nada:
  // responde con textos fijos y lleva al correo o al video.
  const tn = { boton: $('#tnBoton'), panel: $('#tnPanel'), msgs: $('#tnMsgs'), globo: $('#tnGlobo') };
  const correo = (a, asunto, cuerpo = '') =>
    `mailto:${a}?subject=${encodeURIComponent(asunto)}${cuerpo ? '&body=' + encodeURIComponent(cuerpo) : ''}`;
  const RESPUESTAS = {
    que: ['Desarrollamos software a la medida y automatizamos procesos de empresas: cotizaciones, captura de documentos, inventario y la conexión con tu ERP y WhatsApp.'],
    costo: ['El diagnóstico es sin costo, dura hasta 30 minutos y no te obliga a contratar. Si después construimos algo, la propuesta va por escrito con alcance, precio y plazos.'],
    soporte: ['Si ya trabajas con nosotros, escríbele al equipo de soporte y cuéntanos qué pasa.',
      { texto: 'Escribir a soporte@turno25.com', href: correo('soporte@turno25.com', 'Soporte de mi proyecto') }],
  };
  const dice = (texto, tuyo, enlace) => {
    const p = document.createElement('p');
    p.className = tuyo ? 'tn-msg tu' : 'tn-msg';
    p.textContent = texto;
    if (enlace) {
      const a = document.createElement('a');
      a.href = enlace.href;
      a.textContent = enlace.texto;
      if (enlace.nueva) {
        a.target = '_blank';
        a.rel = 'noopener';
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = ' (se abre en otra pestaña)';
        a.append(sr);
      }
      p.append(document.createElement('br'), a);
    }
    tn.msgs.append(p);
    tn.msgs.scrollTop = tn.msgs.scrollHeight;
  };
  const abreTn = () => {
    tn.globo.hidden = true;
    tn.panel.hidden = false;
    tn.boton.setAttribute('aria-expanded', 'true');
    tn.panel.querySelector('.tn-opciones > *').focus();
  };
  const cierraTn = () => {
    tn.panel.hidden = true;
    tn.boton.setAttribute('aria-expanded', 'false');
    tn.boton.focus();
  };
  tn.boton.addEventListener('click', () => (tn.panel.hidden ? abreTn() : cierraTn()));
  tn.globo.addEventListener('click', abreTn);
  $('#tnCerrar').addEventListener('click', cierraTn);
  tn.panel.addEventListener('keydown', e => { if (e.key === 'Escape') cierraTn(); });
  // «Agendar» es un enlace directo a la agenda; en el chat queda la confirmación con el enlace de respaldo.
  const agenda = $('[data-tn-agenda]');
  agenda.addEventListener('click', () => {
    dice('Agendar un diagnóstico sin costo', true);
    dice('Te abrí nuestra agenda en otra pestaña: elige el día y la hora que te acomoden. Son hasta 30 minutos por videollamada y sin costo.', false,
      { texto: 'Si no se abrió, ábrela aquí', href: agenda.href, nueva: true });
  });
  $$('[data-tn]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.tn === 'video') { cierraTn(); $('#openVidBtn').click(); return; }
    const [texto, enlace] = RESPUESTAS[b.dataset.tn];
    dice(b.textContent, true);
    dice(texto, false, enlace);
  }));
  // Saludo: una vez por visita, a los 5 s, y se va solo a los 12 s (no se guarda nada en el navegador).
  setTimeout(() => {
    if (!tn.panel.hidden) return;
    tn.globo.hidden = false;
    setTimeout(() => { tn.globo.hidden = true; }, 12000);
  }, 5000);
  // La antenita saluda cada pocos segundos. Se apaga con «reducir movimiento» y con el botón de pausa (repeat: -1).
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.set('.tn-antena', { svgOrigin: '512 242' });
    const antena = gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 1.2 })
      .to('.tn-antena', { rotation: 16, duration: seg('--t25-dur-rapida'), ease: SALIDA })
      .to('.tn-antena', { rotation: -12, duration: seg('--t25-dur-base'), ease: RESPIRA })
      .to('.tn-antena', { rotation: 7, duration: seg('--t25-dur-base'), ease: RESPIRA })
      .to('.tn-antena', { rotation: 0, duration: seg('--t25-vitrina-dur-revelado'), ease: RESORTE });
    registra($('.turnito'), [antena]);
  });

  addEventListener('load', () => ScrollTrigger.refresh());
}
