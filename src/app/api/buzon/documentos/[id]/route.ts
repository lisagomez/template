import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { revisa } from '@/features/buzon-cfdi/services/servidor/buzon';
import { marcaEstatusRevisado } from '@/features/buzon-cfdi/services/servidor/estatus';
import { entra, responde } from '@/features/buzon-cfdi/services/servidor/ruta';
import { revision, UUID_DB } from '@/features/buzon-cfdi/types';

export const dynamic = 'force-dynamic';
/** Marcar como revisado el último estatus «cancelado» o «no encontrado» (RF-39). Va aparte de `revision`: no toca el CFDI. */
const marcaEstatus = z.object({ accion: z.literal('estatus') });

/** Revisar un campo, dar por revisada una discrepancia o el estatus, o confirmar ESTE CFDI. No hay «confirmar todos». */
export async function PATCH(p: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const ctx = await entra(p, true);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const cuerpo = await p.json().catch(() => null);
  if (!UUID_DB.test(id)) return NextResponse.json({ error: 'revisión no válida' }, { status: 400 });
  if (marcaEstatus.safeParse(cuerpo).success) return responde(await marcaEstatusRevisado(ctx.supabase, id));
  const r = revision.safeParse(cuerpo);
  if (!r.success) return NextResponse.json({ error: 'revisión no válida' }, { status: 400 });
  return responde(await revisa(ctx.supabase, id, r.data));
}
