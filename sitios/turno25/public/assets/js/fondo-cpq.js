// Fondo del hero de /cotizador/ (plantilla/fondo-cpq.html, diseño del laboratorio): un foco sigue al puntero,
// ilumina la retícula y las pistas, y Turnito lo mira. Va en archivo aparte porque la CSP no admite scripts en línea.
// Las animaciones SMIL del SVG (pulsos y antena) se detienen con el botón de pausa del sitio, con «reducir
// movimiento» (WCAG 2.2.2) y cuando el hero sale de pantalla; con «reducir movimiento» el foco tampoco se mueve.
(() => {
  const svg = document.querySelector('.fondo-cpq');
  if (!svg) return;
  const spot = svg.querySelector('#cpq-spot');
  const tint = svg.querySelector('#cpq-spotTintC');
  const eyes = svg.querySelector('#cpq-eyes');
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const pausaBtn = document.getElementById('pausaBtn');

  let visible = true;
  const pausado = () => !visible || sinMovimiento.matches || pausaBtn?.getAttribute('aria-pressed') === 'true';
  const aplicaPausa = () => (pausado() ? svg.pauseAnimations() : svg.unpauseAnimations());
  aplicaPausa();
  new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); aplicaPausa(); }).observe(svg);
  sinMovimiento.addEventListener('change', aplicaPausa);
  if (pausaBtn) new MutationObserver(aplicaPausa).observe(pausaBtn, { attributes: true, attributeFilter: ['aria-pressed'] });

  // El centro de Turnito en el viewBox (1440 × 900), hacia donde miran sus ojos.
  const CX = 1010, CY = 450, FUERA = -999;
  let tx = FUERA, ty = FUERA, x = FUERA, y = FUERA, raf = 0;
  const aSvg = (cx, cy) => {
    const p = svg.createSVGPoint();
    p.x = cx; p.y = cy;
    const m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : p;
  };
  const pon = (el, a, b) => { el.setAttribute('cx', a); el.setAttribute('cy', b); };
  const paso = () => {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    pon(spot, x, y); pon(tint, x, y);
    const dx = tx - CX, dy = ty - CY, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 400) * 7;
    eyes.setAttribute('transform', `translate(${(dx / d * k).toFixed(2)} ${(dy / d * k).toFixed(2)})`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(paso) : 0;
  };
  addEventListener('pointermove', (e) => {
    if (sinMovimiento.matches) return;
    const p = aSvg(e.clientX, e.clientY);
    if (x < -900) { x = p.x; y = p.y; }
    tx = p.x; ty = p.y;
    if (!raf) raf = requestAnimationFrame(paso);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    tx = ty = x = y = FUERA;
    pon(spot, FUERA, FUERA); pon(tint, FUERA, FUERA);
    eyes.removeAttribute('transform');
  });
})();
