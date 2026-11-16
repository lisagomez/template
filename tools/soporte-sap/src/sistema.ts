/**
 * Qué sistema nombra un correo (PRP-016): S/4HANA, ECC o los dos. El triage corre en el que diga el correo; si nombra
 * los dos (una firma que dice «migración de ECC a S/4HANA») o ninguno, en los dos. El motivo va al reporte, para que el
 * laboratorio sepa de dónde salió. Sin dependencias.
 */

export type SistemaSap = 'S4HANA' | 'ECC'
export const MOTIVOS_DEL_SISTEMA = ['lo dice el correo', 'nombra los dos', 'el correo no lo dice'] as const
export type PorQueSistema = (typeof MOTIVOS_DEL_SISTEMA)[number]

/** «S/4HANA», «S/4 HANA», «S4HANA», «S/4»; no un «S4» suelto, que puede ser cualquier cosa. */
const S4 = /\bS(?:\s?\/\s?4(?:\s?HANA)?|4\s?HANA)\b/i
/** «ECC», «ECC 6.0», «ECC6», «R/3», «ERP 6.0». */
const ECC = /\b(?:ECC|R\/3)(?:\s?6(?:\.0)?)?\b|\bERP\s?6\.0\b/i

export function sistemaDe(texto: string): { readonly sistemas: readonly SistemaSap[]; readonly porque: PorQueSistema } {
  const s4 = S4.test(texto), ecc = ECC.test(texto)
  if (s4 && ecc) return { sistemas: ['S4HANA', 'ECC'], porque: 'nombra los dos' }
  if (s4) return { sistemas: ['S4HANA'], porque: 'lo dice el correo' }
  if (ecc) return { sistemas: ['ECC'], porque: 'lo dice el correo' }
  return { sistemas: ['S4HANA', 'ECC'], porque: 'el correo no lo dice' }
}
