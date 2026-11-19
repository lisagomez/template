/*
 * Motor del Estratega 360: simula el grupo mes a mes y calcula participacion, retribucion,
 * equilibrio y plan de vida. Puro, sin dependencias; corre igual en Node y en el navegador
 * (define globalThis.Motor). Las cifras de laboratorio son DUMMY (ver supuestos.js).
 *
 * Contabilidad cerrada a proposito: cada mes se verifica activo = pasivo + capital.
 */
(function () {
  'use strict';

  const r2 = (x) => Math.round(x * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const anioDe = (m) => Number(m.slice(0, 4));
  const mesNum = (m) => Number(m.slice(5, 7));
  const ord = (m) => anioDe(m) * 12 + mesNum(m) - 1;
  function meses(inicio, fin) {
    const out = [];
    for (let i = ord(inicio); i <= ord(fin); i++) out.push(`${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);
    return out;
  }
  function prng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Participacion en la holding (valor aportado ajustado al riesgo) ---------- */
  function capTable(S, mult) {
    const P = S.politica;
    const m = Object.assign({}, P.multiplicadores, mult || {});
    const socios = S.participantes.filter((p) => p.tipo === 'socio_interno');
    const filas = socios.map((p) => {
      const tiempoMercado = p.tarifa * (p.horasMes / 180);
      // retribucion pagada en la ventana de riesgo: F0 el primer ano, F1 el segundo (compromiso debajo de mercado)
      const pagado = (p.retrib[0] * 12 + p.retrib[1] * 12) / 24;
      const brechaMes = Math.max(0, tiempoMercado - pagado);
      const tiempoEnRiesgo = brechaMes * P.ventanaRiesgoMeses;
      const v = {
        efectivo: p.efectivo * m.efectivo,
        ip: p.ip * m.ip,
        tiempo: tiempoEnRiesgo * m.tiempo,
        red: p.red * m.red
      };
      const total = v.efectivo + v.ip + v.tiempo + v.red;
      return { id: p.id, nombre: p.nombre, efectivo: p.efectivo, ip: p.ip, red: p.red, brechaMes: r2(brechaMes), tiempoEnRiesgo: r2(tiempoEnRiesgo), valor: v, valorTotal: r2(total) };
    });
    const suma = filas.reduce((a, f) => a + f.valorTotal, 0);
    filas.forEach((f) => { f.pctSocios = f.valorTotal / suma; f.pct = f.pctSocios * (1 - P.pool); });
    return { filas, pool: P.pool, multiplicadores: m, valorTotal: suma };
  }

  /* ---------- Simulacion mensual ---------- */
  function simula(Sin, opciones) {
    const S0 = clone(Sin); // terminos iniciales: rigen los meses reales (hasta el corte)
    const S = clone(Sin);  // terminos de esta corrida: rigen la proyeccion (desde el mes siguiente al corte)
    const o = Object.assign({ escenario: 'base', ruido: true, ajustes: {} }, opciones || {});
    // palancas de negociacion: sobreescriben terminos de participantes y verticales (solo hacia adelante)
    Object.entries(o.ajustes.participantes || {}).forEach(([id, cambios]) => { const p = S.participantes.find((x) => x.id === id); if (p) Object.assign(p, cambios); });
    Object.entries(o.ajustes.verticales || {}).forEach(([id, cambios]) => { const v = S.verticales.find((x) => x.id === id); if (v) Object.assign(v, cambios); });
    const P = Object.assign({}, S.politica, o.ajustes.politica || {});
    const esc = S.escenarios[o.escenario] || S.escenarios.base;
    const aj = Object.assign({ crec: 1, churn: 1, precio: 1, conv: 1, cac: 1 }, o.ajustes);
    const cap = capTable(S, o.ajustes.multiplicadores);
    const ronda = Object.prototype.hasOwnProperty.call(o.ajustes, 'ronda') ? o.ajustes.ronda : (S.ronda || null);
    const pctBase = {}; cap.filas.forEach((f) => { pctBase[f.id] = f.pct; });
    let dilucion = 1; // (1 - pct de la ronda) despues de la ronda
    const pctSocio = {}; const fijaPct = () => cap.filas.forEach((f) => { pctSocio[f.id] = pctBase[f.id] * dilucion; }); fijaPct();
    let aportSocios = 0;
    const rng = prng(S.semilla);
    const lista = meses(S.inicio, S.fin);
    const corte = ord(S.corte);

    const mapa = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
    const PT = [mapa(S0.participantes), mapa(S.participantes)], VT = [mapa(S0.verticales), mapa(S.verticales)];
    const termP = (id, real) => PT[real ? 0 : 1][id];
    const termV = (id, real) => VT[real ? 0 : 1][id];
    const vert = {}; S.verticales.forEach((v) => { vert[v.id] = { id: v.id, nombre: v.nombre, aliado: v.aliado, sobreUmbral: 0, convertido: false, tramoPct: 0, jvPct: 0, mesConversion: null }; });
    const est = {}; S.nichos.forEach((n) => { est[n.id] = { activos: 0, leads: n.leads0, cohAli: [], cohDir: [] }; });
    const socios = S.participantes.filter((p) => p.tipo === 'socio_interno');
    const aliadosV = S.participantes.filter((p) => p.tipo === 'aliado_vertical');
    const transv = S.participantes.filter((p) => p.tipo === 'aliado_transversal');

    let fase = 0, caja = 0, deuda = 0, capitalSocial = 0, resultados = 0, reserva = 0, minoritario = 0;
    let cxcPrev = 0, cxpPrev = 0, activoFijoBruto = 0, depAcum = 0;
    let isrPP = 0, ptuPP = 0, bonoPP = 0, perdidasPend = 0;
    const capexHist = [];
    let anual = null; const anuales = [];
    let ultimoAnual = null;
    const nichoRows = [], finRows = [], pagos = [], eventos = [];
    const pagosPorVertMin = {}; // dividendos minoritarios por vertical pendientes
    let minorPorPagar = {};

    function pago(mes, pid, concepto, monto) { if (Math.abs(monto) > 0.004) pagos.push({ mes, participante: pid, concepto, monto: r2(monto) }); }

    lista.forEach((mes, t) => {
      const real = ord(mes) <= corte;
      const anioIdx = anioDe(mes) - anioDe(S.inicio);
      const mn = mesNum(mes);
      if (mn === 1 || !anual) anual = { anio: anioDe(mes), ingresos: 0, ebitdaPreBono: 0, uai: 0, vert: {} };
      const fPrecio = Math.pow(1 + P.inflPrecio, anioIdx) * (real ? 1 : esc.precio * aj.precio);
      const fCosto = Math.pow(1 + P.inflCostos, anioIdx);
      const ruido = () => (real && o.ruido ? 0.85 + 0.3 * rng() : 1);
      if (ord(mes) === corte + 1) {
        // los terminos negociados entran en vigor: una JV ya detonada se formaliza con el factor acordado
        Object.values(vert).forEach((v) => {
          if (!v.convertido) return;
          const nuevo = v.tramoPct * (termV(v.id, false).jvFactor || 1);
          if (Math.abs(nuevo - v.jvPct) > 1e-9) eventos.push({ mes, tipo: 'jv_formaliza', ref: v.id, valor: nuevo, texto: `${v.nombre}: la JV se formaliza con ${(nuevo * 100).toFixed(1)}% para el aliado (terminos negociados)` });
          v.jvPct = nuevo;
        });
      }

      // ---- nichos ----
      const porVert = {}; S.verticales.forEach((v) => { porVert[v.id] = { mrr: 0, ingresos: 0, directo: 0, atencion: 0, comisiones: 0 }; });
      let T = { nuevos: 0, bajas: 0, activos: 0, mrr: 0, setup: 0, ingresos: 0, costoDirecto: 0, atencion: 0, comOrigen: 0, comCRO: 0, revShare: 0, setups: 0 };
      S.nichos.forEach((n) => {
        const s = est[n.id];
        const v = vert[n.vertical];
        const vt = termV(n.vertical, real);
        if (ord(mes) < ord(n.lanz)) { s.cohAli.unshift(0); s.cohDir.unshift(0); s.cohAli.length = Math.min(12, s.cohAli.length); s.cohDir.length = Math.min(12, s.cohDir.length); return; }
        if (ord(mes) === ord(n.lanz)) s.activos = n.activos0;
        const g = n.crec * (real ? 1 : esc.crec * aj.crec);
        if (ord(mes) > ord(n.lanz)) s.leads = s.leads * (1 + g);
        const sat = Math.max(0, 1 - s.activos / n.mercado);
        const nuevos = s.leads * n.conv * (real ? 1 : esc.conv * aj.conv) * sat * ruido();
        const churn = n.churn * (real ? (o.ruido ? 0.8 + 0.4 * rng() : 1) : esc.churn * aj.churn);
        const bajas = s.activos * churn;
        s.activos = s.activos - bajas + nuevos;
        const ticket = n.ticket * fPrecio;
        const mrr = s.activos * ticket;
        const setup = nuevos * n.setup * fPrecio;
        const ingresos = mrr + setup;
        const costoDirecto = mrr * n.costoVar + setup * 0.35;
        const atencion = nuevos * n.cac * fCosto * (real ? 1 : aj.cac);
        const ali = nuevos * n.shareAliado, dir = nuevos - ali;
        s.cohAli.unshift(ali); s.cohDir.unshift(dir); s.cohAli.length = Math.min(12, s.cohAli.length); s.cohDir.length = Math.min(12, s.cohDir.length);
        let ingAli = ali * n.setup * fPrecio, ingDir = dir * n.setup * fPrecio;
        for (let k = 0; k < s.cohAli.length; k++) { const sv = Math.pow(1 - n.churn, k) * ticket; ingAli += (s.cohAli[k] || 0) * sv; ingDir += (s.cohDir[k] || 0) * sv; }
        const comOrigen = v.aliado ? P.comisionOrigenAliado * ingAli : 0;
        const comCRO = P.comisionCRO * ingDir;
        const revShare = v.aliado && !v.convertido ? ingresos * vt.revShare : 0;
        const aliadoP = v.aliado ? termP(v.aliado, real) : null;
        const comSetup = aliadoP && aliadoP.pctSetup ? setup * aliadoP.pctSetup : 0;
        const row = { mes, nicho_id: n.id, vertical_id: n.vertical, tipo: real ? 'real' : 'plan', nuevos: r2(nuevos), bajas: r2(bajas), activos: r2(s.activos), ticket: r2(ticket), mrr: r2(mrr), setup: r2(setup), ingresos: r2(ingresos), costo_directo: r2(costoDirecto), atencion: r2(atencion), comision_origen: r2(comOrigen), comision_cro: r2(comCRO), revshare: r2(revShare), honorario_setup: r2(comSetup) };
        nichoRows.push(row);
        T.nuevos += nuevos; T.bajas += bajas; T.activos += s.activos; T.mrr += mrr; T.setup += setup; T.ingresos += ingresos;
        T.costoDirecto += costoDirecto; T.atencion += atencion; T.comOrigen += comOrigen + comSetup; T.comCRO += comCRO; T.revShare += revShare;
        if (n.setup >= 5000) T.setups += nuevos;
        const pv = porVert[n.vertical]; pv.mrr += mrr; pv.ingresos += ingresos; pv.directo += costoDirecto; pv.atencion += atencion; pv.comisiones += comOrigen + comSetup + comCRO + revShare;
      });

      // ---- derecho de conversion de aliados verticales a JV ----
      S.verticales.forEach((vv) => {
        const v = vert[vv.id];
        if (!v.aliado || v.convertido) return;
        v.sobreUmbral = porVert[v.id].mrr >= P.jvUmbralMrr ? v.sobreUmbral + 1 : 0;
        if (v.sobreUmbral >= P.jvMesesSostenidos) {
          v.convertido = true; v.mesConversion = mes;
          const tramo = P.jvTramos.find((x) => porVert[v.id].mrr >= x.mrr);
          v.tramoPct = tramo ? tramo.pct : P.jvTramos[P.jvTramos.length - 1].pct;
          v.jvPct = v.tramoPct * (termV(v.id, real).jvFactor || 1);
          eventos.push({ mes, tipo: 'conversion_jv', ref: v.id, valor: v.jvPct, texto: `${v.nombre}: el aliado convierte su rev share en ${(v.jvPct * 100).toFixed(1)}% del vehiculo de la vertical (MRR ${Math.round(porVert[v.id].mrr).toLocaleString('es-MX')} sostenido ${P.jvMesesSostenidos} meses)` });
        }
      });

      // ---- fase de retribucion de socios ----
      while (fase < S.fases.length - 1 && T.mrr >= S.fases[fase + 1].umbralMrr) {
        fase++;
        eventos.push({ mes, tipo: 'fase', ref: S.fases[fase].id, valor: S.fases[fase].umbralMrr, texto: `Retribucion de socios pasa a ${S.fases[fase].id} (${S.fases[fase].nombre}): MRR del grupo ${Math.round(T.mrr).toLocaleString('es-MX')}` });
      }
      let retribSocios = 0;
      socios.forEach((p) => { const f = termP(p.id, real).retrib[fase]; retribSocios += f; pago(mes, p.id, 'fijo', f); if (p.comisionCRO) pago(mes, p.id, 'comision', T.comCRO); });
      const costoSocios = retribSocios * P.cargaSocios;

      // ---- equipo contratado (escala con clientes) ----
      const E = S.equipo;
      const fte = {
        soporte: Math.ceil(T.activos / E.soporte.cada),
        desarrollo: E.desarrollo.base + Math.floor(T.activos / E.desarrollo.cada),
        ventas: Math.max(1, Math.ceil(T.nuevos / E.ventas.cadaNuevos)),
        implementacion: T.setups > 0.5 ? Math.ceil(T.setups / E.implementacion.cadaSetups) : 0
      };
      fte.gerencias = E.gerencias ? E.gerencias.porFase[fase] : 0;
      const nominaAdquisicion = (fte.ventas * E.ventas.costo + fte.implementacion * E.implementacion.costo) * fCosto * P.cargaEquipo;
      const nominaEquipo = (fte.soporte * E.soporte.costo + fte.desarrollo * E.desarrollo.costo + fte.ventas * E.ventas.costo + fte.implementacion * E.implementacion.costo + fte.gerencias * (E.gerencias ? E.gerencias.costo : 0)) * fCosto * P.cargaEquipo;

      // ---- aliados ----
      aliadosV.forEach((p) => {
        const v = vert[p.vertical];
        let com = 0, rs = 0, hs = 0;
        nichoRows.filter((x) => x.mes === mes && x.vertical_id === p.vertical).forEach((x) => { com += x.comision_origen; rs += x.revshare; hs += x.honorario_setup; });
        pago(mes, p.id, 'comision', com); pago(mes, p.id, 'revshare', rs); pago(mes, p.id, 'honorario', hs);
      });
      let costoTransv = 0;
      transv.forEach((p0) => {
        const p = termP(p0.id, real);
        if (ord(mes) < ord(p.desde)) return;
        const fee = p.fee * fCosto, rs = Math.min(p.pct * T.ingresos, p.topeMensual ? p.topeMensual * fCosto : Infinity);
        costoTransv += fee + rs; pago(mes, p.id, 'fee', fee); pago(mes, p.id, 'revshare', rs);
      });

      const g = S.gastosGenerales;
      let gastosGenerales = (g.oficina + g.herramientas + g.seguros + g.cumplimiento + g.infraestructuraBase) * fCosto;
      if (mn === 4) gastosGenerales += S.auditoriaAnual * fCosto;
      const gastoFijo = costoSocios + nominaEquipo + costoTransv + gastosGenerales;
      const comisiones = T.comOrigen + T.comCRO + T.revShare;
      const ebitdaPreBono = T.ingresos - T.costoDirecto - T.atencion - comisiones - gastoFijo;
      anual.ingresos += T.ingresos; anual.ebitdaPreBono += ebitdaPreBono;

      // bono anual de socios: se devenga en diciembre, se paga en febrero
      let bono = 0;
      if (mn === 12) {
        const margen = anual.ingresos > 0 ? anual.ebitdaPreBono / anual.ingresos : 0;
        if (margen >= P.bonoUmbralMargen) bono = P.bonoPctEbitda * anual.ebitdaPreBono;
        if (bono > 0) eventos.push({ mes, tipo: 'bono', ref: 'socios', valor: r2(bono), texto: `Bolsa de bono ${anual.anio}: ${Math.round(bono).toLocaleString('es-MX')} (margen EBITDA ${(margen * 100).toFixed(1)}%)` });
      }
      const ebitda = ebitdaPreBono - bono;

      // inversion y depreciacion (60 meses linea recta)
      const capex = S.capex[mes] || 0;
      let da = 0; capexHist.forEach((c) => { if (t > c.t && t <= c.t + 60) da += c.monto / 60; });
      if (capex) capexHist.push({ t, monto: capex });
      activoFijoBruto += capex; depAcum += da;
      const intereses = deuda * P.tasaDeuda / 12;
      const uai = ebitda - da - intereses;
      anual.uai += uai;

      // impuestos de cierre (diciembre): ISR con perdidas pendientes; PTU sobre utilidad del ano
      let isr = 0, ptu = 0, minoritarioAnual = 0;
      if (mn === 12) {
        const util = anual.uai;
        const amort = Math.min(perdidasPend, Math.max(0, util));
        const base = Math.max(0, util - amort);
        perdidasPend = perdidasPend - amort + Math.max(0, -util);
        isr = P.isr * base; ptu = P.ptu * Math.max(0, util);
      }

      // capital de trabajo
      const cxc = T.ingresos * P.dso / 30;
      const cxp = (T.costoDirecto + T.atencion + comisiones) * P.dpo / 30;

      // pagos de impuestos, ptu, bono
      let isrPagado = 0, ptuPagada = 0, bonoPagado = 0;
      if (mn === 3) { isrPagado = isrPP; isrPP = 0; }
      if (mn === 5) { ptuPagada = ptuPP; ptuPP = 0; }
      if (mn === 2) { bonoPagado = bonoPP; if (bonoPagado > 0) socios.forEach((p) => pago(mes, p.id, 'bono', bonoPagado * p.pesoBono)); bonoPP = 0; }
      isrPP += isr; ptuPP += ptu; bonoPP += bono;

      // resultado del mes
      const utilidadNeta = uai - isr - ptu;
      resultados += utilidadNeta;

      // participacion no controladora (aliados con JV): se reconoce en diciembre sobre la utilidad de la vertical
      if (mn === 12) {
        S.verticales.forEach((vv) => {
          const v = vert[vv.id];
          if (!v.convertido) return;
          const util = (anual.vert[v.id] || 0) * (1 - P.isr);
          const parte = Math.max(0, util) * v.jvPct;
          if (parte > 0) { minoritarioAnual += parte; minorPorPagar[v.id] = (minorPorPagar[v.id] || 0) + parte; }
        });
        minoritario += minoritarioAnual;
      }
      // utilidad de cada vertical despues de regalia y asignacion de gasto fijo por ingresos
      S.verticales.forEach((vv) => {
        const pv = porVert[vv.id];
        const asign = T.ingresos > 0 ? gastoFijo * pv.ingresos / T.ingresos : 0;
        const uv = pv.ingresos - pv.directo - pv.atencion - pv.comisiones - P.regaliaIP * pv.ingresos - asign;
        if (vert[vv.id].convertido) anual.vert[vv.id] = (anual.vert[vv.id] || 0) + uv;
      });

      // asamblea anual (abril): reserva legal, dividendos controladora y minoritarios
      const aport = (S.aportaciones.find((a) => a.mes === mes) || {});
      let aportaciones = 0; socios.forEach((p) => { aportaciones += aport[p.id] || 0; });
      const aportacionesSocios = aportaciones; aportSocios += aportacionesSocios;
      if (ronda && ronda.mes === mes) {
        aportaciones += ronda.monto; dilucion = 1 - ronda.pct; fijaPct();
        eventos.push({ mes, tipo: 'ronda', ref: 'INV', valor: ronda.monto, texto: `Ronda semilla: ${Math.round(ronda.monto).toLocaleString('es-MX')} por ${(ronda.pct * 100).toFixed(0)}% de la holding (valor post ${Math.round(ronda.monto / ronda.pct).toLocaleString('es-MX')}); socios y bolsa se diluyen en la misma proporcion` });
      }
      capitalSocial += aportaciones;

      let dividendo = 0, divMinor = 0, reservaSep = 0;
      if (mn === 4 && ultimoAnual) {
        const un = ultimoAnual.utilidadNeta - ultimoAnual.minoritario;
        if (un > 0 && resultados - minoritario > 0) {
          reservaSep = Math.max(0, Math.min(P.reservaPct * un, P.reservaTopePct * capitalSocial - reserva));
          reserva += reservaSep;
        }
        const libres = resultados - minoritario - reserva;
        const cajaMin = P.cajaMinMeses * gastoFijo;
        if (un > 0 && libres > 0) {
          const propuesto = P.payout * Math.max(0, un - reservaSep);
          dividendo = Math.max(0, Math.min(propuesto, libres, caja - deuda - cajaMin));
          if (dividendo > 0) {
            socios.forEach((p) => pago(mes, p.id, 'dividendo', dividendo * pctSocio[p.id]));
            if (dilucion < 1) pago(mes, 'INV', 'dividendo', dividendo * (1 - dilucion));
            eventos.push({ mes, tipo: 'dividendo', ref: 'holding', valor: r2(dividendo), texto: `Dividendo decretado ${mes}: ${Math.round(dividendo).toLocaleString('es-MX')} (reserva legal separada ${Math.round(reservaSep).toLocaleString('es-MX')}; ISR adicional 10% retenido a cada socio)` });
          } else if (propuesto > 0) {
            eventos.push({ mes, tipo: 'dividendo_frenado', ref: 'holding', valor: r2(propuesto), texto: `Dividendo de ${Math.round(propuesto).toLocaleString('es-MX')} frenado: la caja quedaria debajo de ${P.cajaMinMeses} meses de gasto fijo o con deuda` });
          }
        }
        S.verticales.forEach((vv) => {
          const pend = minorPorPagar[vv.id] || 0;
          if (pend <= 0) return;
          const d = P.payout * pend;
          divMinor += d; minorPorPagar[vv.id] = 0;
          pago(mes, vv.aliado, 'dividendo', d);
        });
      }
      resultados -= dividendo + divMinor;
      minoritario -= divMinor;

      // flujo de caja
      const dCxc = cxc - cxcPrev, dCxp = cxp - cxpPrev;
      caja += T.ingresos - dCxc - (T.costoDirecto + T.atencion + comisiones) + dCxp - gastoFijo - bonoPagado - capex - intereses - isrPagado - ptuPagada - dividendo - divMinor + aportaciones;
      let disposicion = 0, amortizacion = 0;
      if (caja < S.cajaMinOperativa) { disposicion = S.cajaMinOperativa - caja; deuda += disposicion; caja += disposicion; }
      else if (deuda > 0 && caja > P.cajaMinMeses * gastoFijo) { amortizacion = Math.min(deuda, caja - P.cajaMinMeses * gastoFijo); deuda -= amortizacion; caja -= amortizacion; }
      if (disposicion > 0 && (finRows.length === 0 || finRows[finRows.length - 1].deuda === 0)) eventos.push({ mes, tipo: 'deuda', ref: 'linea', valor: r2(disposicion), texto: `Se dispone de la linea revolvente: la caja bajo de ${S.cajaMinOperativa.toLocaleString('es-MX')}` });
      cxcPrev = cxc; cxpPrev = cxp;

      const activoFijo = activoFijoBruto - depAcum;
      const activos = caja + cxc + activoFijo;
      const pasivos = cxp + deuda + isrPP + ptuPP + bonoPP;
      const capital = capitalSocial + resultados;
      finRows.push({
        mes, tipo: real ? 'real' : 'plan', fase: S.fases[fase].id,
        clientes_activos: r2(T.activos), clientes_nuevos: r2(T.nuevos), clientes_bajas: r2(T.bajas),
        mrr: r2(T.mrr), ingreso_setup: r2(T.setup), ingresos: r2(T.ingresos),
        costo_directo: r2(T.costoDirecto), atencion: r2(T.atencion), comisiones_aliados: r2(T.comOrigen + T.revShare), comision_cro: r2(T.comCRO),
        retribucion_socios: r2(costoSocios), nomina_equipo: r2(nominaEquipo), nomina_adquisicion: r2(nominaAdquisicion), aliados_transversales: r2(costoTransv), gastos_generales: r2(gastosGenerales),
        gasto_fijo: r2(gastoFijo), bono_socios: r2(bono), ebitda: r2(ebitda), depreciacion: r2(da), intereses: r2(intereses), uai: r2(uai), isr: r2(isr), ptu: r2(ptu), utilidad_neta: r2(utilidadNeta),
        fte_soporte: fte.soporte, fte_desarrollo: fte.desarrollo, fte_ventas: fte.ventas, fte_implementacion: fte.implementacion, fte_gerencias: fte.gerencias,
        capex: r2(capex), aportaciones: r2(aportaciones), aportaciones_socios: r2(aportacionesSocios), dividendos: r2(dividendo), dividendos_minoritarios: r2(divMinor), reserva_separada: r2(reservaSep),
        caja: r2(caja), cxc: r2(cxc), cxp: r2(cxp), capital_trabajo: r2(cxc - cxp), deuda: r2(deuda), disposicion: r2(disposicion), amortizacion: r2(amortizacion),
        activo_fijo: r2(activoFijo), isr_por_pagar: r2(isrPP), ptu_por_pagar: r2(ptuPP), bono_por_pagar: r2(bonoPP),
        capital_social: r2(capitalSocial), resultados_acumulados: r2(resultados), reserva_legal: r2(reserva), participacion_no_controladora: r2(minoritario), capital_contable: r2(capital),
        activo_total: r2(activos), pasivo_total: r2(pasivos), descuadre: r2(activos - pasivos - capital)
      });

      if (mn === 12) {
        ultimoAnual = { anio: anual.anio, utilidadNeta: anuales.length >= 0 ? finRows.filter((f) => anioDe(f.mes) === anual.anio).reduce((a, f) => a + f.utilidad_neta, 0) : 0, minoritario: minoritarioAnual };
        anuales.push(ultimoAnual);
      }
    });

    // ---- valor terminal y valor presente por participante ----
    const fin = finRows[finRows.length - 1];
    const arr = fin.mrr * 12;
    const ev = arr * P.multiploArr;
    const equityGrupo = ev + fin.caja - fin.deuda;
    const nichoFin = nichoRows.filter((x) => x.mes === fin.mes);
    let valorMinor = 0; const terminal = {};
    S.verticales.forEach((vv) => {
      const v = vert[vv.id];
      if (!v.convertido) return;
      const mrrV = nichoFin.filter((x) => x.vertical_id === v.id).reduce((a, x) => a + x.mrr, 0);
      const val = v.jvPct * (mrrV / fin.mrr) * ev;
      valorMinor += val; terminal[v.aliado] = (terminal[v.aliado] || 0) + val;
    });
    const equityControladora = equityGrupo - valorMinor;
    let phantomTotal = 0;
    transv.forEach((p) => { const val = (p.phantom || 0) * equityControladora; phantomTotal += val; terminal[p.id] = (terminal[p.id] || 0) + val; });
    const equityHolding = equityControladora - phantomTotal;
    cap.filas.forEach((f) => { terminal[f.id] = (terminal[f.id] || 0) + equityHolding * f.pct * dilucion; });
    const valorPool = equityHolding * P.pool * dilucion;
    const valorInversionista = equityHolding * (1 - dilucion);
    if (valorInversionista > 0) terminal.INV = valorInversionista;
    const equitySocios = equityHolding * (1 - P.pool) * dilucion;

    return {
      supuestos: S, escenario: o.escenario, capTable: cap, vertical: vert, ronda, dilucion, pctSocioFinal: Object.assign({}, pctSocio), aportacionesSocios: aportSocios,
      nichos: nichoRows, finanzas: finRows, pagos, eventos,
      terminal: { mes: fin.mes, arr: r2(arr), ev: r2(ev), equityGrupo: r2(equityGrupo), valorMinoritario: r2(valorMinor), phantom: r2(phantomTotal), equityHolding: r2(equityHolding), equitySocios: r2(equitySocios), pool: r2(valorPool), inversionista: r2(valorInversionista), porParticipante: Object.fromEntries(Object.entries(terminal).map(([k, v]) => [k, r2(v)])) }
    };
  }

  /* ---------- Lectura por participante: retribucion, equilibrio y plan de vida ---------- */
  function lecturaParticipantes(sim) {
    const S = sim.supuestos, P = S.politica;
    const tasaMes = Math.pow(1 + P.wacc, 1 / 12) - 1;
    const t0 = ord(S.corte) + 1; // valor presente a oct-2026
    const df = (m) => 1 / Math.pow(1 + tasaMes, Math.max(0, ord(m) - t0));
    const idxFin = ord(S.fin);
    const out = S.participantes.map((p) => {
      const pv = S.planVida.find((x) => x.id === p.id) || {};
      const mios = sim.pagos.filter((x) => x.participante === p.id);
      const porAnio = {};
      let vpRecibe = 0;
      mios.forEach((x) => {
        const a = anioDe(x.mes);
        porAnio[a] = porAnio[a] || { fijo: 0, comision: 0, revshare: 0, honorario: 0, fee: 0, bono: 0, dividendo: 0, isrDividendo: 0 };
        porAnio[a][x.concepto] += x.monto;
        if (x.concepto === 'dividendo' && p.tipo === 'socio_interno') porAnio[a].isrDividendo += x.monto * P.isrDividendo;
        if (ord(x.mes) >= t0) vpRecibe += x.monto * df(x.mes);
      });
      const term = sim.terminal.porParticipante[p.id] || 0;
      vpRecibe += term * df(S.fin);
      // aporta: efectivo + IP + red + valor de mercado de su tiempo desde oct-2026 a fin del horizonte, en VP
      let vpTiempo = 0;
      for (let i = t0; i <= idxFin; i++) vpTiempo += p.tarifa * (p.horasMes / 180) / Math.pow(1 + tasaMes, i - t0);
      const vpAporta = (p.efectivo || 0) + (p.ip || 0) + (p.red || 0) + vpTiempo;
      const mensual = (a) => { const y = porAnio[a]; if (!y) return 0; return (y.fijo + y.comision + y.revshare + y.honorario + y.fee + y.bono + y.dividendo - y.isrDividendo) / 12; };
      const divAcum = Object.values(porAnio).reduce((s, y) => s + y.dividendo - y.isrDividendo, 0);
      return {
        id: p.id, nombre: p.nombre, tipo: p.tipo, rol: p.rol, porAnio,
        ingresoMensual2027: r2(mensual(2027)), ingresoMensual2029: r2(mensual(2029)), ingresoMensual2031: r2(mensual(2031)),
        objetivoHoy: pv.objetivoHoy || 0, objetivo3a: pv.objetivo3a || 0, patrimonio10a: pv.patrimonio10a || 0,
        coberturaHoy: pv.objetivoHoy ? mensual(2027) / pv.objetivoHoy : null,
        cobertura3a: pv.objetivo3a ? mensual(2029) / pv.objetivo3a : null,
        patrimonio2031: r2(term + divAcum), coberturaPatrimonio: pv.patrimonio10a ? (term + divAcum) / pv.patrimonio10a : null,
        valorTerminal: r2(term), vpRecibe: r2(vpRecibe), vpAporta: r2(vpAporta), ratio: vpRecibe / vpAporta
      };
    });
    // Quien arriesga (socios y aliados verticales) se compara contra el grupo que arriesga;
    // los transversales no arriesgan capital: se comparan contra el valor de mercado de su tiempo (1.0).
    const riesgo = out.filter((x) => x.tipo !== 'aliado_transversal');
    const R = riesgo.reduce((a, x) => a + x.vpRecibe, 0) / riesgo.reduce((a, x) => a + x.vpAporta, 0);
    out.forEach((x) => { x.referencia = x.tipo === 'aliado_transversal' ? 1 : R; x.equilibrio = x.ratio / x.referencia; x.banda = x.equilibrio < 0.85 ? 'debajo' : x.equilibrio > 1.15 ? 'arriba' : 'equilibrado'; });
    return { participantes: out, ratioGrupo: R };
  }

  function resumenAnual(sim) {
    const out = {};
    sim.finanzas.forEach((f) => {
      const a = anioDe(f.mes);
      const y = out[a] = out[a] || { anio: a, ingresos: 0, mrrDic: 0, costo_directo: 0, atencion: 0, comisiones: 0, gasto_fijo: 0, bono: 0, ebitda: 0, depreciacion: 0, intereses: 0, isr: 0, ptu: 0, utilidad_neta: 0, capex: 0, dividendos: 0, clientesDic: 0, cajaDic: 0, deudaDic: 0, capitalContableDic: 0, capitalTrabajoDic: 0 };
      y.ingresos += f.ingresos; y.costo_directo += f.costo_directo; y.atencion += f.atencion; y.comisiones += f.comisiones_aliados + f.comision_cro;
      y.gasto_fijo += f.gasto_fijo; y.bono += f.bono_socios; y.ebitda += f.ebitda; y.depreciacion += f.depreciacion; y.intereses += f.intereses;
      y.isr += f.isr; y.ptu += f.ptu; y.utilidad_neta += f.utilidad_neta; y.capex += f.capex; y.dividendos += f.dividendos + f.dividendos_minoritarios;
      y.mrrDic = f.mrr; y.clientesDic = f.clientes_activos; y.cajaDic = f.caja; y.deudaDic = f.deuda; y.capitalContableDic = f.capital_contable; y.capitalTrabajoDic = f.capital_trabajo;
    });
    return Object.values(out).map((y) => Object.fromEntries(Object.entries(y).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v])));
  }

  function indicadores(sim) {
    const S = sim.supuestos, P = S.politica;
    const anual = resumenAnual(sim);
    const fin = sim.finanzas;
    const maxDeuda = Math.max(...fin.map((f) => f.deuda));
    const minCaja = Math.min(...fin.map((f) => f.caja));
    const equilibrioMes = (fin.find((f, i) => i >= 3 && fin.slice(i - 2, i + 1).every((x) => x.ebitda > 0)) || {}).mes || null;
    // TIR de socios: aportaciones (-), dividendos (+) y valor terminal (+), mensual
    const flujos = {};
    const divSocios = {}; sim.pagos.forEach((x) => { if (x.concepto === 'dividendo' && /^P0[1-4]$/.test(x.participante)) divSocios[x.mes] = (divSocios[x.mes] || 0) + x.monto; });
    fin.forEach((f) => { flujos[f.mes] = -(f.aportaciones_socios) + (divSocios[f.mes] || 0); });
    flujos[S.fin] += sim.terminal.equitySocios; // la bolsa de opciones no es de los socios
    const serie = Object.values(flujos);
    const tir = irr(serie);
    const roe = anual.map((y, i) => { const prev = i ? anual[i - 1].capitalContableDic : 0; const prom = (prev + y.capitalContableDic) / 2; return { anio: y.anio, roe: prom > 0 ? y.utilidad_neta / prom : null }; });
    return { anual, maxDeuda: r2(maxDeuda), minCaja: r2(minCaja), equilibrioMes, tirSociosAnual: tir == null ? null : Math.pow(1 + tir, 12) - 1, roe };
  }

  function irr(flujos) {
    let lo = -0.99, hi = 1.0;
    const npv = (r) => flujos.reduce((a, f, i) => a + f / Math.pow(1 + r, i), 0);
    if (npv(lo) * npv(hi) > 0) return null;
    for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  }

  globalThis.Motor = { simula, capTable, lecturaParticipantes, resumenAnual, indicadores, meses, ord, version: '0.1.0' };
})();
