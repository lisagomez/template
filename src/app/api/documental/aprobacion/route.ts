/**
 * Aprobación humana del paquete documental: solo una credencial de PERSONA decide, y sobre la huella exacta que vio.
 * Una credencial de agente recibe 403. Aprobar no publica nada: subir a YouTube lo hace esa persona.
 */
import { z } from 'zod'
import { almacenDocumental } from '@/features/documental/services/servidor/estudio'
import { esLocal } from '@/features/documental/services/servidor/a2a'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const esquema = z.object({
  tarea: z.string().regex(/^[A-Za-z0-9_-]{6,80}$/),
  huella: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  decision: z.enum(['aprobado', 'rechazado']),
  motivo: z.string().trim().max(500).optional(),
}).strict()

export async function POST(request: Request): Promise<Response> {
  if (!esLocal(request)) return Response.json({ error: 'solo localhost' }, { status: 403 })
  const secreto = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const quien = await almacenDocumental().quien(secreto)
  if (!quien) return Response.json({ error: 'credencial ausente, inválida o revocada' }, { status: 401 })
  if (quien.rol !== 'persona') return Response.json({ error: `solo una persona aprueba: esta credencial es de ${quien.rol}` }, { status: 403 })
  const r = esquema.safeParse(await request.json().catch(() => null))
  if (!r.success) return Response.json({ error: 'petición inválida' }, { status: 400 })
  try {
    const a = await almacenDocumental().aprueba(secreto, r.data.tarea, r.data.huella, r.data.decision, r.data.motivo)
    return Response.json({ aprobacion: a })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 409 })
  }
}
