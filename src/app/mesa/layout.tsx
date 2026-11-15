import { rolDeLaPagina } from '@/features/soporte-sap/mesa/services/pagina'
import { CapaMesa } from '@/shared/capa/mesa'

/**
 * La mesa del experto dentro de la capa, con la marca y el asistente de Soporte SAP (sin LLM, sin voz: no cabe un motor
 * local). El rol decide qué enlaces enseña el explorador: al experto no se le ofrece la vista del laboratorio.
 */
export default async function LayoutDeLaMesa({ children }: { children: React.ReactNode }) {
  return <CapaMesa rol={await rolDeLaPagina()}>{children}</CapaMesa>
}
