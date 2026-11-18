/** Agent Card del estudio documental. Solo localhost, como la superficie que describe. */
import { esLocal, tarjetaDocumental } from '@/features/documental/services/servidor/a2a'

export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<Response> {
  if (!esLocal(request)) return Response.json({ error: 'solo localhost' }, { status: 403 })
  return Response.json(tarjetaDocumental(new URL(request.url).origin), { headers: { 'cache-control': 'no-cache' } })
}
