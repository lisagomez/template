import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { importaEstatus } from '@/features/buzon-cfdi/services/servidor/estatus';
import { entra, responde } from '@/features/buzon-cfdi/services/servidor/ruta';

export const dynamic = 'force-dynamic';
const MAX_BYTES = 20 * 1024 * 1024;
const datos = z.object({
  fuente: z.string().trim().min(1).max(300),
  fecha_declarada: z.preprocess((v) => (v === '' || v === null ? null : v), z.iso.date().nullable()),
});

/**
 * Importa el estatus que el despacho consultó ante el SAT POR SUS MEDIOS (RF-31). El buzón no consulta nada (RF-32):
 * solo casa lo que llega con sus CFDI. Si el archivo no trae la fecha de la consulta, la declara quien importa.
 */
export async function POST(p: NextRequest): Promise<Response> {
  const ctx = await entra(p, true);
  if (ctx instanceof Response) return ctx;
  const form = await p.formData().catch(() => null);
  const archivo = form?.get('archivo');
  const d = datos.safeParse({ fuente: form?.get('fuente'), fecha_declarada: form?.get('fecha_declarada') ?? null });
  if (!d.success || !(archivo instanceof File) || archivo.size === 0) return NextResponse.json({ error: 'falta el archivo de estatus o su fuente' }, { status: 400 });
  if (archivo.size > MAX_BYTES) return NextResponse.json({ error: 'el archivo pesa más de 20 MB' }, { status: 413 });
  return responde(await importaEstatus(ctx.supabase, { bytes: new Uint8Array(await archivo.arrayBuffer()), fuente: d.data.fuente, fechaDeclarada: d.data.fecha_declarada }));
}
