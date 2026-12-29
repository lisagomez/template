/**
 * /api/ventas-whatsapp/agencia — el panel de la agencia (modo agencia, spec 036), SOLO en el laboratorio hasta el gate
 * humano. El token decide la persona; qué clientes ve lo decide `Personal`, y lo ajeno responde «no existe» igual que
 * lo inexistente (RF-113). Cada lectura y cada acción queda en la cadena del cliente (RF-114). Nada de aquí lleva el
 * teléfono de quien escribe, salvo el archivo de salida, que es del cliente (RF-142).
 * GET: los clientes asignados y, con `?cliente=`, lo de uno. POST: una acción validada con Zod.
 */
import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { esquemaAgencia } from '@/features/ventas-whatsapp/services/esquemas';
import { personaDeLaAgencia } from '@/features/ventas-whatsapp/services/servidor/puerta';
import { agenciaDelServidor, avisosDelServidor, almacenDelServidor } from '@/features/ventas-whatsapp/services/servidor/runtime';

export const dynamic = 'force-dynamic';

const CLIENTES_DE_LABORATORIO = ['pyme_restaurante', 'pyme_tienda'];
const HORARIO_LABORATORIO = [{ dias: [0, 1, 2, 3, 4, 5, 6], abre: '00:00', cierra: '23:59' }];
const NOMBRA = { asistenteIA: true, revisionAgencia: true, fichaPorContacto: true };
const huella = (s: string) => createHash('sha256').update(s).digest('hex');
const responde = (r: { ok: boolean }) => NextResponse.json(r, { status: r.ok ? 200 : 'error' in r && r.error === 'no existe' ? 404 : 409 });

export async function GET(peticion: Request): Promise<Response> {
  const p = personaDeLaAgencia(peticion.headers.get('authorization'));
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: p.status });
  const ag = agenciaDelServidor();
  const almacen = almacenDelServidor();
  if (!ag.ok || !almacen) return NextResponse.json({ error: ag.ok ? 'canal sin configurar' : ag.error }, { status: 503 });
  const { modo } = ag;
  const asignados = await ag.personal.asignados(p.persona);
  const clientes = [];
  for (const i of await almacen.inquilinos()) {
    if (!i.agencia || !asignados.includes(i.id)) continue;
    clientes.push({ id: i.id, nombre: i.nombre, estado: i.estado, version: i.agencia.version ?? null, temasFrenados: i.agencia.temasFrenados ?? [], baja: i.agencia.baja ?? null });
  }
  const id = new URL(peticion.url).searchParams.get('cliente');
  if (!id) return NextResponse.json({ persona: p.persona, clientes });
  const [conversaciones, pendientes, casos, informes, cifras] = await Promise.all([
    modo.revision.conversaciones(p.persona, id), modo.aprobacion.pendientes(p.persona, id), modo.lab.casos(p.persona, id),
    modo.revision.informes(p.persona, id), modo.revision.cifras(p.persona, id),
  ]);
  if (!conversaciones.ok) return NextResponse.json({ error: 'no existe' }, { status: 404 });
  const avisos = avisosDelServidor().enviados.filter((a) => a.inquilinoId === id && a.para === 'cliente').slice(-8).reverse();
  return NextResponse.json({
    persona: p.persona, clientes,
    detalle: { clienteId: id, conversaciones: conversaciones.valor, pendientes, casos, informes, cifras, avisos },
  });
}

export async function POST(peticion: Request): Promise<Response> {
  const p = personaDeLaAgencia(peticion.headers.get('authorization'));
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: p.status });
  const ag = agenciaDelServidor();
  if (!ag.ok) return NextResponse.json({ error: ag.error }, { status: 503 });
  const cuerpo = esquemaAgencia.safeParse(await peticion.json().catch(() => null));
  if (!cuerpo.success) return NextResponse.json({ error: 'petición inválida', detalle: cuerpo.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`) }, { status: 400 });
  const { modo, vendedor } = ag;
  const a = cuerpo.data;
  const yo = p.persona;
  try {
    switch (a.accion) {
      case 'semilla': return NextResponse.json(await semilla(yo));
      case 'tic': return NextResponse.json(await vendedor.tic());
      case 'abre': return responde(await modo.revision.abre(yo, a.clienteId, a.conversacionId));
      case 'marca': return responde(await modo.revision.marca(yo, a.clienteId, a.wamid, a.motivo));
      case 'corrige': return responde(await modo.revision.corrige(yo, a.clienteId, { tipo: 'pregunta_frecuente', faq: a.faq }));
      case 'revisa': return responde(await modo.aprobacion.revisa(yo, a.clienteId, a.cambio));
      case 'aprueba': return responde(await modo.aprobacion.aprueba(yo, a.clienteId, a.cambio));
      case 'confirmaCliente': return responde(await modo.aprobacion.confirmaCliente(yo, a.clienteId, a.cambio, a.huella));
      case 'vuelveAtras': return responde(await modo.aprobacion.vuelveAtras(yo, a.clienteId));
      case 'frenaTema': return responde(await modo.aprobacion.frenaTema(yo, a.clienteId, a.tema, a.formas));
      case 'desidentifica': return responde(await modo.lab.desidentifica(yo, a.clienteId, a.conversacionId));
      case 'guardaCaso': {
        const caso = { id: a.caso.id, titulo: a.caso.titulo, turnos: a.caso.turnos, espera: [{ tipo: 'traspasa', motivo: a.caso.motivo }] };
        return responde(await modo.lab.guardaCaso(yo, a.clienteId, caso, { deConversacion: a.conversacionId, confirmo: a.confirmo }));
      }
      case 'baja': return responde(await modo.salida.pideBaja(yo, a.clienteId));
      case 'archivo': return responde(await modo.salida.archivo(yo, a.clienteId));
      case 'entrega': return responde(await modo.salida.confirmaEntrega(yo, a.clienteId, a.huella));
    }
  } catch {
    return NextResponse.json({ error: 'no se pudo completar la acción' }, { status: 500 });
  }
}

/** Solo en el laboratorio: las pymes sembradas pasan a ser clientes de la agencia por el camino de verdad, y encienden. */
async function semilla(persona: string) {
  const ag = agenciaDelServidor();
  const almacen = almacenDelServidor();
  if (!ag.ok || !almacen) return { ok: false, error: 'canal sin configurar' };
  const hechos: Array<{ cliente: string; resultado: unknown }> = [];
  for (const id of CLIENTES_DE_LABORATORIO) {
    const i = await almacen.inquilino(id);
    if (!i || !i.ficticio) continue;
    if (!i.agencia) await almacen.guardaInquilino({ ...i, canal: { ...i.canal, coexistencia: true }, agencia: { metodoPago: false } });
    const ag2 = ag.modo.agencia;
    await ag2.registraContrato(id, { por: persona, huella: huella(`contrato de laboratorio ${id}`) });
    await ag2.registraAvisoPrivacidad(id, { por: persona, huella: huella(`aviso de laboratorio ${id}`) }, NOMBRA);
    await ag2.registraHorario(id, 'America/Mexico_City', HORARIO_LABORATORIO);
    hechos.push({ cliente: id, resultado: await ag2.enciende(id, persona) });
  }
  return { ok: true, hechos };
}
