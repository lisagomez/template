/**
 * El panel del dueño: lo que hace desde su página, cada acción acotada a SU inquilino. Salió de `vendedor.ts`
 * en la fase 2 del modo agencia, para que ese archivo no pasara de 500 líneas; el comportamiento no cambió.
 */
import type { Reloj } from './comun/base.js';
import type { Almacen, AlmacenInquilino } from './almacen/almacen.js';
import type { MensajeSaliente } from './meta/mensajes.js';
import type { TarjetaDeTarifas } from './meta/tarifas.js';
import type { Conversacion, Inquilino } from './modelo.js';
import { artefacto, type BusA2A } from './agente/a2a-modelo.js';
import { tableroDelDueno } from './atribucion/tablero.js';
import { cronometro } from './meta/cronometro.js';
import { verificaAnclas, type AlmacenAnclas, type Ancla, type Trazabilidad } from './trazabilidad/cadena.js';
import { bloqueaContacto } from './agente/frontera.js';

export interface DepsPanel {
  traza: Trazabilidad | null;
  almacen: Almacen;
  bus: BusA2A;
  reloj: Reloj;
  tarjeta: TarjetaDeTarifas;
  enviaSaliente: (i: Inquilino, d: AlmacenInquilino, c: Conversacion, m: MensajeSaliente, a: 'agente' | 'dueno' | 'sistema') => Promise<Conversacion>;
}

