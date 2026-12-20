{
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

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
      mk('path', {d, fill:'none', stroke:'#DFDFE6', 'stroke-width':2.1, 'stroke-linejoin':'round'}, base);
      const mid = pts[2];
      traces.push({d, mid});
      mk('circle', {cx:mid[0], cy:mid[1], r:4.5, fill:'#FFFFFF', stroke:'#C4C4CE', 'stroke-width':2, class:'via'}, vias);
    }
  });

  // Nodos satélite estilo tarjeta elevada Opción 5 con pestaña viva #FF9900
  for (let k = 0; k < 7; k++) {
    const a = R(0, Math.PI*2), r = R(290, 590), x = CX + Math.cos(a)*r, y = CY + Math.sin(a)*r*0.74, w = R(46, 82), h = R(34, 54);
    const g = mk('g', {class:'mini'}, chips);
    mk('rect', {x:x-w/2, y:y-h/2, width:w, height:h, rx:10, fill:'#FFFFFF', stroke:'#9A9AA4', 'stroke-width':1.6}, g);
    mk('path', {d:`M${x-w/2},${y-h/2+10} a10,10 0 0 1 10,-10 h${w*0.32} v${h*0.26} a5,5 0 0 1 -5,5 h${-w*0.32-5} z`, fill:'#FF9900'}, g);
    for (let j = 0; j < 4; j++) {
      mk('rect', {x:x-w/2+9+j*(w-18)/3-2, y:y+h/2+1, width:4, height:6, rx:1, fill:'#B4B4BE'}, g);
      mk('rect', {x:x-w/2+9+j*(w-18)/3-2, y:y-h/2-7, width:4, height:6, rx:1, fill:'#B4B4BE'}, g);
    }
  }

  // Chip central: Isotipo Oficial Squircle G² V5.5 con pines de precisión en Gris Pizarra
  mk('circle', {cx:CX, cy:CY, r:S*1.35, fill:'url(#halo)', class:'halo'}, mainG);
  for (let i = 0; i < 7; i++) {
    const o = -S/2 + 30 + i*(S-60)/6;
    [[o,-S/2-12,6,11],[o,S/2+1,6,11],[-S/2-12,o,11,6],[S/2+1,o,11,6]].forEach(([a,b,w,h]) =>
      mk('rect', {x:CX+a-(w===6?3:0), y:CY+b-(h===6?3:0), width:w, height:h, rx:2, fill:'#8E8E96'}, mainG)
    );
  }
  mk('rect', {x:CX-S/2-3, y:CY-S/2-3, width:S+6, height:S+6, rx:52, fill:'none', stroke:'#FF9900', 'stroke-width':2.2, opacity:0.45, class:'edge', filter:'url(#cglow)'}, mainG);
  const chipWrap = mk('g', {filter:'url(#chipShadow)'}, mainG);
  mk('use', {href:'#isotipo-v55', x:CX-S/2, y:CY-S/2, width:S, height:S}, chipWrap);

  // Partículas de datos
  for (let k = 0; k < 64; k++) {
    mk('circle', {cx:CX, cy:CY, r:R(1.2, 2.8), fill:k%3 ? '#FF9900' : '#666666', opacity:0, class:'pt'}, parts);
  }

  // Animación tipográfica del título por palabra preservando <em> y <span>
  const h1 = $('.hero h1');
  h1.querySelectorAll('em, .sl').forEach(e => {
    const cls = e.className ? ` class="${e.className}"` : '';
    const tag = e.tagName.toLowerCase();
    e.outerHTML = e.textContent.split(' ').map(w => `<${tag}${cls}>${w}</${tag}>`).join(' ');
  });
  h1.innerHTML = h1.innerHTML.split(/ (?![^<]*>)/).map(w => '<span class="w"><span>' + w + '</span></span>').join(' ');

  const mm = gsap.matchMedia();
  mm.add({ok: '(prefers-reduced-motion: no-preference)'}, () => {
    gsap.timeline()
      .from('.hero .w > span', {yPercent:112, duration:0.75, stagger:0.045, ease:'power4.out'})
      .from('.hero .eb, .hero .lead, .hero .cta, .hero .trust-pills', {opacity:0, y:16, duration:0.55, stagger:0.07, ease:'power3.out'}, 0.15)
      .fromTo('.cz1', {scale:2.0, opacity:0, svgOrigin:CX+' '+CY}, {scale:1, opacity:1, svgOrigin:CX+' '+CY, duration:1.8, ease:'power3.out'}, 0);

    gsap.set(['.cz2','.cz3','.halo'], {svgOrigin:CX+' '+CY});
    gsap.to('.cz3', {scale:1.05, duration:5.5, yoyo:true, repeat:-1, ease:'sine.inOut'});
    gsap.to('.cz2', {scale:1.75, ease:'none', scrollTrigger:{trigger:'.hero', start:'top top', end:'bottom top', scrub:true}});

    traces.forEach(tr => {
      const p = mk('path', {d:tr.d, fill:'none', stroke:'#FF9900', 'stroke-width':2.8, 'stroke-linecap':'round'}, glowG);
      const L = p.getTotalLength(), len = R(50,115), out = Math.random() < 0.72;
      p.setAttribute('stroke-dasharray', len + ' ' + (L + len));
      gsap.fromTo(p, {strokeDashoffset: out ? len : -L}, {strokeDashoffset: out ? -L : len, duration: L/R(270,430), ease:'none', repeat:-1, repeatDelay:R(0.4,3.4), delay:R(0,3.6)});
    });

    gsap.to('.via', {stroke:'#FF9900', fill:'#FFF7EB', duration:0.28, stagger:{each:0.35, from:'random', repeat:-1, yoyo:true, repeatDelay:3.8}});
    gsap.fromTo('.edge', {opacity:0.2}, {opacity:0.85, duration:1.6, yoyo:true, repeat:-1, ease:'sine.inOut'});
    gsap.fromTo('.halo', {opacity:0.55, scale:0.9}, {opacity:1, scale:1.12, duration:2.8, yoyo:true, repeat:-1, ease:'sine.inOut'});
    gsap.to('.mini', {y:-4, duration:1.9, stagger:{each:0.35, from:'random', repeat:-1, yoyo:true}, ease:'sine.inOut'});

    $$('.pt').forEach(c => {
      const a = R(0, Math.PI*2), r1 = R(650, 1050), dur = R(3.2, 6.8);
      gsap.timeline({repeat:-1, delay:R(0, 5.5)})
        .fromTo(c, {attr:{cx:CX+Math.cos(a)*S*0.58, cy:CY+Math.sin(a)*S*0.58}, opacity:0}, {attr:{cx:CX+Math.cos(a)*r1, cy:CY+Math.sin(a)*r1}, duration:dur, ease:'power2.in'})
        .to(c, {opacity:R(0.35, 0.75), duration:dur*0.3, ease:'power1.out'}, 0)
        .to(c, {opacity:0, duration:dur*0.3}, dur*0.7);
    });

    // Cinta reactiva a la velocidad del scroll
    const mq = gsap.to('.track', {xPercent:-50, duration:32, ease:'none', repeat:-1});
    ScrollTrigger.create({
      onUpdate: self => {
        const v = gsap.utils.clamp(-5, 5, self.getVelocity()/320);
        gsap.to(mq, {timeScale: v < 0 ? -1 + v : 1 + v, duration:0.2, overwrite:true});
        gsap.to(mq, {timeScale: self.direction < 0 ? -1 : 1, duration:1, delay:0.25});
      }
    });

    // Barra inteligente al hacer scroll
    ScrollTrigger.create({
      start: 90,
      onUpdate: s => gsap.to('.bar', {yPercent: s.direction > 0 ? -100 : 0, duration:0.3, overwrite:true})
    });

    // Contadores de impacto: el lector de pantalla lee el valor final; lo animado queda oculto para él
    $$('[data-to]').forEach(n => {
      const num = n.parentElement;
      if (!num.querySelector('.sr-only')) {
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = [n.dataset.to, ...[...num.children].filter(c => c !== n).map(c => c.textContent)].join(' ');
        [...num.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
        num.append(sr);
      }
      n.textContent = '0';
      const o = {v:0};
      gsap.to(o, {
        v: +n.dataset.to,
        duration: 1.5,
        ease: 'power2.out',
        onUpdate: () => n.textContent = Math.round(o.v),
        scrollTrigger: {trigger:n, start:'top 86%', toggleActions:'play none none reset'}
      });
    });
    gsap.from('.stat', {y:28, opacity:0, stagger:0.1, duration:0.65, scrollTrigger:{trigger:'.stats', start:'top 86%'}});
    gsap.from('.sol-card', {y:32, opacity:0, stagger:0.1, duration:0.65, scrollTrigger:{trigger:'.sol-grid', start:'top 85%'}});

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
          gsap.set(pi, {width: (20 + s.progress * 80) + '%'});
        }
      }
    });
    gsap.from('.step', {opacity:0.3, scale:0.95, stagger:0.1, scrollTrigger:{trigger:'.jr', start:'top 72%', end:'top top', scrub:true}});

    // Tarjetas 3D de industrias con expansión de pestaña naranja
    $$('.ind').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left)/r.width - 0.5, y = (e.clientY - r.top)/r.height - 0.5;
        gsap.to(c, {rotationY:x*9, rotationX:-y*9, transformPerspective:750, duration:0.4, '--s':1.45});
        gsap.to(c.querySelector('svg'), {x:x*9, y:y*9, color:'#FF9900', duration:0.4});
      });
      c.addEventListener('pointerleave', () => {
        gsap.to(c, {rotationY:0, rotationX:0, '--s':1, duration:0.6, ease:'elastic.out(1,0.55)'});
        gsap.to(c.querySelector('svg'), {x:0, y:0, color:'#666666', duration:0.6});
      });
    });
    gsap.from('.ind', {y:34, opacity:0, stagger:0.1, duration:0.65, scrollTrigger:{trigger:'.inds', start:'top 85%'}});
    gsap.from('.guar', {y:28, opacity:0, stagger:0.1, duration:0.6, scrollTrigger:{trigger:'.guar-grid', start:'top 86%'}});

    // Cierre con palabras que se iluminan con el scroll
    const rv = $('.reveal');
    rv.innerHTML = rv.textContent.split(' ').map(w => '<span class="cw">' + w + '</span>').join(' ');
    gsap.to('.cw', {color:'#FFFFFF', stagger:0.08, ease:'none', scrollTrigger:{trigger:rv, start:'top 82%', end:'bottom 48%', scrub:true}});
  });

  mm.add({rm: '(prefers-reduced-motion: reduce)'}, () => {
    $$('.cw').forEach(w => w.style.color = '#FFFFFF');
    $$('[data-to]').forEach(n => n.textContent = n.dataset.to);
  });

  // Selector interactivo de Casos B2B
  const CASES = [
    {
      kicker: 'CPQ a la medida + WhatsApp + ERP',
      title: 'Cotización técnica de pedidos y listas de materiales',
      desc: 'Unificamos solicitudes que llegaban en Excel, PDF y WhatsApp en un cotizador con reglas de margen, existencias multi-almacén y envío inmediato de propuesta formal.',
      tags: ['Motor CPQ Web', 'Integración ERP', 'Bot Comercial'],
      before: 42,
      after: 4,
      metric: 'Respuesta de 48 h a 5 min'
    },
    {
      kicker: 'IA Documental + Validación Fiscal + ERP',
      title: 'Captura de facturas, órdenes de compra y conciliación',
      desc: 'Extraemos partidas automáticamente, validamos XML/CFDI contra órdenes de compra recibidas y registramos en el ERP dejando solo excepciones para revisión humana.',
      tags: ['Extractor IA / OCR', 'Validación CFDI', 'Conector Contable'],
      before: 38,
      after: 2,
      metric: '95% menos captura manual'
    },
    {
      kicker: 'App Operativa QR + Tiempo Real',
      title: 'Trazabilidad de órdenes en piso, almacén y consignación',
      desc: 'Reemplazamos hojas viajeras de papel y conteos tardíos por lectura QR desde celular o tablet en cada estación, disparando alertas de merma y facturación al instante.',
      tags: ['App Web / Móvil QR', 'Alertas de Stock', 'Tablero por Turno'],
      before: 28,
      after: 3,
      metric: 'Visibilidad exacta por lote'
    },
    {
      kicker: 'Reglas de Negocio + BI Directivo',
      title: 'Armado de prenómina, turnos, destajos y cierre mensual',
      desc: 'Conectamos asistencias, turnos extra, bonos de productividad y comisiones comerciales en un flujo auditable que genera el cierre listo para dispersión.',
      tags: ['Motor de Reglas', 'Cruce de Asistencia', 'Reporte Ejecutivo'],
      before: 20,
      after: 2,
      metric: 'Cierre en 1 clic sin errores'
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
      .to('.case > *', {opacity:0, y:-12, duration:0.18*d, stagger:0.04})
      .add(() => {
        $('.ck').textContent = c.kicker;
        $('.ct').textContent = c.title;
        $('.cd').textContent = c.desc;
        $('.cs-tags').innerHTML = c.tags.map(t => `<span>${t}</span>`).join('');
        $('.cm').textContent = c.metric;
      })
      .to('.case > *', {opacity:1, y:0, duration:0.32*d, stagger:0.05})
      .add(() => {
        const o = {b:0, a:c.before};
        gsap.to(o, {
          b: c.before,
          a: c.after,
          duration: 0.9*d,
          ease: 'power2.out',
          onUpdate: () => {
            $('.cb').textContent = Math.round(o.b);
            $('.ca').textContent = Math.round(o.a);
            $('.cs').textContent = Math.round(o.b - o.a);
          }
        });
      });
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

  // Interacción del formulario de diagnóstico técnico
  let selectedTopic = 'Cotización y ventas B2B';
  $$('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.chip').forEach(b => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      selectedTopic = btn.dataset.topic;
    });
  });

  // El formulario no envía nada a ningún servidor: arma el mensaje y abre WhatsApp,
  // y es el visitante quien decide enviarlo. La página no guarda nada.
  // Sin número todavía: el formulario avisa que la agenda abre pronto y no hace nada más.
  // Para activarlo, poner aquí el número: solo dígitos, formato internacional (52 + 10 dígitos).
  const WHATSAPP = '';
  $('#diagForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#fName').value.trim();
    const comp = $('#fComp').value.trim();
    const contact = $('#fContact').value.trim();
    const goal = $('#fGoal').value.trim();
    const out = $('#diagOut');
    out.className = 'diag-out on';
    if (!WHATSAPP) {
      out.innerHTML = '<strong>Muy pronto</strong>La agenda de diagnósticos por WhatsApp abre muy pronto. Por ahora esta página no envía ni guarda tus datos.';
      return;
    }
    if (!name || !comp) {
      out.innerHTML = '<strong>Completa tus datos básicos</strong>Indícanos tu nombre y tu empresa para coordinar la sesión de 30 minutos.';
      return;
    }
    const lines = [
      'Hola, Turno 25. Quiero agendar mi diagnóstico de 30 minutos.',
      `Nombre: ${name}`,
      `Empresa: ${comp}`,
      `Área: ${selectedTopic}`
    ];
    if (contact) lines.push(`Contacto: ${contact}`);
    if (goal) lines.push(`Reto: ${goal}`);
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
    const title = document.createElement('strong');
    title.textContent = 'Tu mensaje está listo en WhatsApp';
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'ábrelo aquí';
    out.replaceChildren(title, 'Envíalo para agendar tu sesión. Si no se abrió, ', link, '.');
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
    gsap.globalTimeline.getChildren(true, true, true)
      .filter(a => a.repeat() === -1 || (a.vars && a.vars.stagger && a.vars.stagger.repeat === -1))
      .forEach(a => (pausar ? a.pause() : a.resume()));
  });

  // Turnito: asistente guiado de primer contacto. Sin IA y sin guardar nada:
  // responde con textos fijos y lleva al correo o al video.
  const tn = { boton: $('#tnBoton'), panel: $('#tnPanel'), msgs: $('#tnMsgs'), globo: $('#tnGlobo') };
  const correo = (a, asunto, cuerpo = '') =>
    `mailto:${a}?subject=${encodeURIComponent(asunto)}${cuerpo ? '&body=' + encodeURIComponent(cuerpo) : ''}`;
  const RESPUESTAS = {
    diagnostico: ['Escríbenos y te proponemos un horario. El diagnóstico es sin costo y dura hasta 30 minutos.',
      { texto: 'Escribir a atencion@turno25.com', href: correo('atencion@turno25.com', 'Quiero agendar mi diagnóstico',
        'Hola, Turno 25. Quiero agendar mi diagnóstico de 30 minutos.\n\nNombre y cargo:\nEmpresa:\nProceso que quiero mejorar:\n') }],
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
      p.append(document.createElement('br'), a);
    }
    tn.msgs.append(p);
    tn.msgs.scrollTop = tn.msgs.scrollHeight;
  };
  const abreTn = () => {
    tn.globo.hidden = true;
    tn.panel.hidden = false;
    tn.boton.setAttribute('aria-expanded', 'true');
    tn.panel.querySelector('.tn-opciones button').focus();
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
    gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 1.2 })
      .to('.tn-antena', { rotation: 16, duration: 0.16, ease: 'sine.out' })
      .to('.tn-antena', { rotation: -12, duration: 0.2, ease: 'sine.inOut' })
      .to('.tn-antena', { rotation: 7, duration: 0.18, ease: 'sine.inOut' })
      .to('.tn-antena', { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
}
