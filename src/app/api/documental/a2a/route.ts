/** A2A del estudio documental (solo localhost, credencial Bearer). Exponerlo fuera es gate humano con C3 + C4. */
import { atiendeDocumental } from '@/features/documental/services/servidor/a2a'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  return atiendeDocumental(request)
}