/** Lo que el dueño hace desde su panel. Cada acción va acotada a SU inquilino. */
export function creaPanel(d: DepsPanel) {
  const pide = (tenant: string, dominio: string, skill: string, datos: Record<string, unknown>) =>
    d.bus.envia(dominio, { tenant, contextId: 'ctx_panel', skill, datos, messageId: `panel:${skill}:${d.reloj()}:${Math.random().toString(36).slice(2)}` });
  return {
    async bandeja(tenant: string) {
      const datos = d.almacen.de(tenant);
      const [casos, conversaciones, mensajes, alertas] = await Promise.all([datos.lista('casos'), datos.lista('conversaciones'), datos.lista('mensajes'), datos.lista('alertas')]);
      return {
        casos: casos.filter((c) => c.estado !== 'liberado').sort((a, b) => b.abiertoEn - a.abiertoEn).map((c) => {
          const conversacion = conversaciones.find((x) => x.id === c.conversacionId);
          return {
            ...c,
            conversacion,
            ventana: conversacion ? cronometro(conversacion.ventanas, d.reloj()) : null,
            mensajes: mensajes.filter((m) => m.conversacionId === c.conversacionId).sort((a, b) => a.instante - b.instante),
          };
        }),
        pausadasPorEco: conversaciones.filter((c) => c.estado === 'pausada_eco'),
        alertas: alertas.sort((a, b) => b.instante - a.instante).slice(0, 20),
      };
    },
    /**
     * El cronómetro, del lado del dueño: por cada conversación que lleva él (o que tiene un pedido
     * sin pagar), si una ventana cierra en menos de 2 h, una alerta — una sola vez por ventana.
     */
    async revisaVentanas(tenant: string) {
      const datos = d.almacen.de(tenant);
      const ahora = d.reloj();
      const [conversaciones, pedidos] = await Promise.all([datos.lista('conversaciones'), datos.lista('pedidos')]);
      const conPendiente = new Set(pedidos.filter((p) => p.estado === 'carrito' || p.estado === 'por_pagar').map((p) => p.conversacionId));
      const avisos: string[] = [];
      for (const c of conversaciones) {
        if (c.estado === 'agente' && !conPendiente.has(c.id)) continue;
        const cr = cronometro(c.ventanas, ahora);
        const cierre = cr.anuncioPorResponder?.vence ?? (cr.entradaGratis.abierta ? cr.entradaGratis.cierraEn : cr.atencion.cierraEn);
        if (!cr.aviso || cierre === null || c.avisoVentanaHasta === cierre) continue;
        const texto = `+${c.waId}: ${cr.aviso}`;
        const id = `alerta_ventana_${c.id}_${cierre}`;
        await datos.guarda('alertas', id, { id, instante: ahora, nivel: 'aviso', texto });
        await datos.guarda('conversaciones', c.id, { ...c, avisoVentanaHasta: cierre });
        avisos.push(texto);
      }
      return avisos;
    },
    tomaCaso: (tenant: string, casoId: string) => pide(tenant, 'soporte', 'tomar_caso', { casoId }),
    async responde(tenant: string, conversacionId: string, texto: string) {
      const i = await d.almacen.inquilino(tenant);
      const datos = d.almacen.de(tenant);
      const conv = await datos.lee('conversaciones', conversacionId);
      if (!i || !conv) return { ok: false as const, error: 'no existe' };
      if (i.agencia) return { ok: false as const, error: 'en el modo agencia el cliente contesta desde su app de WhatsApp Business (RF-108)' };
      if (conv.estado !== 'humano') return { ok: false as const, error: 'toma el caso antes de responder' };
      await datos.guarda('conversaciones', conv.id, await d.enviaSaliente(i, datos, conv, { tipo: 'texto', texto }, 'dueno'));
      return { ok: true as const };
    },
    async liberaCaso(tenant: string, casoId: string) {
      const t = await pide(tenant, 'soporte', 'liberar_caso', { casoId });
      const caso = artefacto(t, 'caso') as { conversacionId: string } | undefined;
      if (caso) {
        const datos = d.almacen.de(tenant);
        const conv = await datos.lee('conversaciones', caso.conversacionId);
        if (conv) await datos.guarda('conversaciones', conv.id, { ...conv, estado: 'agente', fallosComprension: 0, turnos: 0, tokens: 0 });
      }
      return t;
    },
    async liberaPausa(tenant: string, conversacionId: string) {
      const datos = d.almacen.de(tenant);
      const conv = await datos.lee('conversaciones', conversacionId);
      if (conv && d.traza) void d.traza.registra(tenant, 'ACCION_DUENO', conversacionId, { accion: 'liberar_pausa' }, { accion: 'liberar_pausa' }, 'dueno');
      if (conv?.estado === 'pausada_eco') { const libre: Conversacion = { ...conv, estado: 'agente' }; delete libre.pausadaHasta; await datos.guarda('conversaciones', conv.id, libre); }
    },
    /** Lista de bloqueo del dueño (`motivo` nulo desbloquea); queda en la cadena como acción del dueño. */
    async bloquea(tenant: string, conversacionId: string, motivo: string | null) {
      const c = await bloqueaContacto(d.almacen.de(tenant), conversacionId, d.reloj(), motivo);
      if (c && d.traza) void d.traza.registra(tenant, 'ACCION_DUENO', conversacionId, { accion: motivo ? 'bloquear' : 'desbloquear' }, { accion: motivo ? 'bloquear' : 'desbloquear' }, 'dueno');
      return c;
    },
    sincronizaCatalogo: (tenant: string, csv: string) => pide(tenant, 'catalogo', 'sincronizar_csv', { csv }),
    creaQr: (tenant: string, etiqueta: string, mensaje: string) => pide(tenant, 'atribucion', 'crear_qr', { etiqueta, mensaje }),
    registraGasto: (tenant: string, campanaId: string, nombre: string, gastoCentavos: number, anuncios: string[]) => pide(tenant, 'atribucion', 'registrar_gasto', { campanaId, nombre, gastoCentavos, anuncios }),
    reintentaConversiones: (tenant: string) => pide(tenant, 'atribucion', 'reintentar', {}),
    concilia: (tenant: string) => pide(tenant, 'pedidos', 'conciliar', {}),
    tablero: (tenant: string) => tableroDelDueno(d.almacen.de(tenant), d.tarjeta),
    /**
     * Integridad de la cadena del inquilino: se recorre entera y se compara contra sus anclas.
     * `anclas` y `verificaFirma` vienen de fuera: el inquilino no escribe donde viven.
     */
    async integridad(tenant: string, anclas?: AlmacenAnclas, verificaFirma?: (a: Omit<Ancla, 'firma'>, firma: string) => boolean) {
      if (!d.traza) return { activa: false as const };
      await d.traza.drena();
      const eslabones = await d.almacen.de(tenant).lista('cadena');
      const cadena = await d.traza.verifica(tenant);
      const conAnclas = anclas && verificaFirma ? verificaAnclas(eslabones, await anclas.anclas(tenant), verificaFirma) : null;
      return { activa: true as const, cadena, anclas: conAnclas };
    },
    /** Alta de un inquilino (la app solo lo permite en el laboratorio; la fase 4 es Embedded Signup). */
    alta: (i: Inquilino) => d.almacen.guardaInquilino(i),
    inquilino: (tenant: string) => d.almacen.inquilino(tenant),
  };
}
