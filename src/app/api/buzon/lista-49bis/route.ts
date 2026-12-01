import { NextResponse, type NextRequest } from 'next/server';
import { altaDePublicacion, rfcsDelTexto } from '@/features/buzon-cfdi/services/lista-49bis';
import { alcanceDe49Bis, altaDe49Bis } from '@/features/buzon-cfdi/services/servidor/estatus';
import { entra, responde } from '@/features/buzon-cfdi/services/servidor/ruta';

export const dynamic = 'force-dynamic';

/**
 * Captura una publicación del DOF del art. 49 Bis (RF-44 a RF-46). Primero sin `confirmar`: dice a cuántos CFDI de
 * cuántas pymes alcanzaría, para que un RFC mal tecleado no señale a otro proveedor. Con `confirmar`, la guarda.
 */
export async function POST(p: NextRequest): Promise<Response> {
  const ctx = await entra(p, true);
  if (ctx instanceof Response) return ctx;
  const cuerpo = (await p.json().catch(() => null)) as Record<string, unknown> | null;
  const hoy = new Date().toISOString().slice(0, 10);
  const d = altaDePublicacion(hoy).safeParse({ ...cuerpo, rfcs: rfcsDelTexto(String(cuerpo?.rfcs ?? '')) });
  if (!d.success) return NextResponse.json({ error: d.error.issues[0]?.message ?? 'publicación no válida' }, { status: 400 });
  if (cuerpo?.confirmar !== true) return NextResponse.json({ ...(await alcanceDe49Bis(ctx.supabase, d.data.rfcs)), rfcs: d.data.rfcs });
  return responde(await altaDe49Bis(ctx.supabase, d.data));
}
