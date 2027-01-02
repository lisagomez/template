import type { Metadata } from 'next'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Muestrario } from '@/features/muestrario/components/muestrario'
// La vitrina que enseña el muestrario es la misma hoja que sirve turno25.com: una sola fuente, sin copia.
import '../../../../sitios/turno25/public/assets/css/vitrina.css'
import '@/features/muestrario/muestrario.css'

export const metadata: Metadata = {
  title: 'Muestrario de Turno 25',
  description: 'Cada token y cada patrón de movimiento de la marca Turno 25 v2, en claro, oscuro y movimiento reducido.',
}

/** Los archivos oficiales de la entrega, tal cual (fuente única: `tokens.json` → `logo`). */
const BRAND = join(process.cwd(), 'sitios/turno25/public/assets/brand')
const comoDato = (archivo: string) => `data:image/svg+xml;base64,${readFileSync(join(BRAND, archivo)).toString('base64')}`

export default function PaginaMuestrario() {
  const logos = [
    { nombre: 'logo-turno-25-oficial.svg', src: comoDato('logo-turno-25-oficial.svg'), fondo: 'claro', ancho: 280 },
    { nombre: 'isotipo-turno-25.svg', src: comoDato('isotipo-turno-25.svg'), fondo: 'oscuro', ancho: 96 },
    { nombre: 'mascota-turno-25.svg (Turnito)', src: comoDato('mascota-turno-25.svg'), fondo: 'claro', ancho: 120 },
  ] as const
  return <Muestrario logos={logos} />
}
